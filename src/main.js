  // ---------- Where prices come from ----------
  const VERSION = '0.4.5'; // the same as in package.json; build.sh checks it
  const GITHUB = 'https://github.com/Fadel2000gazal/decky-price-tracker';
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

  // Other websites, only when turned on. Each one fails alone, without touching the Steam prices.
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
  const cash = (amount, currency) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);

  const SITES = [
    { on: 'siteShark', name: 'CheapShark', apps: true, load: async (key, s, date) => {
      const [found] = await ask(`https://www.cheapshark.com/api/1.0/games?steamAppID=${key.slice(4)}`);
      if (!found) return null;
      const [game, stores] = await Promise.all([
        ask(`https://www.cheapshark.com/api/1.0/games?id=${found.gameID}`),
        cached('shark-stores', 1440, () => ask('https://www.cheapshark.com/api/1.0/stores'))
      ]);
      const deal = [...(game.deals || [])].sort((a, b) => a.price - b.price)[0];
      if (!deal) return null;
      const store = stores.find((x) => x.storeID === deal.storeID)?.storeName;
      const low = game.cheapestPriceEver;
      return { now: cash(+deal.price, 'USD') + (store ? ` at ${store}` : ''), low: low?.price ? `Lowest ${cash(+low.price, 'USD')}, ${date(low.date * 1000)}` : '',
        url: `https://www.cheapshark.com/redirect?dealID=${deal.dealID}` };
    } },
    { on: 'siteGg', name: 'GG.deals', key: 'ggKey', load: async (key, s) => {
      const [type, id] = key.split('/');
      const area = ['AU', 'BE', 'BR', 'CA', 'CH', 'DE', 'DK', 'ES', 'FI', 'FR', 'GB', 'IE', 'IT', 'NL', 'NO', 'PL', 'SE', 'US'].includes(s.country) ? s.country.toLowerCase() : region(s.country) === 'EUR' ? 'eu' : 'us';
      const res = await ask(`https://api.gg.deals/v1/prices/by-steam-${type}-id/?ids=${id}&key=${encodeURIComponent(s.ggKey)}&region=${area}`);
      const p = res.data?.[id]?.prices;
      if (!p?.currentRetail) return null;
      return { now: cash(+p.currentRetail, p.currency), low: p.historicalRetail ? `Lowest ${cash(+p.historicalRetail, p.currency)}` : '', url: res.data[id].url };
    } },
    { on: 'siteItad', name: 'IsThereAnyDeal', key: 'itadKey', load: async (key, s, date) => {
      const k = encodeURIComponent(s.itadKey);
      const ids = await ask(`https://api.isthereanydeal.com/lookup/id/shop/61/v1?key=${k}`, [key]);
      if (!ids[key]) return null;
      const res = await ask(`https://api.isthereanydeal.com/games/overview/v2?key=${k}&country=${s.country}`, [ids[key]]);
      const p = res.prices?.[0], show = (x) => cash(x.price.amount, x.price.currency);
      if (!p?.current) return null;
      return { now: `${show(p.current)} at ${p.current.shop.name}`, low: p.lowest ? `Lowest ${show(p.lowest)}, ${date(Date.parse(p.lowest.timestamp))}` : '',
        url: `https://isthereanydeal.com/steam/${key}/` };
    } }
  ];

  // ProtonDB: how well a Windows game runs on Linux, from player reports.
  const TIERS = { platinum: ['#b4c7dc', '#111'], gold: ['#cfb53b', '#111'], silver: ['#a6a6a6', '#111'], bronze: ['#cd7f32', '#111'], borked: ['#d93025', '#fff'] };
  const protonRating = (key) => cached('proton ' + key, 720, async () => {
    const res = await api.fetchNoCors(`https://www.protondb.com/api/v1/reports/summaries/${key.slice(4)}.json`, { method: 'GET' });
    if (!res.success) throw new Error('ProtonDB did not answer');
    if (res.result.status === 404) return ['No rating yet'];
    const data = typeof res.result.body === 'string' ? JSON.parse(res.result.body) : res.result.body;
    const tier = String(data?.tier || '');
    return TIERS[tier] ? [tier[0].toUpperCase() + tier.slice(1), ...TIERS[tier]] : ['No rating yet'];
  });
  const protonCode = (key, rating) => `(${fillProton})(${[key, ...rating].map((x) => JSON.stringify(x)).join(',')})`;

  async function otherSites(key, s) {
    const date = dateWriter(s.dateFormat);
    return Promise.all(SITES.filter((x) => s[x.on]).map(async (x) => {
      if (x.key && !s[x.key]) return { name: x.name, now: 'Add your key in the plugin settings.' };
      if (x.apps && !key.startsWith('app/')) return { name: x.name, now: 'Does not cover packages.' };
      try {
        const row = await cached(`${x.on} ${key} ${s.country} ${s.dateFormat} ${s[x.key] || ''}`, 60, () => x.load(key, s, date));
        return { name: x.name, ...(row || { now: 'Not found there.' }) };
      } catch (e) {
        return { name: x.name, now: String(e.message) === 'refused' ? (x.key ? 'The key was not accepted.' : 'The website refused the request.') : 'Could not load now.' };
      }
    }));
  }

  const record = (key, country, now) => call('record_price', {
    app_id: key.replace(/^app\//, ''), country, point: { t: Date.now(), currency: region(country), price: now.price, regular: now.regular, cut: now.cut, end: now.end, kind: now.kind }
  });

  // "early" gets a box without past prices when those are slow, so the price of today never waits for them.
  async function buildReport(key, s, early) {
    const slow = new Promise((done) => setTimeout(done, 2500, true));
    const past = archivePrices(key, s.country).catch((e) => { console.error('[Decky Price Tracker]', e); return undefined; });
    const item = (await steamItems([key], s.country)).get(key);
    const best = item?.best_purchase_option;
    let seen = [];
    if (best && +best.final_price_in_cents > 0) {
      try { seen = (await record(key, s.country, readOption(best))).filter((p) => p.currency === region(s.country)); }
      catch (e) { console.error('[Decky Price Tracker]', e); }
    }
    if (early && await Promise.race([past.then(() => false), slow])) {
      const first = makeReport(key, item, null, seen, s, Date.now());
      if (!first.message) await early({ ...first, badge: { text: 'Loading past prices...', color: '#4d5b70' }, note: '' });
    }
    let archive = await past;
    if (archive && best && !sameMoney(s.country, best.formatted_final_price)) archive = null;
    const report = makeReport(key, item, archive || null, seen, s, Date.now(), notFollowed.has(key));
    if (archive === undefined && report.note) report.note = 'Past prices from Open-SteamDB could not be loaded now. Only the prices this plugin saved are shown.';
    return report;
  }

  // Optional: once a day, save the prices of the pages you opened before. One small request for up to 50 of them.
  async function dailyCheck() {
    if (!settings.daily || !settings.enabled) return;
    const due = await call('daily_keys');
    const groups = {};
    due.forEach((k) => { const [country, id] = [k.slice(0, 2), k.slice(3)]; (groups[country] = groups[country] || []).push(id.includes('/') ? id : 'app/' + id); });
    for (const [country, keys] of Object.entries(groups)) {
      for (let i = 0; i < keys.length; i += 50) {
        const items = await steamItems(keys.slice(i, i + 50), country);
        for (const [key, item] of items) if (+item?.best_purchase_option?.final_price_in_cents > 0) await record(key, country, readOption(item.best_purchase_option));
      }
    }
  }

  // ---------- Connection to the store page ----------
  let statusText = 'Starting...';
  const statusListeners = new Set();
  const setState = (text) => { if (text !== statusText) { statusText = text; statusListeners.forEach((f) => f(text)); } };

  // Every second while the store is open, else every 2 seconds: find open store pages and make sure the box is on them.
  // The Python part talks to the page, because newer browsers block that connection from here.
  function watchStore() {
    const tabs = new Map(); // tab id -> { key, busy, retry }
    let running = true, timer = null, open = false;
    const evaluate = (id, code) => call('page_eval', { tab_id: id, code });
    const draw = (id, report) => evaluate(id, `(${drawBox})(${JSON.stringify(report)},${JSON.stringify(CSS)},${placeBox})`);

    const inGamingMode = async (id) => !!DFL.Router?.WindowStore?.GamepadUIMainWindowInstance ||
      !!(await evaluate(id, '/Steam Gamepad/i.test(navigator.userAgent)'));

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
        // Gaming Mode already has the ProtonDB Badges plugin, so the normal store is the default place.
        if (s.proton === 'desktop' && await inGamingMode(id)) s.proton = 'off';
        if (s.proton !== 'off' && tab.key.startsWith('app/')) {
          protonRating(tab.key).then((p) => { if (alive()) tab.proton = protonCode(tab.key, p); }).catch((e) => console.error('[Decky Price Tracker]', e));
        }
        let report;
        try { report = await buildReport(tab.key, s, async (first) => { if (alive()) await draw(id, first); }); }
        catch (e) {
          console.error('[Decky Price Tracker]', e);
          report = { key: tab.key, position: s.position, message: 'Could not load prices. Trying again soon.' };
          tab.retry = Date.now() + 30000;
        }
        if (!alive()) return;
        const v = await draw(id, report);
        if (alive() && tab.proton) await evaluate(id, tab.proton);
        if (!alive() || report.message) { if (alive()) setState(report.message); return; }
        if (v === 'shown') {
          setState('Working. Box shown.');
          if (report.sites) {
            const rows = await otherSites(tab.key, s);
            if (alive()) await evaluate(id, `(${fillSites})(${JSON.stringify(tab.key)},${JSON.stringify(rows)})`);
          }
        }
        else if (v === 'noplace') { setState('Prices loaded, but no place for the box on this page.'); tab.retry = Date.now() + 30000; }
      } catch (e) {
        if (alive()) { setState('Could not add the box: ' + String(e.message || e).slice(0, 120)); tab.retry = Date.now() + 10000; }
      } finally { tab.busy = false; }
    };
    const tick = async () => {
      try {
        if (!settings.enabled) setState('Turned off.');
        else {
          const all = JSON.parse(await call('get_tabs'));
          for (const t of all) {
            if (!t.url?.startsWith('https://steam.s-db.org/request?id=')) continue;
            const v = String(await evaluate(t.id, `(${fillRequest})(${JSON.stringify(settings.email)})`).catch(() => ''));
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
              if (tab.proton) await evaluate(t.id, tab.proton);
              if (v === 'missing' && running && tabs.get(t.id) === tab) load(t.id, tab);
            }
          }
        }
      } catch (e) {
        setState('Cannot reach the store page: ' + String(e.message || e).slice(0, 120));
      }
      if (running) timer = setTimeout(tick, open ? 1000 : 2000);
    };
    const REMOVE = "document.getElementById('pricecheck-box')?.remove();document.getElementById('pricecheck-proton')?.remove()";
    const removeBoxes = () => {
      for (const id of tabs.keys()) evaluate(id, REMOVE).catch(() => {});
      tabs.clear();
    };
    tick();
    const daily = () => dailyCheck().catch((e) => console.error('[Decky Price Tracker]', e));
    const first = setTimeout(daily, 60000), hourly = setInterval(daily, 3600000);
    return {
      refresh: removeBoxes, // the next look draws them again with the new settings
      stop: () => { running = false; clearTimeout(timer); clearTimeout(first); clearInterval(hourly); removeBoxes(); }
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
  function KeyField({ name, label, description, value, open, check }) {
    const [text, setText] = React.useState(value);
    React.useEffect(() => setText(value), [value]);
    const clean = (text || '').trim();
    const wrong = !!clean && !!check && !check(clean);
    return h(React.Fragment, null,
      h(DFL.TextField, { label, description, bIsPassword: !open, value: text, onChange: (e) => setText(e.target.value) }),
      h(DFL.ButtonItem, { layout: 'below', disabled: clean === value || wrong, onClick: () => save({ [name]: clean }) }, wrong ? 'Not complete yet' : clean !== value ? (clean ? 'Save' : 'Remove') : value ? 'Saved' : 'Type it first'));
  }

  function Panel() {
    const [s, set] = React.useState(settings);
    const [state, setStateText] = React.useState(statusText);
    React.useEffect(() => { statusListeners.add(setStateText); setStateText(statusText); return () => { statusListeners.delete(setStateText); }; }, []);
    React.useEffect(() => { listeners.add(set); set(settings); return () => { listeners.delete(set); }; }, []);
    const row = (child, k) => h(DFL.PanelSectionRow, { key: k }, child);
    const toggle = (name, label, description) => row(h(DFL.ToggleField, { label, description, checked: !!s[name], onChange: (v) => save({ [name]: v }) }), name);
    const link = (text, url) => row(h(DFL.ButtonItem, { layout: 'below', onClick: () => {
      DFL.Navigation?.CloseSideMenus?.();
      DFL.Navigation?.NavigateToExternalWeb?.(url);
    } }, text), text);
    const pick = (name, label, options, description) => row(h(DFL.DropdownItem, {
      label, description, selectedOption: s[name], rgOptions: options.map(([data, text]) => ({ data, label: text })), onChange: (x) => save({ [name]: x.data })
    }), name);
    return h(React.Fragment, null,
      h(DFL.PanelSection, { title: 'Main' },
        toggle('enabled', 'Show on store pages', 'Status: ' + state),
        pick('country', 'Country', [['auto', 'Automatic'], ...Object.entries(COUNTRIES).sort((a, b) => a[1].localeCompare(b[1]))], 'The country of your Steam account.'),
        pick('dateFormat', 'Dates', [['DMY', '31/12/2026'], ['MDY', '12/31/2026'], ['YMD', '2026-12-31']])),
      h(DFL.PanelSection, { title: 'Box' },
        pick('position', 'Position', [['top', 'Under HowLongToBeat'], ['buy', 'Above the buy button']]),
        toggle('showGraph', 'Graph'),
        toggle('showList', 'Past sales'),
        s.showList && pick('rows', 'Sales in the list', [[4, '4'], [6, '6'], [10, '10'], [20, '20']]),
        (s.showGraph || s.showList) && pick('span', 'Open with', [['6M', '6 months'], ['1Y', '1 year'], ['2Y', '2 years'], ['3Y', '3 years'], ['All', 'All prices']]),
        toggle('showEditions', 'Other versions')),
      h(DFL.PanelSection, { title: 'Where prices come from' },
        row(h('div', { style: { fontSize: 13, lineHeight: 1.45, color: '#c7d5e0' } },
          h('div', null, h('b', null, 'Past prices: '), 'Open-SteamDB, a free public archive.'),
          h('div', null, h('b', null, 'Price now: '), 'Steam.'),
          h('div', { style: { marginTop: 4, opacity: .75 } }, 'Open-SteamDB is not made by Valve, Steam or SteamDB.')), 'source'),
        link('Open-SteamDB website', 'https://steam.s-db.org/')),
      h(DFL.PanelSection, { title: 'Website buttons' },
        pick('mainLink', 'Main button', [['SteamDB', 'SteamDB'], ['Open-SteamDB', 'Open-SteamDB'], ['IsThereAnyDeal', 'IsThereAnyDeal'], ['GG.deals', 'GG.deals'], ['PCGamingWiki', 'PCGamingWiki'], ...(ownSite(s.ownUrl) ? [['own', ownSite(s.ownUrl)]] : []), ['off', 'None']], 'The blue one, always first.'),
        [['showSteamDb', 'SteamDB'], ['linkOpen', 'Open-SteamDB'], ['linkItad', 'IsThereAnyDeal'], ['linkGg', 'GG.deals'], ['linkWiki', 'PCGamingWiki']]
          .filter(([, name]) => name !== s.mainLink).map(([on, name]) => toggle(on, name)),
        row(h(KeyField, { name: 'ownUrl', label: 'Your own website', description: 'Put {id} where the game number goes, like https://example.com/app/{id}', value: s.ownUrl, open: true, check: ownSite }), 'ownUrl')),
      h(DFL.PanelSection, { title: 'Ask for a missing game' },
        row(h(KeyField, { name: 'email', label: 'Your email', description: 'Filled into the Open-SteamDB form when you ask for a game, so you only press Send. It is remembered on your Deck after your first request. Clear it here if you want.', value: s.email, open: true, check: isEmail }), 'email')),
      h(DFL.PanelSection, { title: 'ProtonDB rating' },
        pick('proton', 'Show it', [['desktop', 'In the normal store'], ['all', 'Gaming Mode too'], ['off', 'Off']], 'Under Steam Deck Compatibility. The normal store is the one in Desktop Mode.')),
      h(DFL.PanelSection, { title: 'Prices from other websites' },
        toggle('siteShark', 'CheapShark', 'Other stores, in US dollars. No key needed.'),
        toggle('siteGg', 'GG.deals', 'Official stores. Needs a free key.'),
        s.siteGg && row(h(KeyField, { name: 'ggKey', label: 'GG.deals key', description: 'Make one at gg.deals/settings', value: s.ggKey }), 'ggKey'),
        toggle('siteItad', 'IsThereAnyDeal', 'Many stores. Needs a key.'),
        s.siteItad && row(h(KeyField, { name: 'itadKey', label: 'IsThereAnyDeal key', description: 'New keys may be paused.', value: s.itadKey }), 'itadKey')),
      h(DFL.PanelSection, { title: 'Saving prices' },
        toggle('daily', 'Check opened pages daily', 'Saves the price of DLC and packages you opened before, once a day. Very light.')),
      h(DFL.PanelSection, { title: 'About' },
        row(h('div', { style: { background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.12)', borderRadius: 6, padding: '12px 14px', fontSize: 13, lineHeight: 1.45, color: '#c7d5e0' } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 } },
            h('b', { style: { fontSize: 16, color: '#fff' } }, 'Decky Price Tracker'), h('span', { style: { opacity: .75 } }, 'Version ' + VERSION)),
          h('div', null, 'By Fadel2000gazal. Free and open source.'),
          h('div', { style: { marginTop: 6, color: '#e8ca9e' } }, 'Vibe coded: an AI (Claude) wrote all the code, because I am a complete beginner. Expect mistakes. Anyone can use it or make it better.')), 'about'),
        link('GitHub page', GITHUB),
        link('Report a problem', GITHUB + '/issues'),
        link('What is new', GITHUB + '/releases')));
  }

  return (serverApi) => {
    api = serverApi;
    let gone = false;
    call('get_settings')
      .then((saved) => { settings = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, saved[k] ?? DEFAULTS[k]])); if (!['top', 'buy'].includes(settings.position)) settings.position = 'top'; if (!saved.mainLink && saved.showSteamDb === false) settings.mainLink = 'off'; listeners.forEach((f) => f(settings)); })
      .catch((e) => console.error('[Decky Price Tracker]', e))
      .finally(() => { if (!gone) watcher = watchStore(); });
    return {
      title: h('div', { className: DFL.staticClasses?.Title }, 'Decky Price Tracker'),
      content: h(Panel),
      icon: h('svg', { viewBox: '0 0 24 24', width: '1em', height: '1em', fill: 'none', stroke: 'currentColor', strokeWidth: 2.5 }, h('path', { d: 'M3 5v16h18M7 9h4v5h4v4h5' })),
      onDismount() { gone = true; watcher?.stop(); watcher = null; }
    };
  };
