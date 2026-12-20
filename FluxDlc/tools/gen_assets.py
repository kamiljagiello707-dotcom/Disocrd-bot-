#!/usr/bin/env python3
"""Generates the FluxDlc GUI textures (logo, snowflakes, glow, trees).

Everything is drawn supersampled and downscaled with LANCZOS, so edges are
anti-aliased. Several sizes are written for each texture, and the client picks
the one closest to the real on-screen pixel size (no pixelation at any GUI
scale).

Usage:  python3 tools/gen_assets.py
"""
import math
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(ROOT, "fonts")
OUT = os.path.join(ROOT, "..", "src", "main", "resources", "assets", "fluxdlc", "textures", "gui")
os.makedirs(OUT, exist_ok=True)

SS = 4  # supersampling factor


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def save_variants(img, name, widths):
    """Save `img` (already large) at each width in `widths`, plus .mcmeta (linear filtering)."""
    for w in widths:
        h = max(1, round(img.height * w / img.width))
        out = img.resize((w, h), Image.LANCZOS)
        path = os.path.join(OUT, f"{name}_{w}.png")
        out.save(path, optimize=True)
        with open(path + ".mcmeta", "w") as f:
            f.write('{"texture":{"blur":true,"clamp":true}}\n')
    print(f"{name}: {img.width}x{img.height} -> {widths}")


def save_single(img, name):
    path = os.path.join(OUT, f"{name}.png")
    img.save(path, optimize=True)
    with open(path + ".mcmeta", "w") as f:
        f.write('{"texture":{"blur":true,"clamp":true}}\n')
    print(f"{name}: {img.width}x{img.height}")


def white_with_alpha(mask, shade=None):
    """RGBA image: white (or `shade` grayscale image) colour, `mask` as alpha."""
    rgb = shade if shade is not None else Image.new("L", mask.size, 255)
    return Image.merge("RGBA", (rgb, rgb, rgb, mask))


def vertical_gradient(size, top, bottom):
    w, h = size
    g = Image.new("L", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        g.putpixel((0, y), round(top + (bottom - top) * t))
    return g.resize((w, h))


# --------------------------------------------------------------------------- mark
def rounded_rect_mask(size, box, radius, width=None):
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    if width is None:
        d.rounded_rectangle(box, radius, fill=255)
    else:
        d.rounded_rectangle(box, radius, outline=255, width=width)
    return m


def snow_cap(size, box, radius, stroke):
    """Lumpy snow cap that hugs the top edge of the rounded square, with drips."""
    x0, y0, x1, y1 = box
    w = x1 - x0
    grow = stroke * 0.9
    body = rounded_rect_mask(size, (x0 - grow, y0 - grow, x1 + grow, y1 + grow), radius + grow)
    # keep only a wavy band at the top
    band = Image.new("L", size, 0)
    d = ImageDraw.Draw(band)
    pts = [(x0 - w, 0)]
    steps = 120
    for i in range(steps + 1):
        t = i / steps
        x = x0 - grow + (w + 2 * grow) * t
        depth = w * 0.085 + math.sin(t * math.pi * 4.0 + 0.4) * w * 0.012 + math.sin(t * math.pi * 9.0) * w * 0.005
        pts.append((x, y0 + depth))
    pts.append((x1 + w, 0))
    d.polygon(pts, fill=255)
    cap = ImageChops.multiply(body, band)
    d = ImageDraw.Draw(cap)
    # lumps on top (snow piled above the edge)
    for cx, r in [(0.12, 0.060), (0.27, 0.075), (0.45, 0.068), (0.62, 0.080), (0.80, 0.066), (0.92, 0.050)]:
        x = x0 + w * cx
        rr = w * r
        top = y0 - grow * 0.4
        d.ellipse((x - rr * 1.3, top - rr * 0.55, x + rr * 1.3, top + rr * 1.1), fill=255)
    cap = ImageChops.multiply(cap, rounded_rect_mask(size, (x0 - grow * 1.4, y0 - w * 0.2, x1 + grow * 1.4, y1), radius + grow))
    d = ImageDraw.Draw(cap)
    # drips hanging into the dark interior
    for cx, length, rad in [(0.24, 0.12, 0.026), (0.37, 0.06, 0.020), (0.58, 0.15, 0.028), (0.76, 0.08, 0.022)]:
        x = x0 + w * cx
        top = y0 + w * 0.06
        bot = top + w * length
        rr = w * rad
        d.rounded_rectangle((x - rr, top, x + rr, bot), rr, fill=255)
        d.ellipse((x - rr * 1.25, bot - rr * 2.0, x + rr * 1.25, bot + rr * 0.45), fill=255)
    return cap.filter(ImageFilter.GaussianBlur(w * 0.0015))


def bezier(p0, p1, p2, n=48):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
                    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]))
    return out


