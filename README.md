# zescalante.github.io

Personal site of Zacharias Escalante. Plain HTML, CSS and JavaScript, with no build step.

## Put it online (GitHub Pages, free)

1. On GitHub, create a **public** repository named exactly `Zescalante.github.io`.
2. Upload everything in this folder, including the hidden `.nojekyll` file, to the repository's top level.
   (GitHub's web uploader: **Add file → Upload files**, then drag in the folder contents.)
3. Go to **Settings → Pages** and set the source to **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. About a minute later the site is live at https://zescalante.github.io

To preview on your own computer, run `python -m http.server` in this folder and open http://localhost:8000.
Opening `index.html` directly also works, except the Kilter charts, which need a server.

## Files

| File | What it is |
|---|---|
| `index.html` | Home: hero zoom, about, research viewer, projects, climbing, contact |
| `publications.html` | Paper list. To add a paper, copy an `<li>` block |
| `blog.html` | Blog index. Posts are listed in the `POSTS` array at the bottom |
| `blog/post-template.html` | Copy this to start a new post |
| `resume.html` | Résumé page. **Add `resume.pdf` to the top folder** and it appears automatically |
| `assets/js/config.js` | **Hero and cluster settings: the file you'll edit most** |
| `assets/img/` | Images |
| `data/kilter.json` | Climbing data (not there yet; the section shows "coming soon" until it is) |

## Adding or swapping cluster images

Export images **without axes** so the browser can line them up by coordinates:

```python
fig = plt.figure(figsize=(8, 8))
ax = fig.add_axes([0, 0, 1, 1])
ax.imshow(img, origin="lower", cmap="gray", extent=...)
ax.contour(...)
ax.axis("off")
fig.savefig("a1307-sb.jpg", dpi=200, pad_inches=0)  # about 1400–2000 px square
```

Then add an entry in `config.js` with the RA/Dec of the image's **left/right** and **top/bottom** edges
(the corners of the WCS footprint), the BCG position and the redshift. Cutout sizes can differ; the
coordinates handle alignment and the kpc scale.

For dark-background pages, plot the grayscale as light-on-dark (`cmap="gray"`, not `"gray_r"`).

## Adding surface-brightness profiles

Each cluster in `config.js` has a `bands` list. Each band has its image, its limiting depth
and its profile as rows of `[sma_kpc, mu, mu_err]`, sorted by radius (`null` if not ready):

```js
bands: [
  { band: 'g', mulim: 29.72, img: 'assets/img/a3911-g-sb.jpg', profile: [[5.21, 20.44, 0.006], ...] },
  { band: 'r', mulim: 29.86, img: 'assets/img/a3911-r-color.jpg', profile: [...] }
]
```

With more than one band, g/r/i/z buttons appear; picking one swaps the image and highlights
that profile. Points fainter than the band's limit are drawn as open markers. A3911's values
come straight from the `*_intensity_profile_final.csv` files (`sma_kpc`, `sb_mag_calib`,
`sb_mag_calib_err`) and `A3911_info.csv`.

## Kilter data

Create `data/kilter.json`:

```json
{ "updated": "2026-12-19",
  "sends": [ { "date": "2026-11-03", "grade": "V5" }, { "date": "2026-11-05", "grade": "V6" } ] }
```

The grade pyramid and the sends-per-month chart (last 24 months) build themselves from it.
A scheduled GitHub Action could regenerate this file from an export later.

## Changing the look

Colours and fonts are at the top of `assets/css/site.css` (`--accent` drives every highlight).
The navigation and footer are repeated in each `.html` page; update all of them when you change one.
