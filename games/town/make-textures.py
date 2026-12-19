import math
import random

from PIL import Image, ImageDraw, ImageFilter

SIZE = 512
random.seed(20260815)


def grain(img, amount, sigma):
    n = Image.effect_noise((img.width, img.height), sigma)
    return Image.blend(img, n.convert('RGB'), amount)


def save(img, name):
    img = img.filter(ImageFilter.GaussianBlur(0.5))
    img.save('assets/' + name, 'JPEG', quality=86, optimize=True, progressive=True)


def make_brick():
    img = Image.new('RGB', (SIZE, SIZE), '#b3a08e')
    d = ImageDraw.Draw(img, 'RGBA')
    brick_h = 56
    palettes = [
        (140, 60, 44), (176, 86, 58), (188, 98, 66),
        (124, 49, 36), (160, 75, 51), (150, 68, 47)
    ]
    row = 0
    row_i = 0
    while row < SIZE:
        off = 0 if row_i % 2 == 0 else 73
        x = -160
        while x < SIZE + 160:
            w = random.randint(118, 150)
            h = brick_h - random.randint(0, 12)
            shade = random.randint(-20, 24)
            base = random.choice(palettes)
            r = min(255, max(0, base[0] + shade))
            g = min(255, max(0, base[1] + shade))
            b = min(255, max(0, base[2] + shade))
            d.rectangle([x + off, row, x + off + w, row + h], fill=(r, g, b, 255))
            d.line(
                [x + off + 1, row + 2, x + off + w - 2, row + 2],
                fill=(min(255, r + 46), min(255, g + 34), min(255, b + 28), 160),
                width=3
            )
            d.line(
                [x + off + 1, row + h - 1, x + off + w - 2, row + h - 1],
                fill=(max(0, r - 52), max(0, g - 40), max(0, b - 34), 200),
                width=3
            )
            for _ in range(5):
                sx = x + off + random.randint(4, max(5, w - 4))
                sy = row + random.randint(4, max(5, h - 4))
                d.point((sx, sy), fill=(max(0, r - 34), max(0, g - 26), max(0, b - 22)))
            x += w
        row += brick_h
        row_i += 1
    for _ in range(26):
        px = random.randint(0, SIZE)
        py = random.randint(0, SIZE)
        rad = random.randint(60, 220)
        alpha = random.randint(8, 16)
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=(52, 36, 28, alpha))
    return grain(img, 0.10, 60)


def make_glass():
    img = Image.new('RGB', (SIZE, SIZE))
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(SIZE):
        t = y / SIZE
        r = int(44 + 66 * t)
        g = int(102 + 60 * t)
        b = int(128 + 46 * t)
        d.line([0, y, SIZE, y], fill=(r, g, b))
    for i in range(-SIZE, SIZE, 26):
        alpha = int(18 + 20 * abs(math.sin(i * 0.012)))
        d.line([i, SIZE, i + SIZE, 0], fill=(255, 255, 255, alpha), width=7)
    for y in range(0, SIZE, 58):
        d.rectangle([0, y, SIZE, y + 7], fill=(34, 48, 58, 255))
    for x in range(0, SIZE, 76):
        d.rectangle([x, 0, x + 6, SIZE], fill=(34, 48, 58, 255))
    for _ in range(60):
        cx = random.randint(20, SIZE - 20)
        cy = random.randint(20, SIZE - 20)
        d.line([cx - 16, cy - 20, cx + 22, cy + 16], fill=(255, 255, 255, 26), width=6)
    return grain(img, 0.06, 40)


def make_gold():
    img = Image.new('RGB', (SIZE, SIZE))
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(SIZE):
        t = y / SIZE
        r = int(236 - 38 * t)
        g = int(198 - 74 * t)
        b = int(122 - 26 * t)
        d.line([0, y, SIZE, y], fill=(r, g, b))
    for x in range(0, SIZE, 128):
        d.rectangle([x, 0, x + 4, SIZE], fill=(96, 70, 22, 255))
    for _ in range(1600):
        y = random.randint(0, SIZE - 1)
        x = random.randint(0, SIZE - 1)
        length = random.randint(30, 160)
        d.line([x, y, x + length, y], fill=(255, 255, 255, random.randint(4, 12)))
    for y in range(180, 300):
        t = 1 - abs(y - 240) / 60
        d.line([0, y, SIZE, y], fill=(255, 240, 200, int(26 * t)))
    return grain(img, 0.05, 34)


def make_roof():
    img = Image.new('RGB', (SIZE, SIZE), '#59616b')
    d = ImageDraw.Draw(img, 'RGBA')
    for _ in range(26000):
        x = random.randint(0, SIZE - 1)
        y = random.randint(0, SIZE - 1)
        r = random.randint(1, 3)
        v = random.randint(78, 128)
        d.ellipse([x, y, x + r, y + r], fill=(v, v, v + random.randint(-6, 10), 200))
    for _ in range(90):
        px = random.randint(0, SIZE)
        py = random.randint(0, SIZE)
        rad = random.randint(30, 120)
        alpha = random.randint(10, 22)
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=(30, 32, 36, alpha))
    return grain(img, 0.08, 50)


def make_grass():
    img = Image.new('RGB', (SIZE, SIZE))
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(SIZE):
        t = y / SIZE
        r = int(104 - 26 * t)
        g = int(158 + 18 * t)
        b = int(74 - 10 * t)
        d.line([0, y, SIZE, y], fill=(r, g, b))
    for _ in range(9000):
        x = random.randint(0, SIZE - 1)
        y = random.randint(0, SIZE - 1)
        ang = random.uniform(-0.5, 0.5)
        ln = random.randint(4, 10)
        dx = int(ln * math.sin(ang))
        dy = int(ln * math.cos(ang))
        v = random.randint(-34, 30)
        d.line(
            [x, y, x + dx, y + dy],
            fill=(
                max(0, min(255, 130 + v)),
                max(0, min(255, 178 + v)),
                max(0, min(255, 84 + v)),
                120
            ),
            width=2
        )
    for _ in range(70):
        px = random.randint(0, SIZE)
        py = random.randint(0, SIZE)
        rad = random.randint(50, 200)
        alpha = random.randint(6, 14)
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=(40, 90, 30, alpha))
    return grain(img, 0.07, 46)


if __name__ == '__main__':
    import os
    os.makedirs('assets', exist_ok=True)
    save(make_brick(), 'facade-brick.jpg')
    save(make_glass(), 'facade-glass.jpg')
    save(make_gold(), 'facade-gold.jpg')
    save(make_roof(), 'roof.jpg')
    save(make_grass(), 'ground-grass.jpg')
    print('textures generated')
