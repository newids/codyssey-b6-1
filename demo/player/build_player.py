"""시연 재생기 생성기.

    python3 demo/player/build_player.py      # demo/player/index.html을 다시 만든다

sql/ 폴더의 SQL을 메모리 DB에서 실제로 실행하며 단계별 상태를 기록하고, template.html에 넣어 파일 하나짜리 HTML을 만든다.
library.db와 results/는 건드리지 않는다. 표준 라이브러리만 사용한다.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from scenes.evaluation import trace_bonus, trace_evaluation, trace_queries  # noqa: E402

OUT = HERE / "index.html"
PLACEHOLDER = "/*DATA*/[]"


def build() -> list[dict]:
    """재생기에 넣을 전체 기록."""
    return [
        {"id": "eval", "name": "평가 시연", "chapters": trace_evaluation()},
        {"id": "queries", "name": "쿼리 15개", "chapters": trace_queries()},
        {"id": "bonus", "name": "보너스", "chapters": trace_bonus()},
    ]


def render() -> str:
    template = (HERE / "template.html").read_text(encoding="utf-8")
    if PLACEHOLDER not in template:
        raise RuntimeError(f"template.html에 {PLACEHOLDER} 자리가 없습니다")
    data = json.dumps(build(), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return template.replace(PLACEHOLDER, data)


def main() -> None:
    OUT.write_text(render(), encoding="utf-8")
    print(f"saved: {OUT} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
