# zescalante.github.io

Personal site of Zacharias Escalante, live at **https://zescalante.github.io**.
Plain HTML, CSS and JavaScript, served by GitHub Pages from the `main` branch. There is no build step.

## Updating the site

Edit a file on GitHub (or push from your computer) and commit to `main`. The live site updates about a minute later.
If a change doesn't show up, do a hard refresh (Cmd+Shift+R).

To preview locally, run `python -m http.server` in this folder and open http://localhost:8000.
(Opening `index.html` directly works too, except the Kilter charts, which need a server.)

## What's where

| Path | What it is |
|---|---|
| `index.html` | Home: hero zoom, about, cluster viewer, projects, climbing, contact |
| `publications.html` | Paper list, newest first, with the Google Scholar link at the top. To add a paper, copy an `<li>` block |
| `resume.html` + `resume.pdf` | Résumé page. Replace `resume.pdf` to update it; the page shows it automatically |
| `blog.html`, `blog/post-template.html` | Blog, currently **hidden** from the menu (see below) |
| `assets/js/config.js` | **Hero zoom and cluster viewer settings: the file you'll edit most** |
| `assets/css/site.css` | Shared styles; colours and fonts are at the top (`--accent` drives every highlight) |
| `assets/css/home.css` | Home-page-only styles |
| `assets/img/` | Cluster images, plus `social-card.jpg` (the link-preview image) |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | Site icon (Z monogram) |
| `data/kilter.json` | Climbing data the charts read; rebuilt weekly (see below) |
| `data/kilter_history.json` | Fixed export of sends from the old Aurora app (up to 2026-03-13) |
| `scripts/kilter_sync.py`, `.github/workflows/kilter-sync.yml` | Weekly Kilter sync |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. Keep it |

The navigation menu and footer are repeated in each `.html` page; when you change one, change them all.

## Cluster viewer

Each cluster in `config.js` lists its cutout footprint (`ra`/`dec` of the image edges), its BCG position and
`kpcPerArcsec`, and one entry per band:

```js
{ band: 'r', mulim: 29.86, img: 'assets/img/a3911-r-color.jpg',
  profile: [[sma_kpc, mu, mu_err], ...],     // or null
  shape:   [[sma_kpc, PA_rad, ellipticity], ...] }   // optional
```

- **Order:** clusters appear as tabs in the order they're listed (currently A1650, A3158, A3911).
- **Profiles:** from the `*_intensity_profile_final.csv` files (`sma_kpc`, `sb_mag_calib`, `sb_mag_calib_err`);
  limits and scale from `*_info.csv`. Points fainter than the band's limit are drawn as open markers.
- **Hover ring:** follows the isophote `shape` (PA counter-clockwise from +x of the displayed image).
  `showShape: false` on a cluster draws a plain circle instead, as for A3911, whose fitted PAs don't follow
  the visible light.
- **New images:** export them **without axes** so they line up by coordinates:

```python
fig = plt.figure(figsize=(8, 8))
ax = fig.add_axes([0, 0, 1, 1])
ax.imshow(img, origin="lower", cmap="gray", extent=...)   # light-on-dark for this site
ax.contour(...)
ax.axis("off")
fig.savefig("cluster-band.jpg", dpi=200, pad_inches=0)   # about 1400–2000 px square
```

The hero zoom (`HERO` at the top of `config.js`) works the same way: a wide image and a zoom image,
each placed by the RA/Dec of its edges.

## Kilter sync

Every Monday a GitHub Action logs in to the Kilter app with BoardLib, adds sends since 2026-03-14 to the
fixed Aurora history and commits a new `data/kilter.json` if anything changed. Only dates and grades are
written, since the repo is public.

- It needs two repository secrets: `KILTER_EMAIL` and `KILTER_PASSWORD`
  (**Settings → Secrets and variables → Actions**).
- To run it now: **Actions → Kilter sync → Run workflow**.
- If the Kilter app returns nothing (for example after an API change), the run fails and leaves the data as it is.

The home page draws a send pyramid and a sky map of every send in the last 24 months from this file.

## Bringing the blog back

Copy `blog/post-template.html` to `blog/your-post.html`, write the post, add it to the `POSTS` list at the
bottom of `blog.html`, then put the menu link back in each page's `<nav>`:

```html
<li><a href="blog.html">Blog</a></li>
```

(In `blog/` pages the link is `../blog.html`.)

## Link previews and icon

Each page has Open Graph tags pointing to `assets/img/social-card.jpg` (1200×627), which LinkedIn and
other sites show when the link is shared. LinkedIn caches previews; after changing the image, refresh it at
https://www.linkedin.com/post-inspector/.

To change the site icon, replace the three favicon files in the top folder.
