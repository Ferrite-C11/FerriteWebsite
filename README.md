# FerriteWebsite

The project page for [Ferrite](https://github.com/AaravGupta17/Ferrite), a
neural-network inference runtime in C11 with no third-party dependencies.

Live at **https://ferrite-c11.github.io/FerriteWebsite/**

The page is one static HTML file. There is no build step, no npm, no CDN and no
webfont. Ferrite links libc and nothing else, so the page that explains it keeps
to the same rule.

## Files

```
index.html    the whole page, in twelve numbered sections
styles.css    colour tokens for both themes, layout, tables, figures
main.js       theme switch, contents scroll-spy, copy buttons, syntax highlighter
favicon.svg   the ferrite-toroid mark
media/        Figure 0: the recording (WebM and MP4) and its poster image
.nojekyll     tells GitHub Pages to serve the files as they are
```

## Preview locally

Opening `index.html` straight from disk works. To serve it over HTTP the way
GitHub Pages does:

```sh
python -m http.server 8000
# then open http://localhost:8000/
```

## Deploy

GitHub Pages serves the `main` branch from the repository root
(**Settings → Pages → Deploy from a branch → `main` / `root`**). Pushing to
`main` publishes. Every asset path is relative, so the site also works from a
subpath.

## Design

The page is set out like a component datasheet, because a ferrite is one:

- numbered sections with a sticky table of contents;
- parameter tables that give every figure next to the conditions it was
  measured under;
- figures with numbered captions (the block diagram and the activation planner
  are inline SVG, styled from the same CSS variables as the rest of the page);
- a revision history at the end of the page.

Dark is the default. The switch in the top bar changes to light and saves the
choice in `localStorage` under `ferrite-theme`. A short inline script in
`<head>` applies a saved choice before the first paint, so the page does not
flash. Both themes are defined as custom properties at the top of `styles.css`;
change colours there, not in individual rules.

Fonts are system stacks: Helvetica Neue / Arial for text and the platform's
monospace for code.

## Keeping the numbers right

Every figure on the page comes from the Ferrite repository. Do not add a number
that is not there.

| Page section | Source in the Ferrite repo |
|---|---|
| 1 Features, 2 Description, 10 Limitations | `README.md` |
| 3 Specifications, 8 Performance | `README.md`, `docs/benchmarks.md` |
| 4 Quick start, 5 Using Ferrite from C | `README.md`, `docs/getting-started.md` |
| 6.2 Tensors and arenas | `core/tensor.h`, `core/allocator.h` |
| 6.4 Build options | `CMakeLists.txt` |
| 7 Correctness | `README.md` (Correctness and CI) |
| 9 Platforms | `README.md`, `docs/esp32-port.md` |

When Ferrite changes or withdraws a figure:

1. Update every place the page uses it. Search `index.html` for the old value;
   most numbers appear in both section 3 and a later section.
2. Keep its conditions: machine, build type, date, number of runs.
3. Add a row to **12 Revision history**, saying what was removed and why.
4. Preview both themes before pushing.

After changing `styles.css` or `main.js`, bump the `?v=` number on its link in
`index.html`. GitHub Pages lets browsers cache files for ten minutes, and a new
page with an old stylesheet renders badly.

