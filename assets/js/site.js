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

  /* starfield: twinkling stars; the brightest get a soft, slightly tinted glow */
  const sky = document.getElementById('sky');
  if (sky) {
    const ctx = sky.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const COLORS = ['#cfd6e6', '#dfe6f5', '#f3e6c8', '#ffd9a8', '#bcd0ff'];
    let stars = [], W = 0, H = 0;
    const rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      sky.width = W * dpr; sky.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = rng(3), n = Math.round(W * H / 3000);
      stars = Array.from({ length: n }, () => {
        const big = r() < .07;
        return {
          x: r() * W, y: r() * H,
          s: big ? r() * 1.3 + .9 : r() * .8 + .2,
          a: .3 + r() * .65 * (big ? 1.2 : 1),
          c: big ? COLORS[2 + Math.floor(r() * 3)] : COLORS[Math.floor(r() * 2)],
          p: r() * 6.28, w: r() * .8 + .2
        };
      });
    };
    const draw = t => {
      ctx.clearRect(0, 0, W, H);
      for (const st of stars) {
        const a = Math.min(1, st.a * (reduce ? 1 : 0.7 + 0.3 * Math.sin(t / 1000 * st.w + st.p)));
        if (st.s > 1) {
          const g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, st.s * 4.5);
          g.addColorStop(0, st.c); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = a * .35; ctx.fillStyle = g;
          ctx.fillRect(st.x - st.s * 4.5, st.y - st.s * 4.5, st.s * 9, st.s * 9);
        }
        ctx.globalAlpha = a; ctx.fillStyle = st.c;
        ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, 6.283); ctx.fill();
      }
      if (!reduce) requestAnimationFrame(draw);
    };
    addEventListener('resize', () => { size(); if (reduce) draw(0); });
    size(); requestAnimationFrame(draw);
  }
}
