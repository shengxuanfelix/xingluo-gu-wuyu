#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""给播片客座立绘卡切一张竖构图（3:4）的裁图。
源图是 512x720 的全身/半身立绘，卡框是 152x196（≈3:4），
直接 object-fit:cover 会把头切掉或者拖进大片空白底色，所以先裁好再上。
用法： python tools/portrait_card.py
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PD = os.path.join(HERE, '..', 'assets', 'portraits')

# id: (源文件, 裁剪框 left, top, right, bottom, 输出宽)
JOBS = [
    ('shengxuan', 'shengxuan.png', (86, 118, 426, 571), 300),
    ('yiluo',     'yiluo.png',     (36,  44, 476, 631), 300),
]


def main():
    for cid, src, box, ow in JOBS:
        im = Image.open(os.path.join(PD, src)).convert('RGB')
        w, h = im.size
        l, t, r, b = box
        l = max(0, min(l, w - 8)); t = max(0, min(t, h - 8))
        r = max(l + 8, min(r, w)); b = max(t + 8, min(b, h))
        # 夹成严格 3:4
        cw, ch = r - l, b - t
        if cw * 4 > ch * 3:
            nw = int(round(ch * 3 / 4.0))
            cx = l + cw // 2
            l = max(0, min(cx - nw // 2, w - nw)); r = l + nw
        else:
            nh = int(round(cw * 4 / 3.0))
            cy = t + ch // 2
            t = max(0, min(cy - nh // 2, h - nh)); b = t + nh
        crop = im.crop((l, t, r, b)).resize((ow, int(round(ow * 4 / 3.0))), Image.LANCZOS)
        out = os.path.join(PD, cid + '_card.png')
        crop.save(out, optimize=True)
        print('%-10s %s -> %s %s %dB' % (cid, (l, t, r, b), crop.size, cid + '_card.png',
                                         os.path.getsize(out)))


if __name__ == '__main__':
    main()
