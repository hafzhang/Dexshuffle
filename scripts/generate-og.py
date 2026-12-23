#!/usr/bin/env python3
"""Generate 1200x630 Open Graph images for the five pages (no external assets)."""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og"
OUT.mkdir(parents=True, exist_ok=True)

PAGES = [
    ("home", "Random Pokémon Generator", "Pick one random Pokémon from all 1,025 species."),
    ("pokemon-generator", "Pokémon Generator", "Filter by generation, type, stats and ability. Draw 1, 6 or 12."),
    ("pokemon-wheel-spinner", "Pokémon Wheel Spinner", "Spin an 8, 12, 16 or 24 slot wheel for a random Pokémon."),
    ("which-pokemon-are-you", "Which Pokémon Are You?", "A 10-question personality quiz with a random Pokémon result."),
    ("pokemon-name-generator", "Pokémon Name Generator", "Mix prefixes and roots into 10 original Pokémon-style names."),
]

WIDTH, HEIGHT = 1200, 630


def load_font(size: int, bold: bool = True):
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                continue
    return ImageFont.load_default()


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def make_gradient() -> Image.Image:
    image = Image.new("RGB", (WIDTH, HEIGHT), "#f7f7fb")
    draw = ImageDraw.Draw(image)
    for y in range(HEIGHT):
        t = y / (HEIGHT - 1)
        r = int(247 + (238 - 247) * t)
        g = int(247 + (240 - 247) * t)
        b = int(251 + (255 - 251) * t)
        draw.line([(0, y), (WIDTH, y)], fill=(r, g, b))
    return image


def generate(slug: str, title: str, subtitle: str) -> None:
    image = make_gradient()
    draw = ImageDraw.Draw(image)

    # Soft decorative circles
    draw.ellipse([(860, -180), (1320, 280)], fill=(79, 70, 229))
    draw.ellipse([(980, 320), (1260, 600)], fill=(245, 158, 11))
    draw.ellipse([(-160, 430), (180, 770)], fill=(224, 231, 255))

    # Card
    card = [64, 64, WIDTH - 64, HEIGHT - 64]
    draw.rounded_rectangle(card, radius=36, fill=(255, 255, 255), outline=(228, 230, 240), width=2)

    # Brand mark
    draw.rounded_rectangle([112, 112, 176, 176], radius=18, fill=(79, 70, 229))
    draw.line([(128, 138), (158, 138)], fill="white", width=5)
    draw.line([(150, 130), (160, 138), (150, 146)], fill="white", width=5)
    draw.line([(160, 154), (130, 154)], fill="white", width=5)
    draw.line([(138, 146), (128, 154), (138, 162)], fill="white", width=5)

    brand_font = load_font(34, bold=True)
    draw.text((194, 124), "DexShuffle", font=brand_font, fill=(23, 26, 43))

    title_font = load_font(68, bold=True)
    sub_font = load_font(32, bold=False)
    pill_font = load_font(24, bold=True)

    lines = wrap_text(draw, title, title_font, 880)
    y = 228
    for line in lines[:2]:
        draw.text((112, y), line, font=title_font, fill=(23, 26, 43))
        y += 80

    y += 12
    sub_lines = wrap_text(draw, subtitle, sub_font, 880)
    for line in sub_lines[:3]:
        draw.text((112, y), line, font=sub_font, fill=(91, 96, 120))
        y += 44

    # Pills
    pills = ["Free", "No signup", "Instant", "Unofficial fan tool"]
    x = 112
    for label in pills:
        text_width = int(draw.textlength(label, font=pill_font))
        draw.rounded_rectangle([x, 510, x + text_width + 36, 558], radius=24, fill=(238, 240, 255))
        draw.text((x + 18, 519), label, font=pill_font, fill=(79, 70, 229))
        x += text_width + 48

    image.save(OUT / f"{slug}.png", "PNG", optimize=True)
    print(f"[og] public/og/{slug}.png")


if __name__ == "__main__":
    for slug, title, subtitle in PAGES:
        generate(slug, title, subtitle)
