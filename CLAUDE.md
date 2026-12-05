# CLAUDE.md

Guidance for AI assistants working in this repo.

## What this is

A personal academic website (Anaïs Pascale Cheval, final-year PhD candidate (2026-12) in the AVS Lab of Prof. Hanspeter Schaub, CU
Boulder; RL for autonomous Earth-observing satellites), adapted from andreumatoses.github.io and built
with **Eleventy 3** (Liquid templates)
and deployed to **GitHub Pages by GitHub Actions** (`.github/workflows/deploy.yml`: build → Playwright
tests → deploy, on `main` only). Plain CSS and a small JS file, no framework. Favor simplicity and easy
content editing over abstraction. `README.md` is the user-facing "how to add content" guide; read it
before content tasks. It is not published.

## Commands (Docker only; Node is not installed on the host)

```shell
docker compose up                   # dev server, live reload, http://localhost:8080 (builds into _dev/)
docker compose run --rm test        # build + all tests (tests/site.spec.js)
docker compose run --rm renders     # build + screenshots of every page -> renders/*.png
RENDER_PAGES=/,/publications/ docker compose run --rm -e RENDER_PAGES renders   # some pages only
```

For an agent: **do not run the full test suite after every small edit** (text, a link, one value): it is
too slow to iterate (decided 2026-10-15). The dev server (`docker compose up`, live reload) or a render
of the touched page is enough to check those. Run `test` once before pushing a batch of changes (CI
runs it on every push too), and for a visual change run `renders` for the pages you touched and **look
at the PNGs** (phone/laptop/wide, light/dark) before you call it done. Eleventy does not clear
`_site/`; stale files there can hide a broken link locally (CI builds from scratch). The dev server
writes to `_dev/` (it also renders drafts), so it never pollutes the test build in `_site/`.

## Layout

```
eleventy.config.js     plugins, passthrough copy, collections, slug-clash check
_config/               filters.js (icon, ogImage, publicationList, toc, ...), bibtex.js (own small
                       .bib parser), markdown-math.js (keeps $..$ away from markdown)
_data/                 site.json, news.yaml, teaching.yaml, navigation.yaml, socials.yaml, redirects.yaml,
                       publications.bib (parsed by _config/bibtex.js into `publications`)
_includes/layouts/     base.liquid -> page | project | post
_includes/partials/    seo, header, footer, socials, project-card, publication, bibtex, figure, gallery
_includes/icons/       SVGs inlined by the `icon` filter (Bootstrap Icons names, `bi-` prefix optional)
content/               input dir. research/<slug>/ = one project (page + media); posts/<dated>/
public/                copied to the site root: css/style.css, js/site.js, fonts/, site icons
                       (favicon.svg with its own dark mode, favicon.ico 32 px, apple-touch-icon.png 180 px)
scripts/media.sh       ffmpeg recipes (web, cover, poster)
tests/                 serve.js (GitHub-Pages-like static server), pages.js, site.spec.js, renders.spec.js
```

### How the pieces connect
- `content/research/research.11tydata.js` gives every project the `project` layout, the permalink
  `/<slug>/` (or none if `external_url` is set), and `og_source` (cover.poster.jpg or the cover image).
- Media in a project folder is passthrough-copied to `/<slug>/` (flat: no subfolders). Write media
  paths as plain file names. `<img>` tags are processed by the eleventy-img transform (AVIF/WebP,
  srcset, width/height, lazy) into `/img/`; absolute `src` paths resolve from `content/`.
- `bibkey:` on a project page pulls the entry from `publications.bib` for the Citation block and the
  Google Scholar `citation_*` meta tags.
- Link previews: `ogImage` filter crops a 1200×630 JPEG (or 600×600 with "square" for non-project pages).
- MathJax 4 (CDN) is added only when `hasMath` finds math in the rendered page (`math: true|false` overrides).
- `redirects.yaml` → `content/redirects.liquid` writes stub pages (canonical + meta refresh + og tags).
  A `from` without a trailing slash becomes `<from>.html` (GitHub Pages serves it without `.html`).

## Styling

- One file, `public/css/style.css`. Color tokens on `:root` as `light-dark(light, dark)`. **Dark is
  the default** (decided 2026-10-15; light was the default earlier that day, and before that the page
  followed the system setting): only the sun/moon button switches to light, by setting
  `data-theme="light"` on `<html>` (stored in localStorage, applied by an inline script in
  `base.liquid` before paint), which sets `color-scheme`. Renders of the light scheme set that stored
  choice. Keep new colors as tokens with both values.
- Page column `.flow`: text, figures, cards and the header/footer lines all share one column of at
  most 1120 px (`--wide`), so every left and right edge lines up.
- Paragraphs of running text (`.intro-text p`, `article.flow > p`) are justified with `hyphens: auto` from
  760 px up (2026-10-15); left-aligned on phones, where justified lines get wide gaps.
- Fonts: Source Serif 4 (body) + Space Grotesk (headings), self-hosted variable WOFF2 (latin subset)
  in `public/fonts/`, OFL licenses next to them.
