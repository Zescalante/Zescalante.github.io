/* Hero: scroll-driven zoom from the wide field into one cluster.
   Each layer is sized in pixels (not CSS-scaled) so the browser always
   resamples from the full-resolution image and nothing goes blurry. */
{
  const H = window.HERO;
  const hero = document.getElementById('hero');
  const frame = document.getElementById('frame');
  const wideImg = document.getElementById('wideImg');
  const zoomImg = document.getElementById('zoomImg');
  const tgt = document.getElementById('target');
  const hudName = document.getElementById('hudName');
  const hudCoords = document.getElementById('hudCoords');
  const hudCap = document.getElementById('hudCap');

  wideImg.src = H.wide.img; zoomImg.src = H.zoom.img; tgt.dataset.label = H.zoom.label;

  const fx = ra => (H.wide.ra[0] - ra) / (H.wide.ra[0] - H.wide.ra[1]);
  const fy = dec => (H.wide.dec[0] - dec) / (H.wide.dec[0] - H.wide.dec[1]);
  const L = fx(H.zoom.ra[0]), R = fx(H.zoom.ra[1]), T = fy(H.zoom.dec[0]), B = fy(H.zoom.dec[1]);
  const W = R - L, Hh = B - T;
  const S_END = 1 / Math.max(W, Hh);
  const CT = [L + W / 2, T + Hh / 2];

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const fmtRA = d => { const h = d / 15, hh = Math.floor(h), m = (h - hh) * 60, mm = Math.floor(m), ss = Math.round((m - mm) * 60) % 60; return `${pad(hh)}h${pad(mm)}m${pad(ss)}s`; };
  const fmtDec = d => { const sg = d < 0 ? '−' : '+', a = Math.abs(d), dd = Math.floor(a), m = (a - dd) * 60, mm = Math.floor(m), ss = Math.round((m - mm) * 60) % 60; return `${sg}${dd}°${pad(mm)}′${pad(ss)}″`; };
  const place = (el, x0, y0, w, h, F, s, tx, ty) =>
    Object.assign(el.style, { left: (tx + s * x0 * F) + 'px', top: (ty + s * y0 * F) + 'px', width: (s * w * F) + 'px', height: (s * h * F) + 'px' });

  let lastStage = -1;
  const render = () => {
    const r = hero.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const q = ease(clamp((p - 0.04) / 0.78));
    const s = Math.pow(S_END, q);
    const k = (s - 1) / (S_END - 1);
    const cx = 0.5 + (CT[0] - 0.5) * k, cy = 0.5 + (CT[1] - 0.5) * k;
    const F = frame.clientWidth, tx = F * (0.5 - s * cx), ty = F * (0.5 - s * cy);
    place(wideImg, 0, 0, 1, 1, F, s, tx, ty);
    place(zoomImg, L, T, W, Hh, F, s, tx, ty);
    place(tgt, L, T, W, Hh, F, s, tx, ty);
    zoomImg.style.opacity = clamp((q - 0.45) / 0.35);
    zoomImg.style.setProperty('--fe', (12 * (1 - clamp((q - 0.6) / 0.4))).toFixed(1) + '%');
    tgt.style.opacity = 1 - clamp((q - 0.12) / 0.25);

    const ra = H.wide.ra[0] - cx * (H.wide.ra[0] - H.wide.ra[1]);
    const dec = H.wide.dec[0] - cy * (H.wide.dec[0] - H.wide.dec[1]);
    const fov = (H.wide.dec[0] - H.wide.dec[1]) * 60 / s;
    hudCoords.textContent = `RA ${fmtRA(ra)}   Dec ${fmtDec(dec)}   FOV ${fov >= 60 ? (fov / 60).toFixed(2) + '°' : fov.toFixed(1) + '′'}`;
    const st = q < 0.18 ? 0 : q < 0.8 ? 1 : 2;
    if (st !== lastStage) {
      lastStage = st;
      hudName.textContent = [H.wide.name, H.midName, H.zoom.name][st];
      hudCap.textContent = [H.wide.caption, H.midCaption, H.zoom.caption][st];
    }
  };
  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { render(); ticking = false; }); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  render();
}
