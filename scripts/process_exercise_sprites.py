#!/usr/bin/env python3
"""
Process Nano Banana 2-pose sprite sheets & single-pose exercise illustrations into
perfectly aligned 512x512 PNGs on pure #090D14 background for NizamFit.

NEVER modifies or overwrites `public/assets/exercises/superman_pull.png` (master reference).

Usage:
  python3 scripts/process_exercise_sprites.py
  python3 scripts/process_exercise_sprites.py --sheet dead_bug /path/to/sheet.jpg --anchor center_bottom
  python3 scripts/process_exercise_sprites.py --single plank /path/to/plank.jpg
"""

from __future__ import annotations

import argparse
import colorsys
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Literal

import numpy as np
from PIL import Image

BG_RGB = np.array([9, 13, 20], dtype=np.float32)  # #090D14
BG_TUPLE = (9, 13, 20)
CANVAS_W = 512
CANVAS_H = 512

AnchorMode = Literal[
    "center_bottom",
    "feet_centroid_bottom",
    "top_centroid_bottom",
    "right_bottom",
    "left_bottom",
    "right_mid",
    "center_mid",
]

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "assets" / "exercises"
MASTER_REF = OUT_DIR / "superman_pull.png"


def estimate_corner_bg(arr: np.ndarray) -> np.ndarray:
    """Estimate local background RGB from the 4 image corners."""
    h, w, _ = arr.shape
    patch = max(4, min(16, h // 32, w // 32))
    corners = np.concatenate(
        [
            arr[:patch, :patch].reshape(-1, 3),
            arr[:patch, -patch:].reshape(-1, 3),
            arr[-patch:, :patch].reshape(-1, 3),
            arr[-patch:, -patch:].reshape(-1, 3),
        ],
        axis=0,
    )
    return np.median(corners, axis=0).astype(np.float32)


def clean_background(img: Image.Image, low_thresh: float = 13.0, high_thresh: float = 28.0) -> tuple[Image.Image, np.ndarray]:
    """
    Smoothly matte near-background pixels to pure #090D14 and return (cleaned_rgb_image, fg_mask).
    """
    arr = np.asarray(img.convert("RGB"), dtype=np.float32)
    corner_bg = estimate_corner_bg(arr)
    dist = np.linalg.norm(arr - corner_bg[None, None, :], axis=2)

    alpha = np.clip((dist - low_thresh) / max(1.0, (high_thresh - low_thresh)), 0.0, 1.0)
    blended = arr * alpha[:, :, None] + BG_RGB[None, None, :] * (1.0 - alpha[:, :, None])
    out = np.clip(np.round(blended), 0, 255).astype(np.uint8)
    fg_mask = dist >= (low_thresh + 7.0)
    return Image.fromarray(out, mode="RGB"), fg_mask


def find_split_x(fg_mask: np.ndarray) -> int:
    """
    Find the cleanest vertical split column in the middle band (40%..60% of width)
    by picking the center of the widest zero-density (or minimum-density) valley.
    """
    h, w = fg_mask.shape
    col_counts = fg_mask.sum(axis=0)
    x0 = int(w * 0.40)
    x1 = int(w * 0.60)
    band = col_counts[x0:x1]
    min_val = band.min()

    # Find longest contiguous run with count <= min_val + 2
    is_low = band <= (min_val + 2)
    best_start, best_len = 0, 0
    cur_start, cur_len = 0, 0
    for i, low in enumerate(is_low):
        if low:
            if cur_len == 0:
                cur_start = i
            cur_len += 1
            if cur_len > best_len:
                best_start, best_len = cur_start, cur_len
        else:
            cur_len = 0

    if best_len > 0:
        return x0 + best_start + best_len // 2
    return x0 + int(np.argmin(band))


def mask_bbox(mask: np.ndarray) -> tuple[int, int, int, int]:
    """Return (x_min, y_min, x_max_excl, y_max_excl) of True pixels."""
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return 0, 0, mask.shape[1], mask.shape[0]
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def compute_feet_x(mask: np.ndarray, bbox: tuple[int, int, int, int]) -> float:
    """Average X of foreground pixels in the bottom 8% of the character bbox (local coords)."""
    x0, y0, x1, y1 = bbox
    h = max(1, y1 - y0)
    strip_y = max(y0, y1 - max(4, int(h * 0.08)))
    sub = mask[strip_y:y1, x0:x1]
    _, xs = np.where(sub)
    if len(xs) == 0:
        return (x1 - x0) / 2.0
    return float(xs.mean())


def compute_top_x(mask: np.ndarray, bbox: tuple[int, int, int, int]) -> float:
    """Average X of foreground pixels in the top 10% of the character bbox (local coords)."""
    x0, y0, x1, y1 = bbox
    h = max(1, y1 - y0)
    strip_y = min(y1, y0 + max(4, int(h * 0.10)))
    sub = mask[y0:strip_y, x0:x1]
    _, xs = np.where(sub)
    if len(xs) == 0:
        return (x1 - x0) / 2.0
    return float(xs.mean())


def compute_right_half_y(mask: np.ndarray, bbox: tuple[int, int, int, int]) -> float:
    """Average Y of foreground pixels in the right 40% of the character bbox (local coords)."""
    x0, y0, x1, y1 = bbox
    w = max(1, x1 - x0)
    sub = mask[y0:y1, x0 + int(w * 0.60) : x1]
    ys, _ = np.where(sub)
    if len(ys) == 0:
        return (y1 - y0) / 2.0
    return float(ys.mean())


def place_pair_aligned(
    left_img: Image.Image,
    left_mask: np.ndarray,
    right_img: Image.Image,
    right_mask: np.ndarray,
    anchor: AnchorMode,
    pad_x: int = 32,
    pad_top: int = 36,
    pad_bottom: int = 36,
    scale_override: tuple[float, float] | None = None,
) -> tuple[Image.Image, Image.Image]:
    """
    Crop left & right figures, apply shared scale (so character size stays 100% locked
    between start and peak poses), and align them on identical 512x512 #090D14 canvases.
    """
    lb = mask_bbox(left_mask)
    rb = mask_bbox(right_mask)

    l_crop = left_img.crop(lb)
    r_crop = right_img.crop(rb)
    lw, lh = l_crop.size
    rw, rh = r_crop.size

    if scale_override is not None:
        sl, sr = scale_override
    else:
        max_w = max(lw, rw)
        max_h = max(lh, rh)
        avail_w = CANVAS_W - 2 * pad_x
        avail_h = CANVAS_H - pad_top - pad_bottom
        s = min(avail_w / max(1, max_w), avail_h / max(1, max_h))
        sl = sr = s

    nlw, nlh = max(1, round(lw * sl)), max(1, round(lh * sl))
    nrw, nrh = max(1, round(rw * sr)), max(1, round(rh * sr))

    l_res = l_crop.resize((nlw, nlh), Image.Resampling.LANCZOS)
    r_res = r_crop.resize((nrw, nrh), Image.Resampling.LANCZOS)

    # Center the pair vertically while locking both poses to the exact same ground line
    max_nh = max(nlh, nrh)
    effective_pad_bottom = max(pad_bottom, (CANVAS_H - max_nh) // 2)
    ground_y = CANVAS_H - effective_pad_bottom
    center_x = CANVAS_W / 2.0
    center_y = CANVAS_H / 2.0

    if anchor == "center_bottom":
        lx = round(center_x - nlw / 2.0)
        rx = round(center_x - nrw / 2.0)
        ly = ground_y - nlh
        ry = ground_y - nrh
    elif anchor == "feet_centroid_bottom":
        l_fx = compute_feet_x(left_mask, lb) * sl
        r_fx = compute_feet_x(right_mask, rb) * sr
        # Choose shared target X for feet so both fit nicely inside [pad_x, CANVAS_W - pad_x]
        min_fx = max(pad_x + l_fx, pad_x + r_fx)
        max_fx = min(CANVAS_W - pad_x - (nlw - l_fx), CANVAS_W - pad_x - (nrw - r_fx))
        target_fx = (min_fx + max_fx) / 2.0 if min_fx <= max_fx else center_x
        lx = round(target_fx - l_fx)
        rx = round(target_fx - r_fx)
        ly = ground_y - nlh
        ry = ground_y - nrh
    elif anchor == "top_centroid_bottom":
        l_tx = compute_top_x(left_mask, lb) * sl
        r_tx = compute_top_x(right_mask, rb) * sr
        if nrw >= nlw:
            rx = round(center_x - nrw / 2.0)
            lx = round(rx + r_tx - l_tx)
        else:
            lx = round(center_x - nlw / 2.0)
            rx = round(lx + l_tx - r_tx)
        ly = ground_y - nlh
        ry = ground_y - nrh
    elif anchor == "right_bottom":
        right_edge = CANVAS_W - pad_x
        # Center the wider of the two, then anchor right edge to match
        wider = max(nlw, nrw)
        right_edge = round(center_x + wider / 2.0)
        lx = right_edge - nlw
        rx = right_edge - nrw
        ly = ground_y - nlh
        ry = ground_y - nrh
    elif anchor == "left_bottom":
        wider = max(nlw, nrw)
        left_edge = round(center_x - wider / 2.0)
        lx = left_edge
        rx = left_edge
        ly = ground_y - nlh
        ry = ground_y - nrh
    elif anchor == "right_mid":
        wider = max(nlw, nrw)
        right_edge = round(center_x + wider / 2.0)
        lx = right_edge - nlw
        rx = right_edge - nrw
        l_ry = compute_right_half_y(left_mask, lb) * sl
        r_ry = compute_right_half_y(right_mask, rb) * sr
        ly = round(center_y - l_ry)
        ry = round(center_y - r_ry)
    else:  # center_mid
        lx = round(center_x - nlw / 2.0)
        rx = round(center_x - nrw / 2.0)
        ly = round(center_y - nlh / 2.0)
        ry = round(center_y - nrh / 2.0)

    # Clamp gently if any pose slightly overflows canvas (keeping pair delta intact where possible)
    def make_canvas(im: Image.Image, x: int, y: int) -> Image.Image:
        c = Image.new("RGB", (CANVAS_W, CANVAS_H), BG_TUPLE)
        cx = max(0, min(CANVAS_W - im.width, x))
        cy = max(0, min(CANVAS_H - im.height, y))
        c.paste(im, (cx, cy))
        return c

    return make_canvas(l_res, lx, ly), make_canvas(r_res, rx, ry)


def process_two_pose_sheet(exercise_id: str, sheet_path: Path, anchor: AnchorMode) -> tuple[Path, Path]:
    img = Image.open(sheet_path)
    cleaned, mask = clean_background(img)
    split_x = find_split_x(mask)

    left_img = cleaned.crop((0, 0, split_x, cleaned.height))
    right_img = cleaned.crop((split_x, 0, cleaned.width, cleaned.height))
    left_mask = mask[:, :split_x]
    right_mask = mask[:, split_x:]

    start_out, peak_out = place_pair_aligned(left_img, left_mask, right_img, right_mask, anchor)

    start_path = OUT_DIR / f"{exercise_id}_start.png"
    peak_path = OUT_DIR / f"{exercise_id}_peak.png"
    start_out.save(start_path, optimize=True)
    peak_out.save(peak_path, optimize=True)
    print(f"[2-pose] {exercise_id}: split_x={split_x}/{cleaned.width}, anchor={anchor} -> {start_path.name}, {peak_path.name}")
    return start_path, peak_path


def process_superman_pair(start_src: Path) -> tuple[Path, Path]:
    """
    Special case: NEVER modify `superman_pull.png`.
    Read `superman_pull.png` as PEAK and `start_src` as START, match their lower-body height
    scale so the torso/shorts/legs stay 100% locked in position and scale, and save
    `superman_pull_start.png` and `superman_pull_peak.png`.
    """
    peak_raw = Image.open(MASTER_REF)
    start_raw = Image.open(start_src)

    peak_clean, peak_mask = clean_background(peak_raw)
    start_clean, start_mask = clean_background(start_raw)

    pb = mask_bbox(peak_mask)
    sb = mask_bbox(start_mask)

    # Measure lower-body (right 45% of bbox) vertical span to match exact character scale
    def lower_body_height(m: np.ndarray, b: tuple[int, int, int, int]) -> float:
        x0, y0, x1, y1 = b
        sub = m[y0:y1, x0 + int((x1 - x0) * 0.55) : x1]
        ys, _ = np.where(sub)
        return float(ys.max() - ys.min() + 1) if len(ys) else float(y1 - y0)

    ph_lower = lower_body_height(peak_mask, pb)
    sh_lower = lower_body_height(start_mask, sb)
    ratio = ph_lower / max(1.0, sh_lower)  # scale multiplier for start relative to peak

    pw, ph = pb[2] - pb[0], pb[3] - pb[1]
    sw, sh = (sb[2] - sb[0]) * ratio, (sb[3] - sb[1]) * ratio

    avail_w = CANVAS_W - 44
    avail_h = CANVAS_H - 72
    s_peak = min(avail_w / max(pw, sw), avail_h / max(ph, sh))
    s_start = s_peak * ratio

    start_out, peak_out = place_pair_aligned(
        start_clean,
        start_mask,
        peak_clean,
        peak_mask,
        anchor="right_mid",
        pad_x=22,
        pad_top=36,
        pad_bottom=36,
        scale_override=(s_start, s_peak),
    )

    start_path = OUT_DIR / "superman_pull_start.png"
    peak_path = OUT_DIR / "superman_pull_peak.png"
    start_out.save(start_path, optimize=True)
    peak_out.save(peak_path, optimize=True)
    print(f"[superman] ratio={ratio:.3f}, s_peak={s_peak:.3f}, s_start={s_start:.3f} -> {start_path.name}, {peak_path.name}")
    return start_path, peak_path


def recolor_emerald_to_cyan(img: Image.Image) -> Image.Image:
    """Shift emerald green muscle highlight pixels smoothly toward cyan #06B6D4 for stretches."""
    arr = np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0
    out = arr.copy()
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    # Detect green-dominant pixels (emerald muscles)
    is_green = (g > r * 1.18) & (g > 0.22)
    ys, xs = np.where(is_green)
    for y, x in zip(ys, xs):
        h, s, v = colorsys.rgb_to_hsv(float(r[y, x]), float(g[y, x]), float(b[y, x]))
        # Emerald hue ~0.40..0.46 -> Cyan #06B6D4 hue ~0.525
        if 0.30 <= h <= 0.50:
            new_h = 0.525 + (h - 0.43) * 0.25
            nr, ng, nb = colorsys.hsv_to_rgb(new_h, min(1.0, s * 1.05), v)
            out[y, x] = [nr, ng, nb]
    return Image.fromarray(np.clip(np.round(out * 255.0), 0, 255).astype(np.uint8), mode="RGB")


def process_single_image(exercise_id: str, src_path: Path, shift_to_cyan: bool = False) -> Path:
    if src_path.resolve() == MASTER_REF.resolve():
        raise RuntimeError("Refusing to overwrite MASTER_REF superman_pull.png")

    img = Image.open(src_path)
    cleaned, mask = clean_background(img)
    if shift_to_cyan:
        cleaned = recolor_emerald_to_cyan(cleaned)

    b = mask_bbox(mask)
    crop = cleaned.crop(b)
    pad = 36
    s = min((CANVAS_W - 2 * pad) / max(1, crop.width), (CANVAS_H - 2 * pad) / max(1, crop.height))
    nw, nh = max(1, round(crop.width * s)), max(1, round(crop.height * s))
    res = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGB", (CANVAS_W, CANVAS_H), BG_TUPLE)
    canvas.paste(res, ((CANVAS_W - nw) // 2, (CANVAS_H - nh) // 2))

    peak_path = OUT_DIR / f"{exercise_id}_peak.png"
    canvas.save(peak_path, optimize=True)
    print(f"[single] {exercise_id}: cyan={shift_to_cyan} -> {peak_path.name}")
    return peak_path


def render_svg_to_png(svg_markup: str, out_path: Path) -> None:
    """Render clean high-res antialiased PNG from SVG via ImageMagick (temporary fallback)."""
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as tmp:
        tmp.write(svg_markup)
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            ["magick", "-background", "#090D14", "-density", "288", str(tmp_path), "-resize", "512x512!", str(out_path)],
            check=True,
        )
    finally:
        tmp_path.unlink(missing_ok=True)


def generate_temp_missing_pngs() -> None:
    """
    Generate clean temporary 512x512 PNGs for `cat_cow` and `quad_stretch`
    (the 2 exercises without any existing PNG that hit Nano Banana HTTP 429).
    Once Nano Banana quota resets, replace them with:
      python3 scripts/process_exercise_sprites.py --sheet cat_cow <path> --anchor center_bottom
      python3 scripts/process_exercise_sprites.py --single quad_stretch <path>
    """
    bg = "#090D14"
    skin_light = "#637388"
    skin_mid = "#4A586C"
    skin_shadow = "#323D4D"
    hair = "#394456"
    shorts = "#2B3442"
    outline = "#18202C"

    # Quad stretch with CYAN #06B6D4 stretch highlight
    cyan = "#06B6D4"
    cyan_hi = "#67E8F9"
    cyan_fiber = "#0E7490"
    quad_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512">
      <rect width="256" height="256" fill="{bg}"/>
      <path d="M111 130 L106 174 L103 212 L90 225 C86 229 88 234 94 234 L118 234 C122 234 123 230 122 224 L123 176 L128 130 Z" fill="{skin_shadow}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M111 76 L92 96 L79 112 C76 116 80 120 85 117 L100 104 L116 88 Z" fill="{skin_shadow}" stroke="{outline}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M112 60 C108 58 104 56 103 52 L101 47 C99 45 100 42 103 40 C104 33 109 27 118 27 C127 27 132 34 132 43 C132 50 128 55 125 59 L125 66 L112 66 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M104 39 C104 28 113 22 123 24 C132 26 136 35 133 45 C131 48 128 48 126 44 C124 41 121 41 119 44 C116 40 111 38 104 39 Z" fill="{hair}" stroke="{outline}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M109 65 C104 70 102 79 104 90 C106 99 108 108 107 116 L136 116 C136 105 135 95 137 84 C138 74 133 66 125 65 Z" fill="{skin_mid}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M106 89 C112 92 119 92 124 89" fill="none" stroke="{skin_shadow}" stroke-width="1.8"/>
      <path d="M111 98 L122 98 M112 105 L122 105" stroke="{skin_shadow}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M106 114 L137 114 C140 124 140 135 136 146 L110 146 C106 136 105 125 106 114 Z" fill="{shorts}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M113 142 C111 158 114 170 121 178 C126 184 133 183 139 175 L160 144 L173 128 L180 135 C184 138 187 134 183 128 L172 115 C168 111 163 113 160 120 L144 143 L131 159 L134 142 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M114 134 C112 149 114 163 120 173 C124 178 129 176 130 169 C131 157 132 145 131 134 Z" fill="{cyan}" stroke="{cyan_fiber}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M118 136 C116 149 117 161 121 171 M123 136 C122 149 123 161 125 171" fill="none" stroke="{cyan_fiber}" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M116 140 C115 150 116 159 119 167" fill="none" stroke="{cyan_hi}" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>
      <path d="M122 70 C131 70 138 77 139 87 L144 108 L161 123 C165 127 162 133 156 130 L135 114 C131 111 129 107 128 102 L123 86 C120 79 118 72 122 70 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M122 83 C127 86 133 85 137 82" fill="none" stroke="{skin_shadow}" stroke-width="1.6"/>
    </svg>"""
    render_svg_to_png(quad_svg, OUT_DIR / "quad_stretch_peak.png")
    print("[temp-fallback] quad_stretch -> quad_stretch_peak.png (cyan #06B6D4)")

    # Cat-Cow (both Cat = start and Cow = peak so even before Nano Banana upgrade it animates smoothly!)
    emerald = "#10B981"
    emerald_dim = "#0E6B52"
    emerald_hi = "#5EEAD4"
    emerald_fiber = "#065F46"

    cat_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512">
      <rect width="256" height="256" fill="{bg}"/>
      <path d="M170 120 L166 184 L179 186 L181 180 L175 178 L180 122 Z" fill="{skin_shadow}" stroke="{outline}" stroke-width="1.8"/>
      <path d="M78 132 L78 184 L48 186 L48 179 L68 176 L67 132 Z" fill="{skin_shadow}" stroke="{outline}" stroke-width="1.8"/>
      <path d="M66 132 L84 134 L82 185 C82 190 78 193 72 193 L40 193 C34 193 33 187 38 185 L62 181 L62 146 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M67 122 C84 86 128 78 168 104 C176 110 180 118 176 128 C172 135 164 136 155 131 C130 116 102 117 83 138 C74 144 63 136 67 122 Z" fill="{skin_mid}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M66 120 C75 113 88 113 96 120 L92 142 C82 145 71 144 64 136 Z" fill="{shorts}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M84 110 C102 88 134 86 162 106 C166 109 165 117 159 116 C133 100 104 102 89 119 C84 121 80 116 84 110 Z" fill="{emerald_dim}" stroke="{emerald_fiber}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M174 116 L184 120 C194 120 204 128 205 138 C206 147 199 155 190 155 C184 155 179 150 177 144 L170 134 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M183 119 C194 115 206 123 207 136 C207 140 204 142 200 138 C195 132 189 129 182 127 Z" fill="{hair}" stroke="{outline}" stroke-width="1.5"/>
      <path d="M158 113 C165 111 172 115 173 123 L176 184 L189 187 C193 188 192 193 186 193 L167 193 C163 193 161 189 161 184 L158 130 C155 122 154 115 158 113 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
    </svg>"""

    cow_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512">
      <rect width="256" height="256" fill="{bg}"/>
      <path d="M170 120 L166 184 L179 186 L181 180 L175 178 L180 122 Z" fill="{skin_shadow}" stroke="{outline}" stroke-width="1.8"/>
      <path d="M78 132 L78 184 L48 186 L48 179 L68 176 L67 132 Z" fill="{skin_shadow}" stroke="{outline}" stroke-width="1.8"/>
      <path d="M66 132 L84 134 L82 185 C82 190 78 193 72 193 L40 193 C34 193 33 187 38 185 L62 181 L62 146 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M67 120 C90 126 128 134 168 112 C176 108 180 116 176 126 C172 135 164 138 154 140 C128 148 98 145 78 138 C69 135 63 128 67 120 Z" fill="{skin_mid}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M66 118 C76 113 89 114 96 122 L91 142 C81 144 70 142 64 134 Z" fill="{shorts}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M85 123 C106 132 134 132 161 115 C166 113 167 121 161 124 C134 140 104 140 86 132 C81 130 81 123 85 123 Z" fill="{emerald}" stroke="{emerald_fiber}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M89 126 C109 134 134 134 159 119" fill="none" stroke="{emerald_hi}" stroke-width="1.4" stroke-linecap="round" opacity="0.88"/>
      <path d="M174 108 L184 106 C194 102 206 104 210 113 C213 122 209 131 200 134 C194 136 188 133 184 128 L173 124 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M183 106 C193 98 208 102 211 113 C212 117 209 120 205 117 C198 113 191 112 184 113 Z" fill="{hair}" stroke="{outline}" stroke-width="1.5"/>
      <path d="M158 113 C165 111 172 115 173 123 L176 184 L189 187 C193 188 192 193 186 193 L167 193 C163 193 161 189 161 184 L158 130 C155 122 154 115 158 113 Z" fill="{skin_light}" stroke="{outline}" stroke-width="2" stroke-linejoin="round"/>
    </svg>"""
    render_svg_to_png(cat_svg, OUT_DIR / "cat_cow_start.png")
    render_svg_to_png(cow_svg, OUT_DIR / "cat_cow_peak.png")
    print("[temp-fallback] cat_cow -> cat_cow_start.png, cat_cow_peak.png")


def build_alignment_contact_sheet(pairs: list[str], out_path: Path) -> None:
    """Create a visual QA sheet showing [start | peak | 50/50 ghost overlay] for every 2-pose exercise."""
    cell = 220
    cols = 3
    rows = len(pairs)
    sheet = Image.new("RGB", (cell * cols, cell * rows), BG_TUPLE)
    for r, ex_id in enumerate(pairs):
        s_im = Image.open(OUT_DIR / f"{ex_id}_start.png").resize((cell, cell), Image.Resampling.LANCZOS)
        p_im = Image.open(OUT_DIR / f"{ex_id}_peak.png").resize((cell, cell), Image.Resampling.LANCZOS)
        blend = Image.blend(s_im, p_im, 0.5)
        sheet.paste(s_im, (0, r * cell))
        sheet.paste(p_im, (cell, r * cell))
        sheet.paste(blend, (cell * 2, r * cell))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)
    print(f"[qa] Saved alignment contact sheet -> {out_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Process exercise sprite sheets for NizamFit")
    parser.add_argument("--sheet", nargs=2, metavar=("EXERCISE_ID", "IMAGE_PATH"), help="Process one 16:9 2-pose sheet")
    parser.add_argument("--single", nargs=2, metavar=("EXERCISE_ID", "IMAGE_PATH"), help="Process one 1:1 single-pose image")
    parser.add_argument("--anchor", default="center_bottom", help="Anchor mode for --sheet")
    parser.add_argument("--cyan", action="store_true", help="Shift green muscles to cyan #06B6D4 for --single")
    parser.add_argument("--raw-final", action="store_true", help="Process the 6 final illustrations in raw_exercises/")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    if args.sheet:
        ex_id, path_str = args.sheet
        process_two_pose_sheet(ex_id, Path(path_str), args.anchor)  # type: ignore[arg-type]
        return

    if args.single:
        ex_id, path_str = args.single
        process_single_image(ex_id, Path(path_str), shift_to_cyan=args.cyan)
        return

    if args.raw_final:
        raw_dir = ROOT / "raw_exercises"
        if not raw_dir.exists():
            raise FileNotFoundError(f"Missing directory: {raw_dir}")

        sheets: list[tuple[str, Path, AnchorMode]] = [
            ("joint_rotations", raw_dir / "joint_rotations_sheet.png", "feet_centroid_bottom"),
            ("cat_cow", raw_dir / "cat_cow_sheet.png", "left_bottom"),
            ("dead_bug", raw_dir / "dead_bug_sheet.png", "top_centroid_bottom"),
        ]
        pairs: list[str] = []
        for ex_id, path, anchor in sheets:
            _, peak_path = process_two_pose_sheet(ex_id, path, anchor)
            pairs.append(ex_id)
            legacy = OUT_DIR / f"{ex_id}.png"
            if legacy.exists() and legacy.resolve() != MASTER_REF.resolve():
                Image.open(peak_path).save(legacy, optimize=True)

        singles = ["plank", "child_pose", "quad_stretch"]
        for ex_id in singles:
            peak_path = process_single_image(ex_id, raw_dir / f"{ex_id}.png", shift_to_cyan=False)
            legacy = OUT_DIR / f"{ex_id}.png"
            if legacy.exists() and legacy.resolve() != MASTER_REF.resolve():
                Image.open(peak_path).save(legacy, optimize=True)

        # Build visual QA contact sheet: 3 dynamic rows + 1 static row
        qa_path = Path("/home/arisu/.gemini/antigravity/brain/c0d4577b-b42c-4e2a-8368-e3418dc03e27/scratch/alignment_check_final6.png")
        cell = 240
        sheet = Image.new("RGB", (cell * 3, cell * 4), BG_TUPLE)
        for r, ex_id in enumerate(pairs):
            s_im = Image.open(OUT_DIR / f"{ex_id}_start.png").resize((cell, cell), Image.Resampling.LANCZOS)
            p_im = Image.open(OUT_DIR / f"{ex_id}_peak.png").resize((cell, cell), Image.Resampling.LANCZOS)
            blend = Image.blend(s_im, p_im, 0.5)
            sheet.paste(s_im, (0, r * cell))
            sheet.paste(p_im, (cell, r * cell))
            sheet.paste(blend, (cell * 2, r * cell))
        for c, ex_id in enumerate(singles):
            p_im = Image.open(OUT_DIR / f"{ex_id}_peak.png").resize((cell, cell), Image.Resampling.LANCZOS)
            sheet.paste(p_im, (c * cell, 3 * cell))
        qa_path.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(qa_path)
        print(f"[qa] Saved final-6 QA contact sheet -> {qa_path}")
        return

    # Default batch run for current generated Nano Banana sheets
    brain_dir = Path("/home/arisu/.gemini/antigravity/brain/c0d4577b-b42c-4e2a-8368-e3418dc03e27")

    nano_sheets: list[tuple[str, Path, AnchorMode]] = [
        ("pushup", brain_dir / "push_ups_sheet_v2_1798852920472.jpg", "center_bottom"),
        ("squat", brain_dir / "bodyweight_squats_sheet_v2_1798852927548.jpg", "feet_centroid_bottom"),
        ("bulgarian_squat", brain_dir / "bulgarian_split_squats_sheet_final_1798852939360.jpg", "right_bottom"),
        ("glute_bridge", brain_dir / "glute_bridge_v2_1798852914394.jpg", "center_bottom"),
        ("reverse_snow_angel", brain_dir / "reverse_snow_angels_1798852948413.jpg", "right_mid"),
        ("reverse_lunge", brain_dir / "reverse_lunge_sprite_1798852961499.jpg", "left_bottom"),
    ]

    processed_pairs: list[str] = []
    for ex_id, path, anchor in nano_sheets:
        if path.exists():
            process_two_pose_sheet(ex_id, path, anchor)
            processed_pairs.append(ex_id)

    superman_start = brain_dir / "superman_pull_start_1798852901969.jpg"
    if superman_start.exists():
        process_superman_pair(superman_start)
        processed_pairs.append("superman_pull")

    # Normalize existing single PNGs for exercises awaiting Nano Banana quota reset
    for ex_id, to_cyan in [
        ("plank", False),
        ("child_pose", True),
        ("dead_bug", False),
        ("joint_rotations", False),
    ]:
        src = OUT_DIR / f"{ex_id}.png"
        if src.exists():
            process_single_image(ex_id, src, shift_to_cyan=to_cyan)

    # Temporary crisp PNGs for the 2 exercises that had no PNG before quota hit
    generate_temp_missing_pngs()
    processed_pairs.append("cat_cow")

    build_alignment_contact_sheet(processed_pairs, brain_dir / "scratch" / "alignment_check.png")


if __name__ == "__main__":
    main()