- Theme, subtle deep space: navy ink and lines (`--accent`), brutalist cards with a violet-tinted offset
  shadow (`--shadow`), violet links (`--link`). Accent tokens follow the colors of her figures:
  `--violet` strip satellites, `--amber` sweep satellite, `--teal` contacts, `--blue` Earth
  (`.hl-violet`, `.hl-amber`, ...). Dark mode is an indigo night sky (`#0c0a1c`, chosen 2026-10-15 from 8
  rendered variants): `--space` on `body` layers, top first, a few constellations in the side margins
  (`public/css/constellations.svg`), faint orbits (`public/css/orbits.svg`, top right; keep its satellite in
  the right margin), the edge of the Earth glowing at the bottom of the screen (`--horizon`, flatter on
  phones), an aurora of soft glows at the top (teal, violet, pink) and a faint amber one at the bottom
  right, and a static starfield, all fixed while scrolling. Three stars twinkle on `body::before/::after`
  (opacity only; keep them at the screen edges). Chosen 2026-10-15 from 6 rendered options (star chart,
  Earth horizon, aurora kept). Light mode has a fainter daylight version of the same backdrop: the same
  layers with `light-dark()` colors (navy dots for stars) and the `-light.svg` files (`--constellations`,
  `--orbits`). Chromium rejects `max()`/`calc()` mixing % and px in a gradient size, which drops the
  whole backdrop: use plain values or a media query.
  The theme test in `tests/site.spec.js` checks both `--bg` values.
- Homepage photos (2026-10-23): phones show a round close-up (`content/img/profile-2026.jpg`, also the
  link-preview image `site.image`) with the orbiting satellite; from 760 px a 5:6 photo of her next to a
  satellite model in the lab (`profile-2026-lab.jpg`, `.portrait-lab`, lazy so phones skip it), 280 px wide
  so it ends about where the bio does. Her previous photo is kept as `content/img/profile.jpg`.
- Satellites (2026-10-15): on the homepage, a small satellite orbits the round portrait on phones (orbit numbers at
  the top of `content/index.html`, moved by `site.js`, in front of the photo on the near half). The header
  logo (`header.liquid`) is the favicon's Earth with a satellite circling it (SVG animation). Both stand
  still with reduced motion.
- Favicon: Earth, orbit and satellite (`public/favicon.svg`, with its own dark mode); the .ico and
  apple-touch-icon are exported from it with inkscape + ImageMagick.

## Conventions and gotchas

- Liquid here is liquidjs with `jsTruthy: true` (so `""` is false). Includes need quoted names:
  `{% include "partials/figure.liquid", src: "x.jpg" %}`. There is no `include.` prefix.
- Escape text that comes from `publications.bib` in templates (`| escape`); `&` in titles breaks HTML.
- In HTML pages, write `&amp;` for a literal `&` inside `$$…$$` math (MathJax still reads it as `&`).
- YAML data files: quote a value that contains `: `.
- Card covers (`cover:`) are shown in their own shape, never cropped. Ask for / make 4:3 covers
  when possible (e.g. 640×480) so the cards look even. `date_label:` replaces the date on a card (e.g.
  "Ongoing") and drops `datePublished` from the JSON-LD.
- Figures: render PDFs and flatten transparent PNGs with `scripts/media.sh figure` (white background,
  ~1600 px), or they disappear on the dark background. Use JPEG for photo-like figures.
- The host has ffmpeg 4.4 (no `min(source_fps,30)`; `media.sh` uses its own `fpscap`). Source material
  (CV, comprehensive-exam slides with all videos, prospectus LaTeX and figures, MSc thesis) is in
  `context/`, which is private and ignored by git; extract into `media-originals/`.
- Her name: "Anaïs Pascale Cheval" on the site (`site.author`, `site.title`; 2026-10-16), but "Anaïs
  Cheval" as in her papers (`site.author_in_papers`): author lists on project pages, `publications.bib`,
  the bold name in publication lists, and the JSON-LD `alternateName`. Keep the papers' spelling there.
- Publications: `@unpublished` + "(under review)" / "(submitted)" in `venue` for submitted work;
  "(accepted)" until the DOI exists. Set `bibkey:` on a project page only for published work: it emits
  the Google Scholar `citation_*` tags (`seo.liquid`). The MSc thesis PDF is hosted next to its page.
- Facts on the research pages come from her prospectus and slides; do not invent numbers.
- Publications page (2026-12-04): no J/C/P numbers (she did not like them). Each entry shows a tag
  for its kind and one for its status, which `publicationList` reads from the end of `venue`
  ("(accepted)", "(under review)", "(submitted)"); a submitted journal paper is `@unpublished` with
  `pubtype = {journal}`. The list has no pictures: she asked to remove them the same day.
- `sweep-imaging/sweep_scenario.mp4` reproduces her seminar slide "Part 3 - Sweep Imaging Scenario"
  (2026-12-04): the map, then the callouts 1 to 5 in the slide's animation order, each one folding into
  its label when the next opens, with the roll and corridor animations inside callouts 1 and 2. The
  frame is cropped to the figure (she asked to cut the white at the side), so callout 5, which sits
  right of the figure in the slide, is placed on the map. The list under it repeats the callouts,
  which are too small to read on a phone.
