/* Shared on every page: mobile menu, current-page highlight, starfield. */
{
  const nav = document.querySelector('nav.top');
  const btn = nav && nav.querySelector('.menu-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      btn.textContent = open ? 'Close' : 'Menu';
    });
    nav.querySelectorAll('ul a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open'); btn.setAttribute('aria-expanded', false); btn.textContent = 'Menu';
    }));
  }

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* starfield */
  const sky = document.getElementById('sky');
  if (sky) {
    const ctx = sky.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stars = [];
    const rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      sky.width = innerWidth * dpr; sky.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = rng(3), n = Math.round(innerWidth * innerHeight / 5200);
      stars = Array.from({ length: n }, () => ({
        x: r() * innerWidth, y: r() * innerHeight,
        s: r() < .92 ? r() * .8 + .2 : r() * 1.2 + .8,
        a: r() * .6 + .15, p: r() * 6.28, w: r() * .8 + .2
      }));
    };
    const draw = t => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const st of stars) {
        const tw = reduce ? 1 : 0.65 + 0.35 * Math.sin(t / 1000 * st.w + st.p);
        ctx.globalAlpha = st.a * tw; ctx.fillStyle = st.s > 1 ? '#f3e6c8' : '#cfd6e6';
        ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, 6.283); ctx.fill();
      }
      if (!reduce) requestAnimationFrame(draw);
    };
    addEventListener('resize', () => { size(); if (reduce) draw(0); });
    size(); requestAnimationFrame(draw);
  }
}
