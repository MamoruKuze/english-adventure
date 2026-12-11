"""Generate only missing shared Jenny MP3s from a course's actual phrase data.

Usage: python scripts/generate_phrase_audio.py --course courses/P35/index.html
Requires edge-tts in an isolated Python environment. Never uses browser TTS.
"""
import argparse
import ast
import asyncio
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
LIBRARY = ROOT / 'assets/audio/jenny-en-us'
SETTINGS = dict(voice='en-US-JennyNeural', rate='-15%', pitch='+0Hz', volume='+0%')


def read_phrases(course):
    source = course.read_text(encoding='utf-8')
    if course.suffix == '.json':
        data = json.loads(source)
        if isinstance(data, dict):
            data = data.get('phrases')
    else:
        match = re.search(r'const\s+phrases\s*=\s*(\[.*?\]);', source, re.S)
        if not match:
            entry = re.search(r'data-course=["\']([^"\']+)["\']', source)
            if entry:
                return read_phrases((course.parent / entry.group(1)).resolve())
            raise ValueError('Course must define phrases or link a data-course JSON file')
        data = ast.literal_eval(match.group(1))
    if not isinstance(data, list):
        raise ValueError('Course phrases must be a list')
    return [row if isinstance(row, str) else row[0] for row in data]


def clip_spec(text, spoken):
    signature = json.dumps(dict(text=spoken, **SETTINGS), sort_keys=True)
    digest = hashlib.sha256(signature.encode()).hexdigest()[:12]
    slug = re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-') or 'word'
    return f'{slug}-{digest}', dict(text=text, spokenText=spoken, settings=SETTINGS)


async def run(args):
    import edge_tts
    LIBRARY.mkdir(parents=True, exist_ok=True)
    manifest_path = LIBRARY / 'manifest.json'
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else dict(schema=1, settings=SETTINGS, phrases={}, words={}, clips={})
    if manifest['settings'] != SETTINGS:
        raise ValueError('Existing library uses different settings; do not silently replace it')
    phrases = read_phrases(args.course)
    required = {}
    for phrase in phrases:
        identity, spec = clip_spec(phrase, phrase)
        manifest['phrases'][phrase] = identity
        required[identity] = spec
        for word in phrase.split():
            # The already confirmed weak article is spoken as "uh", never the letter name.
            spoken = 'uh' if word == 'a' else word
            identity, spec = clip_spec(word, spoken)
            entry = manifest['words'].setdefault(word, {'default': identity, 'contexts': {}})
            if word == 'a':
                entry['default'] = identity
                entry['contexts']['weak-article'] = identity
            # Future context variants can select another clip ID without changing the UI.
            required[identity] = spec
    reused, generated, failures = [], [], []
    semaphore = asyncio.Semaphore(3)

    async def generate(identity, spec):
        filename = identity + '.mp3'
        output = LIBRARY / filename
        previous = manifest['clips'].get(identity)
        if previous and output.exists() and hashlib.sha256(output.read_bytes()).hexdigest() == previous.get('sha256'):
            reused.append(identity)
            return
        async with semaphore:
            temporary = output.with_suffix('.part')
            # At most two attempts, per project development rules.
            for attempt in range(2):
                try:
                    await asyncio.wait_for(edge_tts.Communicate(spec['spokenText'], **SETTINGS).save(str(temporary)), timeout=60)
                    if temporary.stat().st_size < 100:
                        raise ValueError('Empty audio response')
                    temporary.replace(output)
                    manifest['clips'][identity] = dict(spec, file=filename, bytes=output.stat().st_size, sha256=hashlib.sha256(output.read_bytes()).hexdigest())
                    generated.append(identity)
                    print('Generated:', spec['text'], flush=True)
                    return
                except Exception as error:
                    temporary.unlink(missing_ok=True)
                    print(f'Attempt {attempt + 1}/2 failed for {spec["text"]!r}: {type(error).__name__}: {error}', flush=True)
                    if attempt == 0:
                        await asyncio.sleep(1)
            failures.append(spec['text'])

    await asyncio.gather(*(generate(identity, spec) for identity, spec in required.items()))
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    report = dict(course=str(args.course.relative_to(ROOT)), settings=SETTINGS, phrases=len(phrases), uniqueWords=len({w for p in phrases for w in p.split()}), generated=len(generated), reused=len(reused), failures=failures)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if failures:
        sys.exit(1)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--course', type=Path, required=True)
    arguments = parser.parse_args()
    arguments.course = arguments.course.resolve()
    asyncio.run(run(arguments))
