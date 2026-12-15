#!/usr/bin/env bash
# =========================================================
# build-apk.sh —— 不用 Gradle / Android Studio，直接用 build-tools
# 把 mobile/www 打成一个签名的、可直接侧载安装的 APK。
# 用法：bash mobile-apk/build-apk.sh
# =========================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/mobile-apk/app"
SDK="$ROOT/mobile-apk/toolchain/sdk"
BT="$SDK/build-tools/34.0.0"
AJ="$SDK/platforms/android-34/android.jar"
OUT="$ROOT/mobile-apk/out"
DELIVER="$ROOT/output/星洛谷狂想曲-FX8.0-Android.apk"

winp() { cygpath -w "$1" 2>/dev/null || printf '%s' "$1"; }

echo "== 0 环境 =="
[ -f "$AJ" ] || { echo "缺 android.jar：$AJ"; exit 1; }
JH="$(java -XshowSettings:properties -version 2>&1 | awk -F'= ' '/java.home/{gsub(/\r/,"",$2);print $2;exit}')"
KEYTOOL="$JH/bin/keytool"
[ -x "$KEYTOOL" ] || [ -f "$KEYTOOL.exe" ] || { echo "找不到 keytool：$KEYTOOL"; exit 1; }
echo "  JDK: $JH"
echo "  SDK: $SDK"

mkdir -p "$OUT" "$APP/assets" "$APP/res/mipmap" "$OUT/classes" "$OUT/dex" "$ROOT/output"
rm -f "$OUT/compiled.flata" "$OUT/base.apk" "$OUT/aligned.apk" "$OUT/signed.apk"

echo "== 1 同步 www 与图标 =="
python -c "
import pathlib, shutil, sys
from PIL import Image
root = pathlib.Path(sys.argv[1])
a = root/'mobile-apk/app/assets'
src_www = root/'mobile/www'
dst = a/'www'
# 逐文件清掉源里已删除的残留（不删整棵目录，避免触发批量删除保护）
keep = {str(p.relative_to(src_www)) for p in src_www.rglob('*') if p.is_file()}
if dst.exists():
    stale = [p for p in dst.rglob('*') if p.is_file() and str(p.relative_to(dst)) not in keep]
    for p in stale:
        p.unlink()
    print('  stale removed: %d' % len(stale))
shutil.copytree(src_www, dst, dirs_exist_ok=True)
leftover = [p for p in dst.rglob('*') if p.is_file() and str(p.relative_to(dst)) not in keep]
assert not leftover, 'APK 资源仍有残留: %s' % [str(p) for p in leftover[:5]]
n = sum(1 for _ in dst.rglob('*') if _.is_file())
print('  assets/www: %d files' % n)
# 平板 / 高 DPI 手机：launcher 图标按密度分档，不让系统把单张 192px 拉糊
src = Image.open(root/'mobile/www/icon-512.png').convert('RGBA')
res = root/'mobile-apk/app/res'
base = res/'mipmap'; base.mkdir(parents=True, exist_ok=True)
src.resize((192,192), Image.LANCZOS).save(base/'ic_launcher.png','PNG',optimize=True)
for q,n in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    d = res/('mipmap-'+q); d.mkdir(parents=True, exist_ok=True)
    src.resize((n,n), Image.LANCZOS).save(d/'ic_launcher.png','PNG',optimize=True)
print('  launcher icons: default + mdpi/hdpi/xhdpi/xxhdpi/xxxhdpi')
" "$ROOT"

echo "== 2 签名密钥 =="
if [ ! -f "$OUT/debug.keystore" ]; then
  "$KEYTOOL" -genkeypair -v -keystore "$(winp "$OUT/debug.keystore")" \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass android -keypass android \
    -dname "CN=Xingluogu Debug, OU=Mobile, O=Xingluogu, C=CN" >/dev/null 2>&1
  echo "  已生成 debug.keystore"
else
  echo "  复用现有 debug.keystore"
fi

echo "== 3 aapt2 编译资源并链接 APK 骨架 =="
"$BT/aapt2.exe" compile --dir "$(winp "$APP/res")" -o "$(winp "$OUT/compiled.flata")"
"$BT/aapt2.exe" link -o "$(winp "$OUT/base.apk")" \
  -I "$(winp "$AJ")" \
  --manifest "$(winp "$APP/AndroidManifest.xml")" \
  -A "$(winp "$APP/assets")" \
  --auto-add-overlay \
  "$(winp "$OUT/compiled.flata")"
