#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FX1.5 立绘后处理（精确映射版）。

用法：
    python3 tools/portrait_finish.py miku="路径/原图.png" teto="路径/原图.png" ...
或：
    python3 tools/portrait_finish.py --scan
    # 扫描 assets/portraits/ 下所有带时间戳的未归档原图，
    # 按 mtime 升序，依次对应 assets/_gen/_pending.json 里的 id 列表。

处理：裁掉底部 6.5%（右下角「AI生成」水印）→ resize 512x720 → PNG optimize
     → 输出 assets/portraits/<id>.png → 删除原图。
"""
from PIL import Image
import os
import sys
import json
import glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'portraits')
GEN = os.path.join(ROOT, 'assets', '_gen')
W, H = 512, 720
CROP_BOTTOM = 0.935


def finish(src, cid):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, int(h * CROP_BOTTOM)))
    im = im.resize((W, H), Image.LANCZOS)
    dst = os.path.join(OUT, cid + '.png')
    im.save(dst, 'PNG', optimize=True)
    size = os.path.getsize(dst)
    try:
        os.remove(src)
    except OSError:
        pass
    return size


def collect():
    pairs = []
    for arg in sys.argv[1:]:
        if arg == '--scan':
            pending_file = os.path.join(GEN, '_pending.json')
            ids = json.load(open(pending_file, encoding='utf-8')) if os.path.exists(pending_file) else []
            raws = sorted(
                [p for p in glob.glob(os.path.join(OUT, '*.png'))
                 if os.path.basename(p) not in [i + '.png' for i in ids]
                 and os.path.basename(p).startswith('Japanese_')],
                key=os.path.getmtime)
            if len(raws) != len(ids):
                print('SCAN_MISMATCH raws=%d ids=%d' % (len(raws), len(ids)))
                print('raws', [os.path.basename(p) for p in raws])
                print('ids', ids)
                return None
            pairs = list(zip(ids, raws))
        elif '=' in arg:
            k, v = arg.split('=', 1)
            pairs.append((k.strip(), v.strip()))
    return pairs


def main():
    pairs = collect()
    if pairs is None:
        return 1
    if not pairs:
        print('NO_PAIRS')
        return 1
    ok = fail = 0
    for cid, src in pairs:
        if not os.path.exists(src):
            print('MISSING', cid, src)
            fail += 1
            continue
        try:
            size = finish(src, cid)
            print('OK', cid, str(size) + 'B')
            ok += 1
        except Exception as e:
            print('FAIL', cid, repr(e))
            fail += 1
    print('==== portrait_finish OK=%d FAIL=%d ====' % (ok, fail))
    return 0 if fail == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
