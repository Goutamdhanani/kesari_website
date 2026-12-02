"""Generate clean #C4C6CA studio-lit product renders (1024x1024) for the remaining
10 audio gear items so every card in Rent Audio Gear has a cohesive visual.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "gear"
OUT.mkdir(parents=True, exist_ok=True)

SIZE = 1024
SS = 2
S = SIZE * SS
BG = (196, 198, 202, 255)


def new_studio():
    img = Image.new("RGBA", (S, S), BG)
    # Subtle studio radial vignette
    grad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    gd.ellipse([int(S * 0.12), int(S * 0.12), int(S * 0.88), int(S * 0.88)], fill=(214, 216, 220, 90))
    grad = grad.filter(ImageFilter.GaussianBlur(120))
    return Image.alpha_composite(img, grad)


def add_shadow(img, box):
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.ellipse(box, fill=(40, 42, 48, 85))
    sh = sh.filter(ImageFilter.GaussianBlur(36))
    return Image.alpha_composite(img, sh)


def save(img, name):
    out = img.resize((SIZE, SIZE), Image.Resampling.LANCZOS).convert("RGB")
    out.save(OUT / name, quality=92)


def draw_mic_head(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(168, 172, 178, 255), outline=(95, 98, 104, 255), width=6)
    for gy in range(cy - r + 18, cy + r - 12, 22):
        d.line([cx - r + 14, gy, cx + r - 14, gy], fill=(108, 112, 118, 160), width=4)
    d.rectangle([cx - r - 4, cy - 8, cx + r + 4, cy + 8], fill=(72, 75, 80, 255))


# 1. Press On Tower Speaker (column array + sub + 2 wireless mics)
def make_press_on():
    img = add_shadow(new_studio(), [int(S * 0.25), int(S * 0.82), int(S * 0.78), int(S * 0.90)])
    d = ImageDraw.Draw(img)
    # Subwoofer base
    d.rounded_rectangle([int(S * 0.31), int(S * 0.63), int(S * 0.56), int(S * 0.85)], radius=24, fill=(32, 34, 38, 255))
    d.rounded_rectangle([int(S * 0.34), int(S * 0.66), int(S * 0.53), int(S * 0.81)], radius=14, fill=(22, 24, 27, 255))
    # Column pole & speaker array
    d.rectangle([int(S * 0.415), int(S * 0.50), int(S * 0.455), int(S * 0.63)], fill=(45, 47, 52, 255))
    d.rounded_rectangle([int(S * 0.39), int(S * 0.12), int(S * 0.48), int(S * 0.52)], radius=16, fill=(28, 30, 34, 255))
    for y in range(int(S * 0.15), int(S * 0.49), 26):
        d.line([int(S * 0.405), y, int(S * 0.465), y], fill=(55, 58, 64, 255), width=6)
    # 2 Wireless mics
    for mx in (int(S * 0.64), int(S * 0.73)):
        d.rounded_rectangle([mx - 16, int(S * 0.60), mx + 16, int(S * 0.85)], radius=12, fill=(34, 36, 40, 255))
        draw_mic_head(d, mx, int(S * 0.58), 26)
    save(img, "press-on-tower.jpg")


# 2. Mixer 6 Channel
def make_mixer(filename, channels):
    img = add_shadow(new_studio(), [int(S * 0.18), int(S * 0.76), int(S * 0.82), int(S * 0.87)])
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([int(S * 0.20), int(S * 0.22), int(S * 0.80), int(S * 0.80)], radius=32, fill=(30, 32, 36, 255))
    d.rounded_rectangle([int(S * 0.22), int(S * 0.24), int(S * 0.78), int(S * 0.78)], radius=24, fill=(42, 44, 50, 255))
    cols = channels
    margin_x = int(S * 0.26)
    step_x = int((S * 0.48) / cols)
    for c in range(cols):
        cx = margin_x + c * step_x + step_x // 2
        # XLR jack
        d.ellipse([cx - 18, int(S * 0.28), cx + 18, int(S * 0.28) + 36], fill=(20, 22, 25, 255), outline=(120, 124, 130, 255), width=4)
        # EQ knobs
        for ky in (int(S * 0.37), int(S * 0.44), int(S * 0.51)):
            d.ellipse([cx - 14, ky - 14, cx + 14, ky + 14], fill=(24, 26, 29, 255), outline=(150, 154, 160, 255), width=3)
        # Fader track + cap
        d.rectangle([cx - 4, int(S * 0.58), cx + 4, int(S * 0.73)], fill=(18, 20, 22, 255))
        fy = int(S * (0.62 + (c % 3) * 0.03))
        d.rounded_rectangle([cx - 14, fy - 10, cx + 14, fy + 10], radius=4, fill=(220, 224, 230, 255))
    save(img, filename)


# 3. Cordless Mic Set of 2
def make_cordless():
    img = add_shadow(new_studio(), [int(S * 0.18), int(S * 0.76), int(S * 0.82), int(S * 0.87)])
    d = ImageDraw.Draw(img)
    # Receiver box
    d.rounded_rectangle([int(S * 0.22), int(S * 0.58), int(S * 0.62), int(S * 0.78)], radius=20, fill=(28, 30, 34, 255))
    d.rectangle([int(S * 0.30), int(S * 0.64), int(S * 0.54), int(S * 0.71)], fill=(45, 85, 110, 255))
    # Antennas
    d.rectangle([int(S * 0.25), int(S * 0.30), int(S * 0.27), int(S * 0.58)], fill=(38, 40, 45, 255))
    d.rectangle([int(S * 0.57), int(S * 0.30), int(S * 0.59), int(S * 0.58)], fill=(38, 40, 45, 255))
    # 2 handheld wireless mics
    for mx in (int(S * 0.70), int(S * 0.80)):
        d.rounded_rectangle([mx - 20, int(S * 0.36), mx + 20, int(S * 0.78)], radius=16, fill=(32, 34, 38, 255))
        draw_mic_head(d, mx, int(S * 0.33), 32)
    save(img, "cordless-mic-set.jpg")


# 4. Single Handheld Mic (Shure Wire / SM58)
def make_single_mic(filename, angled=False):
    img = add_shadow(new_studio(), [int(S * 0.30), int(S * 0.78), int(S * 0.70), int(S * 0.88)])
    mic = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(mic)
    cx = S // 2
    d.polygon([(cx - 46, int(S * 0.34)), (cx + 46, int(S * 0.34)), (cx + 30, int(S * 0.78)), (cx - 30, int(S * 0.78))], fill=(34, 36, 40, 255))
    draw_mic_head(d, cx, int(S * 0.28), 72)
    if angled:
        mic = mic.rotate(-22, resample=Image.Resampling.BICUBIC, center=(S // 2, S // 2))
    out = Image.alpha_composite(img, mic)
    save(out, filename)


# 5. Tall Boom Mic Stand
def make_mic_stand():
    img = add_shadow(new_studio(), [int(S * 0.26), int(S * 0.82), int(S * 0.74), int(S * 0.90)])
    d = ImageDraw.Draw(img)
    cx = int(S * 0.48)
    # Tripod legs
    d.line([cx, int(S * 0.72), int(S * 0.28), int(S * 0.85)], fill=(30, 32, 36, 255), width=22)
    d.line([cx, int(S * 0.72), int(S * 0.68), int(S * 0.85)], fill=(30, 32, 36, 255), width=22)
    d.line([cx, int(S * 0.72), cx, int(S * 0.87)], fill=(22, 24, 27, 255), width=22)
    # Vertical pole
    d.rectangle([cx - 12, int(S * 0.22), cx + 12, int(S * 0.75)], fill=(34, 36, 40, 255))
    # Boom arm
    d.line([int(S * 0.26), int(S * 0.34), int(S * 0.76), int(S * 0.18)], fill=(36, 38, 42, 255), width=16)
    d.ellipse([cx - 24, int(S * 0.24), cx + 24, int(S * 0.24) + 48], fill=(24, 26, 30, 255))
    save(img, "mic-stand.jpg")


# 6. Coiled Cables (XLR / Jack to Jack)
def make_cable(filename, xlr=True):
    img = add_shadow(new_studio(), [int(S * 0.22), int(S * 0.72), int(S * 0.78), int(S * 0.84)])
    d = ImageDraw.Draw(img)
    cx, cy = S // 2, int(S * 0.48)
    for r in (int(S * 0.25), int(S * 0.21), int(S * 0.17)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(30, 32, 36, 255), width=26)
    # Connectors in foreground
    for px in (int(S * 0.36), int(S * 0.60)):
        if xlr:
            d.rounded_rectangle([px - 22, int(S * 0.62), px + 22, int(S * 0.78)], radius=10, fill=(140, 144, 152, 255), outline=(45, 48, 52, 255), width=5)
            d.rectangle([px - 18, int(S * 0.70), px + 18, int(S * 0.78)], fill=(28, 30, 34, 255))
        else:
            d.rounded_rectangle([px - 16, int(S * 0.66), px + 16, int(S * 0.78)], radius=8, fill=(32, 34, 38, 255))
            d.rectangle([px - 7, int(S * 0.56), px + 7, int(S * 0.66)], fill=(195, 200, 208, 255))
    save(img, filename)


# 7. Sound Engineer (Headphones + Fader Console)
def make_engineer():
    img = add_shadow(new_studio(), [int(S * 0.18), int(S * 0.74), int(S * 0.82), int(S * 0.86)])
    d = ImageDraw.Draw(img)
    # Console deck
    d.rounded_rectangle([int(S * 0.20), int(S * 0.46), int(S * 0.80), int(S * 0.78)], radius=24, fill=(32, 34, 38, 255))
    for i in range(6):
        fx = int(S * (0.28 + i * 0.088))
        d.rectangle([fx - 4, int(S * 0.52), fx + 4, int(S * 0.72)], fill=(18, 20, 22, 255))
        d.rounded_rectangle([fx - 14, int(S * (0.56 + (i % 3) * 0.04)), fx + 14, int(S * (0.59 + (i % 3) * 0.04))], radius=4, fill=(224, 228, 232, 255))
    # Studio headphones resting above
    d.arc([int(S * 0.34), int(S * 0.16), int(S * 0.66), int(S * 0.48)], 180, 360, fill=(28, 30, 34, 255), width=26)
    d.rounded_rectangle([int(S * 0.30), int(S * 0.28), int(S * 0.39), int(S * 0.43)], radius=24, fill=(38, 40, 44, 255))
    d.rounded_rectangle([int(S * 0.61), int(S * 0.28), int(S * 0.70), int(S * 0.43)], radius=24, fill=(38, 40, 44, 255))
    save(img, "sound-engineer.jpg")


if __name__ == "__main__":
    make_press_on()
    make_mixer("mixer-6ch.jpg", 6)
    make_mixer("mixer-12ch.jpg", 10)
    make_cordless()
    make_single_mic("shure-wire-mic.jpg", angled=True)
    make_single_mic("mic-sm-58.jpg", angled=False)
    make_mic_stand()
    make_cable("xlr-cable.jpg", xlr=True)
    make_cable("jack-to-jack.jpg", xlr=False)
    make_engineer()
    print("Generated 10 studio gear renders in", OUT)
