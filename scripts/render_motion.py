"""stage.html을 프레임 단위로 그리고 소리를 입혀 mp4로 저장한다.

가이드 영상: demo/video/stage.html → walkthrough.mp4, 평가 답변 영상: demo/evaluation/stage.html → evaluation.mp4

필요: ffmpeg, pip install numpy playwright && playwright install chromium
사용: python3 scripts/render_motion.py                  전체 영상
      python3 scripts/render_motion.py --film evaluation    평가 답변 영상 (아래 옵션과 함께 쓸 수 있다)
      python3 scripts/render_motion.py --sound-only     화면은 그대로 두고 소리만 다시 입힌다
      python3 scripts/render_motion.py --stills 3 12.5  해당 초의 화면만 PNG로 저장(--out 폴더)
"""

import argparse
import base64
import shutil
import subprocess
import tempfile
from concurrent.futures import ProcessPoolExecutor
from itertools import repeat
from pathlib import Path
from typing import NamedTuple

from playwright.sync_api import Browser, Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent


class Film(NamedTuple):
    stage: Path
    mp4: Path
    voices: Path


VIDEO, EVALUATION = ROOT / "demo" / "video", ROOT / "demo" / "evaluation"
FILMS = {
    "video": Film(VIDEO / "stage.html", VIDEO / "walkthrough.mp4", VIDEO / "narration"),
    "evaluation": Film(EVALUATION / "stage.html", EVALUATION / "evaluation.mp4", EVALUATION / "voice"),
}
FPS = 30
JPEG_QUALITY = 0.95
WORKERS = 5


def grab(page: Page, sec: float, mime: str = "image/jpeg") -> bytes:
    script = f"([t, m]) => {{ renderAt(t); return document.getElementById('stage').toDataURL(m, {JPEG_QUALITY}); }}"
    return base64.b64decode(page.evaluate(script, [sec, mime]).split(",", 1)[1])


def open_stage(browser: Browser, stage: Path) -> Page:
    page = browser.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"{stage.as_uri()}?render")
    page.evaluate("document.fonts.ready")
    if errors:
        raise RuntimeError("\n".join(errors))
    return page


def render_segment(stage: Path, first: int, last: int, target: Path) -> Path:
    """[first, last) 프레임을 독립된 브라우저로 그려 영상 조각 하나로 만든다."""
    command = ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
               "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "20",
               "-preset", "medium", "-threads", "2", "-colorspace", "bt709", "-color_primaries", "bt709",
               "-color_trc", "bt709", str(target)]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = open_stage(browser, stage)
        encoder = subprocess.Popen(command, stdin=subprocess.PIPE)
        assert encoder.stdin is not None
        for frame in range(first, last):
            encoder.stdin.write(grab(page, frame / FPS))
        encoder.stdin.close()
        code = encoder.wait()
        browser.close()
    if code != 0:
        raise RuntimeError(f"ffmpeg 인코딩 실패: {first}~{last} 프레임")
    return target


def render_video(stage: Path, duration: float, output: Path) -> None:
    """모든 화면이 시간만의 함수이므로 구간을 나눠 동시에 그린 뒤 이어 붙인다."""
    total = round(duration * FPS)
    cuts = [total * i // WORKERS for i in range(WORKERS + 1)]
    with tempfile.TemporaryDirectory() as tmp:
        targets = [Path(tmp) / f"part{i}.mp4" for i in range(WORKERS)]
        with ProcessPoolExecutor(WORKERS) as pool:
            parts = list(pool.map(render_segment, repeat(stage), cuts[:-1], cuts[1:], targets))
        listing = Path(tmp) / "parts.txt"
        listing.write_text("".join(f"file '{part}'\n" for part in parts), encoding="utf-8")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
                        "-c", "copy", str(output)], check=True)


def add_sound(film: Film, picture: Path, sound: dict, work: Path) -> None:
    from motion_sound import write_soundtrack

    track, joined = write_soundtrack(sound, work, film.voices), work / "joined.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(picture), "-i", str(track), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-metadata:s:a:0", "language=kor",
                    "-movflags", "+faststart", str(joined)], check=True)
    shutil.move(joined, film.mp4)
    print(f"saved: {film.mp4}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--film", choices=FILMS, default="video")
    parser.add_argument("--stills", nargs="+", type=float, metavar="SEC")
    parser.add_argument("--sound-only", action="store_true")
    parser.add_argument("--out", type=Path, default=Path("."))
    args = parser.parse_args()
    film = FILMS[args.film]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = open_stage(browser, film.stage)
        sound = page.evaluate("SOUND")
        print(page.evaluate("SCENE_STARTS.map(s => `${s.start.toFixed(1)} ${s.name}`).join('\\n')"))
        if args.stills:
            args.out.mkdir(parents=True, exist_ok=True)
            for sec in args.stills:
                (args.out / f"{sec:07.2f}.png").write_bytes(grab(page, sec, "image/png"))
        browser.close()
    if args.stills:
        return
    with tempfile.TemporaryDirectory() as tmp:
        picture = film.mp4 if args.sound_only else Path(tmp) / "picture.mp4"
        if not args.sound_only:
            render_video(film.stage, sound["duration"], picture)
        add_sound(film, picture, sound, Path(tmp))


if __name__ == "__main__":
    main()
