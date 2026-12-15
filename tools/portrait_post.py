#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FX1.5 立绘后处理：去右下角「AI生成」水印 + 统一规格 + 按 id 归档。

用法：
    python3 tools/portrait_post.py

约定：生图阶段每张输出到独立子目录 assets/_gen/<id>/，目录内应恰好有一张 PNG。
脚本按目录名作为 id，处理后写入 assets/portraits/<id>.png，
并把原始图留在 _gen 便于回溯（不自动删除，避免误删）。

规格依据：游戏内立绘卡小窗 118x154、全屏 132x172 CSS px；
512x720 提供约 4x 像素余量，够清晰且单张约 500KB。
"""
from PIL import Image
import os
import sys
import glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN = os.path.join(ROOT, 'assets', '_gen')
OUT = os.path.join(ROOT, 'assets', 'portraits')

W, H = 512, 720
CROP_BOTTOM = 0.935  # 裁掉底部 6.5%，右下角水印区


def process(src, dst):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, int(h * CROP_BOTTOM)))
    im = im.resize((W, H), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, 'PNG', optimize=True)
    return os.path.getsize(dst)


def main():
    if not os.path.isdir(GEN):
        print('NO_GEN_DIR', GEN)
        return 1
    ids = sorted(d for d in os.listdir(GEN) if os.path.isdir(os.path.join(GEN, d)))
    if not ids:
        print('NO_ID_DIRS')
        return 1
    ok, fail = 0, 0
    for cid in ids:
        d = os.path.join(GEN, cid)
        pngs = glob.glob(os.path.join(d, '*.png')) + glob.glob(os.path.join(d, '*.PNG'))
        if not pngs:
            print('MISSING', cid)
            fail += 1
            continue
        if len(pngs) > 1:
            print('MULTI_FILES', cid, len(pngs), '(using newest)')
        src = max(pngs, key=os.path.getmtime)
        dst = os.path.join(OUT, cid + '.png')
        try:
            size = process(src, dst)
            print('OK', cid, str(size) + 'B', '<-', os.path.basename(src))
            ok += 1
        except Exception as e:
            print('FAIL', cid, repr(e))
            fail += 1
    print('==== portrait_post OK=%d FAIL=%d ====' % (ok, fail))
    return 0 if fail == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
