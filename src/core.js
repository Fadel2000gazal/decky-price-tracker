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
