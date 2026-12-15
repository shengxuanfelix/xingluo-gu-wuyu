#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FX1.9 用户投稿立绘后处理：白底转暖米色 + 定尺排布 + 底部渐隐 + 脸特写。

约定（与 assets/portraits 里其它立绘一致）：
    画布 512x720（游戏内立绘卡全屏 132x172 的 4x 余量）
    背景 #F3E7D6（暖米色，与卡片底色同色，无边框感）
    底部用 smoothstep 混回背景色，模拟半身像自然截断

用法：
    python tools/portrait_fx19.py shengxuan="原图.jpg" \
        --face-box 340,320,740,720 --top 50 --fade 560,700
    # 只出立绘：追加 --no-face
"""
from PIL import Image, ImageDraw, ImageFilter
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'portraits')

W, H = 512, 720
BG = (243, 231, 214)
WHITE_T = 246          # 判定"接近纯白"的阈值（取 RGB 最小值）


def dewhite(im, bg=BG, thresh=WHITE_T):
    """把从四边连通的近白背景换成 bg。

    只从边界洪水填充，人物内部被深色描边包围的白色（衬衫、眼白）
    不会被波及，因此不会出现脏边。
    """
    im = im.convert('RGB')
    w, h = im.size
    d = ImageDraw.Draw(im)
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        try:
            ImageDraw.floodfill(im, seed, bg, thresh=255 - thresh)
        except Exception:
            pass
    return im


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def fade_bottom(im, y0, y1, bg=BG):
    """把 im 的 [y0, y1] 行按 smoothstep 混向 bg，y1 以下完全为 bg。"""
    w, h = im.size
    px = im.load()
    for y in range(max(0, y0), h):
        k = smoothstep((y - y0) / max(1.0, (y1 - y0)))
        if k <= 0:
            continue
        for x in range(w):
            r, g, b = px[x, y]
            px[x, y] = (
                int(r + (bg[0] - r) * k),
                int(g + (bg[1] - g) * k),
                int(b + (bg[2] - b) * k),
            )
    return im


def build(src, top=50, fade=(560, 700), scale=None, face_box=None, do_face=True):
    im = dewhite(Image.open(src))
    sw, sh = im.size

    s = scale if scale else W / float(sw)
    nw, nh = max(1, int(round(sw * s))), max(1, int(round(sh * s)))
    big = im.resize((nw, nh), Image.LANCZOS)

    canvas = Image.new('RGB', (W, H), BG)
    x = (W - nw) // 2
    canvas.paste(big, (x, top))
    fade_bottom(canvas, fade[0], fade[1])

    return canvas, im, s


def make_face(dewhite_src, box, dst):
    """从已换底的原图里裁 1:1 头部特写，缩放 512x512。"""
    crop = dewhite_src.crop(box)
    w, h = crop.size
    side = max(w, h)
    sq = Image.new('RGB', (side, side), BG)
    sq.paste(crop, ((side - w) // 2, (side - h) // 2))
    sq = sq.resize((512, 512), Image.LANCZOS)
    # 轻微锐化，缩到 512 后线条更实
    sq = sq.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    sq.save(dst, 'PNG', optimize=True)
    return os.path.getsize(dst)


def main():
    pairs, top, fade, scale, face_box, do_face = [], 50, (560, 700), None, None, True
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        a = args[i]
        if a == '--top':
            top = int(args[i + 1]); i += 2
        elif a == '--fade':
            fade = tuple(int(v) for v in args[i + 1].split(',')); i += 2
        elif a == '--scale':
            scale = float(args[i + 1]); i += 2
        elif a == '--face-box':
            face_box = tuple(int(v) for v in args[i + 1].split(',')); i += 2
        elif a == '--no-face':
            do_face = False; i += 1
        elif '=' in a:
            k, v = a.split('=', 1)
            pairs.append((k.strip(), v.strip())); i += 1
        else:
            print('BAD_ARG', a); return 1

    if not pairs:
        print('NO_PAIRS'); return 1

    for cid, src in pairs:
        if not os.path.exists(src):
            print('MISSING', cid, src); return 1
        canvas, clean, s = build(src, top, fade, scale, face_box, do_face)
        dst = os.path.join(OUT, cid + '.png')
        canvas.save(dst, 'PNG', optimize=True)
        print('OK', cid, '%dx%d' % canvas.size, os.path.getsize(dst), 'scale=%.4f' % s)
        if do_face and face_box:
            fdst = os.path.join(OUT, cid + '_face.png')
            print('OK', cid + '_face', make_face(clean, face_box, fdst))

    print('==== portrait_fx19 done ====')
    return 0


if __name__ == '__main__':
    sys.exit(main())
