# -*- coding: utf-8 -*-
"""把宣传图文合成一张可分享的竖版长图（Pillow，纯静态）"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
IMG = os.path.join(ROOT, 'output', 'promo')
OUT = os.path.join(ROOT, 'output', '星洛谷狂想曲-宣传长图.png')

PAPER = (255, 249, 236)
CREAM = (243, 228, 196)
WOOD = (138, 90, 53)
DEEP = (74, 48, 24)
SOFT = (106, 82, 56)
ROSE = (181, 88, 107)

FB = 'C:/Windows/Fonts/msyhbd.ttc'   # 微软雅黑粗
FR = 'C:/Windows/Fonts/msyh.ttc'     # 微软雅黑常规
f_kicker = ImageFont.truetype(FR, 22)
f_title  = ImageFont.truetype(FB, 68)
f_sub    = ImageFont.truetype(FR, 28)
f_lede   = ImageFont.truetype(FR, 24)
f_tag    = ImageFont.truetype(FB, 19)
f_no     = ImageFont.truetype(FB, 20)
f_h3     = ImageFont.truetype(FB, 32)
f_body   = ImageFont.truetype(FR, 22)

CARDS = [
    ('05-exchange.png', '01 / 股票系统', '山谷也有自己的股市',
     ['柜台每三秒跳一次价，指数挂在最上面。', '星海文娱涨了两个点，买哪只看你自己。'], ROSE),
    ('06-abyss.png', '02 / 深渊系统', '带一副牌，往谷底走',
     ['十二层，石阶往下数，提灯只照三格。', '回合外攒装备，回合内组卡组。'], ROSE),
    ('08-relations.png', '03 / 恋爱系统', '一颗心，要慢慢攒',
     ['相处值、聊过几次、下一颗心差什么，都写清楚。', '一天送再多东西，也换不来耐心。'], ROSE),
    ('07-theatre.png', '04 / 虚拟歌姬', '八位歌姬，只在剧院见',
     ['今日舞台写着曲目，点一下就能听她唱。', '幸福指数跟着相处涨，闷头干活会掉。'], ROSE),
    ('01-farm.png', '05 / 农场', '十块田，从空地到收获',
     ['翻土、下种，熟了会亮起来。', '订单条挂在顶上，做成一单走一格。'], WOOD),
    ('03-focus.png', '06 / 专注', '坐下来，认真二十五分钟',
     ['圆环走完一圈就是一个番茄，时间也能自己定。', '完成一个番茄，作物跟着长一截。'], WOOD),
    ('02-world-mine.png', '07 / 矿洞', '往深处挖，一层层换东西',
     ['浅层出铜矿和木头，往下才见铁矿与古物。', '挖上来的能卖，也能熔成锭打工具。'], WOOD),
    ('02-world-cellar.png', '08 / 酒窖', '酿好了别急着收',
     ['多放一倍时间出银质，三倍出金质。', '什么时候收，慢慢就有自己的节奏。'], WOOD),
]

def text_w(draw, text, font):
    b = draw.textbbox((0, 0), text, font=font)
    return b[2] - b[0]

def wrap(draw, text, font, maxw):
    """按像素宽度折行，尽量在标点处断"""
    lines, cur = [], ''
    for ch in text:
        if text_w(draw, cur + ch, font) > maxw and cur:
            lines.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        lines.append(cur)
    return lines

W = 1080
PAD = 44
CARD_W = (W - PAD * 2 - 28) // 2
IMG_W = CARD_W - 32
TXT_PAD = 24
HEADER_H = 360
CARD_IMG_H = int(IMG_W * 900 / 600)   # 原图 600x900
CARD_TXT_H = 250
ROW_GAP = 34
ROWS = (len(CARDS) + 1) // 2
H = HEADER_H + ROWS * (CARD_IMG_H + CARD_TXT_H + ROW_GAP) + 200

canvas = Image.new('RGB', (W, H), CREAM)
d = ImageDraw.Draw(canvas)

# 头图区
d.rectangle([0, 0, W, HEADER_H], fill=(247, 234, 208))
d.line([0, HEADER_H, W, HEADER_H], fill=(*WOOD,), width=2)
kw = text_w(d, '桌面小窗  ·  山谷物语', f_kicker)
d.rounded_rectangle([W//2 - kw//2 - 20, 48, W//2 + kw//2 + 20, 92],
                    radius=22, outline=WOOD, width=2)
d.text((W//2, 70), '桌面小窗  ·  山谷物语', font=f_kicker, fill=WOOD, anchor='mm')
d.text((W//2, 158), '星洛谷狂想曲', font=f_title, fill=DEEP, anchor='mm')
d.text((W//2, 224), '把日子过成一片山谷', font=f_sub, fill=WOOD, anchor='mm')
d.text((W//2, 292), '种地、炒股、下深渊、听歌，也可以坐下来专注二十五分钟。',
       font=f_lede, fill=SOFT, anchor='mm')

for i, (fn, no, title, paras, accent) in enumerate(CARDS):
    row, col = divmod(i, 2)
    x = PAD + col * (CARD_W + 28)
    y = HEADER_H + 30 + row * (CARD_IMG_H + CARD_TXT_H + ROW_GAP)

    # 卡片底
    d.rounded_rectangle([x, y, x + CARD_W, y + CARD_IMG_H + CARD_TXT_H],
                        radius=16, fill=PAPER, outline=(*WOOD,), width=2)

    # 截图
    im = Image.open(os.path.join(IMG, fn)).convert('RGB')
    im = im.resize((IMG_W, CARD_IMG_H), Image.LANCZOS)
    canvas.paste(im, (x + 16, y + 16))

    ty = y + CARD_IMG_H + 34
    d.text((x + TXT_PAD, ty), no, font=f_no, fill=accent)
    d.text((x + TXT_PAD, ty + 30), title, font=f_h3, fill=DEEP)
    py = ty + 78
    for p in paras:
        for line in wrap(d, p, f_body, CARD_W - TXT_PAD * 2):
            d.text((x + TXT_PAD, py), line, font=f_body, fill=SOFT)
            py += 32
        py += 6

# 页脚
fy = H - 120
d.text((W//2, fy), '山谷不用赶，慢慢走就好', font=f_h3, fill=DEEP, anchor='mm')
d.text((W//2, fy + 52), '星洛谷狂想曲 · 山谷物语', font=f_body, fill=SOFT, anchor='mm')

canvas.save(OUT, 'PNG', optimize=True)
print('SAVED', OUT, canvas.size, os.path.getsize(OUT), 'bytes')
