import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().with_name('ww-meter.py')
ROOT = str(SCRIPT.parents[1])


def event(n, value, pct=12, slot='primary'):
    data = dict(input_tokens=value * 10, cached_input_tokens=value * 4,
                output_tokens=value, total_tokens=value * 11)
    rate = dict(window_minutes=10080, used_percent=pct, resets_at=1900000000)
    return dict(timestamp=f'2027-01-01T00:00:{n:02d}.000Z', type='event_msg',
                payload=dict(type='token_count', info=dict(total_token_usage=data),
                             rate_limits={'limit_id': 'codex', slot: rate}))


class MeterTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.logs = self.home / '.codex/sessions/date'
        self.logs.mkdir(parents=True)
        self.state = self.home / '.local/state/ww-usage'
        self.state.mkdir(parents=True)
        (self.state / 'since').write_text('2027-01-01T00:00:02Z')

    def create(self, name, *events, cwd=ROOT, agent=None):
        path = self.logs / (name + '.jsonl')
        rows = [dict(type='session_meta', payload=dict(id=name, cwd=cwd, agent_path=agent)),
                dict(type='turn_context', payload=dict(model='test')),
                dict(type='response_item', payload=dict(text='private dialogue')), *events]
        path.write_text(''.join(json.dumps(r) + '\n' for r in rows))
        return path

    def collect(self):
        output = subprocess.check_output([sys.executable, SCRIPT], env={**os.environ, 'HOME': str(self.home)})
        self.assertNotIn(b'private dialogue', output)
        db = self.state / 'usage.sqlite3'
        self.assertEqual(db.stat().st_mode & 0o077, 0)
        self.assertNotIn(b'private dialogue', db.read_bytes())
        con = sqlite3.connect(db)
        try:
            return con.execute('SELECT session,agent_path,model,input,cached,output,total,used_percent,resets_at FROM samples ORDER BY session,timestamp').fetchall()
        finally:
            con.close()

    def test_scope_deltas_and_restart(self):
        self.create('main', event(1, 90), event(2, 92), event(3, 93))
        self.create('agent', event(4, 3, 13, 'secondary'), agent='/root/helper')
        self.create('foreign', event(5, 100), cwd=ROOT + '-other')
        expected = [('agent','/root/helper','test',30,12,3,33,13,1900000000),
                    ('main','/root','test',20,8,2,22,12,1900000000),
                    ('main','/root','test',10,4,1,11,12,1900000000)]
        self.assertEqual(self.collect(), expected)
        self.assertEqual(self.collect(), expected)

    def test_partial_and_unchanged_counters(self):
        path = self.create('main', event(2, 1), event(3, 1, 13))
        line = json.dumps(event(4, 3))
        with path.open('a') as f:
            f.write(line[:20])
        self.assertEqual([r[6] for r in self.collect()], [11, 0])
        with path.open('a') as f:
            f.write(line[20:] + '\n')
        self.assertEqual([r[6] for r in self.collect()], [11, 0, 22])


if __name__ == '__main__':
    unittest.main()
