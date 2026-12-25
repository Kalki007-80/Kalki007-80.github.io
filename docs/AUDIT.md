# Phase 1 audit: the supplied portfolio

Audited on 25 December 2026, before any code was changed. The untouched original is in `backup/original-v2.zip`.

## What was in the archive

34 entries, about 5.3 MB. `app.js` and the assets folder, which the brief was unsure about, are both present. Nothing the README mentions is missing.

| Part | What it does | Decision |
|---|---|---|
| `dist/index.html` | One long page with all sections | Upgraded. Every section kept, five added |
| `dist/detail.html` | One template for every project and team | Kept for projects. Team VIYUG, Team NOVA and KCT Garage now have their own pages |
| `dist/app.js` | Canvas orbital globe, theme switch, mini CTF | Kept. The orbital globe is still used, and is the fallback when WebGL is unavailable |
| `dist/portfolio.js` | Loads the JSON and draws the page | Upgraded. Safe link and text handling kept |
| `dist/style.css` | About 25 KB in three stacked layers | Consolidated into one layer |
| `dist/data/*.json` | Ten content files | Kept, extended, now generated from `content/` |
| `editor/` | Local admin tool in Python | Kept, upgraded |
| `viyug-report.pdf` | Seven page flight review | Kept. Identical to the PDF supplied separately |
| TRACE images | Light and dark interface concepts | Kept. Converted from PNG to WebP, 3.9 MB down to 0.35 MB |

## Problems found

1. **CSS written three times.** The base theme (beige and green) is fully overridden by a second theme, and partly again by a third block. `.hero h1` alone has its size set six times.
2. **Large images.** Both TRACE images are about 2 MB PNG files.
3. **Placeholder text is visible to visitors.** Records without a date show "Date not supplied", and AYASE shows "Project details and my contribution will be documented when available".
4. **An inconsistent claim about TRACE.** The page HTML says TRACE uses machine learning. The data file lists trained classifiers as planned work. The data file wording is used now.
5. **Packet reception could mislead.** 92.4% covers the whole session. The report also says all 391 packets before lift-off arrived, so only 8 of the 41 packets sent after lift-off did. The site now shows both numbers.
6. **Missing sections.** No KCT Garage page, separate NOVA page, contact section, or activity sync.
7. **No WebGL.** The globe is drawn with 2D canvas lines. It is good and light, but cannot do the scroll-driven scenes in the reference videos.
8. **Nav crowding.** Eight links wrap on tablets and scroll sideways on phones.
9. **Skills without support.** TypeScript, React, Docker, Arduino, EasyEDA and VS Code are in the old data but not in the brief or in any supplied evidence. They are held back until confirmed.
10. **Editor shows raw JSON.** Lists and nested values must be typed as JSON, which is easy to break.

No broken internal links, console errors or failed requests were found in the original.

## Existing animations

Rotating canvas globe with three orbits and satellites, a looping SVG radio packet, and hover colours. The globe already respects reduced motion.

## Reference videos

`portalgl.mp4` and `portalgl_1.mp4` are the same file. They were reviewed as still frames, without sound. What was taken from them:

- **portalgl**: a rocket that builds from wireframe to solid on its pad, launches on scroll, and leaves its frame.
- **hextronics**: a full-screen scene that stays put while scrolling moves the camera, large plain titles, small live readouts, and a tabbed specification view beside a 3D model.

No artwork, models, text or logos were copied from either site.
