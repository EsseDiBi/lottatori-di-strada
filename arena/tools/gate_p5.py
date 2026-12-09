"""Run the P5 acceptance suite in a clean checkout. No install or publish.
Usage: python3 -E -s -B arena/tools/gate_p5.py --expect-sha FULL_SHA [--timeout 300]
Evidence is written outside the checkout; exit 0 means all automated checks
passed, not a human playtest, physical phone test or integration approval.
"""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time


def clean_env():
    # Keep PATH, virtualenv and browser settings, but never let inherited
    # interpreter/Git controls redirect checkout checks or skip child tests.
    # The outer gate interpreter and installed system packages must be trusted;
    # start the gate with -E -s to ignore Python startup customization.
    return {key: value for key, value in os.environ.items()
            if not key.upper().startswith(('GIT_', 'PYTHON'))
            and key.upper() not in ('NODE_OPTIONS', 'NODE_TEST_CONTEXT')}


def git(root, *args):
    return subprocess.check_output(['git', *args], cwd=root, text=True, env=clean_env()).strip()


def check_checkout(root, expected):
    actual = git(root, 'rev-parse', 'HEAD')
    if actual != expected:
        raise ValueError(f'HEAD mismatch: expected {expected}, got {actual}')
    # Git status can hide tracked changes under these index flags. Reject
    # sparse/skip-worktree and assume-unchanged entries before trusting status.
    entries = git(root, 'ls-files', '-v', '-z').split('\0')
    if any(entry and (entry[0] == 'S' or entry[0].islower()) for entry in entries):
        raise ValueError('checkout has hidden index flags (skip-worktree or assume-unchanged)')
    if git(root, 'status', '--porcelain', '--untracked-files=normal'):
        raise ValueError('checkout is dirty')
    return actual


def plan(root, out):
    # Include every tracked top-level arena test, including future additions.
    # Keep the existing required suites as a floor: deletion or renaming must
    # be an explicit gate change, not a silently reduced acceptance run.
    required = {f'arena/{n}.test.mjs' for n in
                ['engine', 'touch', 'touch-events', 'render', 'docs', 'terrain', 'terrain-path', 'terrain-integration', 'ko-input', 'input-terrain']}
    tracked = git(root, 'ls-files', '-z', '--', 'arena/*.test.mjs').split('\0')
    tests = sorted({p for p in tracked if p.startswith('arena/') and p.count('/') == 1
                    and p.endswith('.test.mjs')})
    missing = required.difference(tests)
    if missing:
        raise ValueError(f'missing required Node suites: {", ".join(sorted(missing))}')
    smoke_input = 'arena/tools/smoke_input.py'
    if smoke_input not in git(root, 'ls-files', '-z', '--', smoke_input).split('\0'):
        raise ValueError(f'missing required browser smoke: {smoke_input}')
    yield 'node-tests', ['node', '--test', *tests]
    for name in ['bot', 'touch', 'render', 'terrain', 'replay', 'perf']:
        yield f'qa-{name}', ['node', f'arena/tools/qa_{name}.mjs']
    for name in ['browser', 'layout', 'terrain']:
        yield f'smoke-{name}', [sys.executable, '-E', '-s', f'arena/tools/smoke_{name}.py', str(out / name)]
    # This smoke has no screenshot-directory argument.
    yield 'smoke-input', [sys.executable, '-E', '-s', smoke_input]


def execute(root, expected, out, commands, timeout):
    report = {'expected_sha': expected, 'steps': [], 'status': 'FAIL',
              'limits': 'Automated suite only; independent review and human/device playtest not established.'}
    child_env = clean_env()
    try:
        report['head_before'] = check_checkout(root, expected)
        for name, argv in commands:
            check_checkout(root, expected)
            log = out / (name + '.log')
            step = {'name': name, 'argv': argv, 'log': log.name, 'status': 'FAIL'}
            report['steps'].append(step)
            started = time.monotonic()
            with log.open('wb') as stream:
                try:
                    result = subprocess.run(argv, cwd=root, stdout=stream, stderr=subprocess.STDOUT,
                                            timeout=timeout, check=False, env=child_env)
                    step['exit_code'] = result.returncode
                    if result.returncode == 0:
                        step['status'] = 'PASS'
                except (OSError, subprocess.TimeoutExpired) as exc:
                    step['error'] = str(exc)
                    stream.write(('\n' + str(exc) + '\n').encode())
            step['seconds'] = round(time.monotonic() - started, 3)
            print(f"{step['status']} {name}: {log}", flush=True)
        report['head_after'] = check_checkout(root, expected)
        if report['steps'] and all(s['status'] == 'PASS' for s in report['steps']):
            report['status'] = 'PASS'
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        report['error'] = str(exc)
    finally:
        (out / 'report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--expect-sha', required=True)
    parser.add_argument('--timeout', type=int, default=300)
    args = parser.parse_args()
    if args.timeout <= 0:
        parser.error('timeout must be positive')
    root = Path(__file__).resolve().parents[2]
    out = Path(tempfile.mkdtemp(prefix='arena-p5-gate-')).resolve()
    if out == root or root in out.parents:
        parser.error('temporary evidence directory must be outside checkout')
    report = execute(root, args.expect_sha, out, plan(root, out), args.timeout)
    print(f"{report['status']}: {out / 'report.json'}")
    return 0 if report['status'] == 'PASS' else 1


if __name__ == '__main__':
    sys.exit(main())
