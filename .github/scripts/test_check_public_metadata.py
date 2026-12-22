from pathlib import Path
import shutil
import tempfile
import unittest

from check_public_metadata import SITE, check


class PublicMetadataTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        checkout = Path(__file__).resolve().parents[2]
        (self.root / "assets").mkdir()
        shutil.copytree(checkout / "assets/serra", self.root / "assets/serra")
        shutil.copytree(checkout / "assets/pro", self.root / "assets/pro")
        shutil.copytree(checkout / "assets/filme", self.root / "assets/filme")
        for name in ("index.html", "pro.html", "admin.html", "sitemap.xml",
                     "assets/share-creator.png", "assets/share-pro.png"):
            shutil.copyfile(checkout / name, self.root / name)
        for dependency in [*checkout.glob("*.css"), *checkout.glob("*.js")]:
            shutil.copyfile(dependency, self.root / dependency.name)

    def change(self, name, before, after):
        path = self.root / name
        text = path.read_text(encoding="utf-8")
        self.assertIn(before, text)
        path.write_text(text.replace(before, after, 1), encoding="utf-8")

    def test_current_bundle(self):
        self.assertEqual(check(self.root), [])

    def test_pro_requires_its_local_preferences(self):
        (self.root / "assets/pro/preferences.js").unlink()
        errors = check(self.root)
        self.assertTrue(any("pro.html: recurso ausente" in e and "assets/pro/preferences.js" in e
                            for e in errors))

    def test_page_cannot_claim_other_canonical(self):
        self.change("pro.html", f'rel="canonical" href="{SITE}pro.html"', f'rel="canonical" href="{SITE}"')
        self.assertTrue(any("pro.html: canonical" in error for error in check(self.root)))

    def test_studio_keeps_noindex_and_stays_out_of_sitemap(self):
        self.change("admin.html", "noindex,nofollow", "nofollow")
        self.change("sitemap.xml", f"{SITE}pro.html", f"{SITE}admin.html")
        errors = check(self.root)
        self.assertTrue(any("noindex" in error for error in errors))
        self.assertTrue(any(error.startswith("sitemap.xml:") for error in errors))

    def test_share_image_must_be_packaged(self):
        (self.root / "assets/share-creator.png").unlink()
        self.assertTrue(any(error.startswith("assets/share-creator.png:") for error in check(self.root)))

    def test_declared_share_dimensions_match_png(self):
        self.change("pro.html", 'property="og:image:width" content="1200"', 'property="og:image:width" content="600"')
        self.assertTrue(any(error.startswith("assets/share-pro.png:") for error in check(self.root)))

    def test_versioned_script_must_be_packaged(self):
        (self.root / "creator.js").unlink()
        errors = check(self.root)
        self.assertTrue(any(e.startswith("index.html: recurso ausente") and "creator.js?v=" in e
                            for e in errors))

    def test_same_site_project_path_with_query_uses_a_local_file(self):
        self.change("admin.html", '</head>', f'<link rel="stylesheet" href="{SITE}studio.css?v=test#styles"></head>')
        self.assertEqual(check(self.root), [])
        (self.root / "studio.css").unlink()
        self.assertTrue(any(e.startswith("admin.html: recurso ausente") and "studio.css" in e
                            for e in check(self.root)))

    def test_external_stylesheets_are_not_checked_on_disk(self):
        self.change("pro.html", '</head>', '<link rel="stylesheet" href="https://example.org/external.css"></head>')
        self.assertEqual(check(self.root), [])
