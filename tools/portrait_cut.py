#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把角色主体从原图里抠出来，输出透明底立绘（512×640，底部对齐、底边渐隐）。

两位源图性质不同，走两条路：
  · 晟轩：米色底 + 贴纸爱心。rembg（u2netp）抠得干净，再把粉色爱心按色相剔掉，
          最后填洞、取最大连通块。
  · 伊洛：背后是实景书架，手臂之间还夹着书架缝，整张抠必留残影。
          所以先把她裁到「肩颈以上」，缝就不存在了，再 GrabCut + 冷色先验。

用法： python tools/portrait_cut.py [shengxuan|yiluo]
输出： assets/portraits/<id>_cut.png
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

JOBS = {
    'shengxuan': dict(src='shengxuan.png', mode='rembg', fade=0.12),
    'yiluo':     dict(src='yiluo.png', mode='head',
                      crop=(105, 165, 400, 505), fade=0.10),
}


def largest(mask):
    n, lab, st, _ = cv2.connectedComponentsWithStats((mask > 40).astype(np.uint8), 8)
    if n <= 1:
        return mask
    idx = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    return np.where(lab == idx, mask, 0).astype(np.uint8)


def fill_holes(mask):
    h, w = mask.shape
    ff = mask.copy()
    mm = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, mm, (0, 0), 255)
    return cv2.bitwise_or(mask, cv2.bitwise_not(ff))


def fill_small_holes(mask, max_area=2600):
    """把内部小洞补回来（嘴、齿这类被误削的小块），爱心那种大洞不补"""
    h, w = mask.shape
    inv = cv2.bitwise_not(mask)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 8)
    out = mask.copy()
    for i in range(1, n):
        x, y, ww, hh, area = st[i]
        if x == 0 or y == 0 or x + ww >= w or y + hh >= h:
            continue          # 贴着边框的是外部，不是洞
        if area <= max_area:
            out[lab == i] = 255
    return out


def drop_pink(bgr, alpha):
    """贴纸上的粉色爱心不是主体，按色相剔掉（脸上的腮红是细线，剔完会被填洞补回）"""
    B, G, R = [bgr[:, :, i].astype(np.int16) for i in range(3)]
    mx = np.maximum(G, B)
    # 爱心是很浅的粉（255,191,193）：色相会绕到 0/179，按通道差判更稳
    pink = ((R > 215) & ((R - mx) > 52) & (np.abs(G - B) < 26)).astype(np.uint8)
    pink = cv2.morphologyEx(pink, cv2.MORPH_OPEN,
                            cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    # 爱心的填充是浅粉、外圈是白描边、中间还有一段渐变，只按粉色削会剩一圈白线。
    # 这里把粉色周围 20px 内所有「高亮低饱和」的像素一起当成贴纸装饰削掉。
    near = cv2.dilate(pink, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    S_, V_ = hsv[:, :, 1].astype(np.int16), hsv[:, :, 2].astype(np.int16)
    whiteish = ((S_ < 55) & (V_ > 198)).astype(np.uint8)
    kill = ((pink > 0) | ((near > 0) & (whiteish > 0))).astype(np.uint8)
    # 再外扩一圈：残下的抗锯齿细边如果不切断，会和头发连成一片留下来
    kill = cv2.dilate(kill, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    out = alpha.copy()
    out[kill > 0] = 0
    return out


def alpha_rembg(bgr):
    src = Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
    s = new_session('u2netp')
    cut = remove(src, session=s, alpha_matting=True,
                 alpha_matting_foreground_threshold=250,
                 alpha_matting_background_threshold=12,
                 alpha_matting_erode_size=10)
    a = np.array(cut.convert('RGBA'))[:, :, 3]
    a = largest(a)
    a = fill_holes(a)
    a = drop_pink(bgr, a)          # 放在填洞之后：否则白描边会被当成内部空洞补回来
    a = fill_small_holes(a)
    a = largest(a)
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE,
                         cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    return a


def alpha_grabcut(bgr, cold_prior=True):
    h, w = bgr.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    mask[int(.03 * h):int(.97 * h), int(.02 * w):int(.98 * w)] = cv2.GC_PR_FGD
    mask[:max(3, int(.02 * h))] = cv2.GC_BGD
    mask[:, :max(3, int(.02 * w))] = cv2.GC_BGD
    mask[:, int(.98 * w):] = cv2.GC_BGD
    cool = np.zeros((h, w), np.uint8)
    if cold_prior:
        B, G, R = [bgr[:, :, i].astype(np.int16) for i in range(3)]
        cool = ((B > R + 18) & (B > 70)).astype(np.uint8)
        mask[cool > 0] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(bgr, mask, (0, 0, w, h), bgd, fgd, 10, cv2.GC_INIT_WITH_MASK)
    a = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    if cold_prior:
        ratio = cv2.blur(cool.astype(np.float32), (17, 17))
        a[(ratio > 0.45) & (cool > 0)] = 0
    a = fill_holes(largest(a))
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE,
                         cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    return a


def run(cid):
    cfg = JOBS[cid]
    path = os.path.join(PD, cfg['src'])
    if not os.path.exists(path):
        print('MISSING', path)
        return 1
    bgr = cv2.imread(path, cv2.IMREAD_COLOR)

    if cfg['mode'] == 'head':
        x0, y0, x1, y1 = cfg['crop']
        bgr = bgr[y0:y1, x0:x1]
        alpha = alpha_grabcut(bgr, cold_prior=True)
    else:
        alpha = alpha_rembg(bgr)

    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.55)
    rgba = cv2.cvtColor(bgr, cv2.COLOR_BGR2BGRA)
    rgba[:, :, 3] = alpha

    ys, xs = np.where(alpha > 12)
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
    ox, oy = (OUT_W - nw) // 2, OUT_H - nh
    canvas[oy:oy + nh, ox:ox + nw] = crop

    f0 = int(OUT_H * (1 - cfg['fade']))
    for y in range(f0, OUT_H):
        t = (y - f0) / float(max(1, OUT_H - 1 - f0))
        canvas[y, :, 3] = (canvas[y, :, 3].astype(np.float32) *
                           (1 - t * t * (3 - 2 * t))).astype(np.uint8)

    dst = os.path.join(PD, cid + '_cut.png')
    cv2.imwrite(dst, canvas)   # 已经是 BGRA，别再过 cvtColor
    print('OK %-11s %dx%d cover=%.2f %dB' %
          (cid, nw, nh, float((canvas[:, :, 3] > 40).mean()), os.path.getsize(dst)))
    return 0


def main():
    ids = sys.argv[1:] or list(JOBS.keys())
    for cid in ids:
        if cid not in JOBS:
            print('UNKNOWN', cid)
            return 1
        if run(cid):
            return 1
    print('==== portrait_cut done ====')
    return 0


if __name__ == '__main__':
    sys.exit(main())