echo "  base.apk $(stat -c%s "$OUT/base.apk") B"

echo "== 4 javac → d8 → classes.dex =="
javac --release 8 -nowarn -encoding UTF-8 \
  -classpath "$(winp "$AJ")" \
  -d "$(winp "$OUT/classes")" \
  "$(winp "$APP/src/cn/xingluogu/farmpet/MainActivity.java")"
CLS_W=()
while IFS= read -r f; do CLS_W+=("$(winp "$f")"); done < <(find "$OUT/classes" -name '*.class')
echo "  ${#CLS_W[@]} 个 class"
java -cp "$(winp "$BT/lib/d8.jar")" com.android.tools.r8.D8 \
  --lib "$(winp "$AJ")" --min-api 21 --output "$(winp "$OUT/dex")" \
  "${CLS_W[@]}"
# 重建整个 zip，而不是用 'a' 追加：aapt2 写出的条目带对齐 extra field，
# 追加模式只重写中央目录会让 local header 与 central dir 不一致
# （Android libziparchive 会刷一堆 "header mismatch" 警告）。
python -c "
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
src = zipfile.ZipFile(apk, 'r')
items = []
for info in src.infolist():
    data = src.read(info.filename) if not info.is_dir() else b''
    items.append((info, data))
src.close()
with zipfile.ZipFile(apk, 'w') as z:
    for info, data in items:
        zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
        zi.compress_type = info.compress_type
        zi.external_attr = info.external_attr
        zi.create_system = info.create_system
        zi.comment = info.comment
        z.writestr(zi, data)
    z.write(dex, 'classes.dex', compress_type=zipfile.ZIP_DEFLATED)
print('  APK 重建完成，classes.dex 已注入 (%d 条目)' % (len(items)+1))
" "$OUT/base.apk" "$OUT/dex/classes.dex"

echo "== 5 zipalign + apksigner =="
"$BT/zipalign.exe" -f 4 "$(winp "$OUT/base.apk")" "$(winp "$OUT/aligned.apk")"
java -jar "$(winp "$BT/lib/apksigner.jar")" sign \
  --ks "$(winp "$OUT/debug.keystore")" \
  --ks-pass pass:android --key-pass pass:android \
  --v1-signing-enabled true --v2-signing-enabled true \
  --out "$(winp "$OUT/signed.apk")" "$(winp "$OUT/aligned.apk")"
java -jar "$(winp "$BT/lib/apksigner.jar")" verify --verbose "$(winp "$OUT/signed.apk")" \
  | head -8

echo "== 6 校验并交付 =="
"$BT/aapt2.exe" dump badging "$(winp "$OUT/signed.apk")" | head -10
python -c "
import pathlib, sys, zipfile
p, root = sys.argv[1], pathlib.Path(sys.argv[2])
z = zipfile.ZipFile(p)
n = z.namelist()
print('  APK 条目: %d' % len(n))
print('  assets/www: %d' % sum(1 for x in n if x.startswith('assets/www/')))
for must in ('AndroidManifest.xml','classes.dex','resources.arsc','assets/www/index.html','assets/www/js/boot.js','assets/www/mobile.css','assets/www/mobile.js'):
    print(('  OK   ' if must in n else '  MISS ') + must)
www = {x[len('assets/www/'):] for x in n if x.startswith('assets/www/')}
src_www = root/'mobile/www'
src = {str(f.relative_to(src_www)).replace(chr(92), '/') for f in src_www.rglob('*') if f.is_file()}
stale, missing = sorted(www-src), sorted(src-www)
print('  stale=%d missing=%d' % (len(stale), len(missing)))
for s in stale[:10]:
    print('  STALE ' + s)
assert not stale and not missing, 'APK 与 mobile/www 不一致'
" "$OUT/signed.apk" "$ROOT"

cp "$OUT/signed.apk" "$DELIVER"
echo "  交付: $DELIVER ($(stat -c%s "$DELIVER") B)"
echo "APK_BUILD_OK"