def santa_hat(size, anchor, W, angle):
    """Monochrome santa hat; `anchor` is where the middle of the fur band sits."""
    W = int(W)
    hat = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    P = lambda x, y: (x * W, y * W)
    body = (bezier(P(0.17, 0.68), P(0.20, 0.18), P(0.60, 0.13))
            + bezier(P(0.60, 0.13), P(0.88, 0.12), P(0.92, 0.42))
            + bezier(P(0.92, 0.42), P(0.74, 0.34), P(0.80, 0.68)))
    bm = Image.new("L", (W, W), 0)
    ImageDraw.Draw(bm).polygon(body, fill=255)
    # shading: lighter on the left, darker towards the drooping right side
    sh = Image.new("L", (W, W), 0)
    shd = ImageDraw.Draw(sh)
    for i in range(W):
        shd.line((i, 0, i, W), fill=round(215 - 95 * (i / W) ** 1.6))
    fold = Image.new("L", (W, W), 0)
    ImageDraw.Draw(fold).ellipse(P(0.55, 0.25) + P(1.05, 0.75), fill=110)
    fold = fold.filter(ImageFilter.GaussianBlur(W * 0.05))
    sh = ImageChops.subtract(sh, fold)
    hat.alpha_composite(Image.merge("RGBA", (sh, sh, sh, bm)))
    d = ImageDraw.Draw(hat)
    # fur band and pompom
    d.rounded_rectangle(P(0.08, 0.62) + P(0.92, 0.80), W * 0.09, fill=(250, 250, 250, 255))
    d.ellipse(P(0.83, 0.33) + P(1.0, 0.50), fill=(255, 255, 255, 255))
    # soft shadow under the band so it separates from the body
    shadow = Image.new("L", (W, W), 0)
    ImageDraw.Draw(shadow).rounded_rectangle(P(0.12, 0.60) + P(0.88, 0.64), W * 0.02, fill=90)
    shadow = ImageChops.multiply(shadow.filter(ImageFilter.GaussianBlur(W * 0.012)), bm)
    hat.alpha_composite(Image.merge("RGBA", (Image.new("L", (W, W), 0),) * 3 + (shadow,)))
    d.rounded_rectangle(P(0.08, 0.63) + P(0.92, 0.80), W * 0.09, fill=(250, 250, 250, 255))
    hat = hat.rotate(angle, resample=Image.BICUBIC, expand=True)
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    # band centre in the rotated image
    c = hat.width / 2
    ax, ay = 0.5 * W - W / 2, 0.71 * W - W / 2
    a = math.radians(-angle)
    rx, ry = ax * math.cos(a) - ay * math.sin(a), ax * math.sin(a) + ay * math.cos(a)
    layer.alpha_composite(hat, (int(anchor[0] - c - rx), int(anchor[1] - c - ry)))
    return layer


def make_mark(px):
    """The FluxDlc 'F' mark with snow cap and santa hat. px = final canvas edge."""
    S = px * SS
    size = (S, S)
    rng = random.Random(7)
    pad = S * 0.15
    box = (pad, S * 0.27, S - pad, S * 0.97)
    radius = (box[2] - box[0]) * 0.28
    stroke = int(S * 0.045)
    ring = rounded_rect_mask(size, box, radius, stroke)
    # F glyph
    f = Image.new("L", size, 0)
    fd = ImageDraw.Draw(f)
    fnt = font("Poppins-Black.ttf", int(S * 0.50))
    bbox = fd.textbbox((0, 0), "F", font=fnt)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    cx = (box[0] + box[2]) / 2
    cy = (box[1] + box[3]) / 2
    fd.text((cx - tw / 2 - bbox[0] + S * 0.01, cy - th / 2 - bbox[1] + S * 0.02), "F", font=fnt, fill=255)
    # speed lines ("flux") to the left of F's arms
    lw = int(S * 0.028)
    for yy, x_len in [(0.41, 0.10), (0.535, 0.07)]:
        y = box[1] + (box[3] - box[1]) * yy
        x_end = cx - tw / 2 - S * 0.035
        fd.rounded_rectangle((x_end - S * x_len, y - lw / 2, x_end, y + lw / 2), lw / 2, fill=255)
    cap = snow_cap(size, box, radius, stroke)
    mask = ImageChops.lighter(ImageChops.lighter(ring, f), cap)
    shade = vertical_gradient(size, 255, 214)
    img = white_with_alpha(mask, shade)
    # The snow cap is pure white
    capimg = white_with_alpha(cap)
    img.alpha_composite(capimg)
    hat = santa_hat(size, (box[2] - S * 0.13, box[1] + S * 0.01), S * 0.36, -22)
    img.alpha_composite(hat)
    return img  # supersampled (px * SS); callers downscale


