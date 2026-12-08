#!/usr/bin/env python3
"""토큰 대비 검증. ink/bg, surface_ink/surface 는 4.5 이상이어야 한다."""
import sys, itertools

def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lum(hx):
    hx = hx.lstrip('#')
    r, g, b = (int(hx[i:i+2], 16) for i in (0, 2, 4))
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

SKINS = {
    "game (T11)": {
        "bg": "#0D1B2A", "surface": "#16324F", "ink": "#FFFFFF",
        "muted": "#8FB3D9", "accent": "#FFC93C", "accent2": "#FF4D6D",
        "surface_ink": "#FFFFFF",
    },
    "guide (T19)": {
        "bg": "#F1F7FF", "surface": "#FFFFFF", "ink": "#1E2430",
        "muted": "#656F80", "accent": "#2C7BE5", "accent2": "#FFC93C",
        "surface_ink": "#1E2430", "accent_ink": "#15539E",
    },
}

MUST = [("ink", "bg"), ("surface_ink", "surface"), ("muted", "bg"), ("muted", "surface")]
INFO = [("accent", "bg"), ("accent", "surface"), ("accent2", "bg"), ("accent2", "surface"),
        ("accent_ink", "surface"), ("accent_ink", "bg")]

fail = 0
for name, p in SKINS.items():
    print(f"\n== {name} ==")
    for fg, bg in MUST:
        if fg not in p or bg not in p:
            continue
        r = ratio(p[fg], p[bg])
        ok = r >= 4.5
        fail += 0 if ok else 1
        print(f"  [{'OK ' if ok else 'FAIL'}] {fg:11s} on {bg:8s} = {r:5.2f}  (필수 4.5)")
    for fg, bg in INFO:
        if fg not in p or bg not in p:
            continue
        r = ratio(p[fg], p[bg])
        note = "작은 글자 가능" if r >= 4.5 else "칠·테두리·굵은큰글자 전용"
        print(f"  [--  ] {fg:11s} on {bg:8s} = {r:5.2f}  → {note}")

print("\n필수 항목 실패:", fail)
sys.exit(1 if fail else 0)
