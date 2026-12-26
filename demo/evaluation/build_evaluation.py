"""평가 답변 영상의 내용 생성기: script.json + 평가항목 원문 + 음성 길이 → content.js

    python3 demo/evaluation/build_evaluation.py            # content.js를 다시 만든다 (표준 라이브러리만)
    python3 demo/evaluation/build_evaluation.py --voice    # 바뀐 문장의 음성부터 다시 만든다 (supertonic, ffmpeg 필요)

질문은 'B6-1 평가항목.md'에서 그대로 읽는다. 장면 길이와 답변이 나오는 시각은 음성 길이로 정하므로,
대본을 고쳐도 화면과 소리가 어긋나지 않는다. script.json의 text는 화면 글, say는 소리 내어 읽는 글이다.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(ROOT / "demo" / "player"), str(ROOT / "scripts")]

from scenes.evaluation import questions  # noqa: E402

SCRIPT, VOICE, OUT = HERE / "script.json", HERE / "voice", HERE / "content.js"
MANIFEST = VOICE / "manifest.json"  # 어떤 글로 만든 음성인지와 그 길이
GROUPS = {"1": "결과물 확인", "2": "설계 설명", "3": "개념 이해", "4": "문제 해결 경험"}
LEAD, GAP, TAIL = 0.6, 0.6, 1.5  # 첫 말까지, 말과 말 사이, 마지막 말 뒤(초)
MIN_LINE = 3.2  # 답변 한 줄을 보여 주는 최소 시간
MIN_QUESTION, READ_SPEED = 4.6, 14  # 질문만 보여 주는 최소 시간, 1초에 읽는 글자 수
SHRINK = 0.9  # 질문이 위쪽으로 줄어드는 시간


def read_script() -> list[dict]:
    return json.loads(SCRIPT.read_text(encoding="utf-8"))


def read_manifest() -> dict[str, dict]:
    return json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}


def spoken(script: list[dict]) -> dict[str, str]:
    """음성 파일 이름 → 읽을 글"""
    asks = {f"{s['id']}-0": s["ask"] for s in script if "ask" in s}
    return asks | {f"{s['id']}-{i}": line["say"] for s in script for i, line in enumerate(s["lines"], 1)}


def timed_scene(scene: dict, question: str, start: float, length: dict[str, float]) -> dict:
    """장면 하나의 시간표. at과 voice의 시각은 장면이 시작한 때부터 잰 초다."""
    name = scene["id"]
    voice, begin = [], 0.0
    if question:
        voice = [{"id": f"{name}-0", "at": LEAD}]
        begin = max(LEAD + length[f"{name}-0"] + 0.4, len(question) / READ_SPEED, MIN_QUESTION)
    clock, lines = begin + (SHRINK if question else LEAD), []
    for i, line in enumerate(scene["lines"], 1):
        lines = [*lines, {"at": round(clock, 3), "text": line["text"]}]
        voice = [*voice, {"id": f"{name}-{i}", "at": round(clock, 3)}]
        clock += max(length[f"{name}-{i}"] + GAP, MIN_LINE)
    return {"id": name, "name": scene["name"], "group": GROUPS.get(name[0], ""), "question": question,
            "note": scene.get("note", ""), "basis": scene.get("basis", []), "start": round(start, 3),
            "ask": round(begin, 3), "dur": round(clock - GAP + TAIL, 1), "lines": lines, "voice": voice}


def build() -> list[dict]:
    script, asked, manifest = read_script(), questions(), read_manifest()
    items = [s["id"] for s in script if "ask" in s]
    if items != list(asked):
        raise ValueError(f"평가항목과 대본의 번호가 다릅니다: {sorted(set(asked) ^ set(items))}")
    stale = [k for k, text in spoken(script).items() if manifest.get(k, {}).get("text") != text]
    if stale:
        raise ValueError(f"음성을 다시 만들어야 합니다(--voice): {', '.join(stale)}")
    length, scenes = {k: v["seconds"] for k, v in manifest.items()}, []
    for scene in script:
        start = scenes[-1]["start"] + scenes[-1]["dur"] if scenes else 0.0
        scenes = [*scenes, timed_scene(scene, asked.get(scene["id"], ""), start, length)]
    return scenes


def facts() -> dict:
    """data.js에 없지만 화면에 쓰는 사실. SQL 파일에서 바로 읽는다."""
    core = (ROOT / "sql" / "03_queries.sql").read_text(encoding="utf-8")
    blocks = re.split(r"^-- \[(Q\d+)\] ([^|]+?) \|", core, flags=re.M)[1:]
    queries = [{"id": q, "kind": kind, "left": "\nLEFT JOIN" in body} for q, kind, body in zip(blocks[::3], blocks[1::3], blocks[2::3])]
    sources = [*sorted((ROOT / "sql").glob("*.sql")), ROOT / "scripts" / "sql_runner.py"]
    pragma = [p.name for p in sources if "PRAGMA foreign_keys = ON" in p.read_text(encoding="utf-8")]
    q04 = next(body for q, body in zip(blocks[::3], blocks[2::3]) if q == "Q04")
    statement = [line for line in q04.split(";")[0].splitlines()[1:] if line.strip()]
    return {"queries": queries, "pragma": pragma, "q04": [*statement[:-1], statement[-1] + ";"]}


def render() -> str:
    return ("// demo/evaluation/build_evaluation.py가 생성한 파일. 직접 고치지 않는다.\n"
            f"window.EVALUATION = {json.dumps(build(), ensure_ascii=False, indent=1)};\n"
            f"window.FACTS = {json.dumps(facts(), ensure_ascii=False, indent=1)};\n")


def seconds(path: Path) -> float:
    probe = ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]
    return round(float(subprocess.run(probe, check=True, capture_output=True, text=True).stdout), 3)


def update_voice() -> None:
    from make_narration import speak

    texts, old = spoken(read_script()), read_manifest()
    changed = [k for k, text in texts.items() if old.get(k, {}).get("text") != text or not (VOICE / f"{k}.m4a").exists()]
    speak([{"id": k, "text": texts[k]} for k in changed], VOICE)
    for path in VOICE.glob("*.m4a"):
        if path.stem not in texts:
            path.unlink()
    manifest = {k: {"text": text, "seconds": seconds(VOICE / f"{k}.m4a")} for k, text in texts.items()}
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"voice: {len(changed)}개를 새로 만들었습니다")


def main() -> None:
    if "--voice" in sys.argv[1:]:
        update_voice()
    OUT.write_text(render(), encoding="utf-8")
    print(f"saved: {OUT}")


if __name__ == "__main__":
    main()