# --------------------------------------------------------------------------- logo
def make_logo():
    H = 360 * SS
    mark = make_mark(360)  # S = 1440
    word_font = font("Poppins-ExtraBold.ttf", int(H * 0.50))
    dlc_font = font("Poppins-Medium.ttf", int(H * 0.50))
    tmp = Image.new("L", (10, 10))
    td = ImageDraw.Draw(tmp)
    b1 = td.textbbox((0, 0), "Flux", font=word_font)
    b2 = td.textbbox((0, 0), "Dlc", font=dlc_font)
    gap = int(H * 0.02)
    word_w = (b1[2] - b1[0]) + gap + (b2[2] - b2[0])
    mark_w = int(H * 1.0)
    W = mark_w + int(H * 0.04) + word_w + int(H * 0.08)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(mark.resize((mark_w, mark_w), Image.LANCZOS), (0, 0))
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    x = mark_w + int(H * 0.04)
    baseline_y = H * 0.5
    ty = baseline_y - (b1[1] + b1[3]) / 2 + H * 0.03
    d.text((x - b1[0], ty), "Flux", font=word_font, fill=255)
    x2 = x + (b1[2] - b1[0]) + gap
    dlc = Image.new("L", (W, H), 0)
    ImageDraw.Draw(dlc).text((x2 - b2[0], ty), "Dlc", font=dlc_font, fill=255)
    flux_rgba = white_with_alpha(m, vertical_gradient((W, H), 255, 205))
    dlc_rgba = white_with_alpha(dlc, vertical_gradient((W, H), 200, 150))
    canvas.alpha_composite(flux_rgba)
    canvas.alpha_composite(dlc_rgba)
    bbox = canvas.getbbox()
    canvas = canvas.crop((0, 0, bbox[2] + int(H * 0.03), H))
    return canvas


