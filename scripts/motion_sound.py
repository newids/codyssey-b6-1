"""모션 그래픽의 소리: 배경음악과 효과음을 합성하고 나레이션과 섞는다. render_motion.py가 불러 쓴다.

배경음악과 효과음은 모두 아래 식으로 만들므로 외부 음원이 없다. 필요: numpy, ffmpeg
"""

import json
import re
import subprocess
from pathlib import Path

import numpy as np

VIDEO = Path(__file__).resolve().parent.parent / "demo" / "video"
RATE = 44100
MUSIC_GAIN, EFFECT_GAIN, VOICE_GAIN = 0.34, 0.52, 1.0
DUCK_MUSIC, DUCK_EFFECT = 0.45, 0.60  # 말하는 동안 줄이는 비율
LOUDNESS, CEILING_DB = -16.0, -1.5
BARS = 64  # 마무리 장면이 시작할 때 마지막 화음이 울리도록 앞부분을 64마디로 나눈다
BAR_SECONDS = 2.5  # 다른 영상에서 마디 수를 정할 때 쓰는 한 마디의 길이
MIN_GAP = 0.2  # 나레이션 문장 사이의 최소 간격(초)


def hz(note: float) -> float:
    return 440.0 * 2 ** ((note - 69) / 12)


def seconds(length: float) -> np.ndarray:
    return np.arange(int(length * RATE)) / RATE


