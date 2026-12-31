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
    showGraph: true, showList: true, showEditions: true, mainLink: 'SteamDB', ownUrl: '', email: '', showSteamDb: true, linkOpen: true,
    linkItad: false, linkGg: false
  };
  const DAY = 864e5;
  // Website buttons. "all" means it also works for packages and bundles.
  const LINKS = [
    { on: 'showSteamDb', name: 'SteamDB', text: 'Full history on SteamDB', all: true, url: (k) => `https://steamdb.info/${k}/` },
    // Open-SteamDB: the game's page when it has one, else its own request form with the game filled in.
    { on: 'linkOpen', name: 'Open-SteamDB', when: 'found', url: (k) => `https://steam.s-db.org/${k}` },
    { on: 'linkOpen', name: 'Open-SteamDB', when: 'missing', text: 'Ask Open-SteamDB to add this game', url: (k) => `https://steam.s-db.org/request?id=${k.slice(4)}` },
    { on: 'linkItad', name: 'IsThereAnyDeal', all: true, url: (k) => `https://isthereanydeal.com/steam/${k}/` },
    { on: 'linkGg', name: 'GG.deals', all: true, url: (k) => `https://gg.deals/steam/${k}/` }
  ];
  // Steam's big sales, from Valve's own calendar (they start and end at 10:00 Pacific time).
  const BIG_SALES = [
    ['Autumn Sale', '2026-10-01T17:00Z', '2026-10-08T17:00Z'], ['Winter Sale', '2026-12-17T18:00Z', '2027-01-04T18:00Z'],
    ['Spring Sale', '2027-03-18T17:00Z', '2027-03-25T17:00Z'], ['Summer Sale', '2027-06-24T17:00Z', '2027-07-08T17:00Z']
  ].map(([name, a, b]) => ({ name, start: Date.parse(a), end: Date.parse(b) }));

  // Reads the big sale dates from the text of Steam's own page for developers. Anything odd is left out.
  function readSales(html) {
    const text = String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/&[nm]dash;|[\u2013\u2014]/g, '-').replace(/\s+/g, ' ');
    const day = '([A-Z][a-z]+ \\d{1,2},? \\d{4}|\\d{1,2} [A-Z][a-z]+,? \\d{4})';
    const found = [];
    for (const m of text.matchAll(new RegExp(`(Spring|Summer|Autumn|Winter) Sale \\d{4}[ |:]{1,5}${day} ?- ?${day}`, 'g'))) {
      const [start, end] = [m[2], m[3]].map(saleHour);
      if (start && end - start >= 3 * DAY && end - start <= 25 * DAY) found.push({ name: m[1] + ' Sale', start, end });
    }
    return found;
  }

  // Steam's sales start and end at 10 in the morning in Seattle, which is 17:00 or 18:00 UTC.
  function saleHour(text) {
    const base = Date.parse(text.replace(',', '') + ' 17:00 UTC');
    if (!base) return 0;
    const hour = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(base);
    return +hour === 10 ? base : base + 36e5;
  }

  // New dates win over the built-in ones when Steam moves a sale.
  function addSales(list) {
    for (const x of list) {
      if (!x || !(x.start > 0) || !(x.end > x.start) || !/^(Spring|Summer|Autumn|Winter) Sale$/.test(x.name)) continue;
      const i = BIG_SALES.findIndex((b) => b.name === x.name && Math.abs(b.start - x.start) < 90 * DAY);
      if (i < 0) BIG_SALES.push({ name: x.name, start: x.start, end: x.end });
      else BIG_SALES[i] = { name: x.name, start: x.start, end: x.end };
    }
    BIG_SALES.sort((a, b) => a.start - b.start);
    return BIG_SALES;
  }

  // A guess, never a promise: first the game's own rhythm, then what it did in Steam's big sales.
  function guessNext(sales, first, time, tracked, date) {
    const starts = [];
    sales.forEach((x, i) => { if (!i || sales[i - 1].end !== x.p.t) starts.push(x.start || x.p.t); });
    const next = BIG_SALES.find((x) => x.start > time);
    const gaps = starts.slice(1).map((t, i) => t - starts[i]).slice(-6);
    if (gaps.length >= 3) {
      const middle = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
      const steady = gaps.filter((g) => Math.abs(g - middle) <= middle * 0.3).length >= gaps.length * 0.7;
      const at = starts[starts.length - 1] + middle;
      if (steady && at > time + DAY && !(next && at > next.start - 7 * DAY)) return `maybe around ${date(at)}`;
      if (steady && at <= time + DAY && time - at < middle / 2 && !sales[sales.length - 1].live) return 'maybe soon';
    }
    if (!next) return 'not enough prices to guess yet';
    const past = BIG_SALES.filter((x) => x.start >= first && x.start + DAY < time);
    const joined = past.filter((x) => sales.some((o) => (o.start || o.p.t) < x.end && (o.end || time) > x.start + DAY)).length;
    if (joined >= 2 && joined >= past.length * 0.7) return `likely in the ${next.name}`;
    if (tracked && past.length && joined < past.length * 0.5) return 'hard to say, it missed big sales before';
    return `maybe in the ${next.name}`;
  }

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
      .map((l) => ({ name: l.name, text: l.text || 'See it on ' + l.name, url: l.url(key), ask: l.when === 'missing', main: l.name === s.mainLink }));
    if (own) list.push({ name: 'own', text: 'See it on ' + own, url: s.ownUrl.replaceAll('{id}', key.slice(4)), main: s.mainLink === 'own' });
    // With many buttons, the ones after the main one only say the name, so they fit in one row.
    if (list.length > 2) list.filter((l) => !l.ask && !l.main).forEach((l) => { l.text = l.name === 'own' ? own : l.name; });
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

  // When a game comes out, as exact as Steam says it: a day, a month, a quarter or only a year.
  function releaseText(release, date) {
    const t = (release.steam_release_date || 0) * 1000, d = new Date(t), year = d.getUTCFullYear();
    if (!t) return '';
    const month = d.toLocaleString('en', { month: 'long', timeZone: 'UTC' });
    const text = { date_full: date(t), date_month: `${month} ${year}`, date_quarter: `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${year}`, date_year: `${year}` }[release.coming_soon_display];
    return text ? ` It is planned for ${text}.` : '';
  }

  // The box for everything without a price: games that are not out yet, demos, free games, and what Steam does not sell here.
  function noPrice(key, item, best, s, page, missing) {
    const place = COUNTRIES[s.country] || s.country;
    if (item?.type === 1) {
      const full = +item.related_items?.parent_appid;
      return {
        message: 'This is a free demo, so it has no price.', note: '',
        links: full ? [{ name: 'full', text: 'See the full game', url: `https://store.steampowered.com/app/${full}/`, main: true }] : makeLinks(key, s, page)
      };
    }
    const free = item?.is_free || (best && +best.final_price_in_cents === 0);
    const soon = item?.release?.is_coming_soon;
    // Before the release a game can already be asked for, so its history starts on the first day it has a price.
    if (soon && !free && missing && !item.type) page = 'missing';
    return {
      message: soon ? (free ? 'This is not out yet. It will be free on Steam.' : 'This is not out yet, so Steam shows no price.') + releaseText(item.release, dateWriter(s.dateFormat))
        : free ? 'Free on Steam.'
        : item?.success === 1 && !best ? `Steam does not sell this on its own in ${place}.` : `Steam shows no price for this in ${place}.`,
      note: page === 'missing' ? 'Open-SteamDB does not track this game yet.' : '',
      links: makeLinks(key, s, page)
    };
  }

  function makeReport(key, item, archive, seen, s, time, missing) {
    const base = { key, position: s.position };
    const best = item && item.success === 1 ? item.best_purchase_option : null;
    if (!best || !(+best.final_price_in_cents > 0)) {
      const page = archive ? 'found' : '';
      return { ...base, ...noPrice(key, item, best, s, page, missing) };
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
    // Prices from long before that day mean Early Access or an early pre-order, which can have older prices we never saw.
    const whole = released > 0 && first <= released + 2 * DAY && first > released - 30 * DAY;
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
      badge = now.cut ? { text: today ? 'On sale now' : whole ? 'All-time low' : `Lowest since ${since}`, color: today ? GREY : GREEN }
        : { text: today ? 'First price saved today' : whole ? 'Never been on sale' : `No sale since ${since}`, color: GREY };
    } else if (now.price < low.price - 0.005) {
      const rare = time - low.t > 1.5 * 365 * DAY || now.price <= low.price / 2;
      badge = whole ? { text: rare ? 'New historical low, rare' : 'New historical low', color: rare ? SKY : BLUE } : { text: `New low since ${since}`, color: BLUE };
    } else if (same(now.price, low.price) && now.cut) badge = { text: whole ? 'Matches all-time low' : `Matches low since ${since}`, color: GREEN };
    else if (now.cut && recent(2)) badge = { text: 'Current 2-year low', color: PURPLE };
    else if (now.cut && recent(1)) badge = { text: 'Current 1-year low', color: PURPLE };
    else if (now.price > low.price + 0.005) badge = { text: `Low was ${money(low.price)}${low.cut ? ` at -${low.cut}%` : ''}`, color: GREY };
    else badge = { text: whole ? 'Never been on sale' : `No sale since ${since}`, color: GREY };

    // The day a sale started. Seen late: known only for Steam's big sales, when the end day fits too.
    const startOf = (p, end) => {
      if (!p.late) return p.t;
      const big = p.cut && end && BIG_SALES.find((x) => p.t >= x.start && p.t < x.end && Math.abs(end - x.end) <= 1.5 * DAY);
      return big ? big.start : null;
    };
    const sales = [];
    points.forEach((p, i) => {
      if (!p.cut) return;
      const live = i === points.length - 1;
      const end = live ? null : until(i);
      const start = startOf(p, end || p.end);
      sales.push({ p, live, end, start, name: saleName(p, end || p.end), days: Math.max(1, Math.round(((end || time) - (start || p.t)) / DAY)) });
    });
    const bottom = Math.min(...points.map((p) => p.price));
    const plural = (n, late) => `${n}${late ? '+' : ''} day${n === 1 && !late ? '' : 's'}`;
    const facts = [];
    const lowAll = low && low.price <= now.price + 0.005 ? low : current;
    if (low || now.cut) facts.push([whole ? 'All-time low' : 'Low since ' + since, lowAll === current ? `${money(now.price)}, today` : `${money(lowAll.price)}, ${date(lowAll.t)}`]);
    const live = sales.find((x) => x.live);
    if (live && now.end) facts.push([(live.name === 'Special deal' ? 'Sale' : live.name) + ' ends', date(now.end)]);
    const before = sales.filter((x) => !x.live).pop();
    if (before) facts.push([live ? 'Sale before this' : 'Last sale', `${withCut(before.p)}, ${date(before.start || before.p.t)}`]);
    else if (now.cut && now.regular) facts.push(['Full price', money(now.regular)]);
    const next = BIG_SALES.find((x) => x.start > time);
    if (next) facts.push(['Next big Steam sale', `${next.name}, ${date(next.start)}`]);
    facts.push(['Predicted next sale', guessNext(sales, first, time, !!archive, date)]);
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
    // When a sale ends or ended, with the days left or how long it was. Nobody looked for a while after it: not known.
    const endText = (x) => {
      const at = x.live ? x.p.end : points[points.indexOf(x.p) + 1].late ? null : x.end;
      if (!at) return 'Not known';
      if (x.live) return `${date(at)} (${at - time < DAY ? 'last day' : plural(Math.round((at - time) / DAY)) + ' left'})`;
      return date(at) + (x.start ? ` (${plural(x.days)})` : '');
    };
    const when = (p, i) => {
      const end = until(i), start = startOf(p, end || p.end);
      if (!end && !p.cut) return `Since ${date(p.t)}`;
      if (!end) return p.end ? (start ? `${date(start)} to ${date(p.end)}` : `On sale until ${date(p.end)}`) : start ? `Since ${date(start)}` : 'On sale now';
      if (points[i + 1].late) return start ? `Since ${date(start)}, end not known` : 'Dates not known';
      return start ? `${date(start)} to ${date(end)}, ${plural(Math.max(1, Math.round((end - start) / DAY)))}` : `Until ${date(end)}`;
    };
    const editions = [];
    for (const o of (s.showEditions && item.purchase_options) || []) {
      const id = o.packageid ? 'sub/' + o.packageid : 'bundle/' + o.bundleid;
      if (id === key || (o.packageid && o.packageid === best.packageid) || (o.bundleid && o.bundleid === best.bundleid) || !o.formatted_final_price) continue;
      let name = o.purchase_option_name || '';
      if (item.type !== 4 && item.name && name.startsWith(item.name + ' ')) name = name.slice(item.name.length).replace(/^[\s:–-]+/, '');
      editions.push({ name: name || 'Other edition', price: o.formatted_final_price + (o.discount_pct ? ` (-${o.discount_pct}%)` : '') });
    }
    return {
      ...base, now: best.formatted_final_price, cut: now.cut, badge, facts, end: time, range: s.span, rows: s.rows, monthFirst: s.dateFormat === 'MDY',
      showGraph: s.showGraph, showList: s.showList, others: editions.slice(0, 3),
      points: points.map((p, i) => ({ t: p.t, price: p.price, cut: p.cut, name: title(p, i), text: withCut(p), when: when(p, i) })),
      sales: sales.reverse().map((x) => ({
        end: x.end || time, low: same(x.p.price, bottom),
        cells: [x.name, x.start ? date(x.start) : 'Not known', endText(x), withCut(x.p)]
      })),
      tabs: RANGES.map(([name, days]) => ({ name, from: days ? time - days * DAY : 0, ready: !days || days * DAY < age })),
      early: !!item.release?.is_early_access,
      links: makeLinks(key, s, page),
      top: archive ? '' : 'No past prices yet',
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

  // Waits until Steam has finished building the page. Adding things earlier can make Steam redraw
  // it, and that would throw away HowLongToBeat's box. Pictures and videos may still be loading: waiting
  // for those took seconds. Steam's scripts leave a mark on the parts they finished, so this looks for that.
  // Without a mark: 1.5 seconds after everything has loaded, as before.
  async function settled() {
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    const built = (e) => !!e && [e, e.firstElementChild].some((x) => x && Object.keys(x).some((k) => k.startsWith('__reactFiber')));
    const start = performance.now();
    let since = 0;
    while (performance.now() - start < 9500) {
      if (document.readyState !== 'loading') {
        const bar = document.querySelector('#summaryBarTop, [data-featuretarget="summary-bar-top"]');
        const ready = bar ? built(bar) : [...document.querySelectorAll('[data-featuretarget]')].some(built);
        since = ready ? since || performance.now() : 0;
        if (since && performance.now() - since >= 600) return true;
        const loaded = performance.getEntriesByType('navigation')[0]?.loadEventEnd || 0;
        if (loaded && performance.now() - loaded >= 1500) return true;
      }
      await wait(100);
    }
    return true;
  }

  function drawBox(r, css, place, settled) {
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
    const show = async (tries) => {
      const v = place(r.key, r.position, box, tries <= 0 && !r.quick);
      if (v !== 'noplace' || tries <= 0) return v;
      await new Promise((done) => setTimeout(done, 200));
      return show(tries - 1);
    };
    const button = (cls, text, run) => {
      const b = make('button', cls, text);
      b.type = 'button';
      b.addEventListener('click', run);
      return b;
    };

    const head = make('div', 'pc-head');
    const title = make('h2', '', 'Steam price history');
    if (r.early) title.append(make('span', 'pc-early', 'Early Access'));
    head.append(title);
    body.append(head);
    const addLinks = (to) => {
      const links = make('div', 'pc-links');
      links.setAttribute('data-panel', '{"flow-children":"row"}');
      r.links.forEach((l) => {
        const b = button(l.ask ? 'pc-link pc-ask' : l.main ? 'pc-db' : 'pc-link', l.text, () => { location.href = l.url; });
        links.append(b);
      });
      to.append(links);
    };
    if (r.message) {
      box.setAttribute('data-panel', r.links?.length ? '{"type":"PanelGroup"}' : '{"focusable":true}');
      body.append(make('p', 'pc-msg', r.note ? r.message + ' ' + r.note : r.message));
      if (r.links?.length) {
        const foot = make('div', 'pc-foot');
        addLinks(foot);
        body.append(foot);
      }
      return settled().then(() => show(r.quick ? 0 : 40));
    }
    box.setAttribute('data-panel', '{"type":"PanelGroup"}');

    if (r.top) body.append(make('div', 'pc-top', r.top));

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
      ['Sale', 'Start', 'End', 'Price'].forEach((c) => top.append(make('th', '', c)));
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
      other.append(make('span', 'pc-dim', 'Other editions'));
      r.others.forEach((o) => {
        const s = make('span', '', o.name + ' ');
        s.append(make('b', '', o.price));
        other.append(s);
      });
    }
    foot.append(other);
    if (r.links.length) addLinks(foot);
    body.append(foot);
    if (r.note) body.append(make('p', 'pc-note', r.note));
    return settled().then(() => show(r.quick ? 0 : 40));
  }

  // Open-SteamDB's request form, opened with our button. Fills in what the user saved in the settings.
  // It never sends anything: the user checks it and presses Send, and the site's own human check stays as it is.
  function fillRequest(email) {
    const form = document.querySelector('form.ask');
    if (!form) return 'done';
    if (form.dataset.pricecheck) {
      const type = form.dataset.type;
      delete form.dataset.type;
      return type ? type : form.dataset.mail ? 'mail:' + form.dataset.mail : 'done';
    }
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
    form.addEventListener('submit', () => { if (mail.value.trim() && mail.checkValidity()) { form.dataset.mail = mail.value.trim(); form.dataset.type = 'sent'; } });
    // Pressing the box again opens the Steam keyboard again.
    mail.addEventListener('click', () => { form.dataset.type = 'type'; });
    // Always the email box: with the Steam keyboard open, Enter sends the form, so no mouse is needed.
    form.scrollIntoView({ block: 'start' });
    mail.focus({ preventScroll: true });
    if (mail.getBoundingClientRect().bottom > innerHeight * 0.5) mail.scrollIntoView({ block: 'center' });
    return 'type';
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
#pricecheck-box .pc-top{margin:0 0 9px;padding:6px 10px;border-left:3px solid #e5b143;background:#0003;color:#fff;font-size:15px;font-weight:700;line-height:1.35}
#pricecheck-box .pc-early{margin-left:10px;padding:2px 8px;border-radius:2px;background:#ffffff26;color:#fff;font-size:12px;font-weight:700;text-transform:none;white-space:nowrap}
#pricecheck-box .pc-note{margin-top:10px;color:#dfe6ee;font-size:14px;line-height:1.45}
@container (min-width:460px) and (max-width:1199.9px){#pricecheck-box .pc-left{max-width:none;display:grid;grid-template-columns:auto minmax(0,auto);grid-template-rows:auto 1fr;justify-content:space-between;justify-items:start;gap:0 24px}#pricecheck-box .pc-left dl{grid-column:2;grid-row:1/3}}
@container (min-width:1200px){#pricecheck-box .pc-main{grid-template-columns:auto minmax(0,1.15fr) minmax(0,1fr)}#pricecheck-box .pc-main:not(:has(>:nth-child(3))){grid-template-columns:auto minmax(0,1fr)}#pricecheck-box .pc-graph{height:190px}#pricecheck-box .pc-sales{grid-column:auto}#pricecheck-box .pc-links{flex:0 1 auto}}
`;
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
})(DFL, SP_REACT);