def make_glow_from(img, blur_ratio):
    a = img.split()[3]
    pad = int(img.height * 0.35)
    big = Image.new("L", (img.width + pad * 2, img.height + pad * 2), 0)
    big.paste(a, (pad, pad))
    small = big.resize((big.width // 4, big.height // 4), Image.LANCZOS)
    small = small.filter(ImageFilter.GaussianBlur(small.height * blur_ratio))
    return white_with_alpha(small), pad


# --------------------------------------------------------------------------- snow
def make_snowflake(kind, px):
    S = px * SS
    img = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(img)
    c = S / 2
    R = S * 0.46
    w = max(2, int(S * (0.055 if kind != 2 else 0.07)))

    def line(a, r0, r1, width):
        x0, y0 = c + math.cos(a) * r0, c + math.sin(a) * r0
        x1, y1 = c + math.cos(a) * r1, c + math.sin(a) * r1
        d.line((x0, y0, x1, y1), fill=255, width=width)
        for (x, y) in ((x0, y0), (x1, y1)):
            d.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=255)

    def branch(a, at, length, spread, width):
        bx, by = c + math.cos(a) * at, c + math.sin(a) * at
        for s in (-1, 1):
            b = a + s * spread
            ex, ey = bx + math.cos(b) * length, by + math.sin(b) * length
            d.line((bx, by, ex, ey), fill=255, width=width)
            d.ellipse((ex - width / 2, ey - width / 2, ex + width / 2, ey + width / 2), fill=255)

    for i in range(6):
        a = i * math.pi / 3 - math.pi / 2
        line(a, 0, R, w)
        if kind == 0:
            branch(a, R * 0.55, R * 0.30, math.radians(45), int(w * 0.85))
            branch(a, R * 0.80, R * 0.16, math.radians(45), int(w * 0.8))
        elif kind == 1:
            branch(a, R * 0.38, R * 0.22, math.radians(60), int(w * 0.85))
            branch(a, R * 0.62, R * 0.26, math.radians(35), int(w * 0.85))
        else:
            branch(a, R * 0.50, R * 0.20, math.radians(50), int(w * 0.9))
    if kind == 2:
        d.regular_polygon((c, c, R * 0.22), 6, fill=255)
    else:
        d.ellipse((c - w, c - w, c + w, c + w), fill=255)
    rgba = white_with_alpha(img)
    return rgba.resize((px, px), Image.LANCZOS)


def make_radial(px, power=2.0, inner=0.0):
    img = Image.new("L", (px, px), 0)
    c = (px - 1) / 2
    pix = img.load()
    for y in range(px):
        for x in range(px):
            r = math.hypot(x - c, y - c) / (px / 2)
            if r >= 1:
                v = 0
            elif r <= inner:
                v = 1
            else:
                t = (r - inner) / (1 - inner)
                v = (1 - t) ** power
            pix[x, y] = round(255 * v)
    return white_with_alpha(img)


# --------------------------------------------------------------------------- trees
def make_tree(px_h, seed):
    rng = random.Random(seed)
    S = px_h * SS
    W = int(S * 0.64)
    tree = Image.new("L", (W, S), 0)
    snow = Image.new("L", (W, S), 0)
    d = ImageDraw.Draw(tree)
    sd = ImageDraw.Draw(snow)
    cx = W / 2
    tiers = 5
    top = S * 0.02
    trunk_top = S * 0.86
    for i in range(tiers):
        y_top = top + (trunk_top - top) * (i / tiers) * 0.74
        y_bot = top + (trunk_top - top) * (0.30 + 0.70 * (i + 1) / tiers)
        half = W * (0.17 + 0.32 * (i + 1) / tiers) * (0.95 + rng.random() * 0.1)
        n = 6
        bottom = []
        for k in range(n + 1):
            x = cx + half - 2 * half * (k / n)
            sag = (S * 0.022) if k % 2 else 0.0
            bottom.append((x, y_bot - sag))
        d.polygon([(cx, y_top)] + bottom, fill=255)
        # snow: same triangle, shorter, scalloped lower edge
        sh = (y_bot - y_top) * 0.36
        shalf = half * 0.36
        sbot = []
        m = 5
        for k in range(m + 1):
            x = cx + shalf - 2 * shalf * (k / m)
            y = y_top + sh + (S * 0.018 if k % 2 else -S * 0.004) + math.sin(k * 1.7 + seed) * S * 0.006
            sbot.append((x, y))
        sd.polygon([(cx, y_top - S * 0.004)] + sbot, fill=255)
    d.rectangle((cx - W * 0.05, trunk_top - S * 0.06, cx + W * 0.05, S), fill=255)
    snow = ImageChops.multiply(snow, tree)
    shade = vertical_gradient((W, S), 64, 34)
    shade = Image.composite(Image.new("L", (W, S), 238), shade, snow)
    return Image.merge("RGBA", (shade, shade, shade, tree))


def make_hat_texture():
    """64x32 texture for the 3D santa hat: white fur on top, light-grey body below (flat, no pixel noise)."""
    img = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 63, 15), fill=(246, 246, 248, 255))
    d.rectangle((0, 16, 63, 31), fill=(196, 196, 202, 255))
    path = os.path.join(OUT, "santa_hat.png")
    img.save(path)
    print("santa_hat: 64x32")


def main():
    make_hat_texture()
    # Logo + glow
    logo = make_logo()
    save_variants(logo, "logo", [384, 576, 768, 1152, 1536])
    glow, _ = make_glow_from(logo, 0.06)  # padded by 0.35 * logo height on each side
    save_single(glow, "logo_glow")
    mark = make_mark(256)
    save_variants(mark, "mark", [96, 192, 384, 768])
    mglow, _ = make_glow_from(mark, 0.08)
    save_single(mglow, "mark_glow")
    # Snow
    for k in range(3):
        big = make_snowflake(k, 256)
        save_variants(big, f"flake{k}", [32, 64, 128, 256])
    save_single(make_radial(128, 2.2), "glow")
    save_single(make_radial(64, 1.2, 0.35), "dot")
    # Trees
    for i in range(2):
        t = make_tree(360, i)
        save_variants(t, f"tree{i}", [96, 192, 384])
    # Preview for humans
    prev = Image.new("RGBA", (logo.width // 2 + 40, logo.height // 2 + 40), (8, 8, 8, 255))
    lw = logo.resize((logo.width // 2, logo.height // 2), Image.LANCZOS)
    prev.alpha_composite(lw, (20, 20))
    prev.convert("RGB").save(os.path.join(ROOT, "logo_preview.png"))


if __name__ == "__main__":
    main()
