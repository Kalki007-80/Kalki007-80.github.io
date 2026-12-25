# Put it online

The website is the `dist/` folder. Any static host works. No server or database is needed.

## Option 1: GitHub Pages (automatic)

1. Create a repository and push this whole folder to the `main` branch.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab. The included workflow runs the tests, builds the public data, syncs GitHub if a username is set, and publishes.

After that, every push updates the site. On a free GitHub plan, Pages needs a public repository, and then hidden records in `content/` can be read by others. Use option 2 if you want the repository private.

## Option 2: Cloudflare Pages or Netlify

Connect the repository, which can be private, and use:

- Build command: `python3 editor/publish.py`
- Output folder: `dist`

For a one-time upload, drag the `dist` folder onto the host's upload page instead.

## Before the first public launch

- [ ] Fill the important items in [MISSING-INFO.md](MISSING-INFO.md).
- [ ] Mukesh has read every page and confirms it is true.
- [ ] Team VIYUG agrees to publish the flight report. Its last page shows the ground station's command names.
- [ ] The resume has no home address or phone number you would not want public.
- [ ] Run `python3 -m unittest discover -s tests`.
- [ ] Open the live site on a real phone.
