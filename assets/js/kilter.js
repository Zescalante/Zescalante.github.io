/* Kilter Board charts. Reads data/kilter.json if it exists:
   { "updated": "2026-12-19",
     "sends": [ { "date": "2026-11-03", "grade": "V5" }, ... ] }
   With no file yet, the section shows a "coming soon" state. */
{
  const pyr = document.getElementById('pyramid');
  const mon = document.getElementById('monthly');
  const sync = document.getElementById('syncText');

  const css = getComputedStyle(document.documentElement);
  const acc = css.getPropertyValue('--accent').trim(), mut = css.getPropertyValue('--muted').trim(), ink = css.getPropertyValue('--ink').trim();

  const NS = 'http://www.w3.org/2000/svg';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const vnum = g => parseInt(String(g).replace(/\D/g, ''), 10);
  const node = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const label = (parent, x, y, s, anchor) => { const t = node('text', { x, y, 'text-anchor': anchor || 'start' }, parent); t.textContent = s; return t; };

  const drawSky = sends => {
    const last = new Date(sends[sends.length - 1].date + 'T12:00');
    const t0 = new Date(last.getFullYear(), last.getMonth() - 23, 1).getTime();
    const t1 = new Date(last.getFullYear(), last.getMonth() + 1, 1).getTime();
    const pts = [];
    for (const s of sends) {
      const t = new Date(s.date + 'T12:00').getTime(), v = vnum(s.grade);
      if (t >= t0 && t < t1 && Number.isFinite(v)) pts.push({ t, v, d: new Date(t) });
    }
    mon.innerHTML = '';
    if (!pts.length) { empty(mon, 'No sends in the last 24 months'); return; }

    const sorted = pts.map(p => p.v).sort((a, b) => a - b);
    const vmin = Math.max(0, sorted[Math.floor(sorted.length * 0.02)] - 1);
    const vmax = sorted[sorted.length - 1] + 1;

    const W = Math.max(280, mon.clientWidth), narrow = W < 460;
    /* fill the panel's height when it sits beside the taller pyramid panel */
    const panel = mon.closest('.panel');
    const avail = panel ? panel.getBoundingClientRect().bottom - mon.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).paddingBottom) : 0;
    const H = narrow ? 200 : Math.round(Math.max(230, Math.min(420, avail))), ml = 34, mr = 6, mt = 10, mb = 22;
    const iw = W - ml - mr, ih = H - mt - mb;
    const X = t => ml + iw * (t - t0) / (t1 - t0);
    const Y = v => mt + ih - ih * (v - vmin) / (vmax - vmin);
    const band = ih / (vmax - vmin);

    const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, class: 'sky', role: 'img',
      'aria-label': `Every Kilter send in the last 24 months, plotted by date and V-grade, with the monthly median grade as a line` }, mon);

    /* grade gridlines */
    const step = vmax - vmin > 8 ? 2 : 1;
    for (let v = Math.ceil(vmin + 0.5); v < vmax; v++) {
      node('line', { x1: ml, x2: W - mr, y1: Y(v), y2: Y(v), class: 'sky-grid' }, svg);
      if ((v - Math.ceil(vmin + 0.5)) % step === 0 || v === vmax - 1) label(svg, ml - 6, Y(v) + 4, 'V' + v, 'end');
    }
    /* month ticks */
    const every = narrow ? 6 : 3;
    for (let i = 0; i < 24; i++) {
      const d = new Date(last.getFullYear(), last.getMonth() - 23 + i, 1);
      if (d.getMonth() % every) continue;
      const txt = d.getMonth() === 0 ? `${MON[0]} ’${String(d.getFullYear()).slice(2)}` : MON[d.getMonth()];
      label(svg, X(new Date(d.getFullYear(), d.getMonth(), 15).getTime()), H - 6, txt, 'middle');
    }

    /* stars: brighter and larger for harder sends; fixed-seed jitter so they don't move on redraw */
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lo = vmin + 1, span = Math.max(1, vmax - 1 - lo);
    const stars = node('g', {}, svg);
    for (const p of pts) {
      const k = Math.min(1, Math.max(0, (p.v - lo) / span));
      node('circle', {
        cx: (X(p.t) + (rnd() - .5) * 3).toFixed(1), cy: (Y(p.v) + (rnd() - .5) * band * .8).toFixed(1),
        r: (.9 + 1.6 * k).toFixed(2), class: k > .7 ? 'sky-star hot' : 'sky-star', 'fill-opacity': (.18 + .72 * k).toFixed(2)
      }, stars);
    }

    /* monthly median line, broken across months with no sends */
    const months = [];
    for (let i = 0; i < 24; i++) months.push({ d: new Date(last.getFullYear(), last.getMonth() - 23 + i, 15), gs: [] });
    for (const p of pts) months[(p.d.getFullYear() - months[0].d.getFullYear()) * 12 + p.d.getMonth() - months[0].d.getMonth()].gs.push(p.v);
    let path = '', pen = false;
    for (const m of months) {
      if (!m.gs.length) { pen = false; continue; }
      const g = m.gs.slice().sort((a, b) => a - b), med = g[Math.floor(g.length / 2)];
      m.med = med;
      path += `${pen ? 'L' : 'M'}${X(m.d.getTime()).toFixed(1)},${Y(med).toFixed(1)}`; pen = true;
    }
    node('path', { d: path, class: 'sky-median' }, svg);

    /* hover / tap: one column per month, with a tooltip showing the month's count and median */
    const tip = document.createElement('div'); tip.className = 'sky-tip'; tip.hidden = true;
    const tipHead = document.createElement('b'), tipBody = document.createElement('span');
    tip.append(tipHead, tipBody); mon.appendChild(tip);
    const dot = node('circle', { r: 3.5, class: 'sky-dot', visibility: 'hidden' }, svg);
    const hit = node('g', {}, svg), colW = iw / 24;
    const show = (m, r) => {
      tipHead.textContent = `${MON[m.d.getMonth()]} ${m.d.getFullYear()}`;
      tipBody.textContent = m.gs.length ? `${m.gs.length} send${m.gs.length === 1 ? '' : 's'} · median V${m.med}` : 'No sends logged';
      tip.hidden = false;
      if (m.gs.length) { dot.setAttribute('cx', X(m.d.getTime())); dot.setAttribute('cy', Y(m.med)); dot.setAttribute('visibility', 'visible'); }
      else dot.setAttribute('visibility', 'hidden');
      const box = mon.getBoundingClientRect(), col = r.getBoundingClientRect();
      const x = col.left + col.width / 2 - box.left, w = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(box.width - w, x - w / 2)) + 'px';
      const yTop = (m.gs.length ? Y(m.med) * box.width / W : 0) - tip.offsetHeight - 12;
      tip.style.top = Math.max(0, yTop) + 'px';
    };
    const hide = () => { tip.hidden = true; dot.setAttribute('visibility', 'hidden'); hit.querySelectorAll('.on').forEach(e => e.classList.remove('on')); };
    months.forEach((m, i) => {
      const r = node('rect', { x: ml + colW * i, y: mt, width: colW, height: ih, class: 'sky-hit' }, hit);
      r.addEventListener('pointerenter', () => { hit.querySelectorAll('.on').forEach(e => e.classList.remove('on')); r.classList.add('on'); show(m, r); });
      r.addEventListener('pointerdown', () => { r.classList.add('on'); show(m, r); });
    });
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  };

  const empty = (box, text) => { box.innerHTML = ''; const d = document.createElement('div'); d.className = 'empty'; d.textContent = text; box.append(d); };

  const render = data => {
    const sends = (data.sends || []).filter(s => s && s.grade && s.date);
    if (!sends.length) throw new Error('no sends');
    sync.textContent = `Kilter logbook · ${sends.length} sends · updated ${data.updated || ''}`;
    document.getElementById('syncDot').hidden = false;

    /* pyramid */
    const counts = {};
    for (const s of sends) { const g = String(s.grade); counts[g] = (counts[g] || 0) + 1; }
    const gnum = g => parseFloat(String(g).replace(/[^\d.]/g, '')) || 0;
    const grades = Object.keys(counts).sort((a, b) => gnum(b) - gnum(a));
    const max = Math.max(...Object.values(counts));
    pyr.innerHTML = '';
    for (const g of grades) {
      const row = document.createElement('div'); row.className = 'pyr-row';
      const lab = document.createElement('span'); lab.textContent = g;
      const bar = document.createElement('div'); bar.className = 'pyr-track';
      const fill = document.createElement('i'); fill.style.width = (100 * counts[g] / max) + '%';
      bar.append(fill);
      const n = document.createElement('span'); n.textContent = counts[g];
      row.append(lab, bar, n); pyr.append(row);
    }

    /* sky map: every send in the last 24 months, by date and grade */
    drawSky(sends);
    if (!window.__kilterSkyResize) {
      let t; window.__kilterSkyResize = true;
      window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => drawSky(sends), 150); });
    }
  };

  fetch('data/kilter.json', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(() => {
      sync.textContent = 'Kilter logbook · syncing soon';
      empty(pyr, 'Grade pyramid coming soon');
      empty(mon, 'Sky map coming soon');
    });
}
