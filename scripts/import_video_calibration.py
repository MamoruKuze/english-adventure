"""Validate a full calibration export and merge calibrated clips into public course config.

Usage: python3 scripts/import_video_calibration.py P35-video-calibration.json [--dry-run]
No network, dependencies, Git operations, or learning-data access.
"""
import argparse
from copy import deepcopy
from datetime import datetime
import hashlib
import json
import math
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]


def fail(message):
    raise ValueError(message)


def finite(value):
    return type(value) in (int, float) and math.isfinite(value)


def indexed(rows, field):
    if not isinstance(rows, list):
        fail(f'{field}: expected a list')
    result = {}
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get(field), str) or row[field] in result:
            fail(f'Invalid or duplicate {field}')
        result[row[field]] = row
    return result


def merge(export, root):
    if export.get('schemaVersion') != 1:
        fail('Unsupported schemaVersion')
    course = export.get('courseId')
    if not isinstance(course, str) or not re.fullmatch(r'[A-Za-z0-9_-]+', course):
        fail('Invalid courseId')
    path = root / 'courses' / course / 'video-config.json'
    if not path.is_file():
        fail(f'Unknown course: {course}')
    original = json.loads(path.read_text())
    if original.get('courseId') != course or original.get('schemaVersion') != 1:
        fail('Course identity/schema mismatch')
    if export.get('modules') != original['modules']:
        fail('Training-module clip references do not match')
    original_videos = indexed(original['videos'], 'videoId')
    incoming_videos = indexed(export.get('videos'), 'videoId')
    if incoming_videos.keys() != original_videos.keys():
        fail('Video IDs do not match')
    for identity, video in original_videos.items():
        incoming = incoming_videos[identity]
        if any(incoming.get(key) != video.get(key) for key in ['src', 'sha256', 'duration']):
            fail(f'Video resource identity changed: {identity}')
        source = (path.parent / video['src']).resolve()
        if not source.is_relative_to(root.resolve()) or not source.is_file():
            fail(f'Invalid video resource path: {identity}')
        if hashlib.sha256(source.read_bytes()).hexdigest() != video['sha256']:
            fail(f'Video file checksum mismatch: {identity}')
        if not finite(video['duration']) or video['duration'] <= 0:
            fail(f'Invalid video duration: {identity}')
    original_clips = indexed(original['clips'], 'clipId')
    incoming_clips = indexed(export.get('clips'), 'clipId')
    if incoming_clips.keys() != original_clips.keys():
        fail('Export must contain every course clip exactly once')
    result = deepcopy(original)
    result_clips = indexed(result['clips'], 'clipId')
    changes = []
    for identity, clip in original_clips.items():
        incoming = incoming_clips[identity]
        for key in ['sentenceId', 'videoId', 'text', 'modules']:
            if incoming.get(key) != clip.get(key):
                fail(f'{identity}: {key} does not match public course config')
        start, end = incoming.get('start'), incoming.get('end')
        maximum = original_videos[clip['videoId']]['duration']
        status = incoming.get('status')
        if status not in ('pending', 'calibrated'):
            fail(f'{identity}: invalid calibration status')
        unset = status == 'pending' and start is None and end is None
        if not unset and (not finite(start) or not finite(end) or not 0 <= start < end <= maximum):
            fail(f'{identity}: invalid range {start}–{end}, duration {maximum}')
        stamp = incoming.get('updatedAt')
        if status == 'calibrated':
            try:
                parsed = datetime.fromisoformat(stamp.replace('Z', '+00:00'))
                if parsed.tzinfo is None:
                    fail('updatedAt must include timezone')
            except (ValueError, AttributeError, TypeError):
                fail(f'{identity}: invalid updatedAt')
            updated = dict(start=start, end=end, status=status, updatedAt=stamp)
            if any(clip.get(key) != value for key, value in updated.items()):
                result_clips[identity].update(updated)
                before = f'{clip["start"]:.2f}–{clip["end"]:.2f}' if finite(clip['start']) and finite(clip['end']) else '待校准'
                changes.append(f'{clip["sentenceId"]} / {identity}: {clip["text"]}\n  {before} → {start:.2f}–{end:.2f} 秒')
        # Pending clips never overwrite published values, metadata, or other course content.
    return path, original, result, changes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('export', type=Path)
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--project-root', type=Path, default=ROOT, help='Project root; useful for isolated validation fixtures')
    args = parser.parse_args()
    try:
        export = json.loads(args.export.read_text())
        if not isinstance(export, dict):
            fail('Export must be an object')
        path, original, result, changes = merge(export, args.project_root.resolve())
        print(f'课程：{original["courseId"]}；已校验 {len(original["clips"])} 个片段及视频文件 SHA-256。')
        for change in changes:
            print(change)
        if changes and not args.dry_run:
            temporary = path.with_suffix('.json.tmp')
            temporary.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + '\n')
            temporary.replace(path)
        print(('仅预览，未写入。' if args.dry_run else f'已合并 {len(changes)} 项：{path}') + ' 请完成本地测试并等待用户确认后发布。')
    except (ValueError, KeyError, OSError, TypeError) as error:
        print(f'校准数据未导入：{error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
