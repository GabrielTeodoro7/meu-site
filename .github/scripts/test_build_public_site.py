import pathlib
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = ROOT / ".github/scripts/build_public_site.sh"


class BuildPublicSiteTest(unittest.TestCase):
    def test_only_explicit_root_scripts_and_styles_are_published(self):
        # Test in a copy so synthetic files never enter the repository workspace.
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root / "posts").mkdir()
            (root / "assets").mkdir()
            (root / "assets/example.svg").write_text("<svg/>")
            baseline = {
                "index.html", "pro.html", "admin.html", "posts.json", "creator.json",
                "favicon.svg", "robots.txt", "sitemap.xml", ".nojekyll", "kick-status-display.mjs",
            }
            for name in baseline | {p.name for p in ROOT.glob("*.js")} | {p.name for p in ROOT.glob("*.css")}:
                (root / name).write_text(name)
            for name in ("scratch-local.js", "scratch-local.css"):
                (root / name).write_text("synthetic local fixture")
            (root / "jarvis-server").mkdir()
            (root / "jarvis-server/demo.js").write_text("synthetic server fixture")
            (root / "backend/kick-status").mkdir(parents=True)
            (root / "backend/kick-status/server.mjs").write_text("synthetic server fixture")
            (root / "assets/serra").mkdir()
            (root / "media").mkdir()
            retained = ("media/abertura-th.html", "media/other-video.webm")
            retired = ("assets/serra/breu.webp", "media/th-breu-abertura.mp4",
                       "media/th-breu-abertura.webm", "media/th-breu-abertura.vtt")
            for name in retained + retired:
                (root / name).write_text(name)
            subprocess.run(["bash", str(SCRIPT)], cwd=root, check=True)
            site = root / "_site"
            for name in baseline | {"cinematic.js", "creator.css", "jarvis-chat.js"}:
                self.assertEqual((site / name).read_text(), name)
            self.assertTrue((site / "assets/example.svg").is_file())
            for name in retained:
                self.assertEqual((site / name).read_text(), name)
            for name in retired:
                self.assertFalse((site / name).exists())
                self.assertEqual((root / name).read_text(), name)
            for name in ("scratch-local.js", "scratch-local.css", "jarvis-server", "backend", "cinematic-intro.js", "cinematic-intro.css"):
                self.assertFalse((site / name).exists())


if __name__ == "__main__":
    unittest.main()
