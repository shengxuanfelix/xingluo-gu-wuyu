#!/usr/bin/env bash
# 跑全量回归，逐套串行，两种输出格式都认
cd "$(dirname "$0")/.." || exit 1
SUITES="regression regression6 regression7 regression8 regression9 regression10 regression11 regression12 regression13 regression15 regression16 regression17 regression18 regression19 regression20 regression21 regression22 regression23 regression24 regression25 regression26 regression27 regression28 regression29 regression30 regression31 regression32 regression33 regression34 regression35 regression36 regression37 regression38 regression39 regression40 regression41 regression45 regression46 regression47 regression48 regression49 regression50 regression51 regression53 regression54 regression55 regression56 regression57 regression58 regression59 regression60 regression61 regression62 regression63 regression64 regression65 regression66 regression67 regression68 regression69 regression70 regression71 regression72 regression73 regression74 regression75 regression76 regression77 regression78 regression79 regression80 regression81 regression82 regression83 regression84 regression85 regression86 regression87 regression88 regression90 regression91 regression92 regression93 regression94 regression96 regression97 regression101 regression102 regression103"
LOG=test/_runall.log
: > "$LOG"
TOTAL_ALL=0; PASS_ALL=0; FAIL_ALL=0; BAD=""
for s in $SUITES; do
  # 每套用独立 userData：不碰玩家的 %APPDATA%\stardew-pet-farm，也不受上一次跑残留的
  # GPU/Network 缓存影响（缓存坏掉会让 Electron 卡在启动，表现为整套挂住不返回）。
  UD="${TMPDIR:-/tmp}/fxrun-$s"
  rm -rf "$UD" 2>/dev/null || true
  # 单套超时：一套卡住不该让整批出不了结论（历史上 regression51 偶发卡在启动）
  out=$(timeout "${SUITE_TIMEOUT:-240}" env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron "test/$s.js" --user-data-dir="$UD" 2>&1)
  rc=$?
  rm -rf "$UD" 2>/dev/null || true
  echo "=============== $s ===============" >> "$LOG"
  echo "$out" >> "$LOG"
  # 格式一：TOTAL=n PASS=n FAIL=n      格式二：PASS n / FAIL n / TOTAL n
  line=$(echo "$out" | grep -E "^TOTAL=" | tail -1)
  if [ -z "$line" ]; then line=$(echo "$out" | grep -E "^PASS [0-9]+ / FAIL [0-9]+ / TOTAL [0-9]+" | tail -1); fi
  if [ -z "$line" ]; then line=$(echo "$out" | grep -E "^PASS [0-9]+ / FAIL [0-9]+" | tail -1); fi
  if [ -z "$line" ]; then
    if [ "$rc" = "124" ]; then printf '%-14s TIMEOUT(>%ss)\n' "$s" "${SUITE_TIMEOUT:-240}"; BAD="$BAD $s(timeout)";
    else printf '%-14s NO-TOTAL\n' "$s"; BAD="$BAD $s(no-total)"; fi
    continue
  fi
  t=$(echo "$line" | grep -oE "TOTAL[= ][0-9]+" | grep -oE "[0-9]+")
  p=$(echo "$line" | grep -oE "PASS[= ][0-9]+" | grep -oE "[0-9]+")
  f=$(echo "$line" | grep -oE "FAIL[= ][0-9]+" | grep -oE "[0-9]+")
  er=$(echo "$out" | grep -oE "CONSOLE_ERRORS=[0-9]+" | tail -1)
  TOTAL_ALL=$((TOTAL_ALL+t)); PASS_ALL=$((PASS_ALL+p)); FAIL_ALL=$((FAIL_ALL+f))
  printf '%-14s TOTAL=%-4s PASS=%-4s FAIL=%-3s %s\n' "$s" "$t" "$p" "$f" "$er"
  if [ "$f" != "0" ]; then
    echo "$out" | grep -E "^  (✗|- )" | head -12
    BAD="$BAD $s"
  fi
done
echo "==================="
echo "ALL TOTAL=$TOTAL_ALL PASS=$PASS_ALL FAIL=$FAIL_ALL"
[ -n "$BAD" ] && echo "BAD:$BAD" || echo "BAD: none"
