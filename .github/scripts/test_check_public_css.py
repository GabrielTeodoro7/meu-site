import base64
import functools
import tempfile
import unittest
from pathlib import Path

from check_public_css import MAX_SIZE, check, is_whole_file_base64


class PublicCssTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.put = functools.partial(self.write, self.root)

    @staticmethod
    def write(root, path, data):
        file = root / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(data)

    def test_plain_css_with_data_url_and_accents_is_valid(self):
        self.put("styles.css", '/* seção */a{background:url(data:image/png;base64,AAAA)}'.encode())
        self.put("assets/icon.css", b"@layer theme { .icon { color: red } }")
        self.assertEqual(check(self.root), (2, []))

    def test_flags_entire_base64_file_even_with_bom_and_whitespace(self):
        encoded = base64.b64encode(b"/* guard */ .example { color: blue; }")
        self.put("jarvis-signal.css", b"\xef\xbb\xbf\n" + encoded[:16] + b"\r\n" + encoded[16:] + b"\n")
        count, failures = check(self.root)
        self.assertEqual(count, 1)
        self.assertEqual(len(failures), 1)
        self.assertIn("jarvis-signal.css: folha inteira codificada em Base64", failures[0])

    def test_short_or_noncanonical_text_is_not_marked_as_base64(self):
        self.assertFalse(is_whole_file_base64(b"abc"))
        self.assertFalse(is_whole_file_base64(b"body { color: black; }"))

    def test_invalid_utf8_and_binary_payloads_are_rejected(self):
        self.put("binary.css", b"body {\0}")
        self.put("assets/invalid.css", b"\xff")
        count, failures = check(self.root)
        self.assertEqual(count, 2)
        self.assertEqual(len(failures), 2)

    def test_ignores_nonpublic_backend_but_checks_deployed_nested_assets(self):
        self.put("backend/private.css", b"\xff")
        self.put("media/nested/visible.css", b"\xff")
        count, failures = check(self.root)
        self.assertEqual(count, 1)
        self.assertIn("media/nested/visible.css", failures[0])

    def test_symlink_is_rejected_without_reading_its_target(self):
        (self.root / "alternate.css").symlink_to(self.root / "missing.txt")
        count, failures = check(self.root)
        self.assertEqual(count, 1)
        self.assertIn("link", failures[0])

    def test_oversized_stylesheet_is_rejected(self):
        self.put("large.css", b" " * (MAX_SIZE + 1))
        self.assertIn("2 MiB", check(self.root)[1][0])

    def test_missing_stylesheets_is_an_explicit_failure(self):
        self.assertEqual(check(self.root)[0], 0)
        self.assertIn("Nenhuma folha", check(self.root)[1][0])
