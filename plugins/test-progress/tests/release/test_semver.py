"""Commit parsing, version bump and changelog rendering for scripts/release.py."""
import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("release_semver", ROOT / "scripts/release.py")
semver = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(semver)


def change(subject, body=""):
    return semver.parse_commit("a" * 40, subject, body)


class ParseTests(unittest.TestCase):
    def test_gitmoji_and_plain_headers(self):
        parsed = change("✨ feat(panel): open the pane")
        self.assertEqual((parsed["type"], parsed["scope"], parsed["description"]), ("feat", "panel", "open the pane"))
        self.assertEqual(change("fix: plain header")["type"], "fix")
        self.assertIsNone(change("Validate JUnit through real runners"))

    def test_breaking_from_bang_or_note_without_trailers(self):
        self.assertEqual(change("💥 refactor!: drop v1")["breaking"], "drop v1")
        body = "Details.\n\nBREAKING CHANGE: needs Java 17\nand more.\n\nCo-Authored-By: Someone <x@y>\n"
        self.assertEqual(change("💥 build(junit)!: require Java 17", body)["breaking"], "needs Java 17 and more.")
        self.assertIsNone(change("fix: ok", "Not BREAKING CHANGE: here")["breaking"])


class BumpTests(unittest.TestCase):
    def test_rules(self):
        self.assertEqual(semver.bump((0, 6, 0), [change("fix: a"), change("feat: b")]), (0, 7, 0))
        self.assertEqual(semver.bump((0, 6, 0), [change("⚡️ perf: a")]), (0, 6, 1))
        self.assertEqual(semver.bump((0, 6, 3), [change("refactor!: a")]), (0, 7, 0))
        self.assertEqual(semver.bump((1, 2, 3), [change("refactor!: a")]), (2, 0, 0))
        self.assertIsNone(semver.bump((0, 6, 0), [change("docs: a"), change("chore: b")]))


class RevertTests(unittest.TestCase):
    def test_reverted_commits_leave_the_notes_and_the_bump(self):
        perf, fix = "1" * 40, "2" * 40
        records = [(perf, "⚡️ perf(collector): slower snapshot", ""), (fix, "🐛 fix(collector): hold progress", ""),
                   ("3" * 40, "⏪️ revert(collector): faster snapshot",
                    "Why.\n\nThis reverts commit {}.\nThis reverts commit {}.\n".format(perf[:7], fix))]
        self.assertEqual([c["type"] for c in semver.released(records)], ["revert"])
        self.assertIsNone(semver.bump((0, 10, 2), semver.released(records)))

    def test_git_revert_subject_is_skipped_with_its_target(self):
        records = [("4" * 40, "✨ feat: a", ""), ("5" * 40, 'Revert "✨ feat: a"', "This reverts commit " + "4" * 40 + ".")]
        self.assertEqual(semver.released(records), [])


class MonorepoTests(unittest.TestCase):
    """The plugin's history starts at the root of its old repository and goes on in plugins/test-progress."""

    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="release-monorepo-")
        self.addCleanup(temporary.cleanup)
        self.top = Path(temporary.name)
        self.plugin = self.top / "plugins/test-progress"
        self.git("init", "-q", "-b", "main")
        self.commit("✨ feat: first", {".claude-plugin/plugin.json": '{"version": "0.3.0"}'})
        self.commit("🐛 fix: before the move", {"runner.mjs": "1"})
        imported = self.git("rev-parse", "HEAD").strip()
        self.plugin.mkdir(parents=True)
        self.git("mv", ".claude-plugin", "runner.mjs", "plugins/test-progress/")
        self.git("-c", "user.name=T", "-c", "user.email=t@example.invalid", "commit", "-qm", "🚚 chore: move")
        for name, value in (("ROOT", self.plugin), ("IMPORTED", imported)):
            patch = mock.patch.object(semver, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def git(self, *args):
        config = ["-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null"]
        return subprocess.run(["git", *config, *args], cwd=str(self.top), check=True, capture_output=True, text=True).stdout

    def commit(self, message, files):
        for name, text in files.items():
            (self.top / name).parent.mkdir(parents=True, exist_ok=True)
            (self.top / name).write_text(text, encoding="utf-8")
        self.git("add", "-A")
        self.git("-c", "user.name=T", "-c", "user.email=t@example.invalid", "commit", "-qm", message)

    def test_pending_spans_the_move_and_leaves_other_plugins_out(self):
        self.commit("💥 feat(other)!: another plugin", {"plugins/other/a.txt": "1"})
        version, following, changes = semver.pending()
        self.assertEqual((version, following), ((0, 3, 0), (0, 3, 1)))
        self.assertEqual([change["description"] for change in changes], ["before the move", "move"])
        self.commit("✨ feat: after the move", {"plugins/test-progress/runner.mjs": "2"})
        self.assertEqual(semver.pending()[1], (0, 4, 0))

    def test_release_after_the_move_is_found(self):
        self.commit("🔖 chore(release): test-progress 0.3.1",
                    {"plugins/test-progress/.claude-plugin/plugin.json": '{"version": "0.3.1"}'})
        self.assertEqual([version for version, _ in semver.releases()], [(0, 3, 0), (0, 3, 1)])
        self.assertEqual(semver.pending()[1:], (None, []))


class SectionTests(unittest.TestCase):
    def test_groups_dedupes_and_links_absolutely(self):
        text = semver.section((0, 7, 0), "2026-10-07", [change("feat(panel): a"), change("feat(panel): a"),
                                                         change("chore: hidden")])
        self.assertTrue(text.startswith("## [0.7.0] - 2026-10-07\n"))
        self.assertEqual(text.count("**panel:** a"), 1)
        self.assertNotIn("hidden", text)
        self.assertIn("(https://github.com/fabiopbarbieri/claude-plugins/commit/" + "a" * 40 + ")", text)


if __name__ == "__main__":
    unittest.main()
