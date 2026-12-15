#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 nightcafe 背景提亮一档：夜间但看得见东西，别像纯黑。
用法： python tools/bg_tone.py assets/bg/nightcafe.jpg 0.62
"""
import sys
from PIL import Image, ImageEnhance

def main():
    path = sys.argv[1]
    gamma = float(sys.argv[2]) if len(sys.argv) > 2 else 0.62
    im = Image.open(path).convert('RGB')
    lut = [min(255, int(round(255.0 * ((i / 255.0) ** gamma)))) for i in range(256)]
    flat = []
    for v in lut:
        flat.extend((v, v, v))
    im = im.point(flat)
    im = ImageEnhance.Color(im).enhance(1.12)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    im.save(path, quality=88)
    g = im.convert('L')
    data = list(g.get_flattened_data()) if hasattr(g, 'get_flattened_data') else list(g.getdata())
    print('OK gamma=%s mean=%d max=%d' % (gamma, sum(data) / len(data), max(data)))

if __name__ == '__main__':
    main()
