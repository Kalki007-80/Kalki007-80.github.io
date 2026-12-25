# Update the content

## The easy way

1. Run `python3 editor/nirvaagi.py` and open the Nirvaagi address.
2. Pick a section. Fields with a dashed border are still empty.
3. Fill in what is true. Leave the rest. Empty fields never show on the website.
4. Press **Save and publish locally**, then check the preview.
5. Deploy. See [DEPLOYMENT.md](DEPLOYMENT.md).

The same editor is on the website as a hidden page. See [NIRVAAGI.md](NIRVAAGI.md).

Every record can have **Images**, **Videos** and **LinkedIn posts**. Rocketry events are under **Rocketry**, and email, phone, profile links and photos are under **Profile and contact**.

New records start hidden. Tick **Show this on the website** when one is ready.

## By hand

Edit a file in `content/`, then run `python3 editor/nirvaagi.py --publish`.

| File | Holds |
|---|---|
| `profile.json` | Name, biography, education, photo, resume, email, profile links |
| `projects.json` | Every project and its detail page |
| `achievements.json`, `experience.json` | Achievements and internships |
| `ctf.json` | Challenges and competitions |
| `activities.json` | Activity feed entries added by hand |
| `nova.json`, `viyug.json`, `garage.json` | One file per team or workspace, each with its own projects |
| `skills.json` | Skill groups |
| `site.json` | CTF categories, text on the 3D flight, GitHub username |

## Terminal and CTF arena

- The About me terminal reads the normal profile, project and skill records. Update those and the terminal follows.
- `content/arena.json` holds the wording of the puzzles, the hints, and the messages of the "Real or scam?" game. A `clue` must be copied exactly from its message, because the page marks it. Edit it in Nirvaagi under **CTF arena**.
- Keep each puzzle's `id`. The puzzle logic and its flag are in `dist/arena.js`, linked by that id.
- A visitor's solved puzzles stay in their own browser. Nothing is sent or counted.
- The arena is practice made for this site. Do not list it as a competition result.

## 3D background

The matrix rain and stars are in `dist/space.js`. Colours and strength are the `uC`, `uC2`, `uHot` and `uA` values, one for dark and one for light. The rain is dimmed behind the text column on purpose, so check that text is still easy to read after a change. Visitors can pause it from the menu.

## Rules the site follows

- `[ADD ...]` placeholders, blanks and hidden records are removed before anything reaches `dist/`.
- Field names that start with `_` are private and are never published.
- **Document on file** is accepted only when there is evidence, a certificate or a link. Otherwise use **Self-reported**.
- Dates are `2026-12-22`, `2026-12` or `2026`.
- A project address is `detail.html#its-id`.

## Projects for placement interviews

Each project page answers eight questions. A question is hidden until its field is filled.

| Interview question | Field in Nirvaagi |
|---|---|
| What problem did I solve? | The problem |
| Why did I choose it? | Why I chose it |
| What was my responsibility? | My responsibility or role |
| What did I implement? | What I built |
| What technologies did I use? | Technologies |
| What challenges did I face? | Challenges |
| What did I learn? | What I learned |
| What evidence supports it? | Evidence |

## The satellite part of the flight

The home page replays the real flight log first. After 187 m the journey is imagined, and the text says so. The wording is in `content/site.json` under `flight`: `deploy_title`, `deploy` and `calls_title`. The name on the satellite comes from `content/profile.json`. The satellite calls every published project by itself, up to eight, and fills the free places with the CTF arena and team pages.

## Photos

Each photo has a short **caption** and a big **description** box. Visitors click the photo and read the description next to it, on the same page. In the description, an empty line starts a new paragraph, `- ` at the start of a line makes a list, and `**words**` makes bold text. The Bold and Bullet list buttons add these for you.