def smooth(signal: np.ndarray, width: int) -> np.ndarray:
    """이동 평균. 잡음의 높은 소리를 깎거나 음량 변화를 부드럽게 한다."""
    total = np.cumsum(np.concatenate([np.zeros(1), signal, np.zeros(2 * width)]))
    return (total[width:] - total[:-width])[width // 2:][: len(signal)] / width


def place(track: np.ndarray, sound: np.ndarray, at: float, gain: float = 1.0, pan: float = 0.0) -> None:
    """track(2, n)에 소리를 더한다. 버퍼가 커서 이 함수만 제자리에서 고친다."""
    first = max(0, int(at * RATE))
    part = sound[: track.shape[1] - first]
    angle = (pan + 1) * np.pi / 4
    track[0, first:first + len(part)] += part * gain * np.cos(angle) * np.sqrt(2)
    track[1, first:first + len(part)] += part * gain * np.sin(angle) * np.sqrt(2)


def reverb(track: np.ndarray, length: float, seed: int) -> np.ndarray:
    rng, t = np.random.default_rng(seed), seconds(length)
    size = 1 << int(np.ceil(np.log2(track.shape[1] + len(t))))
    wet = []
    for channel in track:
        impulse = smooth(rng.standard_normal(len(t)), 5) * np.exp(-5.5 * t / length)
        impulse = impulse / np.sqrt(np.sum(impulse ** 2))
        wet = [*wet, np.fft.irfft(np.fft.rfft(channel, size) * np.fft.rfft(impulse, size), size)[: track.shape[1]]]
    return np.stack(wet)


# ---- 효과음 ----
def tone(start: float, end: float, length: float, decay: float, noise: float = 0.0, blur: int = 3, attack: float = 0.002) -> np.ndarray:
    t = seconds(length)
    freq = start + (end - start) * np.sqrt(t / length)
    body = np.sin(2 * np.pi * np.cumsum(freq) / RATE)
    hiss = smooth(np.random.default_rng(int(start * 10 + length * 1000)).standard_normal(len(t)), blur) * np.sqrt(blur) * 0.5
    fade = np.minimum(1, (length - t) / 0.01)
    return ((1 - noise) * body + noise * hiss) * np.minimum(1, t / attack) * np.exp(-decay * t) * fade


def chime(notes: tuple[float, ...], gap: float, length: float, k: float) -> np.ndarray:
    out = np.zeros(int((length + gap * len(notes)) * RATE))
    for i, note in enumerate(notes):
        t = seconds(length)
        ring = (np.sin(2 * np.pi * hz(note) * k * t) + 0.25 * np.sin(4 * np.pi * hz(note) * k * t)) * np.exp(-7 * t) * np.minimum(1, t / 0.004)
        first = int(i * gap * RATE)
        out[first:first + len(t)] += ring
    return out


def harp(notes: tuple[float, ...], gap: float, k: float) -> np.ndarray:
    """하프처럼 차례로 올라가며 겹쳐 울린다. 화면이 움직이는 소리에 쓴다"""
    ring, t = 0.8, seconds(0.8)
    out = np.zeros(int((ring + gap * len(notes)) * RATE))
    for i, note in enumerate(notes):
        f = hz(note) * k
        string = sum(np.sin(2 * np.pi * f * n * t) * np.exp(-(5 + 4 * n) * t) / n ** 1.6 for n in (1, 2, 3))
        first = int(i * gap * RATE)
        out[first:first + len(t)] += string * np.minimum(1, t / 0.006) * (0.65 + 0.35 * (i + 1) / len(notes))
    return out


# 이름: 음높이 배율 k를 받아 소리를 만든다. 음정이 있는 소리는 배경음악과 같은 D장조다
EFFECTS = {
    "key": lambda k: tone(1900 * k, 1500 * k, 0.03, 130, 0.65) * 0.20,
    "enter": lambda k: tone(420 * k, 240 * k, 0.09, 45, 0.35) * 0.42,
    "tick": lambda k: tone(hz(74) * k, hz(74) * k, 0.12, 42) * 0.26,
    "paper": lambda k: tone(700 * k, 500 * k, 0.06, 65, 0.85, 4) * 0.34,
    "pop": lambda k: tone(hz(62) * k, hz(69) * k, 0.12, 26) * 0.42,
    "land": lambda k: tone(150 * k, 82 * k, 0.24, 17, 0.12, 12) * 0.75,
    "slide": lambda k: harp((74, 78, 81), 0.055, k) * 0.20,
    "whoosh": lambda k: harp((62, 66, 69, 74, 76, 81), 0.05, k) * 0.20,
    "ping": lambda k: chime((81,), 0, 0.7, k) * 0.26,
    "good": lambda k: chime((74, 81), 0.09, 0.9, k) * 0.26,
    "warn": lambda k: chime((69, 65), 0.14, 0.5, k) * 0.28,
    "deny": lambda k: tone(185 * k, 92 * k, 0.32, 9, 0.12, 8) * 0.75,
    "stamp": lambda k: tone(120 * k, 48 * k, 0.32, 14, 0.25, 10) * 1.0,
    "fall": lambda k: tone(520 * k, 110 * k, 0.7, 4, 0.15, 10) * 0.32,
}


def effects(cues: list[dict], size: int) -> np.ndarray:
    track, made = np.zeros((2, size)), {}
    for c in cues:
        key = (c["name"], c["p"])
        made = made if key in made else {**made, key: EFFECTS[c["name"]](2 ** (c["p"] / 12))}
        place(track, made[key], c["t"], c["g"], c["pan"])
    return track + 0.10 * reverb(track, 0.9, 7)


# ---- 배경음악 ----
# (베이스, 화음). 네 마디씩 A A B A로 돈다
PART_A = ((38, (57, 61, 64, 66)), (35, (57, 61, 62, 66)), (43, (55, 59, 62, 66)), (45, (55, 59, 62, 64)))
PART_B = ((40, (55, 59, 62, 66)), (45, (57, 59, 62, 64)), (42, (57, 61, 64, 66)), (35, (57, 61, 62, 66)))
FORM = (PART_A, PART_A, PART_B, PART_A)
ARP = (0, 2, 1, 3, 2, 1, 3, 2)
FINAL = (38, 50, 57, 61, 64, 66, 74)
# 장면이 바뀔 때 악기를 더하고 뺀다: 이름 → (아르페지오, 베이스, 드럼)
ARRANGE = {"intro": (0.5, 0, 0), "env": (0.8, 0.7, 0), "design": (0.8, 0.8, 0), "schema": (1, 1, 0.6), "seed-tour": (0.6, 0.8, 0),
           "seed": (1, 1, 0.6), "constraints": (0.6, 1, 0.8), "query-relay": (1, 1, 1), "Q15": (0.6, 0.8, 0.4), "bonus": (1, 1, 1),
           "verify": (1, 1, 1)}


def keys(note: float, length: float) -> np.ndarray:
    """부드러운 전자 피아노"""
    t, f = seconds(length), hz(note)
    bell = 1.1 * np.exp(-5 * t) * np.sin(2 * np.pi * f * t)
    return np.sin(2 * np.pi * f * t + bell) * np.exp(-1.6 * t) * np.minimum(1, t / 0.008) * np.minimum(1, (length - t) / 0.08)


def pad(note: float, length: float) -> np.ndarray:
    t, f = seconds(length), hz(note)
    wave = sum(np.sin(2 * np.pi * f * n * d * t) / n ** 2 for n in (1, 2, 3) for d in (0.997, 1.003))
    return wave * np.minimum(1, t / 0.7) * np.minimum(1, (length - t) / 0.7)


def pluck(note: float) -> np.ndarray:
    t, f = seconds(0.6), hz(note)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-10 * t)) * np.exp(-8 * t) * np.minimum(1, t / 0.004)


