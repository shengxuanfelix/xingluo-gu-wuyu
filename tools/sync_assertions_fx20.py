#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FX2.0 补丁：旧回归断言同步（幂等，与 mount_fx20.py 配套执行）。

只改 test/regression7.js 两处，不动断言逻辑、不删断言：
  1) maps6: DATA.MAPS.length 6 -> 7，六地列表补 'abyss'
  2) mapUnlockedHigh: 排除 abyss（它按 ch:2 剧情解锁，不按 level）

用法: python3 tools/sync_assertions_fx20.py [--dry-run]
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DRY = '--dry-run' in sys.argv
P = ROOT / 'test' / 'regression7.js'

OLD_MAPS = "      ok('maps6', DATA.MAPS.length === 6 && ['forest','valley','prairie','island','snow','desert'].every(id => !!DATA.mapById(id)));"
NEW_MAPS = "      ok('maps7', DATA.MAPS.length === 7 && ['forest','valley','prairie','island','snow','desert','abyss'].every(id => !!DATA.mapById(id)));"

OLD_UNLOCK = "      ok('mapUnlockedHigh', DATA.MAPS.every(m => World.sceneUnlocked(m.id)));"
NEW_UNLOCK = "      ok('mapUnlockedHigh', DATA.MAPS.filter(m => m.id !== 'abyss').every(m => World.sceneUnlocked(m.id)));"


def main():
    s = P.read_text(encoding='utf-8')
    orig = s
    for old, new, name in ((OLD_MAPS, NEW_MAPS, 'maps6->maps7'),
                           (OLD_UNLOCK, NEW_UNLOCK, 'mapUnlockedHigh')):
        if new in s:
            print('[skip] already synced:', name)
        elif old in s:
            s = s.replace(old, new, 1)
            print(('[DRY] ' if DRY else '') + 'synced:', name)
        else:
            print('ERROR pattern not found:', name)
            return 1
    if s != orig and not DRY:
        P.write_text(s, encoding='utf-8')
        print('test/regression7.js written')
    # 校验：不删断言、断言条数不变
    n_before = orig.count('ok(')
    n_after = s.count('ok(')
    assert n_before == n_after, 'assertion count changed %d -> %d' % (n_before, n_after)
    print('assertion count unchanged:', n_after)
    print('---- sync_assertions_fx20 OK ----')
    return 0


if __name__ == '__main__':
    sys.exit(main())
