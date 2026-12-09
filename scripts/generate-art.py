"""Renders Interact's "Voiced Current" artwork (see assets/art/ART.md).

Each ribbon is built from a few hundred hair-fine strands splatted into a float
buffer, lit by how much the twisting surface faces the viewer, then composited
over a grained night-blue ground. Deterministic: same seeds, same pixels.

Usage:  python scripts/generate-art.py [only-this-name ...]
Needs:  numpy, scipy, pillow
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'art')
TAU = np.pi * 2


def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float64) / 255


def ramp(stops, v):
    pos = np.array([p for p, _ in stops])
    cols = np.array([hexrgb(c) for _, c in stops])
    return np.stack([np.interp(v, pos, cols[:, k]) for k in range(3)], axis=-1)


def splat(h, w, x, y, vals):
    """Bilinear splat of per-point values (n, C) into an (h, w, C) buffer."""
    x0 = np.floor(x).astype(np.int64)
    y0 = np.floor(y).astype(np.int64)
    fx, fy = x - x0, y - y0
    c = vals.shape[1]
    buf = np.zeros((h * w, c))
    for dx, dy, wt in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)),
                       (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
        xi, yi = x0 + dx, y0 + dy
        m = (xi >= 0) & (xi < w) & (yi >= 0) & (yi < h)
        idx = yi[m] * w + xi[m]
        for k in range(c):
            buf[:, k] += np.bincount(idx, weights=vals[m, k] * wt[m], minlength=h * w)
    return buf.reshape(h, w, c)


def ground(h, w, top, bottom, blooms, seed):
    yy, xx = np.mgrid[0:h, 0:w]
    v = (yy / (h - 1))[..., None]
    img = hexrgb(top) * (1 - v) + hexrgb(bottom) * v
    for bx, by, r, col, k in blooms:
        d2 = ((xx - bx * w) ** 2 + (yy - by * h) ** 2) / (r * max(w, h)) ** 2
        g = np.exp(-d2)[..., None] * k
        img = 1 - (1 - img) * (1 - hexrgb(col) * g)
    return img


def ribbon(h, w, center, halfw, twist, sheen, palette, strands=360, samples=7000, seed=0):
    """Returns (color_acc, density) for one twisting ribbon."""
    t = np.linspace(0, 1, samples)
    cx, cy = center(t)
    cx, cy = cx * w, cy * h
    gx, gy = np.gradient(cx), np.gradient(cy)
    seg = np.hypot(gx, gy) + 1e-9
    nx, ny = -gy / seg, gx / seg
    hw = halfw(t) * min(w, h)
    phi = twist(t)
    cosp = np.cos(phi)
    sh = sheen(t)

    s = np.linspace(-1, 1, strands)[:, None]
    off = hw[None, :] * s * cosp[None, :]
    # A slight cylindrical bow so the edges curl back like real fabric.
    bow = hw[None, :] * 0.025 * (s ** 2) * np.sin(phi)[None, :]
    px = (cx[None, :] + nx[None, :] * off - ny[None, :] * bow).ravel()
    py = (cy[None, :] + ny[None, :] * off + nx[None, :] * bow).ravel()

    facing = np.abs(cosp)[None, :] * np.ones_like(s)
    across = s * np.sign(cosp + 1e-9)[None, :]
    light = 0.06 + 0.50 * facing ** 1.3 + 0.20 * across
    spec = np.exp(-((across - sh[None, :]) ** 2) / (2 * 0.055 ** 2)) * facing ** 3
    soft = np.exp(-((across - sh[None, :]) ** 2) / (2 * 0.22 ** 2)) * facing ** 2 * 0.18
    rim = np.exp(-((np.abs(s) - 1) ** 2) / (2 * 0.02 ** 2)) * 0.18
    fold = np.exp(-(cosp[None, :] ** 2) / (2 * 0.05 ** 2)) * 0.3
    # Silk striations: a slow random value per strand, so the surface has grain.
    rng = np.random.default_rng(seed)
    stri = gaussian_filter(rng.normal(0, 1, strands), 1.2)
    stri = (stri / (np.abs(stri).max() + 1e-9))[:, None] * 0.05
    val = np.clip(light + 0.9 * spec + soft + rim + fold + stri, 0, 1).ravel()

    # Weight each point by the area it stands for, so density reads as coverage.
    area = (2 * hw[None, :] * np.abs(cosp)[None, :] / strands) * seg[None, :]
    wt = (area + 0.02 * seg[None, :] * np.ones_like(s)).ravel()

    cols = ramp(palette, val) * wt[:, None]
    acc = splat(h, w, px, py, np.concatenate([cols, wt[:, None]], axis=1))
    return acc[..., :3], acc[..., 3]


def lay(img, acc, dens, opacity=0.96, glow=0.3, glow_sigma=0.03):
    h, w = dens.shape
    d = gaussian_filter(dens, 0.85)
    a = gaussian_filter(acc, (0.85, 0.85, 0))
    col = a / np.maximum(d, 1e-6)[..., None]
    cov = (1 - np.exp(-3.4 * d)) * opacity
    out = img * (1 - cov[..., None]) + col * cov[..., None]
    gs = glow_sigma * max(w, h)
    g = gaussian_filter(a, (gs, gs, 0)) * glow
    return 1 - (1 - out) * (1 - np.clip(g, 0, 1))


def finish(img, seed, grain=0.011):
    rng = np.random.default_rng(seed)
    n = rng.normal(0, grain, img.shape[:2])[..., None]
    img = np.clip(img + n, 0, 1)
    dither = rng.uniform(-0.5, 0.5, img.shape) / 255
    return (np.clip(img + dither, 0, 1) * 255 + 0.5).astype(np.uint8)


def circle_mask(size, ss=4):
    big = size * ss
    yy, xx = np.mgrid[0:big, 0:big]
    r = big / 2
    m = (((xx + 0.5 - r) ** 2 + (yy + 0.5 - r) ** 2) <= r * r).astype(np.float64)
    return m.reshape(size, ss, size, ss).mean(axis=(1, 3))


def save(name, arr, size=None):
    os.makedirs(OUT, exist_ok=True)
    im = Image.fromarray(arr)
    if size:
        im = im.resize((size, size), Image.LANCZOS)
    if im.mode == 'RGB':
        # Heroes have no transparency: a high-quality JPEG is a tenth the size.
        path = os.path.join(OUT, name + '.jpg')
        im.save(path, quality=88, optimize=True, progressive=True, subsampling=0)
    else:
        path = os.path.join(OUT, name + '.png')
        im.save(path, optimize=True)
    arr = np.asarray(im)
    print('wrote', os.path.normpath(path), arr.shape[1], 'x', arr.shape[0])


# ─── Palettes ────────────────────────────────────────────────────────────────

COBALT = [(0, '#040C3A'), (0.3, '#0B2AA0'), (0.55, '#1450F5'), (0.8, '#6E9BFF'), (0.93, '#CFDDFF'), (1, '#FFFFFF')]
ICE    = [(0, '#0A1C6B'), (0.35, '#2F63E8'), (0.65, '#8FB2FF'), (0.88, '#E4ECFF'), (1, '#FFFFFF')]


def wave(t, *terms):
    return sum(a * np.sin(TAU * (f * t + p)) for a, f, p in terms)


# ─── Heroes ──────────────────────────────────────────────────────────────────

def hero(name, size, seed, ribbons, blooms):
    w, h = size
    img = ground(h, w, '#020822', '#061452', blooms, seed)
    for rb in ribbons:
        acc, dens = ribbon(h, w, **rb['shape'], palette=rb['palette'], seed=seed)
        img = lay(img, acc, dens, opacity=rb.get('opacity', 0.96), glow=rb.get('glow', 0.5) * 0.55)
    save(name, finish(img, seed))


HEROES = {
    # Two voices crossing: the dominant current and the answer.
    'hero-trainer': lambda: hero('hero-trainer', (1290, 1290), 11, [
        dict(palette=ICE, opacity=0.82, glow=0.35, shape=dict(
            center=lambda t: (-0.15 + 1.3 * t, 0.30 + 0.34 * t + wave(t, (0.07, 0.9, 0.15))),
            halfw=lambda t: 0.07 + 0.05 * np.sin(np.pi * t),
            twist=lambda t: 0.6 + TAU * 1.15 * t,
            sheen=lambda t: 0.35 * np.sin(TAU * (1.2 * t + 0.1)))),
        dict(palette=COBALT, opacity=0.97, glow=0.6, shape=dict(
            center=lambda t: (-0.2 + 1.4 * t, 0.86 - 0.52 * t + wave(t, (0.08, 0.75, 0.6))),
            halfw=lambda t: 0.13 + 0.07 * np.sin(np.pi * t) ** 2,
            twist=lambda t: 1.9 + TAU * 1.45 * t + 0.5 * np.sin(TAU * 0.6 * t),
            sheen=lambda t: 0.45 * np.sin(TAU * (0.9 * t + 0.35)))),
    ], [(0.72, 0.28, 0.45, '#1450F5', 0.32), (0.15, 0.85, 0.35, '#2B3FD6', 0.35)]),

    # One long current rising: growth.
    'hero-learn': lambda: hero('hero-learn', (1290, 1290), 23, [
        dict(palette=COBALT, opacity=0.96, glow=0.55, shape=dict(
            center=lambda t: (-0.1 + 1.2 * t, 0.92 - 0.75 * t + wave(t, (0.11, 1.1, 0.0))),
            halfw=lambda t: 0.09 + 0.09 * np.sin(np.pi * t),
            twist=lambda t: 0.3 + TAU * 1.8 * t,
            sheen=lambda t: 0.4 * np.sin(TAU * (1.4 * t + 0.2)))),
        dict(palette=ICE, opacity=0.7, glow=0.3, shape=dict(
            center=lambda t: (-0.1 + 1.2 * t, 1.0 - 0.6 * t + wave(t, (0.09, 1.3, 0.4))),
            halfw=lambda t: 0.025 + 0.02 * np.sin(np.pi * t),
            twist=lambda t: TAU * 2.6 * t,
            sheen=lambda t: 0.3 * np.sin(TAU * 2 * t))),
    ], [(0.8, 0.2, 0.5, '#1450F5', 0.35)]),

    # A steep, tight climb: effort.
    'hero-challenges': lambda: hero('hero-challenges', (1290, 1290), 37, [
        dict(palette=ICE, opacity=0.75, glow=0.3, shape=dict(
            center=lambda t: (0.05 + 0.95 * t + wave(t, (0.05, 1.5, 0.3)), 1.08 - 1.15 * t),
            halfw=lambda t: 0.05 + 0.03 * np.sin(np.pi * t),
            twist=lambda t: TAU * 2.2 * t,
            sheen=lambda t: 0.4 * np.sin(TAU * 1.6 * t))),
        dict(palette=COBALT, opacity=0.97, glow=0.6, shape=dict(
            center=lambda t: (-0.15 + 1.3 * t, 0.95 - 0.8 * t ** 1.3 + wave(t, (0.06, 1.6, 0.5))),
            halfw=lambda t: 0.12 + 0.05 * np.sin(np.pi * t),
            twist=lambda t: 1.2 + TAU * 2.1 * t,
            sheen=lambda t: 0.45 * np.sin(TAU * (1.1 * t + 0.5)))),
    ], [(0.3, 0.25, 0.4, '#1450F5', 0.3)]),

    # A loop returning on itself: your own record.
    'hero-profile': lambda: hero('hero-profile', (1290, 1290), 41, [
        dict(palette=COBALT, opacity=0.96, glow=0.55, shape=dict(
            center=lambda t: (0.55 + 0.42 * np.cos(TAU * (0.85 * t + 0.55)) + 0.25 * (t - 0.5),
                              0.52 + 0.30 * np.sin(TAU * (0.85 * t + 0.55)) - 0.15 * (t - 0.5)),
            halfw=lambda t: 0.06 + 0.08 * np.sin(np.pi * t),
            twist=lambda t: 0.8 + TAU * 1.6 * t,
            sheen=lambda t: 0.4 * np.sin(TAU * (1.3 * t + 0.1)))),
    ], [(0.55, 0.5, 0.4, '#1450F5', 0.32)]),
}


# ─── Speaker portraits: each character's voice as a ribbon in a medallion ─────

def portrait(name, seed, bg, palette, accent, shape, size=600):
    img = ground(size, size, bg[0], bg[1], [(0.75, 0.2, 0.5, accent, 0.28), (0.15, 0.9, 0.45, bg[2], 0.35)], seed)
    acc, dens = ribbon(size, size, **shape, palette=palette, strands=300, samples=5000, seed=seed)
    img = lay(img, acc, dens, opacity=0.97, glow=0.28)
    rgb = finish(img, seed, grain=0.009)
    a = (circle_mask(size) * 255 + 0.5).astype(np.uint8)
    save(name, np.dstack([rgb, a]), size=360)


def speaker(accent_shadow):
    # Cobalt body with the character's one foreign note laid into the shadows.
    return [(0, '#040C3A'), (0.22, accent_shadow), (0.5, '#1450F5'), (0.78, '#7FA6FF'), (0.93, '#DDE7FF'), (1, '#FFFFFF')]


PORTRAITS = {
    # Marcus, hiring manager: controlled, deliberate, few folds.
    'speaker-marcus': lambda: portrait('speaker-marcus', 101, ('#06103F', '#0A1A5C', '#1B2F80'),
        speaker('#1C2C78'), '#3A6BFF', dict(
            center=lambda t: (-0.1 + 1.2 * t, 0.62 - 0.22 * t + wave(t, (0.05, 0.7, 0.2))),
            halfw=lambda t: 0.248 + 0.042 * np.sin(np.pi * t),
            twist=lambda t: 0.4 + TAU * 0.8 * t,
            sheen=lambda t: 0.35 * np.sin(TAU * (0.7 * t + 0.2)))),
    # Dana, product director: quick and crisp, violet edge.
    'speaker-dana': lambda: portrait('speaker-dana', 202, ('#0B0A45', '#1A1270', '#3A1F9E'),
        speaker('#5B32E0'), '#7B5CFF', dict(
            center=lambda t: (-0.1 + 1.2 * t, 0.72 - 0.45 * t + wave(t, (0.06, 1.4, 0.0))),
            halfw=lambda t: 0.171 + 0.056 * np.sin(np.pi * t),
            twist=lambda t: 1.0 + TAU * 2.0 * t,
            sheen=lambda t: 0.4 * np.sin(TAU * (1.5 * t + 0.3)))),
    # Alex, stranger in line: loose and wandering, sky blue.
    'speaker-alex': lambda: portrait('speaker-alex', 303, ('#05183F', '#0A2C66', '#0E5A8A'),
        speaker('#1A8FD6'), '#38BDF8', dict(
            center=lambda t: (-0.1 + 1.2 * t, 0.45 + wave(t, (0.16, 0.9, 0.1))),
            halfw=lambda t: 0.155 + 0.070 * np.sin(np.pi * t),
            twist=lambda t: 0.2 + TAU * 1.1 * t + 0.8 * np.sin(TAU * 0.5 * t),
            sheen=lambda t: 0.35 * np.sin(TAU * (1.0 * t + 0.6)))),
    # Sam, party guest: warm and bouncy, coral heart.
    'speaker-sam': lambda: portrait('speaker-sam', 404, ('#0A0F45', '#1A1A66', '#5A2A6E'),
        speaker('#E0655A'), '#FF8A65', dict(
            center=lambda t: (-0.1 + 1.2 * t, 0.55 + wave(t, (0.13, 1.6, 0.25)) - 0.1 * t),
            halfw=lambda t: 0.186 + 0.070 * np.sin(np.pi * t),
            twist=lambda t: 0.9 + TAU * 1.5 * t,
            sheen=lambda t: 0.4 * np.sin(TAU * (1.2 * t + 0.1)))),
    # Chris, coworker with a hard talk: tense, tight twists, amber ember.
    'speaker-chris': lambda: portrait('speaker-chris', 505, ('#070B33', '#121650', '#4A2A1E'),
        speaker('#C9731C'), '#F5A524', dict(
            center=lambda t: (-0.1 + 1.2 * t, 0.40 + 0.25 * t + wave(t, (0.04, 2.2, 0.0))),
            halfw=lambda t: 0.139 + 0.028 * np.sin(np.pi * t),
            twist=lambda t: 0.5 + TAU * 3.0 * t,
            sheen=lambda t: 0.45 * np.sin(TAU * (2.4 * t + 0.2)))),
}


if __name__ == '__main__':
    jobs = {**HEROES, **PORTRAITS}
    names = sys.argv[1:] or list(jobs)
    for n in names:
        jobs[n]()
