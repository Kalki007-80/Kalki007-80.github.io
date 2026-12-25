# Nirvaagi and security

There are two doors to the same editor. Both let you add projects, CTFs, experience, achievements, skills, activities, rocketry events, photos and contact details, with images, videos and LinkedIn posts.

| | On your computer | Hidden page on the website |
|---|---|---|
| Open it | `python3 editor/nirvaagi.py` | type `nirvaagi` in the About me terminal, or open `/nirvaagi` |
| Works | right away, offline | after the site is in a GitHub repository |
| Sign in | the one-time address in your terminal | a GitHub key for that one repository |
| Saves to | the folder on your computer | GitHub, which then rebuilds the website |
| Good for | the first big fill | quick updates from a phone or another computer |

## The hidden page

**The hidden address is not the lock.** Anyone who guesses `/nirvaagi` sees the sign-in box and nothing else. GitHub is the lock: without a key it accepts for this repository, nothing can be read or changed.

Make a key once:

1. On GitHub, open **Settings > Developer settings > Fine-grained tokens > Generate new token**.
2. Under **Repository access**, choose only the website's repository.
3. Under **Permissions**, set **Contents** to **Read and write**. Leave the rest alone.
4. Set an expiry date and create it. Save it in a password manager.

- The key stays in the open tab only. Closing, reloading, or 30 minutes without use forgets it.
- If you lose it or share it by mistake, delete it on the same GitHub page. It stops working at once.
- Each save is one commit, so GitHub keeps every old version. If someone changed the same section meanwhile, the save is refused instead of overwriting it.
- Do not use an old "classic" token. It would open all your repositories.
- The private claude.ai preview blocks GitHub, so sign-in does not work there.

## Nirvaagi on your computer

- It listens on `127.0.0.1` only, so other devices cannot reach it. Each start makes a new random key.
- It checks the `Host` and `Origin` of requests, so another website open in your browser cannot use it.
- The last 30 versions of each file are kept in `editor/backups/`.

## What both check

- Links may only be `https`, `http` or `mailto`, or a file inside the site. LinkedIn posts must be real `linkedin.com` or `lnkd.in` links.
- Uploads may be PDF, PNG, JPG, WebP, MP4 or WebM, up to 40 MB. The type is read from the file itself, not its name.
- Images are redrawn before upload, which removes GPS location and camera details. **PDFs and videos are not changed**, so check them yourself.
- For a video longer than a short clip, use YouTube and paste the link. It loads faster and does not fill the repository.

## Remember

- Everything in `dist/` is public after you deploy, even a file no page links to. Deleting a record does not delete its uploaded file. Remove unused files from `dist/assets/uploads/`.
- If the source is in a **public** GitHub repository, people can read hidden records in `content/`, and old versions too. Use a private repository if that matters.
- Never put passwords or API keys in any field. A phone number is optional and public.

## What protects the public website

- A photo saved under Achievements or CTF records also appears on the team page when the title matches a competition there, or when **Link** is `nova.html` or `garage.html`. Upload it once.
- Uploaded files that no public record uses are left out of the website at each build. They stay in the repository, and a public repository can be read by anyone, so hiding a record does not make it secret.
- A folder address shows the "page does not exist" page, never a list of files.
- The website does not show inside another website's page.
- The address bar shows `/nova`, not `/nova.html`. This is for looks only. Addresses cannot be encrypted, because the browser must know where to ask. HTTPS already encrypts what travels between the visitor and the website.
- Every page has a content security policy. The browser runs only the website's own scripts, so injected code does not run.
- Everything you type is added as text, never as HTML.
- Photos open in a viewer, not as a bare file. Their addresses are still public, because a browser must download a picture to show it. File names are random and carry no personal details. **Do not upload a picture that must stay private.**
- The sign-in form switches itself off when another website shows the Nirvaagi page inside its own page.

## Photo descriptions

Everything is plain text, so pasted code never runs. These patterns get a design:

```
🥈 A short line that starts with an emoji becomes a heading

A normal paragraph, with **important words** in bold.

- One point per line makes a list

Result: Runner-up | Category: CTF | Team: Example
```

The last line, with two or more `Name: value` parts split by `|`, becomes a row of facts.
