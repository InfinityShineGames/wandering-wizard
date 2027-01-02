"""Record per-session token deltas for this repository. No chat text is persisted."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sqlite3
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ('input_tokens', 'cached_input_tokens', 'output_tokens', 'total_tokens')


def instant(value):
    dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if dt.tzinfo is None:
        raise ValueError('Timezone required')
    return dt.astimezone(timezone.utc)


def weekly(limits):
    if limits and limits.get('limit_id') == 'codex':
        for slot in ('primary', 'secondary'):
            window = limits.get(slot) or {}
            if window.get('window_minutes') == 10080:
                return window.get('used_percent'), window.get('resets_at')
    return None, None


def scan(db, path, state, since):
    with path.open('rb') as f:
        stat = os.fstat(f.fileno())
        signature = (stat.st_ino, stat.st_size, stat.st_mtime_ns)
        if state and signature == state[0]:
            return state
        if state and stat.st_ino == state[0][0] and stat.st_size > state[0][1]:
            _, offset, session, agent, model, previous = state
            if session is None:
                return signature, 0, None, None, None, None
            f.seek(offset)
        else:
            header = f.readline()
            if not header.endswith(b'\n'):
                return None
            meta = json.loads(header)
            p = meta.get('payload') or {}
            if (meta.get('type') != 'session_meta' or not p.get('id')
                    or Path(p.get('cwd') or '/').resolve() != ROOT):
                return signature, 0, None, None, None, None
            session, agent = p['id'], p.get('agent_path') or '/root'
            offset, model, previous = f.tell(), None, (0, 0, 0, 0)

        for line in f:
            if not line.endswith(b'\n'):
                break  # Keep the byte offset before this unfinished event.
            offset = f.tell()
            if b'token_count' not in line and b'turn_context' not in line:
                continue
            try:
                row = json.loads(line)
            except ValueError:
                print('잘못된 JSONL 행 건너뜀', file=sys.stderr)
                continue
            p = row.get('payload') or {}
            if row.get('type') == 'turn_context':
                model = p.get('model')
                continue
            if row.get('type') != 'event_msg' or p.get('type') != 'token_count':
                continue
            usage = (p.get('info') or {}).get('total_token_usage')
            delta = (None,) * 4
            if usage:
                current = tuple(usage.get(k) for k in FIELDS)
                if all(type(n) is int and n >= 0 for n in current):
                    values = tuple(n - old for n, old in zip(current, previous))
                    # A counter discontinuity cannot be attributed to this event.
                    if min(values) >= 0 and values[1] <= values[0] and values[0]+values[2] == values[3]:
                        delta = values
                    previous = current
            when = instant(row['timestamp'])
            if when < since:
                continue
            timestamp = when.isoformat(timespec='microseconds').replace('+00:00', 'Z')
            db.execute('INSERT OR IGNORE INTO samples VALUES (?,?,?,?,?,?,?,?,?,?)',
                       (session, timestamp, agent, model, *delta, *weekly(p.get('rate_limits'))))
        return signature, offset, session, agent, model, previous


def collect(db, sessions, cursors, since):
    for path in sessions.rglob('*.jsonl'):
        if path.is_symlink():
            continue
        try:
            with db:
                new = scan(db, path, cursors.get(path), since)
            cursors[path] = new
        except (OSError, ValueError, KeyError, sqlite3.OperationalError) as error:
            print('계측 재시도 필요', type(error).__name__, file=sys.stderr, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--watch', action='store_true', help='15초 간격으로 새 표본 저장')
    args = parser.parse_args()
    os.umask(0o077)
    state = Path.home() / '.local/state/ww-usage'
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    state.chmod(0o700)
    start = state / 'since'
    if not start.exists():
        start.write_text(datetime.now(timezone.utc).isoformat() + '\n')
    since = instant(start.read_text().strip())
    path = state / 'usage.sqlite3'
    db = sqlite3.connect(path, timeout=10)
    path.chmod(0o600)
    db.execute('''CREATE TABLE IF NOT EXISTS samples (
        session TEXT, timestamp TEXT, agent_path TEXT, model TEXT,
        input INTEGER, cached INTEGER, output INTEGER, total INTEGER,
        used_percent REAL, resets_at INTEGER, PRIMARY KEY(session,timestamp))''')
    cursors = {}
    while True:
        collect(db, Path.home() / '.codex/sessions', cursors, since)
        if not args.watch:
            break
        time.sleep(15)
    print('수집 시작', since.isoformat())
    for session, agent, n, missing in db.execute('''SELECT session, agent_path,
            sum(total), count(*)-count(total) FROM samples GROUP BY session, agent_path'''):
        print(agent, session, n, '토큰 · 토큰 미확인 표본', missing)
    db.close()


if __name__ == '__main__':
    main()
