#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""用 rembg（ISNet / U2Net）抠角色主体，输出透明底立绘。
传统 GrabCut 对实景书架无能为力，这一版换成前景分割模型，两个人一起处理。

用法： python tools/portrait_rembg.py [id ...]
输出： assets/portraits/<id>_cut.png（高 640，宽 ≤ 512，底部渐隐）
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

HERE = os.path.dirname(os.path.abspath(__file__))
PD = os.path.join(HERE, '..', 'assets', 'portraits')
OUT_H, OUT_W = 640, 512
MODEL = 'u2netp'

JOBS = {
    'shengxuan': dict(src='shengxuan.png', fade=0.10, erode=12),
    'yiluo':     dict(src='yiluo.png',     fade=0.07, erode=8),
}


def run(session, cid):
    cfg = JOBS[cid]
    path = os.path.join(PD, cfg['src'])
    if not os.path.exists(path):
        print('MISSING', path)
        return 1
    src = Image.open(path).convert('RGB')
    cut = remove(src, session=session, alpha_matting=True,
                 alpha_matting_foreground_threshold=250,
                 alpha_matting_background_threshold=12,
                 alpha_matting_erode_size=cfg['erode'])
    rgba = np.array(cut.convert('RGBA'))

    alpha = rgba[:, :, 3]
    # 去掉零散小块（贴纸爱心、书架杂物）
    fg = (alpha > 40).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n > 1:
        idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        alpha = np.where(lab == idx, alpha, 0).astype(np.uint8)
    rgba[:, :, 3] = alpha

    ys, xs = np.where(alpha > 8)
    if not len(xs):
        print('EMPTY', cid)
        return 1
    bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = rgba[by0:by1, bx0:bx1]

    ch, cw = crop.shape[:2]
    scale = min(OUT_H / float(ch), OUT_W / float(cw))
    nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
    crop = cv2.resize(crop, (nw, nh), interpolation=cv2.INTER_AREA)

    canvas = np.zeros((OUT_H, OUT_W, 4), np.uint8)
    canvas[OUT_H - nh:OUT_H, (OUT_W - nw) // 2:(OUT_W - nw) // 2 + nw] = crop

    f0 = int(OUT_H * (1 - cfg['fade']))
    for y in range(f0, OUT_H):
        t = (y - f0) / float(max(1, OUT_H - 1 - f0))
        canvas[y, :, 3] = (canvas[y, :, 3].astype(np.float32) * (1 - t * t * (3 - 2 * t))).astype(np.uint8)

    dst = os.path.join(PD, cid + '_cut.png')
    # PIL 给的是 RGBA，cv2 要 BGRA，不转就整张发蓝
    cv2.imwrite(dst, cv2.cvtColor(canvas, cv2.COLOR_RGBA2BGRA))
    print('OK %-11s bbox=%dx%d cover=%.2f %dB' %
          (cid, bx1 - bx0, by1 - by0, float((canvas[:, :, 3] > 40).mean()), os.path.getsize(dst)))
    return 0


def main():
    ids = sys.argv[1:] or list(JOBS.keys())
    session = new_session(MODEL)
    for cid in ids:
        if cid not in JOBS:
            print('UNKNOWN', cid)
            return 1
        if run(session, cid):
            return 1
    print('==== portrait_rembg done ====')
    return 0


if __name__ == '__main__':
    sys.exit(main())
