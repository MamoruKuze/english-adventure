"""Stamp shared course dependencies before commit, or verify a deployed site."""
import argparse
import concurrent.futures
import hashlib
import re
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--verify', metavar='SITE', help='Compare served files without writing')
parser.add_argument('--check', action='store_true', help='Reject stale stamps without writing')
args = parser.parse_args()
entries = [root/'courses/COURSE_TEMPLATE.html']
inputs = set()
for config in sorted(root.glob('courses/*/course.json')):
    entries.append(config.with_name('index.html'))
    inputs.update(config.parent.glob('*.json'))
for folder in ('course-ui','phrase-trainer','video-calibration'):
    inputs.update(p for p in (root/'assets'/folder).rglob('*') if p.suffix in ('.css','.js','.html'))
inputs.add(root/'assets/audio/jenny-en-us/manifest.json')
digest = hashlib.sha256()
for path in sorted(inputs):
    digest.update(path.relative_to(root).as_posix().encode())
    digest.update(hashlib.sha256(path.read_bytes()).digest())
tag = digest.hexdigest()[:16]
print('Course resources', tag)
pattern = re.compile(r'((?:src|href)="[.][.]/[.][.]/assets/[^"?]+[.](?:css|js))(?:[?]v=[a-f0-9]+)?"')
for entry in entries:
    old = entry.read_text()
    new, count = pattern.subn(lambda m: m[1]+'?v='+tag+'"', old)
    if not count:
        raise SystemExit(f'Missing asset links: {entry}')
    if new != old:
        if args.check or args.verify:
            raise SystemExit(f'Stale resource version: {entry}')
        entry.write_text(new)

if args.verify:
    base = args.verify.rstrip('/')+'/'
    def verify(path):
        name = path.relative_to(root).as_posix()
        url = base + (name[:-10] if path.name=='index.html' else name+'?v='+tag)
        with urllib.request.urlopen(url,timeout=20) as response:
            if response.read()!=path.read_bytes():
                raise ValueError(f'Content mismatch: {url}')
            cache = response.headers.get('Cache-Control','')
            if path.name=='index.html':
                print(url, cache)
                if base=='https://english.hasulab.cn/' and not re.search(r'no-cache|no-store|max-age=0\b',cache):
                    raise ValueError(f'Entry cache policy changed: {url}')
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(verify,[root/'index.html',*entries[1:],*sorted(inputs)]))
    print('Site matches local files:',base,tag)
