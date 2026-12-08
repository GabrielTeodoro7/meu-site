import unittest
from urllib.error import HTTPError
from wait_pages_artifact import wait_for_artifact


class ArtifactVisibilityTests(unittest.TestCase):
    def test_waits_for_delayed_visibility(self):
        samples = iter([[], [{"name": "github-pages-1", "id": 15, "expired": False}],
                        [{"name": "github-pages-2", "id": 16, "expired": False}]])
        sleeps = []
        wait_for_artifact(lambda: next(samples), "github-pages-2", 16, sleeps.append)
        self.assertEqual(sleeps, [1, 2])

    def test_never_uses_an_old_or_ambiguous_artifact(self):
        items = [{"name": "github-pages-2", "id": 15, "expired": False}]
        for samples in (items, items * 2):
            with self.assertRaises(RuntimeError):
                wait_for_artifact(lambda: samples, "github-pages-2", 16, lambda _: None)

    def test_visibility_wait_is_bounded(self):
        sleeps = []
        with self.assertRaisesRegex(RuntimeError, "retry window"):
            wait_for_artifact(lambda: [], "github-pages-2", 16, sleeps.append)
        self.assertEqual(sum(sleeps), 25)

    def test_permission_error_is_not_retried(self):
        def denied():
            raise HTTPError("", 403, "Forbidden", {}, None)
        with self.assertRaisesRegex(RuntimeError, "HTTP 403"):
            wait_for_artifact(denied, "github-pages-2", 16, lambda _: self.fail("retried"))


if __name__ == "__main__":
    unittest.main()
