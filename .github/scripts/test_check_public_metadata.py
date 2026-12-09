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
        for name in ("index.html", "pro.html", "admin.html", "sitemap.xml",
                     "assets/share-creator.png", "assets/share-pro.png"):
            shutil.copyfile(checkout / name, self.root / name)

    def change(self, name, before, after):
        path = self.root / name
        text = path.read_text(encoding="utf-8")
        self.assertIn(before, text)
        path.write_text(text.replace(before, after, 1), encoding="utf-8")

    def test_current_bundle(self):
        self.assertEqual(check(self.root), [])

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
