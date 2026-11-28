"""docs/erd.html을 headless Chromium으로 열어 docs/erd.png로 저장한다 (선택 산출물 ERD).

필요: pip install playwright && playwright install chromium
"""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / "docs" / "erd.html"
PNG = ROOT / "docs" / "erd.png"


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1180, "height": 720}, device_scale_factor=2)
        page.goto(HTML.as_uri())
        page.locator("#canvas").screenshot(path=str(PNG))
        browser.close()
    print(f"saved: {PNG}")


if __name__ == "__main__":
    main()
