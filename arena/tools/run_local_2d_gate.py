#!/usr/bin/env python3
"""Run the existing 2D gate in an isolated worktree on an authorized workstation.
No install, fetch, push, deploy, branch switch, candidate integration or device access.
Requires explicit --run; otherwise only checks prerequisites. Automated PASS is not playtest.
"""
import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

BRANCH = 'arena-due-turbo-plus'
ORIGINS = {'https://github.com/EsseDiBi/lottatori-di-strada.git',
           'https://github.com/EsseDiBi/lottatori-di-strada',
           'git@github.com:EsseDiBi/lottatori-di-strada.git',
           'ssh://git@github.com/EsseDiBi/lottatori-di-strada.git'}
REQUIRED = {'docs', 'engine', 'grillotalpa', 'input-terrain', 'ko-input',
            'landing-guard', 'render', 'roster-abilities', 'terrain-integration',
            'terrain-path', 'terrain', 'touch-events', 'touch'}
ENV = {k: v for k, v in os.environ.items()
       if not k.startswith(('GIT_', 'PYTHON')) and k not in {'NODE_OPTIONS', 'NODE_PATH'}}
ENV.update(GIT_TERMINAL_PROMPT='0')


def command(args, cwd, timeout=30):
    return subprocess.check_output(args, cwd=cwd, env=ENV, text=True,
                                   stderr=subprocess.STDOUT, timeout=timeout).strip()


def preflight(root, sha):
    if not re.fullmatch(r'[0-9a-f]{40}', sha):
        raise ValueError('expected full lowercase 40-character SHA')
    if not root.is_dir():
        raise ValueError('repository directory missing')
    if Path(command(['git', 'rev-parse', '--show-toplevel'], root)).resolve() != root:
        raise ValueError('specify the repository root, not a subdirectory')
    if command(['git', 'remote', 'get-url', 'origin'], root) not in ORIGINS:
        raise ValueError('origin is not the expected Arena repository')
    hooks = command(['git', 'rev-parse', '--git-path', 'hooks/post-checkout'], root)
    hook = (root / hooks).resolve()
    if hook.is_file() and os.access(hook, os.X_OK):
        raise ValueError('active post-checkout hook; review on authorized workstation, no bypass')
    ref = 'refs/heads/' + BRANCH
    if command(['git', 'ls-remote', '--exit-code', 'origin', ref], root).split() != [sha, ref]:
        raise ValueError('remote HEAD does not match expected SHA; re-read HANDOFF')
    if command(['git', 'cat-file', '-t', sha], root) != 'commit':
        raise ValueError('expected commit is not available locally')
    if shutil.which('node') is None:
        raise ValueError('Node missing; no installation attempted')
    command([sys.executable, '-I', '-B', '-c',
             'from pathlib import Path; from playwright.sync_api import sync_playwright; '
             'p=sync_playwright().start(); ok=Path(p.chromium.executable_path).is_file(); '
             'p.stop(); raise SystemExit(0 if ok else 1)'], root)


def run_gate(root, sha):
    base = Path(tempfile.mkdtemp(prefix='arena-local-2d-')).resolve()
    if root == base or root in base.parents:
        raise ValueError('temporary evidence directory is inside source repository')
    work = base / 'checkout'
    print('Evidence:', base, flush=True)
    added = False
    try:
        command(['git', 'worktree', 'add', '--detach', str(work), sha], root, 120)
        added = True
        suites = sorted((work / 'arena').glob('*.test.mjs'))
        missing = REQUIRED - {p.name.removesuffix('.test.mjs') for p in suites}
        if missing:
            raise ValueError('mandatory native suites missing: ' + ', '.join(sorted(missing)))
        if command(['git', 'rev-parse', 'HEAD'], work) != sha:
            raise ValueError('worktree SHA mismatch')
        if command(['git', 'status', '--porcelain', '--untracked-files=all'], work):
            raise ValueError('worktree is not clean')
        steps = [
            ('native', ['node', '--test', *[str(p.relative_to(work)) for p in suites]]),
            ('gate-selftest', [sys.executable, '-E', '-s', '-B', 'arena/tools/test_gate_p5.py']),
            ('gate', [sys.executable, '-E', '-s', '-B', 'arena/tools/gate_p5.py', '--expect-sha', sha]),
        ]
        for name, args in steps:
            log = base / (name + '.log')
            with log.open('w', encoding='utf-8') as stream:
                result = subprocess.run(args, cwd=work, env=ENV, stdout=stream,
                                        stderr=subprocess.STDOUT, timeout=3600)
            if result.returncode:
                raise ValueError(f'{name} failed ({result.returncode}); see {log}')
        if command(['git', 'rev-parse', 'HEAD'], work) != sha or command(
                ['git', 'status', '--porcelain', '--untracked-files=all'], work):
            raise ValueError('worktree changed during gate')
        print('Automated 2D gate PASS; human, 3D, GPU recovery and physical device not certified.')
    finally:
        if added:
            try:
                command(['git', 'worktree', 'remove', str(work)], root, 120)
            except (OSError, subprocess.SubprocessError) as exc:
                print(f'Worktree retained; inspect manually: {work}: {exc}', file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--expect-sha', required=True)
    parser.add_argument('--run', action='store_true', help='explicitly run automated 2D gate')
    args = parser.parse_args()
    try:
        root = args.repo.resolve()
        preflight(root, args.expect_sha)
        print('Prerequisites checked; browser navigation/GPU not yet tested.')
        if args.run:
            run_gate(root, args.expect_sha)
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        print(f'BLOCKED/FAIL: {exc}', file=sys.stderr)
        if isinstance(exc, subprocess.CalledProcessError) and exc.output:
            print(exc.output.strip()[-1000:], file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
