#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FX2.0 补丁集成挂载（幂等，可重复执行）。

挂载内容：
  <link style21.css> / <link style21-art.css>  在 style20.css 之后
  <script js/data17.js>                        在 data16.js 之后、core.js 之前
  <script js/world17.js> / js/ui17.js          在 ui16.js 之后、boot.js 之前
  package.json build.files 加两个 css

用法: python3 tools/mount_fx20.py [--dry-run]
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

    # 1) 样式表：紧跟 style20.css
    css_anchor = '<link rel="stylesheet" href="style20.css" />'
    if css_anchor not in s:
        raise RuntimeError('style20.css anchor not found')
    for name in ('style21.css', 'style21-art.css'):
        tag = '<link rel="stylesheet" href="%s" />' % name
        if tag not in s:
            s = s.replace(css_anchor, css_anchor + '\n' + tag, 1)
            # 下一次插入点在刚插入的这一行之后，保证顺序
            css_anchor = tag
            log('html + ' + name)
    # 校验顺序
    i21 = s.find('href="style21.css"')
    i21a = s.find('href="style21-art.css"')
    assert i21 >= 0 and i21a > i21, 'css order broken'

    # 2) 数据包：data16.js 之后
    data_anchor = '<script src="js/data16.js"></script>'
    if data_anchor not in s:
        raise RuntimeError('data16.js anchor not found')
    tag = '<script src="js/data17.js"></script>'
    if tag not in s:
        s = s.replace(data_anchor, data_anchor + '\n' + tag, 1)
        log('html + js/data17.js')
    assert s.find(tag) < s.find('<script src="js/core.js"></script>'), 'data17 must precede core'

    # 3) 规则/界面：ui16.js 之后、boot.js 之前
    ui_anchor = '<script src="js/ui16.js"></script>'
    if ui_anchor not in s:
        raise RuntimeError('ui16.js anchor not found')
    for name in ('world17.js', 'ui17.js'):
        tag = '<script src="js/%s"></script>' % name
        if tag not in s:
            s = s.replace(ui_anchor, ui_anchor + '\n' + tag, 1)
            ui_anchor = tag
            log('html + js/' + name)
    i_boot = s.find('<script src="js/boot.js"></script>')
    assert s.find('js/world17.js') < s.find('js/ui17.js') < i_boot, 'script order broken'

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
    # 锚点随每次插入前移，保证 20 → 21 → 21-art 的顺序
    anchor = 'style20.css'
    for name in ('style21.css', 'style21-art.css'):
        if name not in files:
            idx = files.index(anchor) + 1 if anchor in files else len(files)
            files.insert(idx, name)
            changed = True
            log('package.json build.files + ' + name)
        anchor = name
    if changed and not DRY:
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        log('package.json written')
    elif not changed:
        log('package.json already has both css')
    return files


def main():
    patch_html()
    files = patch_package()
    print('---- final build.files ----')
    print(json.dumps(files, ensure_ascii=False, indent=1))
    print('---- mount_fx20 OK ----')


if __name__ == '__main__':
    main()
