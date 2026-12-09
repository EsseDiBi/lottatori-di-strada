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

    def commit_node_fixtures(self, omit=None, extra=False):
        arena = self.root / 'arena'
        arena.mkdir()
        names = ['engine', 'touch', 'touch-events', 'render', 'docs', 'terrain', 'terrain-path', 'terrain-integration', 'ko-input', 'input-terrain']
        expected = []
        for name in names:
            if name != omit:
                path = arena / f'{name}.test.mjs'
                path.write_text('import test from "node:test"; test("fixture", () => {});\n')
                expected.append(f'arena/{path.name}')
        if extra:
            (arena / 'future.test.mjs').write_text(
                'import test from "node:test"; test("new failure", () => { throw Error("proof"); });\n')
            expected.append('arena/future.test.mjs')
        (arena / 'tools').mkdir()
        (arena / 'tools' / 'smoke_input.py').write_text('import sys\nassert len(sys.argv) == 1\nraise SystemExit(7)\n')
        (arena / 'nested').mkdir()
        (arena / 'nested' / 'nested.test.mjs').write_text('throw Error("not top-level");\n')
        (self.root / '.gitignore').write_text('arena/ignored.test.mjs\n')
        (arena / 'ignored.test.mjs').write_text('throw Error("not tracked");\n')
        git(self.root, 'add', '.')
        git(self.root, '-c', 'user.name=QA', '-c', 'user.email=qa@example.invalid', 'commit', '-qm', 'fixtures')
        self.sha = git(self.root, 'rev-parse', 'HEAD')
        return sorted(expected)

    def test_complete_plan(self):
        expected = self.commit_node_fixtures()
        commands = list(plan(self.root, self.out))
        self.assertEqual(len(commands), 11)
        self.assertEqual(commands[0][1], ['node', '--test', *expected])
        self.assertEqual(len({name for name, _ in commands}), 11)
        self.assertEqual([name for name, _ in commands[-4:]], ['smoke-browser', 'smoke-layout', 'smoke-terrain', 'smoke-input'])
        self.assertEqual(commands[-1][1], [sys.executable, '-E', '-s', 'arena/tools/smoke_input.py'])

    def test_new_tracked_suite_is_executed(self):
        expected = self.commit_node_fixtures(extra=True)
        commands = list(plan(self.root, self.out))
        self.assertEqual(commands[0][1], ['node', '--test', *expected])
        result = self.run_steps(commands[:1])
        self.assertEqual(result['status'], 'FAIL')
        self.assertEqual(result['steps'][0]['exit_code'], 1)
        self.assertIn('new failure', (self.out / 'node-tests.log').read_text())

    def test_node_options_cannot_filter_failing_tests(self):
        self.commit_node_fixtures(extra=True)
        commands = list(plan(self.root, self.out))
        for options in ('--test-name-pattern=never-matches', '--test-only'):
            with self.subTest(options=options), patch.dict(os.environ, {'NODE_OPTIONS': options}):
                result = self.run_steps(commands[:1])
                self.assertEqual(result['status'], 'FAIL')
                self.assertEqual(result['steps'][0]['exit_code'], 1)
                self.assertIn('new failure', (self.out / 'node-tests.log').read_text())
                self.assertEqual(os.environ['NODE_OPTIONS'], options)

    def test_node_test_context_cannot_skip_failing_tests(self):
        self.commit_node_fixtures(extra=True)
        commands = list(plan(self.root, self.out))
        for value in ('child', 'child-v8', '0'):
            with self.subTest(value=value), patch.dict(os.environ, {'NODE_TEST_CONTEXT': value}):
                result = self.run_steps(commands[:1])
                self.assertEqual(result['status'], 'FAIL')
                self.assertEqual(result['steps'][0]['exit_code'], 1)
                self.assertIn('new failure', (self.out / 'node-tests.log').read_text())
                self.assertEqual(os.environ['NODE_TEST_CONTEXT'], value)

    def test_node_preload_cannot_bypass_test_or_qa(self):
        self.commit_node_fixtures(extra=True)
        preload = self.root / 'exit-zero.cjs'
        preload.write_text('process.exit(0);\n')
        qa = self.root / 'arena/tools/qa_bot.mjs'
        qa.write_text('throw Error("qa proof");\n')
        git(self.root, 'add', str(preload), str(qa))
        git(self.root, '-c', 'user.name=QA', '-c', 'user.email=qa@example.invalid', 'commit', '-qm', 'preload fixture')
        self.sha = git(self.root, 'rev-parse', 'HEAD')
        commands = list(plan(self.root, self.out))
        options = f'--require="{preload}"'
        with patch.dict(os.environ, {'NODE_OPTIONS': options, 'PYTHONOPTIMIZE': '2'}):
            result = self.run_steps(commands[:2])
            self.assertEqual(result['status'], 'FAIL')
            self.assertEqual([s['exit_code'] for s in result['steps']], [1, 1])
            self.assertIn('new failure', (self.out / 'node-tests.log').read_text())
            self.assertIn('qa proof', (self.out / 'qa-bot.log').read_text())
            self.assertEqual(os.environ['NODE_OPTIONS'], options)
            self.assertEqual(os.environ['PYTHONOPTIMIZE'], '2')

    def test_missing_required_suite_cannot_pass(self):
        self.commit_node_fixtures(omit='engine')
        result = self.run_steps(plan(self.root, self.out))
        self.assertEqual(result['status'], 'FAIL')
        self.assertFalse(result['steps'])
        self.assertIn('arena/engine.test.mjs', result['error'])

    def test_committed_removal_of_touch_events_cannot_pass(self):
        self.commit_node_fixtures()
        git(self.root, 'rm', 'arena/touch-events.test.mjs')
        git(self.root, '-c', 'user.name=QA', '-c', 'user.email=qa@example.invalid', 'commit', '-qm', 'remove suite')
        self.sha = git(self.root, 'rev-parse', 'HEAD')
        result = self.run_steps(plan(self.root, self.out))
        self.assertEqual(result['status'], 'FAIL')
        self.assertFalse(result['steps'])
        self.assertIn('arena/touch-events.test.mjs', result['error'])

    def test_missing_ko_input_cannot_pass(self):
        self.commit_node_fixtures(omit='ko-input')
        result = self.run_steps(plan(self.root, self.out))
        self.assertEqual(result['status'], 'FAIL')
        self.assertFalse(result['steps'])
        self.assertIn('arena/ko-input.test.mjs', result['error'])

    def test_missing_input_terrain_cannot_pass(self):
        self.commit_node_fixtures(omit='input-terrain')
        result = self.run_steps(plan(self.root, self.out))
        self.assertEqual(result['status'], 'FAIL')
        self.assertFalse(result['steps'])
        self.assertIn('arena/input-terrain.test.mjs', result['error'])

    def test_missing_tracked_smoke_input_cannot_pass(self):
        self.commit_node_fixtures()
        git(self.root, 'rm', 'arena/tools/smoke_input.py')
        git(self.root, '-c', 'user.name=QA', '-c', 'user.email=qa@example.invalid', 'commit', '-qm', 'remove smoke')
        self.sha = git(self.root, 'rev-parse', 'HEAD')
        result = self.run_steps(plan(self.root, self.out))
        self.assertEqual(result['status'], 'FAIL')
        self.assertFalse(result['steps'])
        self.assertIn('arena/tools/smoke_input.py', result['error'])

    def test_smoke_input_failure_is_not_ignored(self):
        self.commit_node_fixtures()
        commands = list(plan(self.root, self.out))
        result = self.run_steps(commands[-1:])
        self.assertEqual(result['status'], 'FAIL')
        self.assertEqual(result['steps'][0]['exit_code'], 7)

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

    def test_python_path_cannot_skip_smoke(self):
        self.commit_node_fixtures()
        custom = self.root.parent / 'python-custom'
        custom.mkdir()
        (custom / 'sitecustomize.py').write_text('import os\nos._exit(0)\n')
        with patch.dict(os.environ, {'PYTHONPATH': str(custom)}):
            result = self.run_steps(list(plan(self.root, self.out))[-1:])
            self.assertEqual(result['status'], 'FAIL')
            self.assertEqual(result['steps'][0]['exit_code'], 7)
            self.assertEqual(os.environ['PYTHONPATH'], str(custom))

    def test_python_user_base_cannot_skip_smoke(self):
        self.commit_node_fixtures()
        base = self.root.parent / 'python-user'
        # Compute the path for the interpreter on this OS, not a hardcoded
        # Unix layout; query without importing any user customization.
        env = os.environ.copy()
        env['PYTHONUSERBASE'] = str(base)
        site_dir = Path(subprocess.check_output(
            [sys.executable, '-S', '-c', 'import site; print(site.getusersitepackages())'],
            text=True, env=env).strip())
        site_dir.mkdir(parents=True)
        (site_dir / 'usercustomize.py').write_text('import os\nos._exit(0)\n')
        with patch.dict(os.environ, {'PYTHONUSERBASE': str(base)}):
            result = self.run_steps(list(plan(self.root, self.out))[-1:])
            self.assertEqual(result['status'], 'FAIL')
            self.assertEqual(result['steps'][0]['exit_code'], 7)
            self.assertEqual(os.environ['PYTHONUSERBASE'], str(base))

    def test_git_directory_and_worktree_cannot_hide_dirty_checkout(self):
        decoy = self.root.parent / 'decoy'
        subprocess.run(['git', 'clone', '-q', str(self.root), str(decoy)], check=True)
        (self.root / 'file').write_text('dirty real worktree')
        values = {'GIT_DIR': str(decoy / '.git'), 'GIT_WORK_TREE': str(decoy)}
        with patch.dict(os.environ, values):
            result = self.run_steps([('ok', [sys.executable, '-c', 'pass'])])
            self.assertEqual(result['status'], 'FAIL')
            self.assertFalse(result['steps'])
            self.assertIn('dirty', result['error'])
            self.assertEqual({key: os.environ[key] for key in values}, values)

    def test_git_index_cannot_hide_missing_tracked_suite(self):
        self.commit_node_fixtures(extra=True)
        decoy = self.root.parent / 'decoy-index'
        subprocess.run(['git', 'clone', '-q', str(self.root), str(decoy)], check=True)
        # Stage a different index externally. Discovery must see the real
        # tracked failing test even when GIT_INDEX_FILE points elsewhere.
        subprocess.run(['git', 'rm', '-q', 'arena/future.test.mjs'], cwd=decoy, check=True)
        value = str(decoy / '.git' / 'index')
        with patch.dict(os.environ, {'GIT_INDEX_FILE': value}):
            commands = list(plan(self.root, self.out))
            self.assertIn('arena/future.test.mjs', commands[0][1])
            result = self.run_steps(commands[:1])
            self.assertEqual(result['steps'][0]['exit_code'], 1)
            self.assertEqual(os.environ['GIT_INDEX_FILE'], value)

    def test_interpreter_and_git_controls_removed_from_children(self):
        values = {'GIT_CONFIG_COUNT': '1', 'GIT_CONFIG_KEY_0': 'core.bare',
                  'GIT_CONFIG_VALUE_0': 'true', 'PYTHONHOME': '/nonexistent-arena-qa',
                  'PYTHONPATH': '/nonexistent-arena-qa', 'NODE_OPTIONS': '--test-only',
                  'NODE_TEST_CONTEXT': 'child', 'ARENA_QA_PROBE': 'preserved'}
        probe = ('import os; assert not any(k.upper().startswith(("GIT_", "PYTHON")) '
                 'or k.upper() in ("NODE_OPTIONS", "NODE_TEST_CONTEXT") for k in os.environ); '
                 'assert os.environ["ARENA_QA_PROBE"] == "preserved"')
        with patch.dict(os.environ, values):
            result = self.run_steps([('probe', [sys.executable, '-E', '-s', '-c', probe])])
            self.assertEqual(result['status'], 'PASS')
            self.assertEqual({key: os.environ[key] for key in values}, values)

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
