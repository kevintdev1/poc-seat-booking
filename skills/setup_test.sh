#!/usr/bin/env bash
# Ejecutar desde cualquier directorio: bash skills/setup_test.sh
set -euo pipefail
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
python - "$SCRIPT_DIR/setup.sh" "$BASH" <<'PY'
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SOURCE = Path(sys.argv[1]).resolve()
BASH = sys.argv[2]

class SetupTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='cinema setup ')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / 'project with spaces'
        (self.root / 'skills').mkdir(parents=True)
        (self.root / 'AGENTS.md').write_text('# Root\n', encoding='utf-8')
        (self.root / 'component').mkdir()
        (self.root / 'component/AGENTS.md').write_text('# Scope\n', encoding='utf-8')
        shutil.copy2(SOURCE, self.root / 'skills/setup.sh')

    def run_setup(self, *args):
        return subprocess.run([BASH, (self.root / 'skills/setup.sh').as_posix(), *args],
                              cwd=self.temp.name, text=True, encoding='utf-8', capture_output=True)

    def snapshot(self, root=None):
        root = root or self.root
        result = {}
        for parent, dirs, files in os.walk(root, followlinks=False):
            for name in dirs + files:
                path = Path(parent) / name
                key = str(path.relative_to(root))
                result[key] = ('link', os.readlink(path)) if path.is_symlink() else (
                    ('dir',) if path.is_dir() else ('file', path.read_bytes()))
        return result

    def test_help_and_no_arguments_do_not_mutate(self):
        for args in [(), ('--help',)]:
            with self.subTest(args=args):
                before = self.snapshot()
                result = self.run_setup(*args)
                self.assertEqual((result.returncode, result.stderr), (0, ''))
                self.assertIn('Uso:', result.stdout)
                self.assertEqual(self.snapshot(), before)

    def test_invalid_option_is_rejected_without_mutation(self):
        before = self.snapshot()
        result = self.run_setup('--claude', '--unknown')
        self.assertEqual((result.returncode, result.stdout), (2, ''))
        self.assertEqual(result.stderr, 'Error: opción desconocida: --unknown\n')
        self.assertEqual(self.snapshot(), before)

    def test_failed_scope_discovery_does_not_mutate(self):
        outside = Path(self.temp.name) / 'outside'
        outside.mkdir()
        (outside / 'keep.txt').write_text('Keep\n', encoding='utf-8')
        bin_dir = Path(self.temp.name) / 'bin'
        bin_dir.mkdir()
        fake_find = bin_dir / 'find'
        fake_find.write_text(
            '#!/usr/bin/env bash\n'
            'printf \'%s\\0\' "$1/component/AGENTS.md"\n'
            'exit 23\n', encoding='utf-8')
        fake_find.chmod(0o755)
        env = dict(os.environ, PATH=str(bin_dir) + os.pathsep + os.environ['PATH'],
                   TMPDIR=str(outside))
        before, external = self.snapshot(), self.snapshot(outside)
        result = subprocess.run(
            [BASH, (self.root / 'skills/setup.sh').as_posix(), '--all'],
            cwd=self.temp.name, env=env, text=True, encoding='utf-8', capture_output=True)
        with self.subTest(check='exit and output'):
            self.assertEqual((result.returncode, result.stdout), (1, ''))
        with self.subTest(check='diagnostic'):
            self.assertEqual(result.stderr, 'Error: no se pudieron descubrir los ámbitos AGENTS.md.\n')
        with self.subTest(check='repository unchanged'):
            self.assertEqual(self.snapshot(), before)
        with self.subTest(check='external fixture unchanged'):
            self.assertEqual(self.snapshot(outside), external)

    def test_each_assistant_creates_only_selected_links(self):
        mappings = {
            '--claude': {'.claude/skills': 'skills', 'CLAUDE.md': 'AGENTS.md',
                         'component/CLAUDE.md': 'component/AGENTS.md'},
            '--gemini': {'.gemini/skills': 'skills', 'GEMINI.md': 'AGENTS.md',
                         'component/GEMINI.md': 'component/AGENTS.md'},
            '--codex': {'.agents/skills': 'skills', '.codex/skills': 'skills'},
            '--copilot': {'.github/copilot-instructions.md': 'AGENTS.md'},
        }
        # Each assistant is exercised in a fresh isolated project.
        for flag, links in mappings.items():
            with self.subTest(flag=flag):
                if flag != '--claude':
                    self.tearDown_fixture_links()
                result = self.run_setup(flag)
                self.assertEqual((result.returncode, result.stderr), (0, ''))
                actual = {str(p.relative_to(self.root)).replace('\\', '/')
                          for p in self.root.rglob('*') if p.is_symlink()}
                self.assertEqual(actual, set(links))
                for destination, source in links.items():
                    self.assertEqual((self.root / destination).resolve(), (self.root / source).resolve())
                    self.assertIn(f'Enlace: {destination}\n', result.stdout)
                self.assertTrue(result.stdout.endswith('Configuración completada.\n'))

    def tearDown_fixture_links(self):
        for path in self.root.rglob('*'):
            if path.is_symlink():
                path.unlink()

    def test_all_scopes_pruning_and_rerun(self):
        (self.root / 'node_modules/pkg').mkdir(parents=True)
        (self.root / 'node_modules/pkg/AGENTS.md').write_text('# Ignore\n')
        result = self.run_setup('--all')
        self.assertEqual((result.returncode, result.stderr), (0, ''))
        self.assertFalse((self.root / 'node_modules/pkg/CLAUDE.md').exists())
        self.assertTrue((self.root / 'component/GEMINI.md').is_symlink())
        before = self.snapshot()
        again = self.run_setup('--all')
        self.assertEqual((again.returncode, again.stderr), (0, ''))
        self.assertEqual(again.stdout, result.stdout)
        self.assertEqual(self.snapshot(), before)

    def test_existing_real_file_or_directory_blocks_entire_setup(self):
        for destination in ['component/CLAUDE.md', '.claude/skills']:
            with self.subTest(destination=destination):
                path = self.root / destination
                path.parent.mkdir(parents=True, exist_ok=True)
                if destination.endswith('skills'):
                    path.mkdir()
                else:
                    path.write_text('Human content\n')
                before = self.snapshot()
                result = self.run_setup('--all')
                self.assertEqual((result.returncode, result.stdout), (1, ''))
                self.assertEqual(result.stderr, f'Error: destino existente no gestionado: {destination}\n')
                self.assertEqual(self.snapshot(), before)
                if path.is_dir():
                    path.rmdir()
                else:
                    path.unlink()

    def test_external_parent_and_wrong_link_are_not_modified(self):
        outside = Path(self.temp.name) / 'outside'
        outside.mkdir()
        (outside / 'keep.txt').write_text('Keep\n')
        for destination in ['.claude', '.claude/skills']:
            with self.subTest(destination=destination):
                path = self.root / destination
                path.parent.mkdir(parents=True, exist_ok=True)
                path.symlink_to(outside, target_is_directory=True)
                before, external = self.snapshot(), self.snapshot(outside)
                result = self.run_setup('--claude')
                self.assertEqual((result.returncode, result.stdout), (1, ''))
                self.assertIn('Error:', result.stderr)
                self.assertEqual(self.snapshot(), before)
                self.assertEqual(self.snapshot(outside), external)
                path.unlink()

    def test_missing_root_instructions_fail_without_mutation(self):
        (self.root / 'AGENTS.md').unlink()
        before = self.snapshot()
        result = self.run_setup('--all')
        self.assertEqual((result.returncode, result.stdout), (1, ''))
        self.assertEqual(result.stderr, 'Error: falta AGENTS.md raíz regular o skills/ no es un directorio real.\n')
        self.assertEqual(self.snapshot(), before)

unittest.main(argv=['setup_test'], verbosity=2)
PY
