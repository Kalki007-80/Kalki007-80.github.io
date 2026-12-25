#!/usr/bin/env python3
"""Copies public GitHub activity into dist/data/github.json using the official REST API.

Set the username in content/site.json (Nirvaagi: Site settings). A token is optional and is
read only from the GITHUB_TOKEN environment variable. It is never written to a file.
"""
import json, os, sys, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'editor'))
import publish as pub

API = 'https://api.github.com'
KEEP = 60


def fetch(path):
    headers = {'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'mission-control-portfolio'}
    if os.environ.get('GITHUB_TOKEN'):
        headers['Authorization'] = 'Bearer ' + os.environ['GITHUB_TOKEN']
    with urllib.request.urlopen(urllib.request.Request(API + path, headers=headers), timeout=20) as reply:
        return json.load(reply)


def to_items(repos, events):
    """Only facts returned by the API: new repositories, releases, and pushes grouped per day."""
    items, pushes = [], {}
    for repo in repos:
        if not repo.get('fork') and not repo.get('private'):
            items.append({'date': repo['created_at'][:10], 'title': 'New repository: ' + repo['name'], 'description': repo.get('description') or '', 'category': 'Repository', 'link': repo['html_url']})
    for event in events:
        if event.get('public') is False:
            continue
        repo, day, payload = event['repo']['name'], event['created_at'][:10], event.get('payload') or {}
        if event['type'] == 'PushEvent':
            pushes[(day, repo)] = pushes.get((day, repo), 0) + 1
        elif event['type'] == 'ReleaseEvent' and payload.get('action') == 'published':
            release = payload['release']
            items.append({'date': day, 'title': f"Release {release.get('name') or release['tag_name']} of {repo.split('/')[-1]}", 'category': 'Release', 'link': release['html_url']})
    for (day, repo), count in pushes.items():
        items.append({'date': day, 'title': f"Pushed code to {repo.split('/')[-1]}", 'description': f"{count} {'push' if count == 1 else 'pushes'} that day.", 'category': 'Code', 'link': 'https://github.com/' + repo})
    return sorted(items, key=lambda i: i['date'], reverse=True)


def main():
    out = pub.PUBLIC / 'github.json'
    username = (pub.read('site').get('sync') or {}).get('github_username', '')
    if not username or pub.is_placeholder(username):
        pub.write_json(out, {'status': 'not_configured', 'items': []})
        print('No GitHub username is set. Nothing was synced.')
        return 0
    user = urllib.parse.quote(username, safe='')
    try:
        fresh = to_items(fetch(f'/users/{user}/repos?per_page=100&sort=created'), fetch(f'/users/{user}/events/public?per_page=100'))
    except (urllib.error.URLError, TimeoutError, ValueError) as error:
        print(f'GitHub sync failed, the previous data was kept: {error}', file=sys.stderr)
        return 1
    # The API only returns recent events, so older ones are kept from the last sync.
    old = json.loads(out.read_text(encoding='utf8')) if out.exists() else {}
    merged = {(i['date'], i['title']): i for i in (old.get('items', []) if old.get('username') == username else []) + fresh}
    items = sorted(merged.values(), key=lambda i: i['date'], reverse=True)[:KEEP]
    pub.write_json(out, {'status': 'ok', 'username': username, 'synced_at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'items': items})
    print(f'Synced {len(items)} GitHub activities.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
