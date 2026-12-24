"""나레이션 대본·음성 파일·합성 코드가 서로 맞는지 확인한다. 필요: numpy

    python3 -m unittest discover -s demo/video
"""

import json
import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "scripts"))

import numpy as np  # noqa: E402

import motion_sound as sound  # noqa: E402

LINES = json.loads((HERE / "narration.json").read_text(encoding="utf-8"))
SCENES = [{"name": "a", "start": 0.0, "dur": 5.0}, {"name": "b", "start": 5.0, "dur": 5.0}]


def line(name: str, scene: str, at: float) -> dict:
    return {"id": name, "scene": scene, "at": at}


class SoundTest(unittest.TestCase):
    def test_every_line_has_exactly_one_voice_file(self) -> None:
        ids = [entry["id"] for entry in LINES]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(sorted(ids), sorted(p.stem for p in (HERE / "narration").glob("*.m4a")))

    def test_every_effect_named_in_cue_sheet_can_be_synthesized(self) -> None:
        names = set(re.findall(r"cue\([^']*?'([a-z]+)'", (HERE / "sound.js").read_text(encoding="utf-8")))
        self.assertGreater(len(names), 5)
        self.assertLessEqual(names, set(sound.EFFECTS))
        for name, make in sound.EFFECTS.items():
            samples = make(1.0)
            self.assertTrue(np.isfinite(samples).all(), name)
            self.assertLessEqual(np.abs(samples).max(), 1.5, name)

    def test_schedule_uses_scene_start(self) -> None:
        plan = sound.schedule([line("x", "a", 1), line("y", "b", 0.5)], SCENES, {"x": 2, "y": 2})
        self.assertEqual(plan, [(1.0, "x"), (5.5, "y")])

    def test_schedule_rejects_overlap_overrun_and_unknown_scene(self) -> None:
        for lines, lengths in (([line("x", "a", 1), line("y", "a", 2)], {"x": 2, "y": 1}),
                               ([line("x", "b", 4)], {"x": 2}), ([line("x", "none", 0)], {"x": 1})):
            with self.assertRaises(ValueError):
                sound.schedule(lines, SCENES, lengths)

    def test_ducking_lowers_volume_only_while_talking(self) -> None:
        voice = np.zeros(sound.RATE * 6)
        voice[sound.RATE * 2:sound.RATE * 4] = 0.2
        curve = sound.ducking(voice, 0.4)
        self.assertAlmostEqual(curve[sound.RATE * 3], 0.4, places=2)
        self.assertAlmostEqual(curve[0], 1.0, places=2)
        self.assertAlmostEqual(curve[-1], 1.0, places=2)


if __name__ == "__main__":
    unittest.main()
