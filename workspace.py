"""Inspect a learning workspace or explicitly start a Foliole library. Python 3.11+."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import tomllib

ROOT = Path(__file__).resolve().parent


def read_config():
    with (ROOT / 'workspace.toml').open('rb') as f:
        cfg = tomllib.load(f)
    local = ROOT / 'local.toml'
    if local.exists():
        with local.open('rb') as f:
            overrides = tomllib.load(f)
        for key, value in overrides.items():
            if key not in cfg['storage']:
                raise SystemExit(f'Unknown local path {key}')
            cfg['storage'][key] = value
    return cfg


def resolve(value):
    path = Path(value).expanduser()
    if not path.is_absolute():
        raise SystemExit(f'Use an absolute path or ~/ for {value}')
    return path.resolve()


def overlap(a, b):
    return a.is_relative_to(b) or b.is_relative_to(a)


def check(cfg):
    paths = {k: resolve(v) for k, v in cfg['storage'].items()}
    repo = resolve(cfg['apps']['foliole']['path'])
    for key, path in paths.items():
        if overlap(path, ROOT) or overlap(path, repo):
            raise SystemExit(f'{key} overlaps a Git checkout')
        for other, target in paths.items():
            if key != other and overlap(path, target):
                raise SystemExit(f'{key} overlaps {other}')
        status = 'present' if path.exists() else 'absent'
        print(f'{key:10} {status:8} {path}')
    for name in ('study', 'sandbox'):
        db = paths[name] / 'Data' / 'foliole.db'
        print(f'{name} database {db} ({"present" if db.is_file() else "absent"})')
    for course in cfg['courses'].values():
        guide = ROOT / course['guide']
        if not guide.is_file():
            raise SystemExit(f'Missing guide {guide}')
        for md in guide.parent.glob('*.md'):
            for ref in re.findall(r'!\[[^\]]*\]\(([^)]+)\)', md.read_text()):
                if '://' not in ref and not (md.parent / ref).is_file():
                    raise SystemExit(f'Missing image {ref} in {md.name}')
    return repo, paths


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['check', 'study', 'sandbox'])
    args = parser.parse_args()
    repo, paths = check(read_config())
    if args.action != 'check':
        if not (repo / 'package.json').is_file():
            raise SystemExit(f'Install the Foliole checkout in {repo} first')
        library = paths[args.action]
        print(f'Opening {args.action} library at {library}', flush=True)
        subprocess.run(['npm', 'run', 'electron:dev'], cwd=repo, check=True,
                       env={**os.environ, 'FOLIOLE_LIBRARY_HOME': str(library)})
