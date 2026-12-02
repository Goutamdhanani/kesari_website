"""Slice the 3 uploaded 3x3 food & beverage grids into 27 crisp transparent-background
256x256 RGBA PNGs in public/assets/cafe/, using edge flood-fill so interior whites
(plates, rice, paneer, Diet Coke, latte art) are preserved.
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "cafe"
OUT.mkdir(parents=True, exist_ok=True)

GRIDS = [
    (
        r"C:\Users\pooja\.gemini\antigravity\brain\965cca2b-3ad0-4e4c-a210-e8edf8af51a1\.user_uploaded\media_1796205080579_c458ead6.jpg",
        [
            ["pasta.png", "white-pasta.png", "red-pasta.png"],
            ["nachos.png", "sandwich.png", "pav-bhaji.png"],
            ["fries.png", "peri-fries.png", "maggi.png"],
        ],
    ),
    (
        r"C:\Users\pooja\.gemini\antigravity\brain\965cca2b-3ad0-4e4c-a210-e8edf8af51a1\.user_uploaded\media_1796205117998_076d54fc.jpg",
        [
            ["cheese-maggi.png", "bun.png", "pizza-toast.png"],
            ["popcorn.png", "dosa.png", "rice.png"],
            ["chilla.png", "soup.png", "paratha.png"],
        ],
    ),
    (
        r"C:\Users\pooja\.gemini\antigravity\brain\965cca2b-3ad0-4e4c-a210-e8edf8af51a1\.user_uploaded\media_1796205158952_c768706d.jpg",
        [
            ["chai.png", "green-tea.png", "coffee.png"],
            ["coke-glass.png", "coca-cola.png", "diet-coke.png"],
            ["thumbs-up.png", "fanta.png", "monster.png"],
        ],
    ),
]


def is_bg_pixel(r: int, g: int, b: int) -> bool:
    # Pure white / near-white studio background & very soft neutral edge shadow
    return r >= 232 and g >= 232 and b >= 232 and max(r, g, b) - min(r, g, b) <= 14


def remove_white_bg_floodfill(tile: Image.Image) -> Image.Image:
    rgba = tile.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = bytearray(w * h)
    q = deque()

    # Seed flood-fill from all 4 outer edges of the tile
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        idx = y * w + x
        if visited[idx]:
            continue
        visited[idx] = 1
        r, g, b, a = px[x, y]
        if is_bg_pixel(r, g, b):
            px[x, y] = (r, g, b, 0)
            if x > 0 and not visited[idx - 1]:
                q.append((x - 1, y))
            if x + 1 < w and not visited[idx + 1]:
                q.append((x + 1, y))
            if y > 0 and not visited[idx - w]:
                q.append((x, y - 1))
            if y + 1 < h and not visited[idx + w]:
                q.append((x, y + 1))

    # Subtle 1px alpha feather on boundary for smooth dark-card blending
    alpha = rgba.getchannel("A")
    soft_alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
    rgba.putalpha(soft_alpha)
    return rgba


def keep_primary_subject(rgba: Image.Image) -> Image.Image:
    """Drop tiny stray border slivers (e.g. a bottle cap peeking from the row below)."""
    w, h = rgba.size
    px = rgba.load()
    alpha = rgba.getchannel("A")
    apx = alpha.load()
    visited = bytearray(w * h)
    components = []

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if visited[idx] or apx[x, y] <= 20:
                continue
            q = deque([(x, y)])
            comp = []
            touches_border = False
            while q:
                cx, cy = q.popleft()
                cidx = cy * w + cx
                if visited[cidx]:
                    continue
                visited[cidx] = 1
                if apx[cx, cy] <= 20:
                    continue
                comp.append((cx, cy))
                if cx == 0 or cx == w - 1 or cy == 0 or cy == h - 1:
                    touches_border = True
                if cx > 0 and not visited[cidx - 1]:
                    q.append((cx - 1, cy))
                if cx + 1 < w and not visited[cidx + 1]:
                    q.append((cx + 1, cy))
                if cy > 0 and not visited[cidx - w]:
                    q.append((cx, cy - 1))
                if cy + 1 < h and not visited[cidx + w]:
                    q.append((cx, cy + 1))
            if comp:
                components.append((len(comp), touches_border, comp))

    if len(components) > 1:
        max_size = max(c[0] for c in components)
        for size, touches_border, comp in components:
            # Remove small border-touching intrusions from adjacent grid cells
            if touches_border and size < max_size * 0.25:
                for cx, cy in comp:
                    r, g, b, _ = px[cx, cy]
                    px[cx, cy] = (r, g, b, 0)
    return rgba


def fit_cutout(rgba: Image.Image, target_size: int = 256, pad: int = 12) -> Image.Image:
    rgba = keep_primary_subject(rgba)
    bbox = rgba.getchannel("A").getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    inner = target_size - pad * 2
    rgba.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    out.alpha_composite(rgba, ((target_size - rgba.width) // 2, (target_size - rgba.height) // 2))
    return out


def main():
    # Remove old jpgs
    for old_jpg in OUT.glob("*.jpg"):
        old_jpg.unlink()

    count = 0
    for grid_path, names in GRIDS:
        with Image.open(grid_path) as src:
            gw, gh = src.size
            cw = gw / 3.0
            ch = gh / 3.0
            for r in range(3):
                for c in range(3):
                    left = int(round(c * cw))
                    top = int(round(r * ch))
                    right = int(round((c + 1) * cw))
                    bottom = int(round((r + 1) * ch))
                    tile = src.crop((left, top, right, bottom))
                    cutout = fit_cutout(remove_white_bg_floodfill(tile))
                    cutout.save(OUT / names[r][c], optimize=True)
                    count += 1
                    print(f"Saved {names[r][c]}")
    print(f"Done: {count} transparent cafe cutouts saved in {OUT}")


if __name__ == "__main__":
    main()
