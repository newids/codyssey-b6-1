"""나레이션 음성 생성기: demo/video/narration.json → demo/video/narration/*.m4a

필요: ffmpeg, pip install supertonic==1.3.1  (처음 실행할 때 음성 모델을 내려받는다)
사용: python3 scripts/make_narration.py              모든 문장
      python3 scripts/make_narration.py 04-design    지정한 문장만

대본을 바꿨을 때만 이 컴퓨터에서 실행한다. 배포할 때는 저장소의 m4a를 그대로 쓴다.
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

VIDEO = Path(__file__).resolve().parent.parent / "demo" / "video"
VOICE, SPEED, STEPS = "F1", 1.05, 16
# 앞뒤 무음을 잘라 대본의 at 시각에 바로 말하게 하고, 문장마다 크기를 맞춘다
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB,areverse"
CLEAN = f"{TRIM},{TRIM},loudnorm=I=-18:TP=-2:LRA=7,aresample=44100"


def speak(lines: list[dict], out: Path) -> None:
    """lines의 text를 읽어 out/<id>.m4a로 저장한다."""
    from supertonic import TTS

    out.mkdir(exist_ok=True)
    engine = TTS(auto_download=True)
    style = engine.get_voice_style(voice_name=VOICE)
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp) / "raw.wav"
        for line in lines:
            speech, _ = engine.synthesize(line["text"], voice_style=style, lang="ko", speed=SPEED, total_steps=STEPS)
            engine.save_audio(speech, str(raw))
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", CLEAN, "-ac", "1",
                            "-c:a", "aac", "-b:a", "96k", str(out / f"{line['id']}.m4a")], check=True)


def main() -> None:
    lines = json.loads((VIDEO / "narration.json").read_text(encoding="utf-8"))
    wanted = set(sys.argv[1:]) or {line["id"] for line in lines}
    if unknown := wanted - {line["id"] for line in lines}:
        sys.exit(f"narration.json에 없는 id: {', '.join(sorted(unknown))}")
    out = VIDEO / "narration"
    speak([line for line in lines if line["id"] in wanted], out)
    print(f"saved: {out} ({len(wanted)}개)")


if __name__ == "__main__":
    main()
