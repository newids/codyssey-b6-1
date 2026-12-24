"""demo/video/index.html을 프레임 단위로 그려 demo/video/walkthrough.mp4로 저장한다.

필요: ffmpeg, pip install playwright && playwright install chromium
사용: python3 scripts/render_motion.py                  전체 영상
      python3 scripts/render_motion.py --stills 3 12.5  해당 초의 화면만 PNG로 저장(--out 폴더)
"""

import argparse
import base64
import subprocess
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from playwright.sync_api import Browser, Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / "demo" / "video" / "index.html"
MP4 = ROOT / "demo" / "video" / "walkthrough.mp4"
FPS = 30
JPEG_QUALITY = 0.95
WORKERS = 5


def grab(page: Page, sec: float, mime: str = "image/jpeg") -> bytes:
    script = f"([t, m]) => {{ renderAt(t); return document.getElementById('stage').toDataURL(m, {JPEG_QUALITY}); }}"
    return base64.b64decode(page.evaluate(script, [sec, mime]).split(",", 1)[1])


def open_stage(browser: Browser) -> Page:
    page = browser.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"{HTML.as_uri()}?render")
    page.evaluate("document.fonts.ready")
    if errors:
        raise RuntimeError("\n".join(errors))
    return page


def render_segment(first: int, last: int, target: Path) -> Path:
    """[first, last) 프레임을 독립된 브라우저로 그려 영상 조각 하나로 만든다."""
    command = ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
               "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "20",
               "-preset", "medium", "-threads", "2", "-colorspace", "bt709", "-color_primaries", "bt709",
               "-color_trc", "bt709", str(target)]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = open_stage(browser)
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


def render_video(duration: float) -> None:
    """모든 화면이 시간만의 함수이므로 구간을 나눠 동시에 그린 뒤 이어 붙인다."""
    total = round(duration * FPS)
    cuts = [total * i // WORKERS for i in range(WORKERS + 1)]
    with tempfile.TemporaryDirectory() as tmp:
        targets = [Path(tmp) / f"part{i}.mp4" for i in range(WORKERS)]
        with ProcessPoolExecutor(WORKERS) as pool:
            parts = list(pool.map(render_segment, cuts[:-1], cuts[1:], targets))
        listing = Path(tmp) / "parts.txt"
        listing.write_text("".join(f"file '{part}'\n" for part in parts), encoding="utf-8")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
                        "-c", "copy", "-movflags", "+faststart", str(MP4)], check=True)
    print(f"saved: {MP4}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--stills", nargs="+", type=float, metavar="SEC")
    parser.add_argument("--out", type=Path, default=Path("."))
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = open_stage(browser)
        duration = page.evaluate("DURATION")
        print(page.evaluate("SCENE_STARTS.map(s => `${s.start.toFixed(1)} ${s.name}`).join('\\n')"))
        if args.stills:
            args.out.mkdir(parents=True, exist_ok=True)
            for sec in args.stills:
                (args.out / f"{sec:07.2f}.png").write_bytes(grab(page, sec, "image/png"))
        browser.close()
    if not args.stills:
        render_video(duration)


if __name__ == "__main__":
    main()
