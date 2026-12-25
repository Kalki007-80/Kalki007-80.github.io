# Test report

Run on 25 December 2026 with Chromium on Linux.

## Results

| Test | Result |
|---|---|
| `python3 -m unittest discover -s tests` | 14 of 14 passed |
| `node tests/browser.cjs` | 100 of 100 passed |

## What is covered

- **Truthfulness:** flight numbers match the report, the lost packets show "No data", no placeholder or hidden record reaches the public files or pages.
- **Pages:** ten page addresses at 360, 768 and 1440 px wide have no sideways scroll and one main title. All local links and files exist.
- **Interactions:** theme memory, menu, keyboard use, search, filters, chart tabs, rocket parts, mini CTF, pause button.
- **Terminal and arena:** every puzzle is solved from start to finish the way a visitor would, wrong flags are refused, progress is saved and cleared, and the "Real or scam?" game is played with every answer right, with mistakes, and without 3D.
- **Background:** the matrix rain can be paused, the choice is remembered, and pages keep solid colours without WebGL.
- **Fallbacks:** the home page and the arena work without WebGL and respect reduced motion.
- **Nirvaagi:** add, edit, hide, delete, upload, CSV import, and saving in every section.
- **Media:** images, videos, LinkedIn posts, rocketry events, photos and contact details go from Nirvaagi to the website for every kind of record.
- **Hidden Nirvaagi page:** checked against a stand-in for GitHub: wrong and read-only keys, saving text and an image in one commit, a clash with another change, sign out, and that the key is never stored.
- **Security:** wrong key, wrong host and wrong origin are refused. Unsafe links and unsafe files are refused. Text with HTML in it stays plain text.

## Not tested

- Real phones and tablets. Phone sizes were checked in a desktop browser only.
- Safari and Firefox.
- Frame rate on a real graphics card. The test machine has none.
- The hidden Nirvaagi page with the real GitHub.
- GitHub sync with a real account, and the deployment workflow.
- A screen reader.
