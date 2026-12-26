"""평가 답변 영상의 대본·음성·화면 데이터가 평가항목 원문과 저장소 파일에 맞는지 확인한다. 필요: numpy

    python3 -m unittest discover -s demo/evaluation
"""

import json
import re
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "scripts")]

import build_evaluation as evaluation  # noqa: E402
import collect_motion_data as collector  # noqa: E402
import motion_sound as sound  # noqa: E402

ORIGINAL = ROOT / "B6-1 평가항목.md"
ITEM_COUNT = 15


class EvaluationVideoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.script = evaluation.read_script()
        cls.manifest = evaluation.read_manifest()
        cls.scenes = evaluation.build()

    def test_every_item_is_answered_with_original_question(self) -> None:
        source = re.sub(r"\s+", " ", ORIGINAL.read_text(encoding="utf-8").replace("`", "").replace("**", ""))
        items = [s for s in self.scenes if s["question"]]
        self.assertEqual(len(items), ITEM_COUNT)
        self.assertEqual([s["id"] for s in items], list(evaluation.questions()))
        for scene in items:
            self.assertIn(scene["question"], source)
            self.assertTrue(scene["lines"], scene["id"])

    def test_voice_was_made_from_current_script(self) -> None:
        """대본만 고치고 음성을 다시 만들지 않으면 실패한다."""
        texts = evaluation.spoken(self.script)
        self.assertEqual({k: v["text"] for k, v in self.manifest.items()}, texts, "build_evaluation.py --voice를 실행하세요")
        self.assertEqual(sorted(p.stem for p in evaluation.VOICE.glob("*.m4a")), sorted(texts))

    def test_generated_content_is_up_to_date(self) -> None:
        self.assertEqual(evaluation.OUT.read_text(encoding="utf-8"), evaluation.render(), "build_evaluation.py를 실행하세요")

    def test_shown_data_matches_current_sql_and_results(self) -> None:
        text = (ROOT / "demo" / "video" / "data.js").read_text(encoding="utf-8")
        data = json.loads(text[text.index("{"):text.rindex(";")])
        saved = {p.stem: collector.parse_result_tables(p) for p in (ROOT / "results").glob("[QBS]*.txt")}
        hint = "scripts/collect_motion_data.py를 실행하세요"
        self.assertEqual(data["results"], json.loads(json.dumps(saved)), hint)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "library.db"
            conn = sqlite3.connect(path)
            for name in ("01_schema.sql", "02_seed.sql"):
                conn.executescript((ROOT / "sql" / name).read_text(encoding="utf-8"))
            conn.close()
            self.assertEqual(data["seed"], json.loads(json.dumps(collector.read_seed(path))), hint)

    def test_voices_do_not_overlap_and_stay_in_their_scene(self) -> None:
        lines = [{**v, "scene": s["id"]} for s in self.scenes for v in s["voice"]]
        places = [{"name": s["id"], "start": s["start"], "dur": s["dur"]} for s in self.scenes]
        plan = sound.schedule(lines, places, {k: v["seconds"] for k, v in self.manifest.items()})
        self.assertEqual(len(plan), len(self.manifest))

    def test_basis_files_exist(self) -> None:
        for scene in self.scenes:
            self.assertEqual(bool(scene["basis"]), bool(scene["question"]), scene["id"])
            for path in scene["basis"]:
                self.assertTrue((ROOT / path).is_file(), path)

    def test_every_effect_named_in_cue_sheet_can_be_synthesized(self) -> None:
        names = set(re.findall(r"cue\([^']*?'([a-z]+)'", (HERE / "cues.js").read_text(encoding="utf-8")))
        self.assertGreater(len(names), 5)
        self.assertLessEqual(names, set(sound.EFFECTS))


if __name__ == "__main__":
    unittest.main()