def bass(note: float, length: float) -> np.ndarray:
    t, f = seconds(length), hz(note)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * np.exp(-1.2 * t) * np.minimum(1, t / 0.01) * np.minimum(1, (length - t) / 0.05)


def music(scenes: list[dict], size: int, bars: int = BARS, arrange: dict = ARRANGE) -> np.ndarray:
    track = np.zeros((2, size))
    end = scenes[-1]["start"]
    bar = end / bars
    beat = bar / 4
    kick, brush = tone(95, 46, 0.22, 16), tone(5000, 5000, 0.07, 60, 1.0, 2)
    for n in range(bars):
        at = n * bar
        root, chord = FORM[n // 4 % len(FORM)][n % 4]
        # 마디 가운데가 놓인 장면의 편성을 쓴다. 적지 않은 장면은 앞 장면을 잇는다
        named = [arrange[s["name"]] for s in scenes if s["start"] <= at + bar / 2 and s["name"] in arrange]
        arp, low, drum = named[-1]
        for i, note in enumerate(chord):
            place(track, pad(note, bar + 0.6), at, 0.035, (i - 1.5) * 0.4)
            place(track, keys(note, bar), at + i * 0.012, 0.13, (i - 1.5) * 0.25)
            place(track, keys(note, beat * 1.5), at + 2.5 * beat, 0.07, (i - 1.5) * 0.25)
        for i, step in enumerate(ARP):
            place(track, pluck(chord[step] + 12), at + i * beat / 2, 0.10 * arp * (1 if i % 2 == 0 else 0.7), 0.5 if i % 2 else -0.5)
        for when, length in ((0, 1.4), (1.5, 0.45), (2, 1.8)):
            place(track, bass(root, length * beat), at + when * beat, 0.26 * low)
        for when in (0, 2):
            place(track, kick, at + when * beat, 0.32 * drum)
        for i in range(8):
            place(track, brush, at + i * beat / 2, 0.05 * drum * (1.6 if i in (2, 6) else 0.7), 0.25)
    for i, note in enumerate(FINAL):
        place(track, keys(note, 5.0), end + i * 0.05, 0.17, (i - 3) * 0.15)
    place(track, pad(62, 4.6), end, 0.05)
    mixed = track + 0.28 * reverb(track, 2.4, 11)
    t = np.arange(size) / RATE
    return mixed * np.minimum(1, t / 1.5) * np.clip((size / RATE - t) / 1.8, 0, 1)


# ---- 나레이션 ----
def read_audio(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(float)


def schedule(lines: list[dict], scenes: list[dict], lengths: dict[str, float]) -> list[tuple[float, str]]:
    """대본의 장면 기준 시각을 영상 시각으로 바꾼다. 문장이 겹치거나 영상을 넘으면 멈춘다."""
    starts = {s["name"]: s["start"] for s in scenes}
    if missing := [line["id"] for line in lines if line["scene"] not in starts]:
        raise ValueError(f"없는 장면을 가리키는 대본: {', '.join(missing)}")
    plan = [(starts[line["scene"]] + line["at"], line["id"]) for line in lines]
    limits = [*[at for at, _ in plan[1:]], scenes[-1]["start"] + scenes[-1]["dur"]]
    for (at, name), limit in zip(plan, limits):
        if at + lengths[name] + MIN_GAP > limit:
            raise ValueError(f"{name}이 다음 문장과 겹칩니다: {at + lengths[name]:.2f}초에 끝나고 한계는 {limit:.2f}초")
    return plan


def narration(scenes: list[dict], size: int, lines: list[dict], folder: Path) -> np.ndarray:
    clips = {line["id"]: read_audio(folder / f"{line['id']}.m4a") for line in lines}
    track = np.zeros(size)
    for at, name in schedule(lines, scenes, {k: len(v) / RATE for k, v in clips.items()}):
        first = int(at * RATE)
        track[first:first + len(clips[name])] += clips[name]
    return track


def ducking(voice: np.ndarray, floor: float) -> np.ndarray:
    """말하는 동안 floor까지 내려갔다가 천천히 돌아오는 음량 곡선"""
    talking = smooth((smooth(np.abs(voice), RATE // 4) > 0.004).astype(float), RATE // 3)
    return 1 - (1 - floor) * np.clip(talking, 0, 1)


def loudness(path: Path) -> float:
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                         check=True, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def write_wav(path: Path, track: np.ndarray, filters: str = "anull") -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-", "-af", filters,
                    "-ar", str(RATE), "-c:a", "pcm_s16le", str(path)], input=track.T.astype(np.float32).tobytes(), check=True)


def write_soundtrack(sound: dict, work: Path, voices: Path = VIDEO / "narration") -> Path:
    """화면의 window.SOUND를 받아 완성된 소리(wav)를 work 폴더에 만든다.

    narration과 arrange가 없으면 가이드 영상(demo/video)의 대본과 편성을 쓴다. voices는 음성 파일 폴더다.
    """
    size = int(sound["duration"] * RATE)
    lines = sound.get("narration") or json.loads((VIDEO / "narration.json").read_text(encoding="utf-8"))
    voice = narration(sound["scenes"], size, lines, voices)
    arrange = sound.get("arrange", ARRANGE)
    # 네 마디 단위로 끝나야 화음이 제자리로 돌아온다
    bars = BARS if arrange is ARRANGE else 4 * round(sound["scenes"][-1]["start"] / BAR_SECONDS / 4)
    mixed = (np.stack([voice, voice]) * VOICE_GAIN
             + music(sound["scenes"], size, bars, arrange) * MUSIC_GAIN * ducking(voice, DUCK_MUSIC)
             + effects(sound["cues"], size) * EFFECT_GAIN * ducking(voice, DUCK_EFFECT))
    draft, final = work / "draft.wav", work / "soundtrack.wav"
    write_wav(draft, mixed * 0.5)
    gain = LOUDNESS - loudness(draft)
    # 4배로 늘려 제한해야 샘플 사이의 피크까지 잡힌다
    write_wav(final, mixed * 0.5, f"volume={gain:.2f}dB,aresample={RATE * 4},alimiter=limit={10 ** (CEILING_DB / 20):.4f}:level=false")
    return final
