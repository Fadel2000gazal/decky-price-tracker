(function (DFL, React) {
  'use strict';
  const h = React.createElement;
  // ---------- Options ----------
  const COUNTRIES = {
    AL: 'Albania', DZ: 'Algeria', AR: 'Argentina', AM: 'Armenia', AU: 'Australia', AT: 'Austria', AZ: 'Azerbaijan', BH: 'Bahrain',
    BD: 'Bangladesh', BY: 'Belarus', BE: 'Belgium', BZ: 'Belize', BT: 'Bhutan', BO: 'Bolivia', BA: 'Bosnia and Herzegovina',
    BR: 'Brazil', BG: 'Bulgaria', CA: 'Canada', CL: 'Chile', CN: 'China', CO: 'Colombia', CR: 'Costa Rica', HR: 'Croatia', CY: 'Cyprus',
    CZ: 'Czechia', DK: 'Denmark', DO: 'Dominican Republic', EC: 'Ecuador', EG: 'Egypt', SV: 'El Salvador', EE: 'Estonia', FI: 'Finland',
    FR: 'France', GE: 'Georgia', DE: 'Germany', GR: 'Greece', GT: 'Guatemala', GY: 'Guyana', HN: 'Honduras', HK: 'Hong Kong',
    HU: 'Hungary', IS: 'Iceland', IN: 'India', ID: 'Indonesia', IQ: 'Iraq', IE: 'Ireland', IL: 'Israel', IT: 'Italy', JP: 'Japan',
    JO: 'Jordan', KZ: 'Kazakhstan', KE: 'Kenya', KW: 'Kuwait', KG: 'Kyrgyzstan', LV: 'Latvia', LB: 'Lebanon', LY: 'Libya',
    LT: 'Lithuania', LU: 'Luxembourg', MY: 'Malaysia', MT: 'Malta', MX: 'Mexico', MD: 'Moldova', ME: 'Montenegro', MA: 'Morocco',
    NP: 'Nepal', NL: 'Netherlands', NZ: 'New Zealand', NI: 'Nicaragua', NG: 'Nigeria', MK: 'North Macedonia', NO: 'Norway', OM: 'Oman',
    PK: 'Pakistan', PS: 'Palestine', PA: 'Panama', PY: 'Paraguay', PE: 'Peru', PH: 'Philippines', PL: 'Poland', PT: 'Portugal',
    QA: 'Qatar', RO: 'Romania', RU: 'Russia', SA: 'Saudi Arabia', RS: 'Serbia', SG: 'Singapore', SK: 'Slovakia', SI: 'Slovenia',
    ZA: 'South Africa', KR: 'South Korea', ES: 'Spain', LK: 'Sri Lanka', SD: 'Sudan', SR: 'Suriname', SE: 'Sweden', CH: 'Switzerland',
    TW: 'Taiwan', TJ: 'Tajikistan', TH: 'Thailand', TN: 'Tunisia', TR: 'Turkey', TM: 'Turkmenistan', UA: 'Ukraine',
    AE: 'United Arab Emirates', GB: 'United Kingdom', US: 'United States', UY: 'Uruguay', UZ: 'Uzbekistan', VE: 'Venezuela',
    VN: 'Vietnam', YE: 'Yemen'
  };
  // Steam's price region for each country, from Valve's own list: partner.steamgames.com/doc/store/pricing/currencies
  const REGIONS = {
    SA: 'SAR', AE: 'AED', KW: 'KWD', QA: 'QAR', AU: 'AUD', BR: 'BRL', CA: 'CAD', CL: 'CLP', CN: 'CNY', CO: 'COP', CR: 'CRC', HK: 'HKD', IN: 'INR',
    ID: 'IDR', IL: 'ILS', JP: 'JPY', KZ: 'KZT', MY: 'MYR', MX: 'MXN', NZ: 'NZD', NO: 'NOK', PE: 'PEN', PH: 'PHP', PL: 'PLN', RU: 'RUB', SG: 'SGD',
    ZA: 'ZAR', KR: 'KRW', CH: 'CHF', TW: 'TWD', TH: 'THB', UA: 'UAH', GB: 'GBP', US: 'USD', UY: 'UYU', VN: 'VND'
  };
  Object.entries({
    USD_MENA: 'BH EG IQ JO LB OM PS TR YE DZ LY MA TN SD', USD_LATAM: 'BZ SV GT HN NI PA AR BO EC GY PY SR VE',
    USD_CIS: 'AM AZ BY GE KG MD TJ TM UZ', USD_SASIA: 'BD BT NP PK LK'
  }).forEach(([name, list]) => list.split(' ').forEach((c) => { REGIONS[c] = name; }));
  // The rest of Europe pays in euros, and every other country in normal US dollars.
  const EURO = 'AD AL AT AX BA BE BG CY CZ DE DK EE ES FI FO FR GR HR HU IE IS IT LI LT LU LV MC ME MK MT NL PT RO RS SE SI SK SM VA XK'.split(' ');
  const region = (country) => REGIONS[country] || (EURO.includes(country) ? 'EUR' : 'USD');
  // For a country Valve does not name, Steam's own price text has to agree before past prices are used.
  const sameMoney = (country, text) => !!REGIONS[country] || String(text).includes('\u20ac') === (region(country) === 'EUR');
  const RANGES = [['6M', 183], ['1Y', 365.25], ['2Y', 730.5], ['3Y', 1095.75], ['All', 0]];
  const DEFAULTS = {
    enabled: true, country: 'auto', dateFormat: 'DMY', span: 'All', rows: 6, position: 'top',
    showGraph: true, showList: true, showEditions: true, mainLink: 'SteamDB', ownUrl: '', email: '', showSteamDb: true, linkOpen: true, daily: false,
    siteShark: false, siteGg: false, siteItad: false, ggKey: '', itadKey: '',
    linkItad: false, linkGg: false, proton: 'desktop', linkWiki: false
  };
  const DAY = 864e5;
  // Website buttons. "all" means it also works for packages and bundles.
  const LINKS = [
    { on: 'showSteamDb', name: 'SteamDB', text: 'Full history on SteamDB', all: true, url: (k) => `https://steamdb.info/${k}/` },
    // Open-SteamDB: the game's page when it has one, else its own request form with the game filled in.
    { on: 'linkOpen', name: 'Open-SteamDB', when: 'found', url: (k) => `https://steam.s-db.org/${k}` },
    { on: 'linkOpen', name: 'Open-SteamDB', when: 'missing', text: 'Ask Open-SteamDB to add this game', url: (k) => `https://steam.s-db.org/request?id=${k.slice(4)}` },
    { on: 'linkItad', name: 'IsThereAnyDeal', all: true, url: (k) => `https://isthereanydeal.com/steam/${k}/` },
    { on: 'linkGg', name: 'GG.deals', all: true, url: (k) => `https://gg.deals/steam/${k}/` },
    { on: 'proton', name: 'ProtonDB', url: (k) => `https://www.protondb.com/${k}` },
    { on: 'linkWiki', name: 'PCGamingWiki', url: (k) => `https://www.pcgamingwiki.com/api/appid.php?appid=${k.slice(4)}` }
  ];
  // Steam's big sales, from Valve's own calendar (they start and end at 10:00 Pacific time).
  const BIG_SALES = [
    ['Autumn Sale', '2026-10-01T17:00Z', '2026-10-08T17:00Z'], ['Winter Sale', '2026-12-17T18:00Z', '2027-01-04T18:00Z'],
    ['Spring Sale', '2027-03-18T17:00Z', '2027-03-25T17:00Z'], ['Summer Sale', '2027-06-24T17:00Z', '2027-07-08T17:00Z']
  ].map(([name, a, b]) => ({ name, start: Date.parse(a), end: Date.parse(b) }));

  // ---------- Prices to report (no network here, so it can be tested alone) ----------
  // One clean list: a new entry only when the price or the discount really changed.
  function mergePoints(archive, seen, now, time) {
    const all = [...archive.map((p) => ({ ...p, daily: true })), ...seen.filter((p) => p.t < time)].sort((a, b) => a.t - b.t);
    all.push({ ...now, t: time, daily: archive.length > 0 });
    const out = [];
    for (const p of all) {
      let prev = out[out.length - 1];
      // Steam told us when that sale ends, so a later look can not stretch it.
      if (prev && prev.cut && prev.end && prev.regular && p.t > prev.end + 36e5) {
        out.push({ t: prev.end, price: prev.regular, regular: prev.regular, cut: 0, last: prev.end, daily: p.daily });
        prev = out[out.length - 1];
      }
      if (prev && prev.cut === p.cut && Math.abs(prev.price - p.price) < 0.005) {
        prev.last = Math.max(prev.last || prev.t, p.last || p.t);
        if (p.end) prev.end = p.end;
        if (p.kind) prev.kind = p.kind;
      } else {
        // Nobody looked for a while before this one, so its real start is earlier.
        const gap = !prev || (!p.daily && p.t - (prev.last || prev.t) > 2 * DAY);
        out.push({ ...p, last: p.last || p.t, late: !!gap });
      }
    }
    return out;
  }

  function saleName(p, end) {
    const kind = String(p.kind || '').toLowerCase();
    const big = BIG_SALES.find((s) => p.t >= s.start - DAY / 2 && p.t < s.end && (!end || end <= s.end + 1.5 * DAY));
    if (big) return big.name;
    if (kind.includes('midweek')) return 'Midweek deal';
    if (kind.includes('weekend')) return 'Weekend deal';
    if (kind.includes('daily')) return 'Daily deal';
    if (!p.late && end) {
      const days = (end - p.t) / DAY, day = new Date(p.t).getUTCDay();
      if (days <= 1.6) return 'Daily deal';
      if (days <= 5 && (day === 4 || day === 5)) return 'Weekend deal';
      if (days <= 4 && (day === 1 || day === 2)) return 'Midweek deal';
    }
    return 'Special deal';
  }

  // Writes prices the way Steam does for this country, copied from one of Steam's own price texts.
  function moneyWriter(sample) {
    const m = /\d(?:[\d.,'\s\u00a0]*\d)?/.exec(sample || '');
    if (!m) return (n) => n.toFixed(2);
    const cents = /([.,])\d\d$/.exec(m[0]);
    const mark = cents ? cents[1] : '.';
    const group = /\d([^\d])\d{3}(?!\d)/.exec(m[0]);
    return (n) => {
      const [whole, rest] = n.toFixed(cents ? 2 : 0).split('.');
      return sample.slice(0, m.index) + (group ? whole.replace(/\B(?=(\d{3})+$)/g, group[1]) : whole) + (rest ? mark + rest : '') + sample.slice(m.index + m[0].length);
    };
  }

  const dateWriter = (format) => (t) => {
    const d = new Date(t), two = (n) => String(n).padStart(2, '0'), D = two(d.getDate()), M = two(d.getMonth() + 1), Y = d.getFullYear();
    return format === 'MDY' ? `${M}/${D}/${Y}` : format === 'YMD' ? `${Y}-${M}-${D}` : `${D}/${M}/${Y}`;
  };

  // The user's own website, such as https://example.com/game/{id}. Only plain https addresses.
  function ownSite(address) {
    try {
      const url = new URL(address);
      return url.protocol === 'https:' && address.includes('{id}') ? url.hostname.replace(/^www\./, '') : '';
    } catch (e) { return ''; }
  }

  // Says where the prices come from, and why they start on that day.
  function noteText(archive, page, since, whole) {
    if (archive) return 'Past prices come from Open-SteamDB.' + (whole ? '' : ` They start on ${since} because Open-SteamDB is new and has no older prices to show.`);
    return (page === 'missing' ? 'Open-SteamDB does not track this game yet, so there are no past prices.' : 'There are no past prices for this yet.') +
      ` This plugin started saving the price from Steam on ${since}, and saves it again each time you open this page.`;
  }

  // Website buttons: the green one to ask for a missing game first, then the one picked as main, which is blue.
  function makeLinks(key, s, page) {
    const app = key.startsWith('app/'), own = app && ownSite(s.ownUrl);
    const list = LINKS.filter((l) => (l.name === s.mainLink || (s[l.on] && s[l.on] !== 'off')) && (l.all || app) && (!l.when || l.when === page))
      .map((l) => ({ name: l.name, text: l.text || (l.name === 'ProtonDB' ? l.name : 'See it on ' + l.name), url: l.url(key), ask: l.when === 'missing', main: l.name === s.mainLink, proton: l.name === 'ProtonDB' }));
    if (own) list.push({ name: 'own', text: 'See it on ' + own, url: s.ownUrl.replaceAll('{id}', key.slice(4)), main: s.mainLink === 'own', proton: false });
    return list.sort((a, b) => !!b.ask - !!a.ask || b.main - a.main);
  }

  // Open-SteamDB counts a bundle's fixed discount as part of the sale: 82% where Steam says 80%.
  // Steam's full price today shows how big the fixed part is, so it can be taken out again.
  function bundlePoints(points, now) {
    const full = points.length ? points[points.length - 1].regular : 0;
    const share = full >= now.regular && now.regular > 0 ? now.regular / full : 1;
    return points.map((p) => {
      const regular = Math.max(p.price, Math.round(p.regular * share * 100) / 100);
      const cut = Math.round((1 - p.price / regular) * 100);
      return { ...p, regular: cut ? regular : p.price, cut };
    });
  }

  function makeReport(key, item, archive, seen, s, time, missing) {
    const base = { key, position: s.position };
    const best = item && item.success === 1 ? item.best_purchase_option : null;
    if (!best || !(+best.final_price_in_cents > 0)) {
      const place = COUNTRIES[s.country] || s.country;
      return { ...base, message: item?.is_free || (best && +best.final_price_in_cents === 0) ? 'Free on Steam.' : `Steam shows no price for this in ${place}.` };
    }
    const now = readOption(best);
    const points = mergePoints(key.startsWith('bundle/') ? bundlePoints(archive || [], now) : archive || [], seen, now, time);
    const current = points[points.length - 1];
    const first = points[0].t;
    const money = moneyWriter(best.formatted_final_price);
    const date = dateWriter(s.dateFormat);
    const withCut = (p) => money(p.price) + (p.cut ? ` (-${p.cut}%)` : '');
    const until = (i) => points[i + 1]?.t || null;

    // Open-SteamDB takes requests for games only, not for DLC or demos.
    const page = archive ? 'found' : missing && !item.type ? 'missing' : '';

    // "All-time" is only true when prices were saved since the release day.
    const released = (item.release?.steam_release_date || 0) * 1000;
    const whole = released > 0 && first <= released + 2 * DAY;
    const age = time - first;
    const since = date(first);
    const past = points.slice(0, -1);
    const lowest = (list) => list.reduce((a, b) => (!a || b.price <= a.price ? b : a), null);
    const low = lowest(past);
    const same = (a, b) => Math.abs(a - b) < 0.005;
    const recent = (years) => {
      const from = time - years * 365.25 * DAY;
      const p = lowest(past.filter((_, i) => until(i) > from));
      return first <= from && (!p || now.price <= p.price + 0.005);
    };
    const BLUE = '#1a7fd4', SKY = '#0f8fb8', GREEN = '#4c8a22', PURPLE = '#8a4fd8', GREY = '#4d5b70';
    let badge;
    if (!low) {
      const today = time - first < DAY;
      badge = now.cut ? { text: today ? 'On sale, first price saved' : whole ? 'All-time low' : `Lowest since ${since}`, color: today ? GREY : GREEN }
        : { text: today ? 'First price saved today' : whole ? 'Never been on sale' : `No sale since ${since}`, color: GREY };
    } else if (now.price < low.price - 0.005) {
      const rare = time - low.t > 1.5 * 365 * DAY || now.price <= low.price / 2;
      badge = whole ? { text: rare ? 'New historical low, rare' : 'New historical low', color: rare ? SKY : BLUE } : { text: `New low since ${since}`, color: BLUE };
    } else if (same(now.price, low.price) && now.cut) badge = { text: whole ? 'Matches all-time low' : `Matches low since ${since}`, color: GREEN };
    else if (now.cut && recent(2)) badge = { text: 'Current 2-year low', color: PURPLE };
    else if (now.cut && recent(1)) badge = { text: 'Current 1-year low', color: PURPLE };
    else if (now.price > low.price + 0.005) badge = { text: `Low was ${money(low.price)}${low.cut ? ` at -${low.cut}%` : ''}`, color: GREY };
    else badge = { text: whole ? 'Never been on sale' : `No sale since ${since}`, color: GREY };

    const sales = [];
    points.forEach((p, i) => {
      if (!p.cut) return;
      const live = i === points.length - 1;
      const end = live ? null : until(i);
      sales.push({ p, live, end, name: saleName(p, end || p.end), days: Math.max(1, Math.round(((end || time) - p.t) / DAY)) });
    });
    const bottom = Math.min(...points.map((p) => p.price));
    const plural = (n, late) => `${n}${late ? '+' : ''} day${n === 1 && !late ? '' : 's'}`;
    const facts = [];
    const lowAll = low && low.price <= now.price + 0.005 ? low : current;
    if (low || now.cut) facts.push([whole ? 'All-time low' : 'Low since ' + since, lowAll === current ? `${money(now.price)}, today` : `${money(lowAll.price)}, ${date(lowAll.t)}`]);
    const live = sales.find((x) => x.live);
    if (live && now.end) facts.push([(live.name === 'Special deal' ? 'Sale' : live.name) + ' ends', date(now.end)]);
    const before = sales.filter((x) => !x.live).pop();
    if (before) facts.push([live ? 'Sale before this' : 'Last sale', `${withCut(before.p)}, ${date(before.p.t)}`]);
    else if (now.cut && now.regular) facts.push(['Full price', money(now.regular)]);
    const next = BIG_SALES.find((x) => x.start > time);
    if (next) facts.push(['Next big sale', `${next.name}, ${date(next.start)}`]);
    const runs = sales.filter((x, i) => !i || sales[i - 1].end !== x.p.t).length;
    if (runs >= 3 && age > 180 * DAY) {
      const months = Math.max(1, Math.round(age / DAY / 30.4 / runs));
      facts.push(['Goes on sale', months === 1 ? 'about every month' : `about every ${months} months`]);
    }

    const title = (p, i) => {
      if (p.cut) return saleName(p, until(i) || p.end);
      const prev = points[i - 1];
      return !prev ? 'Full price' : prev.cut ? 'Sale over' : p.price > prev.price ? 'Price went up' : 'Price went down';
    };
    const when = (p, i) => {
      const end = until(i), from = (p.late ? 'by ' : '') + date(p.t);
      if (!end) return p.cut && p.end ? `${from} to ${date(p.end)}` : `Since ${date(p.t)}`;
      return `${from} to ${date(end)}, ${plural(Math.max(1, Math.round((end - p.t) / DAY)), p.late)}`;
    };
    const editions = [];
    for (const o of (s.showEditions && item.purchase_options) || []) {
      const id = o.packageid ? 'sub/' + o.packageid : 'bundle/' + o.bundleid;
      if (id === key || (o.packageid && o.packageid === best.packageid) || (o.bundleid && o.bundleid === best.bundleid) || !o.formatted_final_price) continue;
      let name = o.purchase_option_name || '';
      if (item.type !== 4 && item.name && name.startsWith(item.name + ' ')) name = name.slice(item.name.length).replace(/^[\s:–-]+/, '');
      editions.push({ name: name || 'Other version', price: o.formatted_final_price + (o.discount_pct ? ` (-${o.discount_pct}%)` : '') });
    }
    return {
      ...base, now: best.formatted_final_price, cut: now.cut, badge, facts, end: time, range: s.span, rows: s.rows, monthFirst: s.dateFormat === 'MDY',
      showGraph: s.showGraph, showList: s.showList, others: editions.slice(0, 3),
      points: points.map((p, i) => ({ t: p.t, price: p.price, cut: p.cut, name: title(p, i), text: withCut(p), when: when(p, i) })),
      sales: sales.reverse().map((x) => ({
        end: x.end || time, low: same(x.p.price, bottom),
        cells: [x.name, (x.p.late ? 'by ' : '') + date(x.p.t), x.live ? 'now' : plural(x.days, x.p.late), withCut(x.p)]
      })),
      tabs: RANGES.map(([name, days]) => ({ name, from: days ? time - days * DAY : 0, ready: !days || days * DAY < age })),
      links: makeLinks(key, s, page),
      sites: s.siteShark || s.siteGg || s.siteItad,
      note: noteText(archive, page, since, whole)
    };
  }

  function readOption(o) {
    const cut = o.discount_pct || 0, price = +o.final_price_in_cents / 100;
    const ends = (o.active_discounts || []).map((d) => d.discount_end_date).filter((n) => n > 0);
    return {
      price, cut, regular: o.original_price_in_cents ? +o.original_price_in_cents / 100 : price,
      end: cut && ends.length ? Math.min(...ends) * 1000 : null, kind: cut ? o.active_discounts?.[0]?.discount_description || null : null
    };
  }
  // ---------- Store page box. These two functions run inside the store page. ----------
  // Finds the right spot: directly under HowLongToBeat, else above Steam's own summary or buy box.
  function placeBox(key, position, box, last) {
    const here = /^\/(app|sub|bundle)\/(\d+)/.exec(location.pathname);
    if (!here || here[1] + '/' + here[2] !== key) return 'moved';
    const old = document.getElementById('pricecheck-box');
    const mine = box || (old && old.dataset.key === key ? old : null);
    if (!mine) return 'missing';
    const hltb = document.querySelector('[data-hltb-inline]:not([hidden])');
    const buy = document.querySelector('#game_area_purchase, .game_area_purchase') || document.querySelector('.game_area_purchase_game_wrapper, .game_area_purchase_game');
    const top = document.querySelector('#summaryBarTop, [data-featuretarget="summary-bar-top"]');
    const spot = position === 'buy' ? buy || top : top || buy;
    const area = document.querySelector('.leftcol, .page_content, #tabletGrid');
    const steady = mine.isConnected && mine.contains(document.activeElement);
    if (position !== 'buy' && hltb) {
      if (hltb.nextElementSibling !== mine && !steady) hltb.after(mine);
    } else if (spot) {
      if (spot.previousElementSibling !== mine && !steady) spot.before(mine);
    } else if (mine.isConnected) {
      return 'shown';
    } else if (area && last) { // no known spot on this page
      area.prepend(mine);
    } else {
      return 'noplace';
    }
    if (old && old !== mine) old.remove();
    if (hltb && hltb.shadowRoot) { // same colour as HowLongToBeat, whatever theme is on
      const bar = hltb.shadowRoot.querySelector('.hltb-store');
      const color = bar && getComputedStyle(bar).backgroundColor;
      if (color && color !== 'rgba(0, 0, 0, 0)') mine.style.setProperty('--pc-bg', color);
    }
    return 'shown';
  }

  function drawBox(r, css, place) {
    const make = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined && text !== null) e.textContent = text;
      return e;
    };
    const box = make('section');
    box.id = 'pricecheck-box';
    box.dataset.key = r.key;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Steam price history');
    const style = make('style');
    style.textContent = css;
    const body = make('div', 'pc-in');
    box.append(style, body);
    // Wait for the page to finish loading. Adding things earlier can make Steam redraw
    // the page, and that would throw away HowLongToBeat's box.
    const settled = async () => {
      for (let i = 0; i < 32 && document.readyState !== 'complete'; i++) await new Promise((done) => setTimeout(done, 250));
      const loaded = performance.getEntriesByType('navigation')[0]?.loadEventEnd || 0;
      const left = 1500 - (performance.now() - loaded);
      if (left > 0) await new Promise((done) => setTimeout(done, left));
    };
    const show = async (tries) => {
      const v = place(r.key, r.position, box, tries <= 0);
      if (v !== 'noplace' || tries <= 0) return v;
      await new Promise((done) => setTimeout(done, 500));
      return show(tries - 1);
    };
    const button = (cls, text, run) => {
      const b = make('button', cls, text);
      b.type = 'button';
      b.addEventListener('click', run);
      return b;
    };

    const head = make('div', 'pc-head');
    head.append(make('h2', '', 'Steam price history'));
    body.append(head);
    if (r.message) {
      box.setAttribute('data-panel', '{"focusable":true}');
      body.append(make('p', 'pc-msg', r.message));
      return settled().then(() => show(16));
    }
    box.setAttribute('data-panel', '{"type":"PanelGroup"}');

    // Left: verdict, price, facts
    const main = make('div', 'pc-main');
    const left = make('div', 'pc-left');
    const badge = make('div', 'pc-badge', r.badge.text);
    badge.style.background = r.badge.color;
    const now = make('div', 'pc-now', r.now);
    if (r.cut) now.append(' ', make('em', '', `-${r.cut}%`));
    const facts = make('dl');
    r.facts.forEach(([a, b]) => facts.append(make('dt', '', a), make('dd', '', b)));
    left.append(badge, now, facts);
    main.append(left);

    // Middle: graph with a real button on every price change, so the controller and touch can pick them
    const graph = r.showGraph && make('div', 'pc-graph');
    const sales = r.showList && make('div', 'pc-sales');
    // Zoom and move: buttons for the controller, or fingers and mouse on the graph.
    const chart = graph && make('div', 'pc-chart');
    const view = { from: 0, to: 0, min: 0, dot: null };
    const move = (from, to) => {
      const end = r.end, span = Math.min(Math.max(to - from, 3 * 864e5), end - view.min);
      const a = Math.min(Math.max(from, view.min), end - span);
      drawGraph(a, a + span);
    };
    const zoom = (by) => {
      const span = view.to - view.from;
      const at = view.dot > view.from && view.dot < view.to ? view.dot : view.from + span / 2;
      const next = Math.max(span * by, 3 * 864e5);
      move(at - (at - view.from) * next / span, at + (view.to - at) * next / span);
    };
    const shift = (by) => { const d = (view.to - view.from) * by; move(view.from + d, view.to + d); };
    const tools = {};
    if (chart) {
      const bar = make('div', 'pc-zoom');
      bar.setAttribute('data-panel', '{"flow-children":"row"}');
      const glass = 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.3 15.3L20 20M7.8 10.5h5.4';
      [['left', 'M15 5l-7 7l7 7', 'Earlier', () => shift(-0.5)], ['out', glass, 'Zoom out', () => zoom(2)], ['in', glass + 'M10.5 7.8v5.4', 'Zoom in', () => zoom(0.5)], ['right', 'M9 5l7 7l-7 7', 'Later', () => shift(0.5)]].forEach(([name, lines, text, run]) => {
        const b = button('pc-tool', '', run);
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        icon.setAttribute('viewBox', '0 0 24 24');
        path.setAttribute('d', lines);
        icon.append(path);
        b.append(icon);
        b.title = text;
        b.setAttribute('aria-label', text);
        tools[name] = b;
        bar.append(b);
      });
      chart.append(graph, bar);
      // On the graph itself: drag to move, pinch to zoom, press to see the price of that day.
      // The mouse wheel alone still scrolls the page; with Ctrl it zooms.
      const x = (e) => { const g = graph.getBoundingClientRect(); return (e.clientX - g.left) / g.width * 100; };
      const fingers = new Map();
      let base = null, moved = false;
      const rebase = () => { base = { from: view.from, to: view.to, at: [...fingers.values()] }; };
      const timeAt = (n, v) => v.from + (n - 2) / 95 * (v.to - v.from);
      graph.addEventListener('pointerdown', (e) => {
        if (e.button || fingers.size > 1) return;
        if (!fingers.size) moved = false;
        fingers.set(e.pointerId, x(e));
        rebase();
      });
      graph.addEventListener('pointermove', (e) => {
        if (!fingers.has(e.pointerId)) return;
        fingers.set(e.pointerId, x(e));
        const now = [...fingers.values()], was = base.at;
        if (!moved) {
          if (now.length < 2 && Math.abs(now[0] - was[0]) < 2) return;
          moved = true;
        }
        graph.setPointerCapture(e.pointerId);
        const middle = (l) => l.reduce((sum, n) => sum + n, 0) / l.length;
        const wide = (l) => Math.max(Math.abs(l[0] - l[1]), 3);
        const span = Math.max((base.to - base.from) * (now.length > 1 ? wide(was) / wide(now) : 1), 3 * 864e5);
        const from = timeAt(middle(was), base) - (middle(now) - 2) / 95 * span;
        move(from, from + span);
      });
      const up = (e) => {
        if (!fingers.delete(e.pointerId)) return;
        if (e.type === 'pointerup' && !moved && !fingers.size) view.press(timeAt(x(e), view));
        rebase();
      };
      graph.addEventListener('pointerup', up);
      graph.addEventListener('pointercancel', up);
      graph.addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        const at = timeAt(x(e), view), by = e.deltaY > 0 ? 1.25 : 0.8, span = Math.max((view.to - view.from) * by, 3 * 864e5);
        const from = at - (at - view.from) / (view.to - view.from) * span;
        move(from, from + span);
      }, { passive: false });
      main.append(chart);
    }
    if (sales) main.append(sales);
    body.append(main);

    const ticks = (t0, t1) => {
      const days = (t1 - t0) / 864e5, out = [], d = new Date(t0);
      d.setHours(0, 0, 0, 0);
      if (days > 500) for (d.setMonth(12, 1); d < t1; d.setFullYear(d.getFullYear() + 1)) out.push({ t: +d, text: d.getFullYear() });
      else if (days > 60) {
        const step = days > 250 ? 3 : days > 130 ? 2 : 1;
        for (d.setMonth(d.getMonth() + 1, 1); d < t1; d.setMonth(d.getMonth() + step)) out.push({ t: +d, text: d.toLocaleString('en-GB', { month: 'short' }) + ' ' + d.getFullYear() });
      } else {
        const step = Math.max(1, Math.ceil(days / 4));
        for (d.setDate(d.getDate() + 1); d < t1; d.setDate(d.getDate() + step)) out.push({ t: +d, text: r.monthFirst ? `${d.getMonth() + 1}/${d.getDate()}` : `${d.getDate()}/${d.getMonth() + 1}` });
      }
      return out.filter((k) => (k.t - t0) / (t1 - t0) < 0.92);
    };
    const drawGraph = (t0, t1) => {
      let first = 0;
      r.points.forEach((p, i) => { if (p.t <= t0) first = i; });
      const list = r.points.slice(first).filter((p, i) => !i || p.t < t1);
      const prices = list.map((p) => p.price);
      const hi = Math.max(...prices), lo = Math.min(...prices);
      const X = (t) => 2 + ((Math.max(t, t0) - t0) / (t1 - t0)) * 95;
      const Y = (p) => (hi === lo ? 45 : 12 + ((hi - p) / (hi - lo)) * 62);
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      const line = (d, cls) => {
        const e = document.createElementNS(NS, 'path');
        e.setAttribute('d', d);
        e.setAttribute('class', cls);
        svg.append(e);
      };
      graph.replaceChildren(svg);
      ticks(t0, t1).forEach((k) => {
        const x = X(k.t);
        line(`M${x} 0V100`, 'pc-tick');
        const label = make('span', 'pc-year', k.text);
        label.style.left = x + '%';
        graph.append(label);
      });
      if (hi !== lo) line(`M0 ${Y(lo)}H100`, 'pc-low');
      let d = `M${X(t0)} ${Y(list[0].price)}`;
      list.slice(1).forEach((p) => { d += `H${X(p.t).toFixed(2)}V${Y(p.price).toFixed(2)}`; });
      line(d + `H${X(t1)}`, 'pc-line');

      const tip = make('div', 'pc-tip');
      const guide = make('div', 'pc-guide');
      graph.append(guide, tip);
      const dots = [];
      const pick = (i) => {
        const p = list[i], x = X(p.t), y = Y(p.price);
        view.dot = p.t;
        dots.forEach((b, n) => b.classList.toggle('pc-on', n === i));
        guide.style.left = x + '%';
        tip.replaceChildren(make('b', '', p.name), make('strong', p.cut ? 'pc-green' : '', p.text), make('span', '', p.when));
        tip.style.left = x < 50 ? `calc(${x}% + 16px)` : 'auto';
        tip.style.right = x < 50 ? 'auto' : `calc(${100 - x}% + 16px)`;
        tip.style.top = y > 50 ? '8%' : 'auto';
        tip.style.bottom = y > 50 ? 'auto' : '20%';
      };
      const row = make('div', 'pc-dots');
      row.setAttribute('data-panel', '{"flow-children":"row"}');
      list.forEach((p, i) => {
        const b = button('pc-dot', '', () => pick(i));
        b.setAttribute('aria-label', `${p.name}, ${p.text}, ${p.when}`);
        b.style.left = X(p.t) + '%';
        b.style.top = Y(p.price) + '%';
        b.addEventListener('focus', () => pick(i));
        b.addEventListener('mouseenter', () => pick(i));
        dots.push(b);
        row.append(b);
      });
      // Steam marks the controller's selection with a class instead of real focus.
      new MutationObserver((all) => all.forEach((m) => {
        const i = dots.indexOf(m.target);
        if (i >= 0 && m.target.classList.contains('gpfocus') && !m.target.classList.contains('pc-on')) pick(i);
      })).observe(row, { attributes: true, attributeFilter: ['class'], subtree: true });
      graph.append(row);
      const kept = list.findIndex((p) => p.t === view.dot);
      pick(kept < 0 ? list.length - 1 : kept);
      view.press = (t) => pick(Math.max(list.findLastIndex((p) => p.t <= t), 0));
      view.from = t0;
      view.to = t1;
      // Only looks switched off, so the controller does not lose its place.
      const off = (b, yes) => { b.classList.toggle('pc-off', yes); b.setAttribute('aria-disabled', yes); };
      const span = t1 - t0;
      off(tools.left, t0 <= view.min);
      off(tools.right, t1 >= r.end);
      off(tools.out, t0 <= view.min && t1 >= r.end);
      off(tools.in, span <= 3 * 864e5 || r.points.length < 2);
    };

    const drawSales = (from) => {
      const list = r.sales.filter((s) => s.end >= from);
      sales.replaceChildren();
      if (!list.length) { sales.append(make('p', 'pc-msg', 'No sales saved yet.')); return; }
      const table = make('table'), top = make('tr');
      ['Sale', 'Started', 'Lasted', 'Price'].forEach((c) => top.append(make('th', '', c)));
      table.append(top);
      list.slice(0, r.rows).forEach((s) => {
        const tr = make('tr', s.low ? 'pc-green' : '');
        s.cells.forEach((c) => tr.append(make('td', '', c)));
        table.append(tr);
      });
      sales.append(table);
    };

    const tabs = make('div', 'pc-tabs');
    tabs.setAttribute('data-panel', '{"flow-children":"row"}');
    const choose = (tab) => {
      [...tabs.children].forEach((b) => b.classList.toggle('pc-on', b.textContent === tab.name));
      if (graph) {
        view.min = Math.max(tab.from, r.points[0].t);
        view.dot = null;
        drawGraph(view.min, Math.max(r.end, view.min + 1));
      }
      if (sales) drawSales(tab.from);
    };
    r.tabs.forEach((tab) => {
      const b = button('pc-tab', tab.name, () => choose(tab));
      b.disabled = !tab.ready;
      tabs.append(b);
    });
    if (graph || sales) head.append(tabs);
    choose(r.tabs.find((t) => t.name === r.range && t.ready) || r.tabs[r.tabs.length - 1]);

    const foot = make('div', 'pc-foot');
    const other = make('div', 'pc-other');
    if (r.others.length) {
      other.append(make('span', 'pc-dim', 'Other versions'));
      r.others.forEach((o) => {
        const s = make('span', '', o.name + ' ');
        s.append(make('b', '', o.price));
        other.append(s);
      });
    }
    foot.append(other);
    if (r.links.length) {
      const links = make('div', 'pc-links');
      links.setAttribute('data-panel', '{"flow-children":"row"}');
      r.links.forEach((l) => {
        const b = button(l.ask ? 'pc-link pc-ask' : l.main ? 'pc-db' : 'pc-link', l.text, () => { location.href = l.url; });
        if (l.proton) b.classList.add('pc-proton');
        links.append(b);
      });
      foot.append(links);
    }
    if (r.sites) {
      const sites = make('div', 'pc-sites');
      sites.append(make('span', 'pc-dim', 'Other websites: loading...'));
      body.append(sites);
    }
    body.append(foot);
    if (r.note) body.append(make('p', 'pc-note', r.note));
    return settled().then(() => show(16));
  }

  // ProtonDB rating: under Steam's own "Steam Deck Compatibility" panel. No such panel: a button in the price box.
  // Safe to run again and again; Steam draws that panel late and can redraw it.
  function fillProton(key, name, back, front) {
    const here = /^\/app\/(\d+)/.exec(location.pathname);
    if (!here || 'app/' + here[1] !== key) return;
    const url = 'https://www.protondb.com/' + key;
    let row = document.getElementById('pricecheck-proton');
    if (row && row.dataset.key !== key) { row.remove(); row = null; }
    const label = (e) => e.getAttribute('aria-label') || (e.firstElementChild ? e.firstElementChild.textContent : '');
    const panel = [...document.querySelectorAll('[role="group"],fieldset,section')].find((e) => e.id !== 'pricecheck-box' && /^\s*Steam Deck Compatibility\s*$/i.test(label(e))) ||
      document.querySelector('[data-featuretarget="deck-verified-results"]');
    if (panel && !row) {
      // Copy the look of Steam's own row.
      const from = getComputedStyle([...panel.children].pop() || panel);
      row = document.createElement('div');
      row.id = 'pricecheck-proton';
      row.dataset.key = key;
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'ProtonDB rating');
      row.setAttribute('data-panel', '{"type":"PanelGroup"}');
      const seen = from.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(from.backgroundColor);
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;margin:8px 0 12px;padding:12px 16px;color:#dfe6ee;font:14px/1.4 "Motiva Sans",Arial,sans-serif;text-transform:none;letter-spacing:0;';
      row.style.background = seen ? `${from.backgroundImage === 'none' ? '' : from.backgroundImage} ${from.backgroundColor}` : '#0000004d';
      const text = document.createElement('span');
      text.textContent = 'ProtonDB ';
      text.style.cssText = 'text-transform:none;letter-spacing:0';
      const tag = document.createElement('b');
      tag.textContent = name;
      tag.style.cssText = `display:inline-block;margin-left:6px;text-transform:none;padding:2px 9px;border-radius:3px;background:${back || '#4d5b70'};color:${front || '#fff'};font-size:14px;font-weight:700`;
      text.append(tag);
      const more = document.createElement('button');
      more.type = 'button';
      more.textContent = 'See reports';
      more.style.cssText = 'appearance:none;border:0;margin:0;padding:5px 12px;border-radius:2px;background:#1a9fff;color:#fff;font:14px/1.3 "Motiva Sans",Arial,sans-serif;cursor:pointer';
      more.addEventListener('click', () => { location.href = url; });
      row.append(text, more);
    }
    if (panel) {
      // Go past wrappers that hold only this panel, so Steam's own drawing is not disturbed.
      let last = panel;
      while (last.parentElement && last.parentElement.childElementCount === 1 && last.parentElement !== document.body) last = last.parentElement;
      if (last.nextElementSibling !== row && !(row.isConnected && row.contains(document.activeElement))) last.after(row);
    } else if (row) row.remove();
    const button = document.querySelector('#pricecheck-box .pc-proton');
    if (button) {
      button.hidden = !!panel;
      button.textContent = 'ProtonDB: ' + name;
      if (back) { button.style.setProperty('--pc-tier', back); button.style.setProperty('--pc-tier-text', front); }
    }
    return panel ? 'deck' : 'box';
  }

  // Fills in the other websites after the box is already on the page.
  function fillSites(key, rows) {
    const box = document.getElementById('pricecheck-box');
    const area = box && box.dataset.key === key && box.querySelector('.pc-sites');
    if (!area) return;
    const title = document.createElement('span');
    title.className = 'pc-dim';
    title.textContent = 'Other websites';
    area.replaceChildren(title, ...rows.map((r) => {
      const row = document.createElement(r.url ? 'button' : 'div');
      row.className = 'pc-site';
      if (r.url) { row.type = 'button'; row.addEventListener('click', () => { location.href = r.url; }); }
      [['b', r.name], ['span', r.now], ['span', r.low || '']].forEach(([tag, text]) => {
        const e = document.createElement(tag);
        e.textContent = text;
        row.append(e);
      });
      return row;
    }));
  }

  // Open-SteamDB's request form, opened with our button. Fills in what the user saved in the settings.
  // It never sends anything: the user checks it and presses Send, and the site's own human check stays as it is.
  function fillRequest(email) {
    const form = document.querySelector('form.ask');
    if (!form) return 'done';
    if (form.dataset.pricecheck) return form.dataset.mail ? 'mail:' + form.dataset.mail : 'done';
    const rest = form.querySelector('.rest'), send = form.querySelector('.go'), mail = form.elements.email;
    const player = form.querySelector('.picks button[value="player"]');
    if (!rest || !send || !mail || !player) return 'changed';
    if (rest.inert) return 'wait'; // the site is still looking up the game, or it can not be asked for
    form.dataset.pricecheck = '1';
    if (!form.querySelector('.picks [aria-pressed="true"]')) player.click();
    if (email && !mail.value) {
      mail.value = email;
      mail.dispatchEvent(new Event('input', { bubbles: true }));
    }
    // The email the user sends is remembered on the Deck, so the next request needs no typing.
    form.addEventListener('submit', () => { if (mail.value.trim() && mail.checkValidity()) form.dataset.mail = mail.value.trim(); });
    const next = mail.value ? send : mail;
    next.scrollIntoView({ block: 'center' });
    next.focus();
    return 'filled';
  }

  const CSS = `
#pricecheck-box{display:block!important;box-sizing:border-box;width:100%;margin:8px 0!important;padding:10px 12px;background:var(--pc-bg,#141e2a);color:#dfe6ee;font:400 13px/1.4 "Motiva Sans",Arial,sans-serif;text-align:start;container-type:inline-size;overflow-anchor:none}
#pricecheck-box *{box-sizing:border-box;font-family:inherit;text-transform:none;letter-spacing:0}
#pricecheck-box :is(p,dl,dd,dt,h2,table){margin:0;padding:0;border:0;background:none;letter-spacing:0}
#pricecheck-box .pc-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding-bottom:5px;margin-bottom:9px;border-bottom:1px solid #ffffff3d}
#pricecheck-box h2{color:#f1f2f3;font-size:13px;font-weight:700;line-height:1.4;text-transform:uppercase}
#pricecheck-box .pc-tabs{display:flex;gap:4px}
#pricecheck-box button{appearance:none;border:0;margin:0;font-size:13px;line-height:1.3;color:#fff;cursor:pointer;text-shadow:none}
#pricecheck-box .pc-tab{min-width:40px;padding:4px 10px;border-radius:2px;background:#ffffff26}
#pricecheck-box .pc-tab.pc-on{background:#fff;color:#111;font-weight:700}
#pricecheck-box .pc-tab:disabled{opacity:.35;cursor:default}
#pricecheck-box button:is(:hover,:focus-visible,.gpfocus):not(:disabled,.pc-dot){background:#1a9fff;color:#fff;outline:2px solid #fff}
#pricecheck-box .pc-main{display:grid;grid-template-columns:minmax(0,1fr);gap:14px 20px}
#pricecheck-box .pc-badge{display:inline-block;padding:4px 10px;border-radius:3px;color:#fff;font-size:16px;font-weight:700;line-height:1.3}
#pricecheck-box .pc-now{margin:6px 0 5px;color:#fff;font-size:22px;font-weight:700;line-height:1.3}
#pricecheck-box .pc-now em{font-style:normal;font-size:17px;color:#beee11}
#pricecheck-box .pc-left{max-width:340px}
#pricecheck-box dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 10px}
#pricecheck-box :is(dt,.pc-dim,th){color:#a9b6c6;font-weight:400}
#pricecheck-box dd{color:#fff;font-weight:600}
#pricecheck-box td:not(:first-child){white-space:nowrap}
#pricecheck-box .pc-zoom{display:flex;margin-top:6px;border-radius:3px;background:#0000004d}
#pricecheck-box .pc-tool{flex:1 1 0;display:flex;align-items:center;justify-content:center;height:36px;padding:0;border-radius:0;background:none;color:#c7d5e0}
#pricecheck-box .pc-tool+.pc-tool{box-shadow:-1px 0 #ffffff1f}
#pricecheck-box .pc-tool svg{position:static;width:20px;height:20px}
#pricecheck-box .pc-tool path{stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
#pricecheck-box .pc-tool.pc-off svg{opacity:.3}
#pricecheck-box .pc-graph{touch-action:pan-y;user-select:none;position:relative;height:190px;background:#0000004d;border-radius:2px;overflow:hidden}
#pricecheck-box svg{position:absolute;inset:0;width:100%;height:100%;display:block}
#pricecheck-box path{fill:none;stroke-width:2;vector-effect:non-scaling-stroke}
#pricecheck-box .pc-line{stroke:#67c1f5}
#pricecheck-box .pc-low{stroke:#beee11;stroke-width:1;stroke-dasharray:5 5;opacity:.7}
#pricecheck-box .pc-tick{stroke:#ffffff24;stroke-width:1}
#pricecheck-box .pc-year{position:absolute;bottom:2px;padding-left:4px;font-size:11px;color:#a9b6c6;white-space:nowrap}
#pricecheck-box .pc-guide{position:absolute;top:0;bottom:0;width:1px;background:#ffffff80}
#pricecheck-box .pc-dots{position:absolute;inset:0}
#pricecheck-box .pc-dot{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;padding:0;background:none;outline:0}
#pricecheck-box .pc-dot::after{content:"";position:absolute;inset:11px;border-radius:50%;background:#67c1f5}
#pricecheck-box .pc-dot.pc-on{z-index:1}
#pricecheck-box .pc-dot.pc-on::after{inset:8px;background:#fff;border:3px solid #1a9fff}
#pricecheck-box .pc-dot:is(:focus-visible,.gpfocus)::after{inset:5px;box-shadow:0 0 0 2px #fff}
#pricecheck-box .pc-tip{position:absolute;z-index:2;max-width:62%;padding:6px 9px;border:1px solid #ffffff99;border-radius:4px;background:#0b121c;color:#fff;font-size:12px;pointer-events:none}
#pricecheck-box .pc-tip>*{display:block}
#pricecheck-box .pc-tip :is(b,strong){font-size:13px;font-weight:700}
#pricecheck-box table{width:100%;border-collapse:collapse;color:inherit;font-size:13px}
#pricecheck-box :is(td,th){padding:4px 6px 4px 0;border:0;border-top:1px solid #ffffff1f;text-align:left;font-size:13px}
#pricecheck-box th{border-top:0;padding-top:0}
#pricecheck-box :is(td,th):last-child{padding-right:0;text-align:right;white-space:nowrap}
#pricecheck-box :is(tr.pc-green td,.pc-tip .pc-green){color:#beee11;font-weight:700}
#pricecheck-box .pc-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 18px;margin-top:10px}
#pricecheck-box .pc-other{display:flex;flex-wrap:wrap;gap:2px 16px}
#pricecheck-box .pc-other b{color:#fff}
#pricecheck-box .pc-links{display:flex;flex-wrap:wrap;gap:6px;flex:1 1 100%}
#pricecheck-box :is(.pc-db,.pc-link){flex:1 1 auto;padding:8px 16px;border-radius:2px;background:#ffffff26;font-weight:700}
#pricecheck-box .pc-db{background:#1a9fff}
#pricecheck-box button.pc-ask.pc-ask{background:linear-gradient(to right,#75b022,#588a1b);color:#fff}
#pricecheck-box button.pc-ask.pc-ask:is(:hover,:focus-visible,.gpfocus){background:linear-gradient(to right,#8ed629,#6aa621)}
#pricecheck-box [hidden]{display:none!important}
#pricecheck-box .pc-proton{background:var(--pc-tier,#ffffff26);color:var(--pc-tier-text,#fff)}
#pricecheck-box .pc-sites{display:grid;gap:4px;margin-top:12px}
#pricecheck-box .pc-site{display:grid;grid-template-columns:120px minmax(0,1fr) minmax(0,1fr);gap:4px 12px;width:100%;padding:6px 10px;border-radius:2px;background:#0000004d;text-align:left}
#pricecheck-box .pc-note{margin-top:10px;color:#dfe6ee;font-size:14px;line-height:1.45}
@container (min-width:560px){#pricecheck-box .pc-main{grid-template-columns:auto minmax(0,1fr)}#pricecheck-box .pc-graph{height:210px}#pricecheck-box .pc-sales{grid-column:1/-1}#pricecheck-box .pc-main>:last-child:nth-child(2){grid-column:auto}}
@container (min-width:960px){#pricecheck-box .pc-main{grid-template-columns:auto minmax(0,1.15fr) minmax(0,1fr)}#pricecheck-box .pc-main:not(:has(>:nth-child(3))){grid-template-columns:auto minmax(0,1fr)}#pricecheck-box .pc-graph{height:190px}#pricecheck-box .pc-sales{grid-column:auto}#pricecheck-box .pc-links{flex:0 1 auto}}
`;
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
})(DFL, SP_REACT);
