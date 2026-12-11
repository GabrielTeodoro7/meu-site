import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from check_public_posts import check


class PublicPostsTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.index = self.root / "posts.json"

    def save(self, value):
        self.index.write_text(json.dumps(value), encoding="utf-8")

    def post(self, title="Primeira resenha", date="2028-02-29"):
        return {"title": title, "date": date, "text": "Texto de teste."}

    def test_accepts_empty_index(self):
        self.save([])
        self.assertEqual(check(self.root), [])

    def test_accepts_legacy_inline_posts_without_markdown(self):
        self.save([self.post(), self.post(date="2028-03-01")])
        self.assertEqual(check(self.root), [])

    def test_checks_missing_and_unreadable_index(self):
        self.assertIn("ausente", check(self.root)[0])
        self.index.write_bytes(b"\xff")
        self.assertIn("UTF-8", check(self.root)[0])

    def test_identifies_line_for_malformed_json(self):
        self.index.write_text("[\n{]", encoding="utf-8")
        self.assertIn("linha 2", check(self.root)[0])

    def test_rejects_nonstandard_json_even_in_an_optional_field(self):
        self.index.write_text(json.dumps([dict(self.post(), extra=float("nan"))]), encoding="utf-8")
        self.assertIn("JSON inválido", check(self.root)[0])

    def test_rejects_wrong_root_and_entry_shapes(self):
        self.save({"posts": []})
        self.assertIn("lista", check(self.root)[0])
        self.save([None])
        self.assertIn("objeto", check(self.root)[0])

    def test_reports_invalid_fields_without_printing_post_content(self):
        self.save([{"title": " ", "text": [], "date": "2026-02-29"}])
        issues = check(self.root)
        self.assertEqual(len(issues), 3)
        for field in ("title", "text", "date"):
            self.assertTrue(any(f"entrada 1: {field}" in issue for issue in issues))

    def test_rejects_accent_and_punctuation_collisions_on_same_date(self):
        self.save([self.post("Café da tarde!"), self.post("Cafe da tarde")])
        self.assertIn("entrada 2: título e data colidem com a entrada 1", check(self.root)[0])

    def test_cli_fails_on_invalid_packaged_index(self):
        self.save({"not": "an array"})
        command = [sys.executable, str(Path(__file__).with_name("check_public_posts.py")), "--root", str(self.root)]
        result = subprocess.run(command, capture_output=True, text=True, check=False)
        self.assertEqual(result.returncode, 1)
        self.assertIn("posts.json", result.stdout)


if __name__ == "__main__":
    unittest.main()
