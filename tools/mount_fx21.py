#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FX2.1 集成挂载（幂等，可重复执行）。

挂载内容：
  <link style22.css>                  在 style21-art.css 之后（必须是最后一张）
  <script js/data18.js>               在 data17.js 之后、core.js 之前
  <script js/world18.js> / js/ui18.js 在 ui17.js 之后、boot.js 之前
  package.json build.files 加 style22.css

用法: python3 tools/mount_fx21.py [--dry-run]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DRY = '--dry-run' in sys.argv


def log(msg):
    print(('[DRY] ' if DRY else '') + msg)


def patch_html():
    p = ROOT / 'index.html'
    s = p.read_text(encoding='utf-8')
    orig = s

    # 1) 样式表：紧跟 style21-art.css（覆盖式样式表，顺序反了就全废）
    css_anchor = '<link rel="stylesheet" href="style21-art.css" />'
    if css_anchor not in s:
        raise RuntimeError('style21-art.css anchor not found')
    tag = '<link rel="stylesheet" href="style22.css" />'
    if tag not in s:
        s = s.replace(css_anchor, css_anchor + '\n' + tag, 1)
        log('html + style22.css')
    i21a = s.find('href="style21-art.css"')
    i22 = s.find('href="style22.css"')
    assert i21a >= 0 and i22 > i21a, 'css order broken'

    # 2) 数据包：data17.js 之后、core.js 之前
    data_anchor = '<script src="js/data17.js"></script>'
    if data_anchor not in s:
        raise RuntimeError('data17.js anchor not found')
    tag = '<script src="js/data18.js"></script>'
    if tag not in s:
        s = s.replace(data_anchor, data_anchor + '\n' + tag, 1)
        log('html + js/data18.js')
    assert s.find(tag) < s.find('<script src="js/core.js"></script>'), 'data18 must precede core'

    # 3) 规则/界面：ui17.js 之后、boot.js 之前
    ui_anchor = '<script src="js/ui17.js"></script>'
    if ui_anchor not in s:
        raise RuntimeError('ui17.js anchor not found')
    for name in ('world18.js', 'ui18.js'):
        tag = '<script src="js/%s"></script>' % name
        if tag not in s:
            s = s.replace(ui_anchor, ui_anchor + '\n' + tag, 1)
            ui_anchor = tag
            log('html + js/' + name)
    i_boot = s.find('<script src="js/boot.js"></script>')
    assert s.find('js/world18.js') < s.find('js/ui18.js') < i_boot, 'script order broken'

    if s != orig and not DRY:
        p.write_text(s, encoding='utf-8')
        log('index.html written')
    elif s == orig:
        log('index.html already mounted (no change)')
    return s


def patch_package():
    p = ROOT / 'package.json'
    data = json.loads(p.read_text(encoding='utf-8'))
    files = data['build']['files']
    changed = False
    name = 'style22.css'
    if name not in files:
        idx = files.index('style21-art.css') + 1 if 'style21-art.css' in files else len(files)
        files.insert(idx, name)
        changed = True
        log('package.json build.files + ' + name)
    if changed and not DRY:
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        log('package.json written')
    elif not changed:
        log('package.json already has style22.css')
    return files


def main():
    patch_html()
    files = patch_package()
    print('---- final build.files ----')
    print(json.dumps(files, ensure_ascii=False, indent=1))
    print('---- mount_fx21 OK ----')


if __name__ == '__main__':
    main()
