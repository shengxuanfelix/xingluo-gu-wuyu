#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成播片背景 assets/bg/nightcafe.jpg —— 深夜网吧，暖色灯 + 显示器冷光。
纯 PIL、确定性（固定随机种子），不依赖外部素材。
用法： python tools/bg_nightcafe.py
"""
import os
import random
from PIL import Image, ImageDraw, ImageFilter

W, H = 512, 720
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'bg', 'nightcafe.jpg')


def vgrad(top, bot):
    im = Image.new('RGB', (1, H))
    for y in range(H):
        t = y / float(H - 1)
        c = tuple(int(round(top[i] + (bot[i] - top[i]) * t)) for i in range(3))
        im.putpixel((0, y), c)
    return im.resize((W, H), Image.BILINEAR)


def layer():
    return Image.new('RGBA', (W, H), (0, 0, 0, 0))


def glow(l, r, box, color, blur):
    d = ImageDraw.Draw(l)
    d.ellipse(box, fill=color)
    return l.filter(ImageFilter.GaussianBlur(blur))


def main():
    random.seed(38512)

    base = vgrad((24, 19, 26), (33, 23, 19)).convert('RGBA')

    # 后墙的暖气片 / 墙面暗纹：几条极淡的横线，避免大片死板
    d = ImageDraw.Draw(base)
    for y in range(120, 300, 26):
        d.line([(0, y), (W, y)], fill=(46, 36, 34, 255), width=1)

    # 吊灯 + 光锥
    cone = layer()
    ImageDraw.Draw(cone).polygon(
        [(256, 66), (140, 500), (372, 500)], fill=(255, 208, 142, 46))
    cone = cone.filter(ImageFilter.GaussianBlur(46))
    base.alpha_composite(cone)

    lamp = layer()
    glow(lamp, 0, (222, 26, 290, 94), (255, 226, 172, 150), 26)
    ImageDraw.Draw(lamp).ellipse((232, 40, 280, 78), fill=(255, 236, 198, 255))
    ImageDraw.Draw(lamp).rectangle((248, 0, 264, 42), fill=(58, 46, 40, 255))
    ImageDraw.Draw(lamp).ellipse((236, 58, 276, 82), fill=(255, 206, 138, 235))
    base.alpha_composite(lamp)

    # 三台显示器：先铺一圈冷光，再画边框与屏
    cold = layer()
    screens = [(54, 262, 178, 368), (196, 244, 320, 350), (338, 262, 462, 368)]
    cd = ImageDraw.Draw(cold)
    for b in screens:
        for k, a in ((56, 16), (40, 18), (24, 22)):
            cd.ellipse((b[0] - k, b[1] - k, b[2] + k, b[3] + k), fill=(92, 170, 210, a))
    base.alpha_composite(cold.filter(ImageFilter.GaussianBlur(34)))

    d = ImageDraw.Draw(base)
    for b in screens:
        d.rectangle((b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4), fill=(26, 23, 27, 255))
        d.rectangle(b, fill=(42, 62, 78, 255))
        # 屏幕内容：几条更亮的条带
        d.rectangle((b[0] + 10, b[1] + 14, b[2] - 34, b[1] + 22), fill=(104, 158, 186, 255))
        d.rectangle((b[0] + 10, b[1] + 34, b[2] - 60, b[1] + 40), fill=(78, 122, 148, 255))
        d.rectangle((b[0] + 10, b[3] - 34, b[2] - 20, b[3] - 26), fill=(120, 96, 92, 255))
        d.rectangle((b[0] + 14, b[3], b[2] - 14, b[3] + 12), fill=(20, 18, 20, 255))

    # 桌面：横向台面 + 台面反光
    d.rectangle((0, 392, W, 452), fill=(48, 34, 28, 255))
    d.rectangle((0, 392, W, 396), fill=(96, 70, 54, 255))
    d.rectangle((0, 452, W, H), fill=(30, 22, 19, 255))

    for b in screens:
        # 屏光落在桌面上
        refl = layer()
        ImageDraw.Draw(refl).polygon(
            [(b[0], 396), (b[2], 396), (b[2] + 18, 448), (b[0] - 18, 448)],
            fill=(96, 158, 190, 44))
        base.alpha_composite(refl.filter(ImageFilter.GaussianBlur(16)))

    # 椅子剪影（靠背），挡住桌面下沿
    d = ImageDraw.Draw(base)
    for cx in (86, 256, 426):
        d.rounded_rectangle((cx - 58, 452, cx + 58, 640), radius=26, fill=(24, 18, 16, 255))
        d.rounded_rectangle((cx - 46, 466, cx + 46, 560), radius=18, fill=(32, 24, 21, 255))

    # 浮尘 / 灯下亮点
    dust = layer()
    for _ in range(26):
        x = random.randint(130, 382)
        y = random.randint(120, 420)
        r = random.choice((1, 1, 2))
        ImageDraw.Draw(dust).ellipse((x, y, x + r, y + r),
                                     fill=(255, 226, 186, random.randint(60, 130)))
    base.alpha_composite(dust.filter(ImageFilter.GaussianBlur(1.2)))

    # 暗角
    vg = Image.new('L', (W, H), 0)
    ImageDraw.Draw(vg).ellipse((-140, -60, W + 140, H + 120), fill=255)
    vg = vg.filter(ImageFilter.GaussianBlur(110))
    dark = Image.new('RGBA', (W, H), (8, 6, 9, 200))
    base = Image.composite(base, dark, vg.point(lambda v: min(255, int(36 + v * 0.86))))

    out = base.convert('RGB')
    out.save(OUT, quality=86)
    g = out.convert('L')
    data = list(g.get_flattened_data()) if hasattr(g, 'get_flattened_data') else list(g.getdata())
    print('OK mean=%d max=%d bytes=%d' %
          (sum(data) / len(data), max(data), os.path.getsize(OUT)))


if __name__ == '__main__':
    main()
