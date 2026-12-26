"""시연 재생기(demo/player/)가 실제 SQL 실행 결과와 같은 내용을 보여 주는지 확인한다."""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "demo" / "player"))

import build_player  # noqa: E402
from scenes.changes import PLAN_NOISE  # noqa: E402
from scenes.evaluation import questions  # noqa: E402
from scenes.recorder import LEADING_COMMENTS, SECTIONS, cell, open_db, run_statement  # noqa: E402

RESULTS = ROOT / "results"


def result_pane(command: dict) -> dict | None:
    """명령의 단계 중 실제 실행 결과를 담은 표."""
    panes = [p for step in command["steps"] for lane in step["stage"] for p in lane if p.get("res")]
    return panes[-1] if panes else None


class DemoPlayerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html = build_player.render()
        cls.programs = {p["id"]: p for p in build_player.build()}

    def commands(self, program: str) -> list[dict]:
        return [m for c in self.programs[program]["chapters"] for m in c["cmds"]]

    def test_every_query_statement_is_played_in_order(self) -> None:
        for program, prefix in (("queries", "Q"), ("bonus", "B")):
            expected = [(k, LEADING_COMMENTS.sub("", s)) for k, sec in SECTIONS.items() if k.startswith(prefix) for s in sec.statements]
            self.assertEqual([(m["sec"], m["line"]) for m in self.commands(program)], expected)

    def test_results_match_plain_execution(self) -> None:
        conn = open_db()
        self.addCleanup(conn.close)
        for command in self.commands("queries") + self.commands("bonus"):
            result = run_statement(conn, command["line"])
            self.assertEqual(command["err"], bool(result.error), command["line"])
            pane = result_pane(command)
            if not result.columns:
                self.assertIsNone(pane)
                continue
            keep = [i for i, c in enumerate(result.columns) if command["sec"] != "Q15" or c not in PLAN_NOISE]
            self.assertEqual(pane["cols"], [result.columns[i] for i in keep])
            self.assertEqual([r[1] for r in pane["rows"]], [[cell(row[i]) for i in keep] for row in result.rows])

    def test_results_match_submitted_files(self) -> None:
        """평가 시연까지 포함해, 화면의 결과 행이 제출한 results/*.txt에 그대로 있다."""
        for program in self.programs:
            for command in self.commands(program):
                pane = result_pane(command)
                if not command["sec"] or pane is None:
                    continue
                lines = (RESULTS / f"{command['sec']}.txt").read_text(encoding="utf-8").splitlines()
                saved = [[c.strip() for c in ln.strip("|").split("|")] for ln in lines if ln.startswith("|")]
                for row in pane["rows"]:
                    shown = ["NULL" if v is None else v for v in row[1]]
                    self.assertTrue(any(s[-len(shown):] == shown for s in saved), (command["sec"], shown))

    def test_every_criterion_is_covered_with_original_question(self) -> None:
        asked = questions()
        self.assertEqual(len(asked), 15)
        shown = "\n".join(c["q"] for c in self.programs["eval"]["chapters"])
        labels = " · ".join(c["label"] for c in self.programs["eval"]["chapters"]).split(" · ")
        self.assertEqual(sorted(labels), sorted(asked))
        for question in asked.values():
            self.assertIn(question, shown)

    def test_every_step_explains_itself_and_has_unique_row_keys(self) -> None:
        for program in self.programs:
            for command in self.commands(program):
                self.assertTrue(command["steps"], command["line"])
                self.assertTrue(command["steps"][-1]["done"], command["line"])
                for step in command["steps"]:
                    self.assertTrue(step["cap"] and step["why"] and step["at"])
                    keys = [r[0] for lane in step["stage"] for p in lane if p["t"] == "table" for r in p["rows"]]
                    self.assertEqual(len(keys), len(set(keys)), step["cap"])

    def test_generated_html_is_up_to_date_and_self_contained(self) -> None:
        saved = (ROOT / "demo" / "player" / "index.html").read_text(encoding="utf-8")
        self.assertTrue(saved == self.html, "python3 demo/player/build_player.py를 다시 실행하세요")
        self.assertNotRegex(saved, r"<link|@import|\bsrc=|url\(|\bfetch\(", "외부 파일을 불러오면 인터넷 없이 열리지 않습니다")
        for link in ("https://newids.github.io/codyssey-b6-1/video/", "https://newids.github.io/codyssey-b6-1/evaluation/",
                     "https://github.com/newids/codyssey-b6-1"):
            self.assertIn(f'href="{link}"', saved)


if __name__ == "__main__":
    unittest.main()