- `strip-imaging/strip_scenario.mp4` (header of the page) is the 3-strip clip of the safety page
  (`safe-strip-imaging/strip_resources.mp4`, from her SciTech 2027 slides) with the battery/wheel gauge
  box removed frame by frame (2026-12-04); the pixels behind it come from her earlier render of the same
  recording. In these clips green means the imaging requirements are met, red that they are not.
  The homepage card of that project (`cover.mp4`) is her earlier clip of one strip being imaged at
  night, so that it differs from the card of the safety project next to it (2026-12-04; she tried a
  close-up of the 3-strip clip in between, then asked for the single strip back).
- The safety project's card (`safe-strip-imaging/cover.mp4`) is a close-up of `strip_resources.mp4`
  (2026-12-04): a window that follows the satellite and its battery/wheel gauge box (with its warning
  triangle), without the bars and the legend. Since 2026-12-05 the window is 660×495 (it was 520×390)
  and also keeps in view the strip the satellite is slewing to or imaging: she asked to see the second
  strip, which is far from the satellite, when it starts being imaged. The reward counter is painted
  out with the pixels of her earlier render, which has none, so the window never cuts through it.
  Before the close-up the card was the whole clip in a 4:3 frame of starfield (she found a plain black
  band weird); she then asked for a zoom here too.
- The thesis card (`msc-thesis/cover.mp4`) is a render of Eros on black with stars (2026-12-04: she
  asked to drop the white background of `eros_density.png` on the card). Eros stands still and a
  spacecraft flies the target orbit of the thesis, a circle of radius 23 km in the plane of her
  Figures 1 and 2, drawn dashed as in her Figure 2, starting near its "Departure" mark (2026-12-05;
  the day before, the asteroid itself was spinning and she asked for this instead). The spacecraft is
  an icon, far from to scale. The asteroid is the NEAR shape model with 7,790 facets (`eros007790.tab`
  from Basilisk's support data; its outline matches her Figure 1, whose "z" axis is that model's y),
  seen 45° off the axis of that figure, with the jet colors read from her Figure 1 at the same (x, y);
  the side walls, which her figure does not show, take the color above them. The figure on the thesis
  page stays as it is (axes and colorbar).
- Cards 1 and 2 are on black with stars too (2026-12-05; she asked for no white background, after the
  asteroid card). `sweep-imaging/cover.mp4` is its earlier globe clip with the white around the globe
  replaced by a starfield. `tip-and-cue/cover.mp4` is the diagram of `handoff.mp4` (the window of the
  earlier card, without title and legend) with its lightness flipped: white becomes black and the hues
  stay (each pixel c becomes c + 1 − max − min, then gamma 0.8), with stars where the frame was plain
  white. The clips on the project pages keep their white background.
- Videos: H.264, level ≤ 4.0, yuv420p, ≤ 30 fps, `+faststart` (`scripts/media.sh`). Give each `<video>`
  `width`/`height` and a poster: every `X.mp4` has `X.poster.jpg` (`scripts/media.sh poster X.mp4`; a
  test checks it). Use `data-autoplay … preload="none"` for clips; `site.js` plays them while visible.
  `site.js` hides the controls of `data-autoplay` clips and shows them only on hover, tap or keyboard
  focus (it gives the video `tabindex=0`), or if autoplay is blocked: browsers otherwise draw them
  over the clip (Chrome with a gray gradient; phones most of the time) (2026-10-16).
- Every page needs one `<h1>`, a `description` of 40+ characters, and an image for link previews.
  The tests check this, plus links, HTML validity, axe a11y, no sideways scroll at 360 px, and the
  homepage weight (< 1.5 MB).
- `base.liquid` links `style.css` and `site.js` through the `versioned` filter (`?v=` + a hash of the file):
  GitHub Pages lets browsers cache them, and Safari paired new HTML with an old stylesheet (2026-10-23).
  Use it for any new stylesheet or script linked from a page.
- Visit counts: GoatCounter (`base.liquid`, dashboard anaischeval.goatcounter.com, 2026-12-02); it skips
  localhost, and the browser tests stub its script.
- `public/google<id>.html` is the Google Search Console ownership check (2026-12-02): keep it, byte for byte;
  the tests skip it.
- Do not hand-edit `_site/`. Do not commit `_dev/`, `renders/`, `media-originals/`, `context/`,
  `node_modules/`, `.cache/`.

## Git workflow

- Commit and push **directly to `main`** by default: content, fixes, and style or layout tweaks (CSS,
  templates, design adjustments the user has approved). Pushing to `main` deploys after the tests pass.
- Do **not** open a PR for small changes. Use a branch and PR only for a large restructuring (for example
  a framework change or a reorganization of many files), or when the user asks for one.
- **Batch edits into one themed commit**; push when a coherent chunk is done, not per file.
