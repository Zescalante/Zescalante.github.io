/* Research viewer: cluster cutout + radial surface-brightness profiles.
   Each cluster can have several bands; picking a band swaps the image and
   highlights that band's profile. Hovering the plot or the image draws that
   semi-major axis on the image. */
{
  const C = window.CLUSTERS;
  const tabs = document.getElementById('tabs');
  const bandRow = document.getElementById('bands');
  const img = document.getElementById('clusterImg');
  const ov = document.getElementById('imgOverlay');
  const wrap = document.getElementById('imgWrap');
  const svg = document.getElementById('profile');
  const readout = document.getElementById('readout');
  const NS = 'http://www.w3.org/2000/svg';
  const BAND_COLORS = { u: '#b18cff', g: '#6fa8ff', r: '#ff8a7a', i: '#c79bff', z: '#e3b55b', y: '#f0d28a' };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* angular scale, flat ΛCDM H0=70, Ωm=0.3 (used only if kpcPerArcsec isn't given) */
  const kpcPerArcsec = z => {
    const n = 400; let sum = 0;
    for (let i = 0; i <= n; i++) {
      const zz = z * i / n, E = Math.sqrt(0.3 * (1 + zz) ** 3 + 0.7);
      sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) / E;
    }
    return (299792.458 / 70) * sum * (z / n) / 3 / (1 + z) * 1000 * Math.PI / 180 / 3600;
  };

  for (const c of C) {
    const decMid = (c.dec[0] + c.dec[1]) / 2 * Math.PI / 180;
    c.kpa = c.kpcPerArcsec || kpcPerArcsec(c.z);
    c.wKpc = Math.abs(c.ra[0] - c.ra[1]) * Math.cos(decMid) * 3600 * c.kpa;
    c.hKpc = Math.abs(c.dec[0] - c.dec[1]) * 3600 * c.kpa;
    c.bx = (c.ra[0] - c.bcg[0]) / (c.ra[0] - c.ra[1]);
    c.by = (c.dec[0] - c.bcg[1]) / (c.dec[0] - c.dec[1]);
  }

  let cur = C[0], band = null, sc = null;
  const hasProfiles = () => cur.bands.some(b => b.profile && b.profile.length);
  const color = b => BAND_COLORS[b.band] || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();

  const muAt = (b, r) => {
    const p = b.profile; if (!p || !p.length || r < p[0][0] || r > p[p.length - 1][0]) return null;
    for (let i = 1; i < p.length; i++) if (r <= p[i][0]) {
      const t = (Math.log(r) - Math.log(p[i - 1][0])) / (Math.log(p[i][0]) - Math.log(p[i - 1][0]));
      return p[i - 1][1] + t * (p[i][1] - p[i - 1][1]);
    }
    return null;
  };

  /* isophote geometry at semi-major axis a (kpc): display angle (deg, CCW from +x) and axis ratio.
     Interpolated in log(a) between fitted isophotes; held at the end values outside them. */
  const shapeAt = (b, a) => {
    const s = b.shape; if (!s || !s.length || cur.showShape === false) return { ang: 0, q: 1 };
    let pa, e;
    if (a <= s[0][0]) [, pa, e] = s[0];
    else if (a >= s[s.length - 1][0]) [, pa, e] = s[s.length - 1];
    else for (let i = 1; i < s.length; i++) if (a <= s[i][0]) {
      const t = (Math.log(a) - Math.log(s[i - 1][0])) / (Math.log(s[i][0]) - Math.log(s[i - 1][0]));
      pa = s[i - 1][1] + t * (s[i][1] - s[i - 1][1]); e = s[i - 1][2] + t * (s[i][2] - s[i - 1][2]); break;
    }
    return { ang: pa * 180 / Math.PI, q: 1 - e };
  };
  /* semi-major axis of the isophote passing through offset (dx, dy) kpc, y up */
  const smaThrough = (b, dx, dy) => {
    let a = Math.max(1, Math.hypot(dx, dy));
    if (!b.shape || cur.showShape === false) return a;
    for (let k = 0; k < 8; k++) {
      const { ang, q } = shapeAt(b, a), th = ang * Math.PI / 180;
      const u = dx * Math.cos(th) + dy * Math.sin(th), v = -dx * Math.sin(th) + dy * Math.cos(th);
      a = Math.max(1, Math.hypot(u, v / q));
    }
    return a;
  };

  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  };

  function draw() {
    const Wd = Math.max(260, svg.clientWidth), Ht = Math.max(220, svg.clientHeight);
    svg.setAttribute('viewBox', `0 0 ${Wd} ${Ht}`);
    svg.replaceChildren();
    const P = { l: 50, r: 12, t: 12, b: 36 };
    const profs = cur.bands.filter(b => b.profile && b.profile.length);
    const rMax = Math.min(cur.wKpc, cur.hKpc) / 2;
    let r0 = 3, r1 = Math.max(50, rMax), m0 = 18, m1 = 30;
    if (profs.length) {
      const all = profs.flatMap(b => b.profile);
      r0 = Math.min(...all.map(p => p[0])) / 1.3; r1 = Math.max(...all.map(p => p[0])) * 1.3;
      m0 = Math.floor(Math.min(...all.map(p => p[1])) - 0.5);
      m1 = Math.ceil(Math.max(...profs.map(b => b.mulim)) + 1);
    }
    const lr0 = Math.log10(r0), lr1 = Math.log10(r1);
    const X = r => P.l + (Math.log10(r) - lr0) / (lr1 - lr0) * (Wd - P.l - P.r);
    const Y = m => P.t + (clamp(m, m0, m1) - m0) / (m1 - m0) * (Ht - P.t - P.b);
    const Rx = x => 10 ** (lr0 + (x - P.l) / (Wd - P.l - P.r) * (lr1 - lr0));
    sc = { X, Y, r0, r1, m0, m1 };
    const css = getComputedStyle(document.documentElement);
    const mut = css.getPropertyValue('--muted').trim(), line = css.getPropertyValue('--line').trim(), bg = css.getPropertyValue('--bg').trim();
    const txt = { fill: mut, 'font-size': 11, 'font-family': 'IBM Plex Mono, monospace' };

    const stepMu = (m1 - m0) > 8 ? 2 : 1;
    for (let m = Math.ceil(m0 / stepMu) * stepMu; m <= m1; m += stepMu) {
      svg.append(el('line', { x1: P.l, x2: Wd - P.r, y1: Y(m), y2: Y(m), stroke: line }));
      svg.append(el('text', { ...txt, x: P.l - 8, y: Y(m) + 4, 'text-anchor': 'end' }, m));
    }
    for (const r of [1, 3, 10, 30, 100, 300, 1000]) if (r >= r0 && r <= r1) {
      svg.append(el('line', { y1: P.t, y2: Ht - P.b, x1: X(r), x2: X(r), stroke: line }));
      svg.append(el('text', { ...txt, x: X(r), y: Ht - P.b + 16, 'text-anchor': 'middle' }, r));
    }
    svg.append(el('text', { ...txt, x: Wd - P.r, y: Ht - 4, 'text-anchor': 'end' }, 'semi-major axis (kpc)'));
    const yMid = (Ht - P.b) / 2;
    svg.append(el('text', { ...txt, x: 10, y: yMid, transform: `rotate(-90 10 ${yMid})`, 'text-anchor': 'middle' }, 'μ (mag/arcsec²)'));

    if (band.mulim >= m0 && band.mulim <= m1) {
      svg.append(el('line', { x1: P.l, x2: Wd - P.r, y1: Y(band.mulim), y2: Y(band.mulim), stroke: color(band), 'stroke-opacity': .7, 'stroke-dasharray': '4 4' }));
      svg.append(el('text', { ...txt, fill: color(band), x: P.l + 6, y: Y(band.mulim) - 6 }, `μ_lim,${band.band} = ${band.mulim.toFixed(1)}`));
    }

    if (profs.length) {
      /* other bands faint, selected band last and bright */
      const order = [...profs.filter(b => b !== band), ...profs.filter(b => b === band)];
      for (const b of order) {
        const sel = b === band, col = color(b), g = el('g', { opacity: sel ? 1 : .28 });
        const pts = b.profile.filter(p => p[1] <= m1);
        g.append(el('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(''), fill: 'none', stroke: col, 'stroke-width': sel ? 1.4 : 1, 'stroke-opacity': .6 }));
        for (const [r, m, e] of pts) {
          if (sel && e) g.append(el('line', { x1: X(r), x2: X(r), y1: Y(m - e), y2: Y(m + e), stroke: col, 'stroke-width': 1.1 }));
          const below = m > b.mulim;  /* fainter than the limit: open marker */
          g.append(el('circle', { cx: X(r), cy: Y(m), r: sel ? 3.2 : 2.4, fill: below ? bg : col, stroke: col, 'stroke-width': below ? 1.3 : 0 }));
        }
        svg.append(g);
      }
    } else {
      svg.append(el('text', { x: (P.l + Wd - P.r) / 2, y: yMid, 'text-anchor': 'middle', fill: mut, 'font-size': 14, 'font-family': 'IBM Plex Sans, sans-serif' }, 'Measured profile coming soon'));
      svg.append(el('text', { ...txt, x: (P.l + Wd - P.r) / 2, y: yMid + 22, 'text-anchor': 'middle' }, 'Hover the image to measure radius'));
    }

    const g = el('g', { id: 'cursor', style: 'display:none' });
    g.append(el('line', { id: 'cx', y1: P.t, y2: Ht - P.b, stroke: color(band), 'stroke-opacity': .5 }));
    g.append(el('circle', { id: 'cd', r: 5.5, fill: color(band), stroke: '#000', 'stroke-width': 1.5 }));
    svg.append(g);
    const hit = el('rect', { x: P.l, y: P.t, width: Wd - P.l - P.r, height: Ht - P.t - P.b, fill: 'transparent' });
    const move = e => { const b = svg.getBoundingClientRect(); setRadius(clamp(Rx((e.clientX - b.left) * Wd / b.width), r0, r1)); };
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', clear);
    svg.append(hit);
  }

  function setRadius(r) {
    const col = color(band);
    const { ang, q } = shapeAt(band, r);
    ov.replaceChildren(
      el('ellipse', { cx: cur.bx, cy: cur.by, rx: r / cur.wKpc, ry: q * r / cur.hKpc, transform: `rotate(${-ang} ${cur.bx} ${cur.by})`, fill: 'none', stroke: col, 'stroke-width': .004, 'stroke-dasharray': '.012 .008', 'vector-effect': 'none' }),
      el('circle', { cx: cur.bx, cy: cur.by, r: .004, fill: col })
    );
    const mu = muAt(band, r);
    const g = svg.querySelector('#cursor');
    if (g && r >= sc.r0 && r <= sc.r1) {
      g.style.display = '';
      const x = sc.X(r);
      g.querySelector('#cx').setAttribute('x1', x); g.querySelector('#cx').setAttribute('x2', x);
      const d = g.querySelector('#cd');
      if (mu != null && mu <= sc.m1) { d.style.display = ''; d.setAttribute('cx', x); d.setAttribute('cy', sc.Y(mu)); } else d.style.display = 'none';
    }
    readout.replaceChildren();
    const b1 = document.createElement('b'); b1.textContent = `${r.toFixed(0)} kpc`;
    const b2 = document.createElement('b'); b2.textContent = `${(r / cur.kpa).toFixed(0)}″`;
    readout.append('a = ', b1, ' · ', b2);
    if (band.shape && cur.showShape !== false) readout.append(`   b/a = ${q.toFixed(2)}`);
    if (mu != null) {
      const b3 = document.createElement('b');
      b3.textContent = mu > band.mulim ? `> ${band.mulim.toFixed(1)}` : mu.toFixed(2);
      readout.append(`   μ_${band.band} = `, b3, ' mag/arcsec²');
    }
  }
  function clear() {
    ov.replaceChildren();
    const g = svg.querySelector('#cursor'); if (g) g.style.display = 'none';
    readout.textContent = '\u00a0';
  }

  wrap.addEventListener('pointermove', e => {
    const b = wrap.getBoundingClientRect();
    const dx = ((e.clientX - b.left) / b.width - cur.bx) * cur.wKpc;
    const dy = -((e.clientY - b.top) / b.height - cur.by) * cur.hKpc;
    setRadius(smaThrough(band, dx, dy));
  });
  wrap.addEventListener('pointerleave', clear);

  function pickBand(b) {
    band = b;
    img.src = b.img;
    img.alt = `${cur.name}, ${b.band}-band image with surface-brightness contours`;
    document.getElementById('clusterBand').textContent = `${b.band}-band`;
    document.getElementById('clusterLim').textContent = b.mulim.toFixed(1);
    document.getElementById('imgLabel').textContent = `${cur.name} · ${b.band}-band · ~${Math.round(cur.wKpc)} kpc across`;
    bandRow.querySelectorAll('button').forEach(t => {
      const on = t.dataset.band === b.band;
      t.setAttribute('aria-pressed', on);
      t.style.setProperty('--bc', BAND_COLORS[t.dataset.band] || 'var(--accent)');
    });
    clear(); draw();
  }

  function show(c) {
    cur = c;
    document.getElementById('clusterName').textContent = c.name;
    document.getElementById('profileNote').textContent = hasProfiles()
      ? 'BCG + intracluster light profiles along elliptical isophotes. Open markers fall below the limiting depth. Hover the plot or the image to trace a semi-major axis.'
      : 'Radial surface-brightness profile around the brightest cluster galaxy. Hover the image to trace a radius.';
    tabs.querySelectorAll('button').forEach(t => t.setAttribute('aria-selected', t.dataset.id === c.short));
    bandRow.replaceChildren();
    for (const b of c.bands) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'band'; btn.dataset.band = b.band; btn.textContent = b.band;
      btn.addEventListener('click', () => pickBand(b));
      bandRow.append(btn);
    }
    bandRow.hidden = c.bands.length < 2;
    pickBand(c.bands.find(b => b.band === c.defaultBand) || c.bands[0]);
  }

  C.forEach(c => {
    const b = document.createElement('button');
    b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab');
    b.dataset.id = c.short; b.textContent = c.short;
    b.addEventListener('click', () => show(c));
    tabs.append(b);
  });
  if (C.length < 2) tabs.hidden = true;

  /* preload band images so switching is instant */
  for (const c of C) for (const b of c.bands) { const i = new Image(); i.src = b.img; }

  const ro = new ResizeObserver(() => { if (band) draw(); });
  ro.observe(svg);
  show(C[0]);
}
