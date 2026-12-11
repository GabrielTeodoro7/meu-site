import json
from pathlib import Path
import tempfile
import unittest

from check_public_creator import check


class CreatorConfigurationTest(unittest.TestCase):
    def check_raw(self, raw):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "creator.json").write_text(raw, encoding="utf-8")
            return check(root)

    def check_config(self, config):
        return self.check_raw(json.dumps(config, ensure_ascii=False))

    def test_empty_is_valid(self):
        self.assertEqual(self.check_config({"channels": {}, "nextLive": None, "videos": []}), [])

    def test_studio_format_and_supported_video(self):
        self.assertEqual(self.check_config({
            "channels": {"youtube": "", "tiktok": "https://www.tiktok.com/@example"},
            "nextLive": {"date": "2027-01-03T00:30:00.000Z", "title": "Uma live"},
            "videos": [{"title": "Replay", "date": "2026-12-02", "url": "https://youtu.be/abcdefghijk"}],
        }), [])

    def test_supports_local_offset_and_profile_without_video_date(self):
        self.assertEqual(self.check_config({
            "channels": {"youtube": "https://youtube.com/@example"},
            "nextLive": {"date": "2027-01-03T20:30-03:00"},
            "videos": [{"title": "Replay", "url": "https://www.youtube.com/watch?v=abcdefghijk"}],
        }), [])

    def test_missing_wrong_shapes(self):
        errors = self.check_config({"channels": [], "videos": {}})
        self.assertTrue(any("channels" in e for e in errors))
        self.assertTrue(any("videos" in e for e in errors))

    def test_malformed_json(self):
        self.assertIn("linha 2", self.check_raw('{\n x}')[0])
        self.assertIn("JSON inválido", self.check_raw('{"x":NaN}')[0])

    def test_channel_must_be_on_correct_platform(self):
        errors = self.check_config({"channels": {"tiktok": "https://example.org"}, "videos": []})
        self.assertIn("channels.tiktok", errors[0])

    def test_agenda_requires_valid_calendar_time_and_zone(self):
        for day in ("2026-03-31T20:00", "2026-02-30T20:00:00Z", "2026-12-20T99:00:00Z", "2026-12-20T20:00:00-03:70"):
            with self.subTest(day=day):
                self.assertIn("nextLive.date", self.check_config({
                    "channels": {}, "nextLive": {"date": day}, "videos": [],
                })[0])

    def test_bad_video_field_identifies_index(self):
        errors = self.check_config({"channels": {}, "videos": [
            {"title": "Valid", "url": "https://youtu.be/abcdefghijk"},
            {"title": "", "url": "http://www.tiktok.com/@example/video/1", "date": "ontem"},
        ]})
        self.assertEqual(len(errors), 3)
        self.assertTrue(all("vídeo 2" in e for e in errors))


if __name__ == "__main__":
    unittest.main()
