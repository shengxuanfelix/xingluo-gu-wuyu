# =========================================================
# build.py —— 从桌面版源码重建移动版 www/
# 可重复执行：版本升级后重跑一次即可，不改动桌面项目任何文件。
# 用法：python mobile/build.py
# =========================================================
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WWW = ROOT / 'mobile' / 'www'
WWW.mkdir(parents=True, exist_ok=True)

MOBILE_META = '''<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<meta name="theme-color" content="#8a5a35" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="星洛谷" />
<link rel="manifest" href="manifest.webmanifest" />
<link rel="apple-touch-icon" href="icon-192.png" />'''

# ---------- 1 复制静态资源 ----------
shutil.copy2(ROOT / 'index.html', WWW / 'index.html')
for css in sorted(ROOT.glob('*.css')):
    shutil.copy2(css, WWW / css.name)
js_src, js_dst = ROOT / 'js', WWW / 'js'
js_dst.mkdir(exist_ok=True)
# 下划线开头的文件是本地备份/草稿，不是运行时代码，不复制进 www，
# 也不会写进 sw.js 预缓存（历史遗留：临时备份曾被打进 APK，白占体积）。
for f in sorted(js_src.glob('*.js')):
    if f.name.startswith('_'):
        continue
    shutil.copy2(f, js_dst / f.name)
assets_dst = WWW / 'assets'
if assets_dst.exists():
    shutil.rmtree(assets_dst)
shutil.copytree(ROOT / 'assets', assets_dst)

# ---------- 1b 隔离桌面「宽屏全屏」样式（本次 bug 的根因） ----------
# 桌面 style*.css 里 is-full 一共 175 条规则：#app 改成 100vw/100vh、
# 农场改 auto-fit 网格、深渊战斗改 grid-area、hud/tabs/page 全部拉宽。
# 这套是给 1920px 桌面写的。手机上只要带上 is-full 就整页错位，
# 尤其 body.is-full{display:block} 会破坏 flex 居中，配合移动版的
# transform:scale() 直接把整个画布推出屏幕（下半截看不见）。
# 做法：只改复制过来的 CSS 副本，把类名换成一个永不出现的名字。
# JS 仍照常加 is-full，桌面语义与存档一位都不动，移动端一条都不命中。
DESK_FULL = 'desk-full-off'
disabled = 0
for css in sorted(WWW.glob('*.css')):
    if css.name == 'mobile.css':
        continue
    text = css.read_text(encoding='utf-8')
    if 'is-full' in text:
        disabled += text.count('is-full')
        css.write_text(text.replace('is-full', DESK_FULL), encoding='utf-8')
assert disabled > 100, '桌面全屏规则没找到，隔离逻辑可能失效：%d' % disabled
for css in sorted(WWW.glob('*.css')):
    if css.name != 'mobile.css':
        assert 'is-full' not in css.read_text(encoding='utf-8'), css.name
print('桌面宽屏全屏规则已隔离: %d 处' % disabled)

# ---------- 2 注入移动版元信息 / 覆盖表 / 运行时 ----------
p = WWW / 'index.html'
html = p.read_text(encoding='utf-8')

old_vp = '<meta name="viewport" content="width=device-width, initial-scale=1" />'
assert old_vp in html, 'viewport 标记没找到，原版 index.html 可能被改过'
html = html.replace(old_vp, MOBILE_META, 1)

# 手机上「全屏」= 横屏沉浸，不是桌面那套宽屏布局：按钮与设置页文案同步
html = html.replace('title="全屏 / 小窗（F）"', 'title="横屏全屏（F）"', 1)
old_set = '<div class="set-t">全屏模式</div><div class="set-d">铺满屏幕，世界页与家园变成宽屏布局</div>'
new_set = '<div class="set-t">横屏全屏</div><div class="set-d">横过来玩，收起状态栏与导航栏</div>'
assert old_set in html, '设置页全屏行文案变了，需同步 build.py'
html = html.replace(old_set, new_set, 1)

assert '</head>' in html
html = html.replace('</head>', '<link rel="stylesheet" href="mobile.css" />\n</head>', 1)

assert '</body>' in html
html = html.replace('</body>', '<script src="mobile.js"></script>\n</body>', 1)

# 防止重复注入
assert html.count('mobile.css') == 1 and html.count('mobile.js') == 1
p.write_text(html, encoding='utf-8')

# ---------- 3 生成 Service Worker 预缓存清单 ----------
skip = {'sw.js', 'mobile.css.map'}
files = []
for f in sorted(WWW.rglob('*')):
    if not f.is_file() or f.name in skip:
        continue
    rel = f.relative_to(WWW).as_posix()
    files.append('./' + rel)
files.append('./')
files.append('./index.html')
files = sorted(set(files))

# 缓存名必须跟内容走。以前写死 'FX25'，改了 CSS/JS 后 PWA 仍吃旧缓存，
# 手机上会一直显示旧版，表现为「明明修了却没生效」。
h = hashlib.sha256()
for f in sorted(WWW.rglob('*')):
    if not f.is_file() or f.name == 'sw.js':
        continue
    h.update(f.relative_to(WWW).as_posix().encode('utf-8'))
    h.update(f.read_bytes())
cache = 'xingluogu-mobile-' + h.hexdigest()[:12]

sw = '''/* 由 mobile/build.py 生成，勿手改 */
const CACHE = %s;
const FILES = %s;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
''' % (json.dumps(cache), json.dumps(files, ensure_ascii=False, indent=2))
(WWW / 'sw.js').write_text(sw, encoding='utf-8')

print('WWW rebuilt: %d files, %d precache entries, cache=%s' % (
    sum(1 for _ in WWW.rglob('*') if _.is_file()), len(files), cache))
print('size: %.2f MB' % (sum(f.stat().st_size for f in WWW.rglob('*') if f.is_file()) / 1048576))
