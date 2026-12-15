#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把立绘的米色底抠成透明，供暗场叠在夜色背景上使用。

和第一版的区别：第一版只做「整块置 0」，抗锯齿那一圈浅色像素会留成白边，
放到大屏上就是一圈毛刺。这一版对边界带做 alpha 估计 + 颜色去污：

    d = 与背景色的最大通道差
    a = clamp(d / BAND, 0, 1)
    c = (c - (1-a) * bg) / a      # 把混进来的背景色减掉

用法：
    python tools/portrait_alpha.py chiaki chiaki_shy chiaki_hood
输出：
    assets/portraits/<id>_cine.png
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'portraits')

SENT = (255, 0, 255)
FLOOD_T = 18        # 洪水填充容差：越小越保守，不会咬进裙子
BAND = 96           # 去污带宽：与背景色差超过这个值就算完全不透明
RIM = 16            # 贴边这一圈直接算透明：线稿外面那层抗锯齿浅边就在这里
BAND_R = 5          # 边界带半径：2px 太窄，内圈那层米色会整块不透明显成白边
DROP_A = 0.40       # 低于这个 alpha 直接丢：半透明的一圈只会变成光晕
CROP_BOTTOM = 0.82  # 只留到膝上：原图裙摆那一截是渐隐的，抠完必然剩毛刺


def bg_color(im):
    w, h = im.size
    pts = [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]
    px = [im.getpixel(p) for p in pts]
    return (sorted(p[0] for p in px)[2], sorted(p[1] for p in px)[2], sorted(p[2] for p in px)[2])


def run(name):
    src = os.path.join(OUT, name + '.png')
    if not os.path.exists(src):
        print('MISSING', src)
        return 1
    im = Image.open(src).convert('RGB')
    cw, ch = im.size
    keep = int(ch * CROP_BOTTOM)
    im = im.crop((0, 0, cw, keep))
    bg = bg_color(im)
    w, h = im.size

    work = im.copy()
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        try:
            ImageDraw.floodfill(work, seed, SENT, thresh=FLOOD_T)
        except Exception:
            pass

    src_px = list(im.getdata())
    wk_px = list(work.getdata())
    n = w * h

    outside = bytearray(n)
    for i in range(n):
        if wk_px[i] == SENT:
            outside[i] = 1

    # 边界带：离外部不超过 BAND_R 的像素
    band = bytearray(n)
    for y in range(h):
        row = y * w
        for x in range(w):
            i = row + x
            if outside[i]:
                continue
            hit = False
            for dy in range(-BAND_R, BAND_R + 1):
                for dx in range(-BAND_R, BAND_R + 1):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or ny < 0 or nx >= w or ny >= h:
                        continue
                    if outside[ny * w + nx]:
                        hit = True
                        break
                if hit:
                    break
            if hit:
                band[i] = 1

    br, bgc, bb = bg
    out_px = []
    for i in range(n):
        r, g, b = src_px[i]
        if outside[i]:
            out_px.append((0, 0, 0, 0))
            continue
        a = 1.0
        if band[i]:
            d = max(abs(r - br), abs(g - bgc), abs(b - bb))
            a = max(0.0, min(1.0, (d - RIM) / float(BAND - RIM)))
        if a <= DROP_A:
            # 半透明的一圈只会变成浅色光晕，不如直接不要
            out_px.append((0, 0, 0, 0))
            continue
        if a < 0.995:
            r = int(max(0, min(255, (r - (1 - a) * br) / a)))
            g = int(max(0, min(255, (g - (1 - a) * bgc) / a)))
            b = int(max(0, min(255, (b - (1 - a) * bb) / a)))
        out_px.append((r, g, b, int(a * 255)))

    # 底部渐隐：原图裙摆那一段本来就是渐隐的，抠完会剩一排毛刺，
    # 这里直接把 alpha 平滑压到 0，跟画布底对齐
    fade_from = int(h * 0.90)
    for y in range(fade_from, h):
        t = (y - fade_from) / float(max(1, h - 1 - fade_from))
        k = 1.0 - t * t * (3 - 2 * t)
        row = y * w
        for x in range(w):
            r, g, b, a = out_px[row + x]
            out_px[row + x] = (r, g, b, int(a * k))

    out = Image.new('RGBA', (w, h))
    out.putdata(out_px)
    # 再往里收 1px：最外圈那层抗锯齿残留哪怕只剩一点，在暗底上也是一道白边
    al = out.split()[3].filter(ImageFilter.MinFilter(3))
    al = al.filter(ImageFilter.GaussianBlur(0.4))
    out.putalpha(al)

    dst = os.path.join(OUT, name + '_cine.png')
    out.save(dst, 'PNG', optimize=True)
    print('OK', name, out.size, os.path.getsize(dst))
    return 0


def main():
    names = sys.argv[1:]
    if not names:
        print('NO_ARGS'); return 1
    for n in names:
        if run(n):
            return 1
    print('==== portrait_alpha done ====')
    return 0


if __name__ == '__main__':
    sys.exit(main())
