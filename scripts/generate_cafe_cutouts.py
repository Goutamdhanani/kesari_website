"""Generate 24 crisp transparent-background (RGBA) food & drink cutout PNGs
for Kesari Cafe in public/assets/cafe/.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "cafe"
OUT.mkdir(parents=True, exist_ok=True)

SIZE = 256
SS = 2
S = SIZE * SS


def canvas():
    return Image.new("RGBA", (S, S), (0, 0, 0, 0))


def save(img, name):
    out = img.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    out.save(OUT / name, optimize=True)


def plate(d, cx, cy, rx, ry, rim=(238, 236, 232, 255), inner=(220, 216, 208, 255)):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=rim)
    d.ellipse([cx - rx + 18, cy - ry + 14, cx + rx - 18, cy + ry - 14], fill=inner)


def make_fries(name, peri=False):
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.62), 195, 115)
    base = (224, 116, 42, 255) if peri else (245, 198, 66, 255)
    hi = (242, 145, 68, 255) if peri else (255, 224, 112, 255)
    for i in range(18):
        x = int(S * 0.24) + (i % 6) * 44 + (i // 6) * 14
        y = int(S * 0.34) + (i // 6) * 38
        ang_w = 24
        d.rounded_rectangle([x, y, x + ang_w, y + 120], radius=8, fill=base, outline=hi, width=3)
    if peri:
        for i in range(32):
            sx = int(S * 0.28) + (i * 37) % 210
            sy = int(S * 0.38) + (i * 29) % 150
            d.ellipse([sx, sy, sx + 7, sy + 7], fill=(165, 36, 22, 230))
    save(img, name)


def make_maggi(cheese=False):
    img = canvas()
    d = ImageDraw.Draw(img)
    # Bowl
    d.chord([int(S * 0.14), int(S * 0.34), int(S * 0.86), int(S * 0.88)], 0, 180, fill=(214, 204, 190, 255))
    d.ellipse([int(S * 0.14), int(S * 0.42), int(S * 0.86), int(S * 0.68)], fill=(235, 228, 218, 255))
    # Noodles
    noodle_col = (248, 212, 82, 255) if cheese else (238, 186, 54, 255)
    d.ellipse([int(S * 0.19), int(S * 0.44), int(S * 0.81), int(S * 0.65)], fill=noodle_col)
    for row in range(6):
        y = int(S * 0.47) + row * 16
        for wave in range(5):
            x = int(S * 0.24) + wave * 52
            d.arc([x, y, x + 56, y + 26], 0, 180, fill=(196, 132, 24, 220), width=5)
    if cheese:
        d.ellipse([int(S * 0.34), int(S * 0.46), int(S * 0.66), int(S * 0.60)], fill=(255, 244, 186, 230))
    # Green peas/herbs
    for px, py in ((210, 265), (275, 255), (310, 280), (240, 290)):
        d.ellipse([px, py, px + 14, py + 14], fill=(82, 168, 68, 255))
    save(img, "cheese-maggi.png" if cheese else "maggi.png")


def make_pasta(red=False):
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.58), 205, 130)
    sauce = (212, 68, 44, 255) if red else (246, 224, 152, 255)
    d.ellipse([int(S * 0.20), int(S * 0.42), int(S * 0.80), int(S * 0.72)], fill=sauce)
    for i in range(14):
        px = int(S * 0.26) + (i * 41) % 210
        py = int(S * 0.46) + (i * 23) % 100
        d.rounded_rectangle([px, py, px + 46, py + 24], radius=12, fill=(248, 212, 108, 255), outline=(210, 164, 58, 255), width=3)
    for hx, hy in ((220, 265), (290, 285), (255, 245)):
        d.ellipse([hx, hy, hx + 16, hy + 10], fill=(74, 156, 58, 255))
    save(img, "red-pasta.png" if red else "pasta.png")


def make_nachos():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.60), 205, 125)
    for i in range(12):
        cx = int(S * 0.28) + (i % 4) * 58
        cy = int(S * 0.44) + (i // 4) * 36
        d.polygon([(cx, cy), (cx + 76, cy + 18), (cx + 22, cy + 74)], fill=(238, 178, 52, 255), outline=(196, 136, 28, 255), width=3)
    d.ellipse([int(S * 0.40), int(S * 0.48), int(S * 0.60), int(S * 0.62)], fill=(204, 52, 38, 255))
    save(img, "nachos.png")


def make_sandwich():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.64), 200, 115)
    # Bottom toast
    d.polygon([(115, 285), (360, 210), (410, 320), (165, 370)], fill=(198, 138, 68, 255))
    # Lettuce/cheese filling
    d.polygon([(122, 272), (356, 198), (402, 295), (168, 345)], fill=(116, 186, 72, 255))
    # Top grilled toast with grill marks
    d.polygon([(125, 252), (355, 178), (398, 274), (168, 326)], fill=(232, 176, 98, 255), outline=(168, 108, 42, 255), width=5)
    for gx in range(170, 350, 42):
        d.line([gx, 240, gx + 28, 290], fill=(122, 72, 26, 210), width=8)
    save(img, "sandwich.png")


def make_pav_bhaji():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.60), 210, 128, rim=(206, 212, 218, 255), inner=(186, 192, 198, 255))
    # Bhaji bowl
    d.ellipse([int(S * 0.20), int(S * 0.42), int(S * 0.56), int(S * 0.72)], fill=(214, 72, 34, 255))
    d.rounded_rectangle([int(S * 0.34), int(S * 0.52), int(S * 0.42), int(S * 0.58)], radius=6, fill=(252, 228, 106, 255))
    # 2 toasted pav buns
    d.rounded_rectangle([int(S * 0.56), int(S * 0.40), int(S * 0.80), int(S * 0.58)], radius=24, fill=(218, 152, 74, 255))
    d.rounded_rectangle([int(S * 0.58), int(S * 0.56), int(S * 0.82), int(S * 0.74)], radius=24, fill=(210, 142, 66, 255))
    save(img, "pav-bhaji.png")


def make_tea(green=False, biscuit=False):
    img = canvas()
    d = ImageDraw.Draw(img)
    # Glass/Cup
    liquid = (182, 158, 62, 235) if green else (176, 118, 72, 255)
    d.polygon([(165, 165), (345, 165), (320, 390), (190, 390)], fill=(215, 224, 232, 110), outline=(235, 240, 245, 200), width=5)
    d.polygon([(174, 205), (336, 205), (316, 382), (194, 382)], fill=liquid)
    d.ellipse([174, 194, 336, 220], fill=(205, 154, 102, 255) if not green else (196, 178, 86, 255))
    if green:
        d.ellipse([215, 360, 265, 398], fill=(74, 158, 62, 255))
        d.ellipse([245, 372, 290, 405], fill=(94, 182, 78, 255))
    if biscuit:
        d.rounded_rectangle([295, 315, 405, 395], radius=12, fill=(218, 164, 92, 255), outline=(172, 118, 52, 255), width=4)
    save(img, "green-tea.png" if green else "chai.png")


def make_coffee(iced=False):
    img = canvas()
    d = ImageDraw.Draw(img)
    # Cup
    d.chord([145, 160, 365, 405], 0, 180, fill=(240, 238, 234, 255))
    d.ellipse([145, 205, 365, 305], fill=(246, 244, 240, 255))
    d.ellipse([162, 218, 348, 292], fill=(116, 74, 46, 255))
    # Latte art heart
    d.ellipse([228, 236, 258, 266], fill=(246, 234, 214, 255))
    d.ellipse([252, 236, 282, 266], fill=(246, 234, 214, 255))
    d.polygon([(230, 254), (280, 254), (255, 280)], fill=(246, 234, 214, 255))
    # Handle
    d.arc([340, 245, 405, 335], -90, 90, fill=(235, 233, 228, 255), width=18)
    save(img, "coffee.png")


def make_bottle(name, label_col, cap_col, glass=False):
    img = canvas()
    d = ImageDraw.Draw(img)
    cx = S // 2
    # Bottle body
    d.rounded_rectangle([cx - 56, 195, cx + 56, 435], radius=34, fill=(44, 18, 14, 255))
    d.polygon([(cx - 52, 205), (cx + 52, 205), (cx + 22, 115), (cx - 22, 115)], fill=(54, 22, 18, 255))
    d.rounded_rectangle([cx - 24, 92, cx + 24, 118], radius=6, fill=cap_col)
    d.rectangle([cx - 56, 245, cx + 56, 325], fill=label_col)
    if glass:
        d.line([cx - 34, 215, cx - 34, 405], fill=(255, 255, 255, 70), width=8)
    save(img, name)


def make_can(name, body_col, accent_col):
    img = canvas()
    d = ImageDraw.Draw(img)
    cx = S // 2
    d.rounded_rectangle([cx - 68, 128, cx + 68, 412], radius=24, fill=body_col)
    d.rounded_rectangle([cx - 62, 116, cx + 62, 138], radius=8, fill=(210, 214, 220, 255))
    d.rounded_rectangle([cx - 62, 402, cx + 62, 420], radius=8, fill=(180, 184, 190, 255))
    d.ellipse([cx - 46, 215, cx + 46, 325], fill=accent_col)
    d.line([cx - 46, 155, cx - 46, 385], fill=(255, 255, 255, 65), width=12)
    save(img, name)


def make_dosa():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.60), 215, 130, rim=(214, 220, 226, 255), inner=(192, 198, 204, 255))
    # Crispy golden dosa roll
    d.polygon([(105, 315), (395, 235), (415, 295), (125, 370)], fill=(218, 154, 62, 255), outline=(172, 108, 32, 255), width=4)
    # Chutney bowls
    d.ellipse([155, 205, 230, 265], fill=(242, 240, 232, 255))
    d.ellipse([165, 212, 220, 258], fill=(112, 174, 66, 255))
    d.ellipse([255, 190, 330, 250], fill=(218, 86, 38, 255))
    save(img, "dosa.png")


def make_rice():
    img = canvas()
    d = ImageDraw.Draw(img)
    d.chord([int(S * 0.14), int(S * 0.36), int(S * 0.86), int(S * 0.88)], 0, 180, fill=(235, 232, 226, 255))
    d.ellipse([int(S * 0.14), int(S * 0.42), int(S * 0.86), int(S * 0.68)], fill=(246, 244, 238, 255))
    d.ellipse([int(S * 0.20), int(S * 0.44), int(S * 0.80), int(S * 0.65)], fill=(248, 238, 206, 255))
    # Gravy & paneer cubes
    d.ellipse([int(S * 0.44), int(S * 0.46), int(S * 0.76), int(S * 0.63)], fill=(214, 88, 36, 255))
    for px, py in ((265, 255), (310, 270), (285, 290)):
        d.rounded_rectangle([px, py, px + 26, py + 22], radius=5, fill=(252, 246, 232, 255))
    save(img, "rice.png")


def make_chilla():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.60), 205, 125)
    d.ellipse([125, 225, 345, 365], fill=(224, 176, 72, 255), outline=(182, 134, 42, 255), width=4)
    d.ellipse([185, 255, 395, 385], fill=(234, 186, 82, 255), outline=(182, 134, 42, 255), width=4)
    for px, py in ((250, 295), (305, 315), (275, 335)):
        d.rounded_rectangle([px, py, px + 22, py + 18], radius=4, fill=(252, 248, 238, 255))
    save(img, "chilla.png")


def make_soup():
    img = canvas()
    d = ImageDraw.Draw(img)
    d.chord([int(S * 0.14), int(S * 0.36), int(S * 0.86), int(S * 0.88)], 0, 180, fill=(242, 240, 236, 255))
    d.ellipse([int(S * 0.14), int(S * 0.42), int(S * 0.86), int(S * 0.68)], fill=(248, 246, 242, 255))
    d.ellipse([int(S * 0.20), int(S * 0.44), int(S * 0.80), int(S * 0.64)], fill=(214, 64, 34, 255))
    d.arc([205, 255, 305, 295], 0, 240, fill=(252, 242, 228, 220), width=8)
    save(img, "soup.png")


def make_bun():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.62), 195, 115)
    d.ellipse([145, 205, 365, 365], fill=(216, 152, 76, 255), outline=(168, 108, 42, 255), width=4)
    d.rounded_rectangle([205, 265, 305, 305], radius=10, fill=(252, 236, 146, 255))
    save(img, "bun.png")


def make_popcorn():
    img = canvas()
    d = ImageDraw.Draw(img)
    d.polygon([(165, 220), (345, 220), (315, 415), (195, 415)], fill=(218, 46, 46, 255))
    for sx in (210, 265, 315):
        d.rectangle([sx, 220, sx + 18, 415], fill=(246, 244, 240, 255))
    for i in range(16):
        px = 175 + (i * 31) % 155
        py = 165 + (i * 19) % 65
        d.ellipse([px, py, px + 36, py + 32], fill=(252, 244, 206, 255))
    save(img, "popcorn.png")


def make_pizza_toast():
    img = canvas()
    d = ImageDraw.Draw(img)
    plate(d, S // 2, int(S * 0.62), 195, 115)
    d.rounded_rectangle([140, 220, 372, 360], radius=20, fill=(218, 162, 86, 255), outline=(168, 108, 42, 255), width=5)
    d.rounded_rectangle([158, 238, 354, 342], radius=14, fill=(248, 222, 112, 255))
    for cx, cy in ((205, 275), (275, 268), (240, 308), (310, 302)):
        d.ellipse([cx, cy, cx + 22, cy + 20], fill=(238, 198, 52, 255))
    save(img, "pizza-toast.png")


if __name__ == "__main__":
    make_fries("fries.png", peri=False)
    make_fries("peri-fries.png", peri=True)
    make_maggi(cheese=False)
    make_maggi(cheese=True)
    make_pasta(red=False)
    make_pasta(red=True)
    make_nachos()
    make_sandwich()
    make_pav_bhaji()
    make_tea(green=False, biscuit=True)
    make_tea(green=True, biscuit=False)
    make_coffee()
    make_bottle("coke-glass.png", (204, 24, 32, 255), (204, 24, 32, 255), glass=True)
    make_bottle("coke-plastic.png", (204, 24, 32, 255), (218, 28, 36, 255), glass=False)
    make_can("diet-coke.png", (206, 210, 216, 255), (204, 24, 32, 255))
    make_can("thumbs-up.png", (24, 92, 196, 255), (214, 38, 44, 255))
    make_can("coca-cola.png", (208, 24, 32, 255), (248, 248, 248, 255))
    make_can("fanta.png", (242, 134, 24, 255), (36, 98, 196, 255))
    make_can("monster.png", (24, 26, 28, 255), (124, 224, 48, 255))
    make_dosa()
    make_rice()
    make_chilla()
    make_soup()
    make_bun()
    make_popcorn()
    make_pizza_toast()
    print("Generated cafe cutouts in", OUT)
