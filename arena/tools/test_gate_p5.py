"""Local orchestration tests; do not imply that the game suite ran."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from gate_p5 import execute, git, plan


class GateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        base = Path(self.tmp.name)
        self.root = base / 'repo'
        self.root.mkdir()
        self.out = base / 'evidence'
        self.out.mkdir()
        subprocess.run(['git', 'init', '-q', str(self.root)], check=True)
        (self.root / 'file').write_text('base')
        git(self.root, 'add', 'file')
        git(self.root, '-c', 'user.name=QA', '-c', 'user.email=qa@example.invalid', 'commit', '-qm', 'base')
        self.sha = git(self.root, 'rev-parse', 'HEAD')

    def run_steps(self, commands, sha=None, timeout=5):
        result = execute(self.root, sha or self.sha, self.out, commands, timeout)
        self.assertEqual(result, json.loads((self.out / 'report.json').read_text()))
        return result

    def test_complete_plan(self):
        commands = list(plan(self.out))
        self.assertEqual(len(commands), 10)
        self.assertEqual(commands[0][1][:2], ['node', '--test'])
        self.assertEqual(commands[0][1][2:], [f'arena/{n}.test.mjs' for n in [
            'engine', 'touch', 'render', 'docs', 'terrain', 'terrain-path', 'terrain-integration']])
        self.assertEqual(len({name for name, _ in commands}), 10)
        self.assertEqual([name for name, _ in commands[-3:]], ['smoke-browser', 'smoke-layout', 'smoke-terrain'])

    def test_pass_logs_and_sha(self):
        result = self.run_steps([('ok', [sys.executable, '-c', 'print("proof")'])])
        self.assertEqual(result['status'], 'PASS')
        self.assertEqual(result['head_after'], self.sha)
        self.assertIn('proof', (self.out / 'ok.log').read_text())

    def test_failure_does_not_skip_diagnostics(self):
        result = self.run_steps([('fail', [sys.executable, '-c', 'raise SystemExit(4)']),
                                 ('ok', [sys.executable, '-c', 'pass'])])
        self.assertEqual(result['status'], 'FAIL')
        self.assertEqual([s['exit_code'] for s in result['steps']], [4, 0])

    def test_wrong_sha_and_dirty_checkout(self):
        self.assertFalse(self.run_steps([], sha='wrong')['steps'])
        self.assertIn('HEAD mismatch', self.run_steps([], sha='wrong')['error'])
        (self.root / 'file').write_text('changed')
        self.assertIn('dirty', self.run_steps([])['error'])

    def test_mutation_blocks_following_commands(self):
        result = self.run_steps([('mutate', [sys.executable, '-c', 'open("file", "w").write("changed")']),
                                 ('never', [sys.executable, '-c', 'pass'])])
        self.assertEqual(result['status'], 'FAIL')
        self.assertEqual(len(result['steps']), 1)
        self.assertIn('dirty', result['error'])

    def test_timeout_and_missing_executable(self):
        result = self.run_steps([('slow', [sys.executable, '-c', 'import time; time.sleep(2)']),
                                 ('missing', ['nonexistent-arena-gate-executable'])], timeout=0.1)
        self.assertEqual(result['status'], 'FAIL')
        self.assertTrue(all('error' in s for s in result['steps']))

    def test_python_optimization_cannot_disable_assertions(self):
        for level in ('1', '2'):
            with self.subTest(level=level), patch.dict(os.environ, {'PYTHONOPTIMIZE': level}):
                result = self.run_steps([('assertion', [sys.executable, '-c', 'assert False, "proof"'])])
                self.assertEqual(result['status'], 'FAIL')
                self.assertEqual(result['steps'][0]['exit_code'], 1)
                self.assertIn('AssertionError: proof', (self.out / 'assertion.log').read_text())
                # Preserve the caller's environment; only the child is sanitized.
                self.assertEqual(os.environ['PYTHONOPTIMIZE'], level)

    def test_hidden_index_entries_cannot_pass(self):
        for flag, unset in (('--assume-unchanged', '--no-assume-unchanged'),
                            ('--skip-worktree', '--no-skip-worktree')):
            with self.subTest(flag=flag):
                git(self.root, 'update-index', flag, 'file')
                try:
                    (self.root / 'file').write_text('different from HEAD')
                    self.assertEqual(git(self.root, 'status', '--porcelain'), '')
                    result = self.run_steps([('ok', [sys.executable, '-c', 'pass'])])
                    self.assertEqual(result['status'], 'FAIL')
                    self.assertFalse(result['steps'])
                    self.assertIn('index flags', result['error'])
                finally:
                    git(self.root, 'update-index', unset, 'file')
                    (self.root / 'file').write_text('base')

    def test_empty_plan_cannot_pass(self):
        self.assertEqual(self.run_steps([])['status'], 'FAIL')


if __name__ == '__main__':
    unittest.main()
