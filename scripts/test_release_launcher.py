"""Execute the real Windows launchers against a harmless release stub."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]

@unittest.skipUnless(os.name == 'nt', 'Windows batch entry point')
class LauncherTests(unittest.TestCase):
    def launch(self, args, code=0):
        with tempfile.TemporaryDirectory(prefix='release 中文 ', dir=ROOT/'.nmai/tmp') as temp:
            folder = Path(temp)
            (folder/'growing/scripts').mkdir(parents=True)
            shutil.copyfile(ROOT/'一键提交发布.bat', folder/'一键提交发布.bat')
            shutil.copyfile(ROOT/'growing/release.bat', folder/'growing/release.bat')
            (folder/'growing/scripts/release.py').write_text(
                'import json,os,sys\nfrom pathlib import Path\n'
                'Path(os.environ["LAUNCH_RESULT"]).write_text(json.dumps(sys.argv[1:]),encoding="utf-8")\n'
                'sys.exit(int(os.environ["LAUNCH_EXIT"]))\n', encoding='utf-8')
            result_path = folder/'arguments.json'
            env = dict(os.environ, GROWING_RELEASE_PYTHON=sys.executable,
                       LAUNCH_RESULT=str(result_path), LAUNCH_EXIT=str(code))
            result = subprocess.run('"'+os.environ['COMSPEC']+'" /d /s /c ""'+
                str(folder/'一键提交发布.bat')+'"'+args+'"',
                cwd=ROOT, env=env, input=b'\n', capture_output=True, timeout=20)
            self.assertTrue(result_path.exists(), (result.stdout+result.stderr).decode('mbcs', errors='replace'))
            return result, json.loads(result_path.read_text(encoding='utf-8'))

    def test_double_click_uses_quick_auto_release_and_keeps_result_visible(self):
        result, args = self.launch('')
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertEqual(args, ['--mode','auto','--skip-tests'])
        self.assertIn(b'quick release', result.stdout)

    def test_explicit_arguments_are_forwarded_with_spaces(self):
        result, args = self.launch(' --check --offline --message "chore(release): check only"')
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertEqual(args, ['--check','--offline','--message','chore(release): check only'])

    def test_double_click_preserves_failure_exit_code(self):
        result, _ = self.launch('', 7)
        self.assertEqual(result.returncode, 7, result.stdout)
        self.assertIn(b'double-click this file to resume', result.stdout)

if __name__ == '__main__':
    unittest.main()
