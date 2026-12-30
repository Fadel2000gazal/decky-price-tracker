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
