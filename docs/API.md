# Activity and API sync

The dashboard joins four sources: activities added by hand, CTF records, experience, and GitHub. It shows where each comes from and when it was last updated.

## GitHub (automatic)

1. In the admin, open **Site settings** and enter the GitHub username.
2. Run `python3 tools/sync_github.py`, or let the included GitHub Actions workflow run it daily.

It uses the official GitHub REST API and reads **public** data only: new repositories, releases, and days with pushes. It counts pushes, not commits, because the public events feed does not always list commits.

No token is needed for occasional use. If you add one, put it in the `GITHUB_TOKEN` environment variable, never in a file. If a sync fails, the previous data stays.

**Status: ready, not switched on.** The code was tested with sample API data. It has not run against a real account, because no username has been given.

## CTF platforms, certificates, workshops (by hand)

No sync is set up for TryHackMe, Hack The Box, PortSwigger or CyLab. Nothing is scraped and no passwords are stored. Add records in the admin, or import a file:

- **CSV**: start from `tools/activities-template.csv` or `tools/ctf-template.csv`. Imported rows arrive hidden, and rows with the same title and date are skipped.
- **JSON**: use **Export JSON** to see the format. Importing replaces the open section, and nothing is written until you save.
