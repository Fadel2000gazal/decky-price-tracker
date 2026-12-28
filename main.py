"""Price Check backend: stores settings and the real prices seen on each visit."""
import asyncio
import base64
import json
import os
import re
import ssl
import struct
import time
import urllib.error
import urllib.request

DIR = os.environ["DECKY_PLUGIN_SETTINGS_DIR"]
HOST, PORT = "127.0.0.1", 8080  # Steam's own local page list, which Decky also uses


def _read(name):
    try:
        with open(os.path.join(DIR, name), encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def _write(name, data):
    os.makedirs(DIR, exist_ok=True)
    path = os.path.join(DIR, name)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(data, f)
    os.replace(path + ".tmp", path)


async def _page_eval(tab_id, code):
    # Small WebSocket client, so the plugin needs no extra packages.
    reader, writer = await asyncio.open_connection(HOST, PORT)
    try:
        key = base64.b64encode(os.urandom(16)).decode()
        writer.write((
            f"GET /devtools/page/{tab_id} HTTP/1.1\r\nHost: {HOST}:{PORT}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        head = await reader.readuntil(b"\r\n\r\n")
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise RuntimeError("Steam refused: " + head.split(b"\r\n")[0].decode())

        body = json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {
            "expression": code, "awaitPromise": True, "returnByValue": True}}).encode()
        size = len(body)
        if size < 126:
            header = struct.pack("!BB", 0x81, 0x80 | size)
        elif size < 65536:
            header = struct.pack("!BBH", 0x81, 0x80 | 126, size)
        else:
            header = struct.pack("!BBQ", 0x81, 0x80 | 127, size)
        mask = os.urandom(4)
        writer.write(header + mask + bytes(c ^ mask[i % 4] for i, c in enumerate(body)))
        await writer.drain()

        message = b""
        while True:
            first, second = await reader.readexactly(2)
            size = second & 0x7F
            if size == 126:
                size = struct.unpack("!H", await reader.readexactly(2))[0]
            elif size == 127:
                size = struct.unpack("!Q", await reader.readexactly(8))[0]
            data = await reader.readexactly(size)
            kind = first & 0x0F
            if kind == 8:
                raise RuntimeError("the page was closed")
            if kind > 8:
                continue  # ping or pong
            message += data
            if not first & 0x80:
                continue
            answer = json.loads(message)
            message = b""
            if answer.get("id") != 1:
                continue
            if "error" in answer:
                raise RuntimeError(answer["error"].get("message", "unknown error"))
            result = answer["result"]
            if "exceptionDetails" in result:
                raise RuntimeError(result["exceptionDetails"].get("exception", {}).get("description", "page error")[:300])
            return result["result"].get("value")
    finally:
        writer.close()


class Plugin:
    async def _main(self):
        pass

    async def _unload(self):
        pass

    async def get_settings(self):
        return _read("settings.json")

    async def save_settings(self, values):
        _write("settings.json", values)
        return True

    async def get_tabs(self):
        """List Steam's open pages."""
        def load():
            with urllib.request.urlopen(f"http://{HOST}:{PORT}/json", timeout=5) as r:
                return r.read().decode("utf-8")
        return await asyncio.get_running_loop().run_in_executor(None, load)

    async def page_eval(self, tab_id, code):
        """Run the box code inside an open store page."""
        if not re.fullmatch(r"[A-Za-z0-9-]+", tab_id):
            raise ValueError("bad page id")
        return await asyncio.wait_for(_page_eval(tab_id, code), 20)

    async def record_price(self, app_id, country, point):
        """Save a price if it changed since the last look; return all saved prices."""
        data = _read("seen.json")
        points = data.setdefault(f"{country}:{app_id}", [])
        if point:
            last = points[-1] if points else None
            same = last and all(last.get(k) == point.get(k) for k in ("price", "cut", "currency"))
            # The same discount again after the old one ended is a new sale.
            if same and not (last.get("end") and point["t"] > last["end"] + 3600000):
                changed = any(point.get(k) and last.get(k) != point[k] for k in ("end", "kind", "regular"))
                if changed or point["t"] - last.get("last", last["t"]) > 43200000:
                    last.update({k: point[k] for k in ("end", "kind", "regular") if point.get(k)}, last=point["t"])
                    _write("seen.json", data)
            else:
                points.append({**point, "last": point["t"]})
                _write("seen.json", data)
        return points

    async def daily_keys(self):
        """Opened pages whose price was not looked at in the last day (newest 300)."""
        old = time.time() * 1000 - 72000000
        rows = [(p[-1].get("last", p[-1]["t"]), k) for k, p in _read("seen.json").items() if p]
        return [k for t, k in sorted(rows, reverse=True)[:300] if t < old]

    async def download(self, url):
        """Fetch one archive file. Used only when the browser part is blocked."""
        if not url.startswith("https://raw.githubusercontent.com/LOVAHE/Open-SteamDB/"):
            raise ValueError("address not allowed")

        def load():
            certs = next((c for c in ("/etc/ssl/certs/ca-certificates.crt", "/etc/ssl/cert.pem") if os.path.exists(c)), None)
            try:
                with urllib.request.urlopen(url, timeout=20, context=ssl.create_default_context(cafile=certs)) as r:
                    return base64.b64encode(r.read()).decode()
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    return None
                raise
        return await asyncio.get_running_loop().run_in_executor(None, load)
