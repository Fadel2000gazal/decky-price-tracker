  // ---------- Where prices come from ----------
  const VERSION = '0.4.8'; // the same as in package.json; build.sh checks it
  const GITHUB = 'https://github.com/Fadel2000gazal/decky-price-tracker';
  const DONATE = 'https://ko-fi.com/P2X52DFJL5'; // the address of a donation page; the button only shows when there is one
  let api;
  let settings = { ...DEFAULTS };
  const cache = new Map();
  const listeners = new Set();

  async function call(method, args = {}) {
    const res = await api.callPluginMethod(method, args);
    if (!res.success) throw new Error(String(res.result));
    return res.result;
  }
  async function cached(key, minutes, load) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.time < minutes * 60000) return hit.data;
    const data = await load();
    if (cache.size > 60) cache.clear();
    cache.set(key, { time: Date.now(), data });
    return data;
  }

  // Today's real prices from Steam, for games, DLC, packages and bundles.
  async function steamItems(keys, country) {
    const kind = { app: 'appid', sub: 'packageid', bundle: 'bundleid' };
    const ask = {
      ids: keys.map((k) => { const [a, id] = k.split('/'); return { [kind[a]]: +id }; }),
      context: { language: 'english', country_code: country },
      data_request: { include_all_purchase_options: true, include_release: true }
    };
    const res = await api.fetchNoCors('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(ask)), { method: 'GET' });
    if (!res.success || (res.result.status && res.result.status >= 400)) throw new Error('Steam did not answer');
    const body = typeof res.result.body === 'string' ? JSON.parse(res.result.body) : res.result.body;
    const items = body?.response?.store_items || [];
    const type = { app: 0, sub: 1, bundle: 2 };
    return new Map(keys.map((k) => { const [a, id] = k.split('/'); return [k, items.find((i) => i.id === +id && (i.item_type || 0) === type[a])]; }));
  }

  // Past prices from the API of Open-SteamDB, a free public archive, for games, DLC and bundles.
  // One answer holds one day, and only the last few price changes are free to ask for. So this walks back
  // change by change, and keeps what it found on the Deck: next time it only asks for what is new.
  // Returns null when Open-SteamDB has nothing for this item, and lists it here when it does not follow it at all.
  const notFollowed = new Set();
  async function archivePrices(key, country) {
    const [type, id] = key.split('/');
    if (type === 'sub') return null;
    const name = `${region(country)}:${key}`;
    return cached('archive ' + name, 180, async () => {
      notFollowed.delete(key);
      const saved = await call('price_history', { name, points: [] });
      try {
        const found = await newPrices(`https://steam.s-db.org/v1/prices/${type === 'bundle' ? 'bundle/' : ''}${id}?currency=${region(country)}`, saved.length ? saved[saved.length - 1].t : 0,
          (body) => { if (body.includes('not_found')) notFollowed.add(key); });
        const all = found.length ? await call('price_history', { name, points: found }) : saved;
        return all.length ? all : null;
      } catch (e) {
        if (!saved.length) throw e;
        console.error('[Decky Price Tracker]', e);
        return saved;
      }
    });
  }
  // Everything after the newest saved price. Nothing is kept when it stops halfway, so no price is skipped.
  async function newPrices(url, newest, onMissing) {
    const out = new Map();
    const stop = Date.now() + 15000;
    let day = '';
    for (let i = 0; i < 8; i++) {
      if (Date.now() > stop) throw new Error('too slow');
      const data = await ask(url + (day && '&date=' + day), null, day ? () => {} : onMissing);
      if (!data?.price) break; // not followed, or older than the free limit
      const t = Date.parse(data.price.at);
      for (const e of [...(data.changes || []), data.price]) {
        const at = Date.parse(e.at);
        if (at > newest && e.price_status === 'available' && e.current > 0) out.set(at, { t: at, price: e.current / 100, regular: (e.regular || e.current) / 100, cut: e.discount || 0 });
      }
      const before = new Date(Math.floor(t / DAY) * DAY - DAY).toISOString().slice(0, 10);
      if (!(t > newest) || before === day) break;
      day = before;
    }
    return [...out.values()];
  }

  async function ask(url, body, onMissing) {
    const slow = new Promise((_, no) => setTimeout(() => no(new Error('too slow')), 10000));
    const options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { method: 'GET' };
    const res = await Promise.race([api.fetchNoCors(url, options), slow]);
    const status = res.success ? res.result.status || 200 : 0;
    if (status === 401 || status === 403) throw new Error('refused');
    if (status === 404 && onMissing) { onMissing(JSON.stringify(res.result.body)); return null; }
    if (status !== 200) throw new Error('no answer');
    return typeof res.result.body === 'string' ? JSON.parse(res.result.body) : res.result.body;
  }
  const record = (key, country, now) => call('record_price', {
    app_id: key.replace(/^app\//, ''), country, point: { t: Date.now(), currency: region(country), price: now.price, regular: now.regular, cut: now.cut, end: now.end, kind: now.kind }
  });

  // Steam's sale dates, once a day from its public page for developers. No answer: the dates we already have stay.
  const SALES_PAGE = 'https://partner.steamgames.com/doc/marketing/discounts/seasonalsales?l=english';
  const loadSales = () => cached('sales', 1440, async () => {
    try {
      addSales(await call('sale_dates', { found: [] }));
      const res = await Promise.race([api.fetchNoCors(SALES_PAGE, { method: 'GET' }), new Promise((done) => setTimeout(done, 10000, {}))]);
      const found = res.success && (res.result.status || 200) === 200 ? readSales(res.result.body) : [];
      if (found.length) addSales(await call('sale_dates', { found }));
    } catch (e) { console.error('[Decky Price Tracker]', e); }
    return true;
  });

  // "early" gets a box as soon as Steam's price is here: with the past prices saved on the Deck, or without
  // any on a first visit. So the price of today never waits for the past ones.
  async function buildReport(key, s, early) {
    const sales = loadSales();
    let done = false;
    const past = archivePrices(key, s.country).catch((e) => { console.error('[Decky Price Tracker]', e); return undefined; }).finally(() => { done = true; });
    const saved = key.startsWith('sub/') ? [] : call('price_history', { name: `${region(s.country)}:${key}`, points: [] }).catch(() => []);
    const item = (await steamItems([key], s.country)).get(key);
    const best = item?.best_purchase_option;
    let seen = [];
    if (best && +best.final_price_in_cents > 0) {
      try { seen = (await record(key, s.country, readOption(best))).filter((p) => p.currency === region(s.country)); }
      catch (e) { console.error('[Decky Price Tracker]', e); }
    }
    const old = await saved;
    const now = Date.now(); // the same for both boxes, so they only differ when the prices do
    if (early && !done) {
      const known = old.length && !(best && !sameMoney(s.country, best.formatted_final_price)) ? old : null;
      const first = makeReport(key, item, known, seen, s, now);
      early(first.message || known ? first : { ...first, badge: { text: 'Loading past prices...', color: '#4d5b70' }, top: '', note: '' });
    }
    let archive = await past;
    await Promise.race([sales, new Promise((next) => setTimeout(next, 300))]);
    if (archive && best && !sameMoney(s.country, best.formatted_final_price)) archive = null;
    const report = makeReport(key, item, archive || null, seen, s, now, notFollowed.has(key));
    if (archive === undefined && report.note && !report.message) report.top = 'Past prices did not load';
    if (archive === undefined && report.note && !report.message) report.note = 'Past prices from Open-SteamDB could not be loaded now. Only the prices this plugin saved are shown.';
    return report;
  }

  // ---------- Connection to the store page ----------
  let statusText = 'Starting...';
  const statusListeners = new Set();
  const setState = (text) => { if (text !== statusText) { statusText = text; statusListeners.forEach((f) => f(text)); } };

  // About twice a second while the store is open, else every 2 seconds: find open store pages and make sure the box is on them.
  // The Python part talks to the page, because newer browsers block that connection from here.
  // Steam does not always open its keyboard on other websites, so this asks the store's own browser to do it.
  function steamKeyboard(url, show) {
    try {
      const main = DFL.Router?.WindowStore?.GamepadUIMainWindowInstance; // only in Gaming Mode
      const view = main?.GetStoreBrowser?.() || main?.m_StoreBrowser;
      if (!view?.m_refKeyboard || !String(view.m_URL || url).startsWith('https://steam.s-db.org/request')) return;
      if (show) view.m_refKeyboard.ShowVirtualKeyboard(); else view.m_refKeyboard.HideVirtualKeyboard(0);
    } catch (e) { console.error('[Decky Price Tracker]', e); }
  }

  // Steam's own "web browser" controls: the right trackpad moves the mouse without holding the Steam button.
  // Only while the Open-SteamDB page is in front, so menus and the rest of Steam keep their normal controls.
  let padOn = false;
  const menuOpen = () => {
    const menus = DFL.Router?.WindowStore?.GamepadUIMainWindowInstance?.MenuStore;
    return !!(menus?.GetOpenSideMenu?.() ?? menus?.m_eOpenSideMenu);
  };
  function trackpad(on) {
    try {
      const main = DFL.Router?.WindowStore?.GamepadUIMainWindowInstance; // only in Gaming Mode
      if (!on && !padOn) return;
      if (on && (!main || (main.VirtualKeyboardManager || main.m_VirtualKeyboardManager)?.IsShowingVirtualKeyboard?.Value)) return; // the keyboard has its own controls
      window.SteamClient?.Input?.SetWebBrowserActionset?.(on);
      padOn = on;
    } catch (e) { console.error('[Decky Price Tracker]', e); }
  }

  function watchStore() {
    const tabs = new Map(); // tab id -> { key, busy, retry }
    let running = true, timer = null, open = false;
    const evaluate = (id, code) => call('page_eval', { tab_id: id, code });
    const draw = (id, report) => evaluate(id, `(${drawBox})(${JSON.stringify(report)},${JSON.stringify(CSS)},${placeBox},${settled})`);

    const load = async (id, tab) => {
      const alive = () => running && tabs.get(id) === tab;
      tab.busy = true;
      setState('Loading prices...');
      try {
        const s = { ...settings };
        if (s.country === 'auto') {
          s.country = await evaluate(id, "(()=>{try{return JSON.parse(document.getElementById('application_config').dataset.config).COUNTRY}catch(e){return null}})()");
          if (!/^[A-Z]{2}$/.test(s.country || '')) { setState('Could not read your country. Pick it below.'); tab.retry = Date.now() + 10000; return; }
        }
        let report;
        // The first box waits for the page, but never holds up the finished one.
        let finished = false, shown = '', first = Promise.resolve();
        const early = (r) => {
          first = evaluate(id, `(${settled})()`).then(async () => {
            if (finished || !alive()) return;
            if (await draw(id, { ...r, quick: true }) === 'shown') shown = JSON.stringify(r);
          }).catch(() => {});
        };
        try { report = await buildReport(tab.key, s, early); }
        catch (e) {
          console.error('[Decky Price Tracker]', e);
          report = { key: tab.key, position: s.position, message: 'Could not load prices. Trying again soon.' };
          tab.retry = Date.now() + 30000;
        }
        finished = true;
        await first;
        if (!alive()) return;
        // Nothing new since the first box: leave it, so the controller stays where it is.
        const v = shown === JSON.stringify(report) ? 'shown' : await draw(id, report);
        if (!alive() || report.message) { if (alive()) setState(report.message); return; }
        if (v === 'shown') {
          setState('Working. Box shown.');
        }
        else if (v === 'noplace') { setState('Prices loaded, but no place for the box on this page.'); tab.retry = Date.now() + 30000; }
      } catch (e) {
        if (alive()) { setState('Could not add the box: ' + String(e.message || e).slice(0, 120)); tab.retry = Date.now() + 10000; }
      } finally { tab.busy = false; }
    };
    const tick = async () => {
      try {
        if (!settings.enabled) { trackpad(false); setState('Turned off.'); }
        else {
          const all = JSON.parse(await call('get_tabs'));
          let front = false;
          for (const t of all) {
            if (t.url?.startsWith('https://steam.s-db.org/')) front = await evaluate(t.id, "document.visibilityState==='visible'").catch(() => false) === true || front;
          }
          if (running) trackpad(front && !menuOpen());
          for (const t of all) {
            if (!t.url?.startsWith('https://steam.s-db.org/request?id=')) continue;
            const v = String(await evaluate(t.id, `(${fillRequest})(${JSON.stringify(settings.email)})`).catch(() => ''));
            if (v === 'type') steamKeyboard(t.url, true);
            else if (v === 'sent') steamKeyboard(t.url, false);
            const mail = v.startsWith('mail:') ? v.slice(5) : '';
            if (isEmail(mail) && mail !== settings.email) await save({ email: mail });
          }
          const list = all.filter((t) => t.url?.startsWith('https://store.steampowered.com/'));
          for (const id of [...tabs.keys()]) if (!list.some((t) => t.id === id)) tabs.delete(id);
          open = list.length > 0 || all.some((t) => t.url?.startsWith('https://steam.s-db.org/'));
          if (!open) setState('Waiting for the Steam store to open.');
          for (const t of list) {
            const m = /^\/(app|sub|bundle)\/(\d+)/.exec(new URL(t.url).pathname);
            let tab = tabs.get(t.id);
            if (!m) {
              if (tab) { tabs.delete(t.id); evaluate(t.id, REMOVE).catch(() => {}); }
              setState('Store found. Open a game, DLC or package page.');
              continue;
            }
            const key = m[1] + '/' + m[2];
            if (!tab || tab.key !== key) {
              tab = { key };
              tabs.set(t.id, tab);
              load(t.id, tab);
            } else if (!tab.busy) {
              if (tab.retry) { if (Date.now() > tab.retry) { tab.retry = 0; load(t.id, tab); } continue; }
              // Keeps the box in place when the page reloads or HowLongToBeat appears later.
              const v = await evaluate(t.id, `(${placeBox})(${JSON.stringify(key)},${JSON.stringify(settings.position)})`);
              if (v === 'missing' && running && tabs.get(t.id) === tab) load(t.id, tab);
            }
          }
        }
      } catch (e) {
        trackpad(false);
        setState('Cannot reach the store page: ' + String(e.message || e).slice(0, 120));
      }
      if (running) timer = setTimeout(tick, open ? 600 : 2000);
    };
    const REMOVE = "document.getElementById('pricecheck-box')?.remove()";
    const removeBoxes = () => {
      for (const id of tabs.keys()) evaluate(id, REMOVE).catch(() => {});
      tabs.clear();
    };
    tick();
    return {
      refresh: removeBoxes, // the next look draws them again with the new settings
      stop: () => { running = false; clearTimeout(timer); trackpad(false); removeBoxes(); }
    };
  }

  // ---------- Settings panel ----------
  let watcher = null;
  const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
  async function save(change) {
    settings = { ...settings, ...change };
    listeners.forEach((f) => f(settings));
    try { await call('save_settings', { values: settings }); } catch (e) { console.error('[Decky Price Tracker]', e); }
    watcher?.refresh();
  }

  // The text is saved only when you press the button. Decky's own field opens the Steam keyboard.
  function KeyField({ name, label, description, value, check }) {
    const [text, setText] = React.useState(value);
    React.useEffect(() => setText(value), [value]);
    const clean = (text || '').trim();
    const wrong = !!clean && !!check && !check(clean);
    return h(React.Fragment, null,
      h(DFL.TextField, { label, description, value: text, onChange: (e) => setText(e.target.value) }),
      (clean || value) && h(DFL.ButtonItem, { layout: 'below', disabled: clean === value || wrong, onClick: () => save({ [name]: clean }) }, wrong ? 'Not complete yet' : clean !== value ? (clean ? 'Save' : 'Remove') : 'Saved'));
  }

  // Icons from Font Awesome Free (CC BY 4.0), the set most Decky plugins use: [width, shape].
  const ICONS = {
    back: [448, 'M257.5 445.1l-22.2 22.2c-9.4 9.4-24.6 9.4-33.9 0L7 273c-9.4-9.4-9.4-24.6 0-33.9L201.4 44.7c9.4-9.4 24.6-9.4 33.9 0l22.2 22.2c9.5 9.5 9.3 25-.4 34.3L136.6 216H424c13.3 0 24 10.7 24 24v32c0 13.3-10.7 24-24 24H136.6l120.5 114.8c9.8 9.3 10 24.8.4 34.3z'],
    info: [512, 'M256 8C119.043 8 8 119.083 8 256c0 136.997 111.043 248 248 248s248-111.003 248-248C504 119.083 392.957 8 256 8zm0 110c23.196 0 42 18.804 42 42s-18.804 42-42 42-42-18.804-42-42 18.804-42 42-42zm56 254c0 6.627-5.373 12-12 12h-88c-6.627 0-12-5.373-12-12v-24c0-6.627 5.373-12 12-12h12v-64h-12c-6.627 0-12-5.373-12-12v-24c0-6.627 5.373-12 12-12h64c6.627 0 12 5.373 12 12v100h12c6.627 0 12 5.373 12 12v24z'],
    github: [496, 'M165.9 397.4c0 2-2.3 3.6-5.2 3.6-3.3.3-5.6-1.3-5.6-3.6 0-2 2.3-3.6 5.2-3.6 3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9 2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5.3-6.2 2.3zm44.2-1.7c-2.9.7-4.9 2.6-4.6 4.9.3 2 2.9 3.3 5.9 2.6 2.9-.7 4.9-2.6 4.6-4.6-.3-1.9-3-3.2-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2 12.8 2.3 17.3-5.6 17.3-12.1 0-6.2-.3-40.4-.3-61.4 0 0-70 15-84.7-29.8 0 0-11.4-29.1-27.8-36.6 0 0-22.9-15.7 1.6-15.4 0 0 24.9 2 38.6 25.8 21.9 38.6 58.6 27.5 72.9 20.9 2.3-16 8.8-27.1 16-33.7-55.9-6.2-112.3-14.3-112.3-110.5 0-27.5 7.6-41.3 23.6-58.9-2.6-6.5-11.1-33.3 2.6-67.9 20.9-6.5 69 27 69 27 20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27 13.7 34.7 5.2 61.4 2.6 67.9 16 17.7 25.8 31.5 25.8 58.9 0 96.5-58.9 104.2-114.8 110.5 9.2 7.9 17 22.9 17 46.4 0 33.7-.3 75.4-.3 83.6 0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252 496 113.3 383.5 8 244.8 8zM97.2 352.9c-1.3 1-1 3.3.7 5.2 1.6 1.6 3.9 2.3 5.2 1 1.3-1 1-3.3-.7-5.2-1.6-1.6-3.9-2.3-5.2-1zm-10.8-8.1c-.7 1.3.3 2.9 2.3 3.9 1.6 1 3.6.7 4.3-.7.7-1.3-.3-2.9-2.3-3.9-2-.6-3.6-.3-4.3.7zm32.4 35.6c-1.6 1.3-1 4.3 1.3 6.2 2.3 2.3 5.2 2.6 6.5 1 1.3-1.3.7-4.3-1.3-6.2-2.2-2.3-5.2-2.6-6.5-1zm-11.4-14.7c-1.6 1-1.6 3.6 0 5.9 1.6 2.3 4.3 3.3 5.6 2.3 1.6-1.3 1.6-3.9 0-6.2-1.4-2.3-4-3.3-5.6-2z'],
    bug: [512, 'M511.988 288.9c-.478 17.43-15.217 31.1-32.653 31.1H424v16c0 21.864-4.882 42.584-13.6 61.145l60.228 60.228c12.496 12.497 12.496 32.758 0 45.255-12.498 12.497-32.759 12.496-45.256 0l-54.736-54.736C345.886 467.965 314.351 480 280 480V236c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v244c-34.351 0-65.886-12.035-90.636-32.108l-54.736 54.736c-12.498 12.497-32.759 12.496-45.256 0-12.496-12.497-12.496-32.758 0-45.255l60.228-60.228C92.882 378.584 88 357.864 88 336v-16H32.666C15.23 320 .491 306.33.013 288.9-.484 270.816 14.028 256 32 256h56v-58.745l-46.628-46.628c-12.496-12.497-12.496-32.758 0-45.255 12.498-12.497 32.758-12.497 45.256 0L141.255 160h229.489l54.627-54.627c12.498-12.497 32.758-12.497 45.256 0 12.496 12.497 12.496 32.758 0 45.255L424 197.255V256h56c17.972 0 32.484 14.816 31.988 32.9zM257 0c-61.856 0-112 50.144-112 112h224C369 50.144 318.856 0 257 0z'],
    coffee: [640, 'M192 384h192c53 0 96-43 96-96h32c70.6 0 128-57.4 128-128S582.6 32 512 32H120c-13.3 0-24 10.7-24 24v232c0 53 43 96 96 96zM512 96c35.3 0 64 28.7 64 64s-28.7 64-64 64h-32V96h32zm47.7 384H48.3c-47.6 0-61-64-36-64h583.3c25 0 11.8 64-35.9 64z']
  };
  const withIcon = (name, text) => h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 } },
    h('svg', { viewBox: `0 0 ${ICONS[name][0]} 512`, height: 18, width: Math.round(ICONS[name][0] / 512 * 18), fill: 'currentColor', 'aria-hidden': true }, h('path', { d: ICONS[name][1] })), text);

  function Panel() {
    const [s, set] = React.useState(settings);
    const [about, setAbout] = React.useState(false);
    const [state, setStateText] = React.useState(statusText);
    React.useEffect(() => { statusListeners.add(setStateText); setStateText(statusText); return () => { statusListeners.delete(setStateText); }; }, []);
    React.useEffect(() => { listeners.add(set); set(settings); return () => { listeners.delete(set); }; }, []);
    const row = (child, k) => h(DFL.PanelSectionRow, { key: k }, child);
    const toggle = (name, label, description) => row(h(DFL.ToggleField, { label, description, checked: !!s[name], onChange: (v) => save({ [name]: v }) }), name);
    const visit = (url) => {
      DFL.Navigation?.CloseSideMenus?.();
      DFL.Navigation?.NavigateToExternalWeb?.(url);
    };
    const link = (icon, text, url) => row(h(DFL.ButtonItem, { layout: 'below', onClick: () => visit(url) }, withIcon(icon, text)), text);
    const page = (icon, text, open) => row(h(DFL.ButtonItem, { layout: 'below', onClick: () => setAbout(open) }, withIcon(icon, text)), text);
    // "wide" puts the menu under its name, so long choices are not cut off.
    const pick = (name, label, options, description, wide) => row(h(DFL.DropdownItem, {
      label, description, layout: wide ? 'below' : 'inline', selectedOption: s[name], rgOptions: options.map(([data, text]) => ({ data, label: text })), onChange: (x) => save({ [name]: x.data })
    }), name);
    if (about) return h(DFL.PanelSection, null,
      page('back', 'Back', false),
      row(h('div', { style: { fontSize: 15, lineHeight: 1.45, padding: '4px 0 8px' } },
        h('div', null, `Decky Price Tracker v${VERSION}. Shows Steam prices and past sales for your country on store pages.`),
        h('div', null, 'Made by: Fadel2000gazal'),
        h('div', { style: { marginTop: 8, fontSize: 13, opacity: .75 } }, 'Vibe coded: an AI (Claude) wrote all the code. Free and open source, so anyone can use it or make it better.')), 'about'),
      link('github', 'View on GitHub', GITHUB),
      link('bug', 'Report a problem', GITHUB + '/issues'),
      row(h('div', { style: { fontSize: 13, lineHeight: 1.45, padding: '4px 0' } },
        'Past prices come from Open-SteamDB, a free archive by LOVAHE. Please support these websites too:',
        h(DFL.Focusable, { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }, 'flow-children': 'grid' },
          [['Open-SteamDB', 'https://steam.s-db.org/'], ['SteamDB', 'https://steamdb.info/'], ['IsThereAnyDeal', 'https://isthereanydeal.com/'], ['GG.deals', 'https://gg.deals/']]
            .map(([name, url]) => h(DFL.DialogButton, { key: name, style: { minWidth: 0, padding: '8px 4px', fontSize: 13 }, onClick: () => visit(url) }, name)))), 'sites'),
      DONATE && link('coffee', 'Support me on Ko-fi', DONATE));
    return h(React.Fragment, null,
      h(DFL.PanelSection, null,
        row(h('div', { style: { fontSize: 13, lineHeight: 1.45, color: '#e8ca9e' } }, 'Vibe coded: an AI (Claude) wrote all the code. Expect mistakes.'), 'vibe')),
      h(DFL.PanelSection, { title: 'Main' },
        toggle('enabled', 'Show on store pages', 'Status: ' + state),
        pick('country', 'Country', [['auto', 'Automatic'], ...Object.entries(COUNTRIES).sort((a, b) => a[1].localeCompare(b[1]))], 'The country of your Steam account.', true),
        pick('dateFormat', 'Dates', [['DMY', '31/12/2026'], ['MDY', '12/31/2026'], ['YMD', '2026-12-31']], undefined, true)),
      h(DFL.PanelSection, { title: 'Price box' },
        pick('position', 'Position', [['top', 'Top of the page'], ['buy', 'Above the buy button']], 'The top is under the HowLongToBeat box, if you have that plugin.', true),
        toggle('showGraph', 'Graph'),
        (s.showGraph || s.showList) && pick('span', 'Time shown first', [['6M', '6 months'], ['1Y', '1 year'], ['2Y', '2 years'], ['3Y', '3 years'], ['All', 'All prices']]),
        toggle('showList', 'Past sales'),
        s.showList && pick('rows', 'Sales in the list', [[4, '4'], [6, '6'], [10, '10'], [20, '20']]),
        toggle('showEditions', 'Other editions')),
      h(DFL.PanelSection, { title: 'Website buttons' },
        pick('mainLink', 'Main button', [['SteamDB', 'SteamDB'], ['Open-SteamDB', 'Open-SteamDB'], ['IsThereAnyDeal', 'IsThereAnyDeal'], ['GG.deals', 'GG.deals'], ...(ownSite(s.ownUrl) ? [['own', ownSite(s.ownUrl)]] : []), ['off', 'None']], 'The blue one, always first.', true),
        [['showSteamDb', 'SteamDB'], ['linkOpen', 'Open-SteamDB'], ['linkItad', 'IsThereAnyDeal'], ['linkGg', 'GG.deals']]
          .filter(([, name]) => name !== s.mainLink).map(([on, name]) => toggle(on, name)),
        row(h(KeyField, { name: 'ownUrl', label: 'Your own website', description: 'Put {id} where the game number goes, like https://example.com/app/{id}', value: s.ownUrl, check: ownSite }), 'ownUrl')),
      s.email && h(DFL.PanelSection, { title: 'Ask for a missing game' },
        row(h(KeyField, { name: 'email', label: 'Your email', description: 'Filled into the Open-SteamDB form when you ask for a game, so you only press Enter. It stays on your Deck. Empty the box and press Remove to forget it.', value: s.email, check: isEmail }), 'email')),
      h(DFL.PanelSection, { title: 'Price source' },
        row(h('div', { style: { fontSize: 13, lineHeight: 1.45, color: '#c7d5e0' } },
          h('div', null, h('b', null, 'Today: '), 'Steam'),
          h('div', null, h('b', null, 'Past: '), 'Open-SteamDB, older prices may be missing')), 'source')),
      h(DFL.PanelSection, null, page('info', 'About', true)));
  }

  return (serverApi) => {
    api = serverApi;
    let gone = false;
    call('get_settings')
      .then((saved) => { settings = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, saved[k] ?? DEFAULTS[k]])); if (!['top', 'buy'].includes(settings.position)) settings.position = 'top'; if (settings.mainLink === 'PCGamingWiki') settings.mainLink = DEFAULTS.mainLink; if (!saved.mainLink && saved.showSteamDb === false) settings.mainLink = 'off'; listeners.forEach((f) => f(settings)); })
      .catch((e) => console.error('[Decky Price Tracker]', e))
      .finally(() => { if (!gone) watcher = watchStore(); });
    return {
      title: h('div', { className: DFL.staticClasses?.Title }, 'Decky Price Tracker'),
      content: h(Panel),
      icon: h('svg', { viewBox: '0 0 24 24', width: '1em', height: '1em', fill: 'none', stroke: 'currentColor', strokeWidth: 2.5 }, h('path', { d: 'M3 5v16h18M7 9h4v5h4v4h5' })),
      onDismount() { gone = true; watcher?.stop(); watcher = null; }
    };
  };
