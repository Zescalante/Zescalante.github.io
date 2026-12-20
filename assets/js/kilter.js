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

    /* sends per month, last 24 months */
    const now = new Date(); const months = [];
    for (let i = 23; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ y: d.getFullYear(), m: d.getMonth(), n: 0 }); }
    for (const s of sends) {
      const [y, m] = s.date.split('-').map(Number);
      const hit = months.find(x => x.y === y && x.m === m - 1); if (hit) hit.n++;
    }
    const mx = Math.max(1, ...months.map(x => x.n));
    mon.innerHTML = '';
    const cols = document.createElement('div'); cols.className = 'mon-cols';
    months.forEach((x, i) => {
      const c = document.createElement('div'); c.className = 'mon-col';
      c.title = `${new Date(x.y, x.m).toLocaleString('en', { month: 'short', year: 'numeric' })}: ${x.n} sends`;
      const b = document.createElement('i'); b.style.height = (100 * x.n / mx) + '%';
      if (i === months.length - 1) b.style.opacity = 1;
      c.append(b); cols.append(c);
    });
    const axis = document.createElement('div'); axis.className = 'mon-axis mono';
    [0, 12, 23].forEach(i => { const s = document.createElement('span'); s.textContent = new Date(months[i].y, months[i].m).toLocaleString('en', { month: 'short', year: '2-digit' }); axis.append(s); });
    mon.append(cols, axis);
  };

  fetch('data/kilter.json', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(() => {
      sync.textContent = 'Kilter logbook · syncing soon';
      empty(pyr, 'Grade pyramid coming soon');
      empty(mon, 'Monthly sends coming soon');
    });
}
