"""
Cuts the filmed takes into Lucen's App Store previews.

    python3 cut.py <takes folder> <output folder> [iphone] [duo] [ipad]

Needs ffmpeg, Pillow and numpy, and `npm ci` in mobile/ for the lettering. Which seconds of each take are used is in
cuts.json. The screen keeps its own proportions. Around it is the sky the app is showing at that moment, so the words
sit in the same sky as the sun.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
FONTS = HERE / "../../mobile/node_modules/@expo-google-fonts/quicksand"
MUSIC = HERE / "../../mobile/assets/audio/ambient.m4a"
FPS = 30
DISSOLVE = 12  # frames
INK, WHITE = (31, 59, 82), (255, 255, 255)

# Where the screen and the words go. `screen` is x, y, width and height.
FRAMES = {
    "iphone": dict(size=(886, 1920), screen=(63, 262, 760, 1652), corner=64, text=(443, 142), wrap=780, font=58, note=36, centre=True),
    "duo": dict(size=(1920, 886), screen=(690, 40, 1146, 806), corner=46, text=(80, 443), wrap=540, font=66, note=34, centre=False, sky=(0.42, 0.46)),
    "ipad": dict(size=(1600, 1200), screen=(116, 152, 1368, 1026), corner=36, text=(800, 80), wrap=1480, font=56, note=33, centre=True),
}



def read(path, start, seconds, speed, turn, size):
    """The frames of one cut, at the size they are shown."""
    w, h = size
    filters = [*({"right": ["transpose=1"], "left": ["transpose=2"]}.get(turn, [])), f"fps={FPS}:start_time=0", f"trim=start={start}:duration={seconds * speed + 0.5}", f"setpts=(PTS-STARTPTS)/{speed}", f"fps={FPS}", f"scale={w}:{h}:flags=lanczos"]
    count = round(seconds * FPS)
    # Read from the beginning: a seek into a still stretch would skip to the next change, and the cut would start late.
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", ",".join(filters), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    pipe = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    frame = None
    for _ in range(count):
        data = pipe.stdout.read(w * h * 3)
        # The simulator records nothing while the screen is still, so a take can end early. Hold its last frame.
        if len(data) == w * h * 3:
            frame = np.frombuffer(data, np.uint8).reshape(h, w, 3)
        yield frame
    pipe.kill()


def lines(text, font, width):
    """The words in as few rows as fit, with the rows as even as they can be."""
    rows = wrapped(text, font, width)
    while len(rows) > 1 and len(narrower := wrapped(text, font, width - 10)) == len(rows) and max(map(font.getlength, narrower)) <= width - 10:
        rows, width = narrower, width - 10
    return rows


def wrapped(text, font, width):
    rows = [""]
    for word in text.split():
        longer = f"{rows[-1]} {word}".strip()
        if font.getlength(longer) <= width:
            rows[-1] = longer
        else:
            rows.append(word)
    return rows


def lettering(spec, title, note):
    """The words as a mask, so they can be ink or white."""
    big = ImageFont.truetype(str(FONTS / "700Bold/Quicksand_700Bold.ttf"), spec["font"])
    small = ImageFont.truetype(str(FONTS / "600SemiBold/Quicksand_600SemiBold.ttf"), spec["note"])
    mask = Image.new("L", spec["size"], 0)
    draw = ImageDraw.Draw(mask)
    rows = [(r, big, round(spec["font"] * 1.12)) for r in lines(title, big, spec["wrap"])]
    if note:
        rows += [(r, small, round(spec["note"] * 1.5)) for r in lines(note, small, spec["wrap"])]
    x, middle = spec["text"]
    y = middle - sum(r[2] for r in rows) / 2
    for text, font, height in rows:
        draw.text((x, y + height / 2), text, font=font, fill=255, anchor="mm" if spec["centre"] else "lm")
        y += height
    return np.asarray(mask, np.uint16)[..., None]


def corners(size, radius):
    w, h = size
    mask = Image.new("L", (w * 2, h * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), radius * 2, fill=255)
    return np.asarray(mask.resize((w, h), Image.LANCZOS), np.uint16)[..., None]


def scene(device, spec, cut, takes):
    x, y, w, h = spec["screen"]
    words = lettering(spec, cut["title"], cut.get("note"))
    ys, xs = np.nonzero(words[..., 0])
    box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    words = words[box]
    edge = corners((w, h), spec["corner"])
    path = takes / f"{device}-{cut['take']}.mov"
    left, right = (round(w * part) for part in spec.get("sky", (0.2, 0.25)))
    for shot in read(path, cut["start"], cut["seconds"], cut.get("speed", 1), cut.get("turn"), (w, h)):
        # The sky just inside the top edge, clear of the clock, the corner and the sun's glow.
        sky = np.median(shot[4:10, left:right].reshape(-1, 3), axis=0).astype(np.uint16)
        light = sky @ np.array([0.299, 0.587, 0.114]) > 140
        frame = np.empty((spec["size"][1], spec["size"][0], 3), np.uint8)
        frame[:] = sky
        frame[y:y + h, x:x + w] = (shot * edge + sky * (255 - edge)) // 255
        ink = np.array(INK if light else WHITE, np.uint16)
        frame[box] = (ink * words + frame[box] * (255 - words)) // 255
        yield frame


def film(device, cuts, takes):
    """Every scene, each dissolving into the next."""
    spec, tail = FRAMES[device], []
    for i, cut in enumerate(cuts):
        frames, held = scene(device, spec, cut, takes), []
        for n, frame in enumerate(frames):
            if n < len(tail):
                mix = round(256 * (n + 1) / (len(tail) + 1))
                frame = ((tail[n].astype(np.uint16) * (256 - mix) + frame.astype(np.uint16) * mix) >> 8).astype(np.uint8)
            held.append(frame)
            if len(held) > DISSOLVE:
                yield held.pop(0)
        tail = held
    yield from tail


def main():
    takes, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    plan = json.loads((HERE / "cuts.json").read_text())
    for device in sys.argv[3:] or list(FRAMES):
        w, h = FRAMES[device]["size"]
        cuts = plan[device]
        length = sum(round(c["seconds"] * FPS) for c in cuts) / FPS - (len(cuts) - 1) * DISSOLVE / FPS
        assert 15 <= length <= 30, f"{device} is {length:.1f} s, and Apple takes 15 to 30"
        target = out / f"lucen-preview-{device}-{w}x{h}.mp4"
        cmd = [
            "ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-i", str(MUSIC),
            "-map", "0:v", "-map", "1:a", "-t", f"{length:.3f}", "-af", f"afade=t=in:d=1.2,afade=t=out:st={length - 2.2:.3f}:d=2.2",
            "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-pix_fmt", "yuv420p", "-preset", "medium",
            "-b:v", "11M", "-minrate", "11M", "-maxrate", "11M", "-bufsize", "11M", "-x264-params", "nal-hrd=cbr:force-cfr=1",
            "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", str(target),
        ]
        pipe = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for frame in film(device, cuts, takes):
            pipe.stdin.write(frame.tobytes())
        pipe.stdin.close()
        assert pipe.wait() == 0
        print(f"{target.name}: {length:.1f} s")


main()
