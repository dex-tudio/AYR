"""Draws the app icon (DESIGN.md 아이콘): a blue falling price line and ▼ on black, 1024×1024 RGB without alpha.

Run from the repository root: python scripts/make-icon.py
"""
from PIL import Image, ImageDraw

SIZE = 1024
SCALE = 4  # drawn larger, then shrunk, for smooth edges
BG = (0x0B, 0x0B, 0x0C)
FALL = (0x4D, 0x8B, 0xFF)
OUT = "iOS/Assets.xcassets/AppIcon.appiconset/AppIcon.png"

big = SIZE * SCALE
image = Image.new("RGB", (big, big), BG)
draw = ImageDraw.Draw(image)
s = lambda value: int(value * SCALE)

# A falling price line: small bounces on the way down. Line width 96/1024 is 17/180, above the 12/180 floor.
width = 96
points = [(150, 250), (330, 410), (430, 340), (610, 560), (700, 500), (860, 720)]
draw.line([(s(x), s(y)) for x, y in points], fill=FALL, width=s(width), joint="curve")
# Round caps and joins: a disc at every point.
for x, y in points:
    r = width / 2
    draw.ellipse([s(x - r), s(y - r), s(x + r), s(y + r)], fill=FALL)
# The ▼ under the end of the line.
draw.polygon([(s(700), s(800)), (s(900), s(800)), (s(800), s(930))], fill=FALL)

icon = image.resize((SIZE, SIZE), Image.LANCZOS)
assert icon.size == (SIZE, SIZE) and icon.mode == "RGB", (icon.size, icon.mode)
icon.save(OUT, optimize=True)
print(OUT, icon.size, icon.mode)
