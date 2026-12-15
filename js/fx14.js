/* =========================================================
   fx14.js —— FX1.4 全局 UI 体验层
   ---------------------------------------------------------
   纯增量：包装已有函数 / CSS 类，不改动任何旧文件逻辑。
   1) 打字机：文本始终完整存在于 DOM，靠 CSS steps() 逐字揭示，
      点一下瞬间全显 —— 这样 innerText 断言永远读得到全文。
   2) 状态变动反馈：飞入 / 弹跳 / 好感条平滑增长。
   3) 千分位 + Tooltip + 按钮语义 + 长文本滚动 + 柔和动效。
   本文件在 ui9.js 之后、boot.js 之前加载。
   ========================================================= */
'use strict';

const FX = {
  reduceMotion: false,
  _tipEl: null,
  _gainSeq: 0,

  /* ---------- 工具 ---------- */
  fmtNum(n){
    const v = Number(n);
    if (!isFinite(v)) return String(n);
    return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },

  /* =========================================================
     一、打字机：CSS steps 逐字揭示
     容器内每个 [data-tw] 视为一句，按字符数分配时长并依次播放。
     点击容器任意处 / 播放完毕 → 移除 fx-running 类，瞬间全显。
     ========================================================= */
  typeInto(root){
    if (!root || this.reduceMotion) return;
    /* 统一归一到所在弹层：showSheet 包装传 #picker，FX.say 传 #pickerBody，
       若不归一会产生两个 fx-running root，点击只移除其中一个 → 台词被永久裁切。 */
    const sheet = (root.closest && root.closest('.sheet')) || root;
    document.querySelectorAll('.fx-running').forEach(el => {
      if (el === sheet) return;
      el.classList.remove('fx-running');
      el.classList.add('tw-done');
      clearTimeout(el._fxTimer);
      if (el._fxClick){ el.removeEventListener('click', el._fxClick); el._fxClick = null; }
    });
    root = sheet;
    const lines = root.querySelectorAll('[data-tw]');
    if (!lines.length) return;
    /* 清掉上一轮监听与计时，避免重复 enhance 累积 */
    if (root._fxClick) root.removeEventListener('click', root._fxClick);
    clearTimeout(root._fxTimer);
    root.classList.remove('tw-done');
    /* 不设 animation-delay：带 delay 的句子在等待期间会被 clip-path 全裁切，
       后台窗口 / 低帧率 / 截图拿到旧帧时台词会长时间不可见。
       改为所有句子同时逐字显示，总时长取最长句。 */
    let longest = 0;
    Array.prototype.forEach.call(lines, (el) => {
      const raw = (el.textContent || '').replace(/\s/g, '');
      const n = Math.max(1, raw.length);
      const dur = Math.min(1400, n * 36);
      el.style.setProperty('--tw-n', n);
      el.style.setProperty('--tw-dur', dur + 'ms');
      el.style.setProperty('--tw-delay', '0ms');
      if (dur > longest) longest = dur;
    });
    const acc = longest;
    root.classList.add('fx-running');
    const done = () => {
      root.classList.remove('fx-running');
      root.classList.add('tw-done');
      if (root._fxClick){ root.removeEventListener('click', root._fxClick); root._fxClick = null; }
      /* 主动触发一次重绘：确保「瞬间显示全句」立即合成，
         而不是等下一次帧刷新（后台窗口/低帧率下尤其重要） */
      try { void root.offsetHeight; } catch(e){}
    };
    root._fxClick = done;
    root.addEventListener('click', done);
    root._fxTimer = setTimeout(done, acc + 350);
  },

  /* 通用剧情对话框：后续所有新事件统一走它，自带打字机 */
  say(title, lines, opts){
    opts = opts || {};
    const arr = Array.isArray(lines) ? lines : [String(lines)];
    let html = '<div class="fx-dialog' + (opts.cls ? ' ' + opts.cls : '') + (opts.portrait ? ' with-pt' : '') + '">';
    if (opts.portrait) html += '<div class="fxd-portrait">' + opts.portrait + '</div>';
    html += '<div class="fxd-main">';
    if (opts.emoji || opts.speaker){
      html += '<div class="fxd-head">' + (opts.emoji ? '<span class="fxd-em">' + opts.emoji + '</span>' : '') +
              (opts.speaker ? '<b>' + this.esc(opts.speaker) + '</b>' : '') + '</div>';
    }
    arr.forEach(t => { html += '<div class="fxd-line" data-tw>' + t + '</div>'; });
    if (opts.note) html += '<div class="fxd-note">' + opts.note + '</div>';
    if (opts.buttons) html += '<div class="fxd-btns">' + opts.buttons + '</div>';
    html += '<div class="fxd-tip">点一下显示全部 ▾</div>';
    html += '</div></div>';
    UI.openPicker(title, html);
    const body = $('pickerBody');
    if (body) this.typeInto(body);
    return body;
  },

  /* =========================================================
     二、状态变动反馈：飞入 / 弹跳
     ========================================================= */
  gain(text, kind, anchor){
    const host = document.getElementById('app');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'fx-gain fx-gain-' + (kind || 'gain');
    el.textContent = text;
    let x = host.clientWidth * 0.5, y = host.clientHeight * 0.42;
    if (anchor && anchor.getBoundingClientRect){
      const r = anchor.getBoundingClientRect(), hr = host.getBoundingClientRect();
      x = r.left - hr.left + r.width / 2;
      y = r.top - hr.top;
    }
    const jitter = (this._gainSeq++ % 5 - 2) * 14;
    el.style.left = (x + jitter) + 'px';
    el.style.top = y + 'px';
    host.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  },

  /* 好感度条平滑增长：把目标值写进 CSS 变量，由过渡曲线接管 */
  animateBar(el, pct){
    if (!el) return;
    const v = Math.max(0, Math.min(100, pct));
    el.style.setProperty('--fx-bar', v.toFixed(2) + '%');
    el.classList.add('fx-bar');
    /* 数字滚动 */
    if (el._fxNumTarget !== undefined) this.tweenNumber(el, el._fxNumTarget, v);
    el._fxNumTarget = v;
  },
  tweenNumber(el, from, to){
    if (this.reduceMotion || from === undefined) return;
    const dur = 520, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e) + (el.dataset.suffix || '');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  /* =========================================================
     三、数字千分位 + Tooltip
     ========================================================= */
  refreshNumbers(){
    const map = [
      ['coins', v => this.fmtNum(v)],
      ['happy', v => String(v).replace(/(\d+)/, m => this.fmtNum(m))],
      ['petCoins', v => String(v).replace(/(\d+)/, m => this.fmtNum(m))],
      ['bagCount', v => String(v).replace(/(\d+)/, m => this.fmtNum(m))]
    ];
    /* data-raw 只是「上一次格式化前的原值」的缓存，必须跟着 DOM 走。
       以前只在第一次写入，之后永远拿它算：renderHUD 刚把新数字写进 textContent，
       这里立刻按陈旧的 data-raw 格式化后又写回去，顶栏金币就停在开局那一笔，
       而且 setText 因为 _lastText 已经更新过，之后再也不会重写同一个值。
       现在每次都以当前文本为准（先剥掉已有的千分位），缓存随之前移。 */
    const unformat = (s) => String(s == null ? '' : s).replace(/,/g, '');
    map.forEach(([id, fn]) => {
      const el = $(id);
      if (!el) return;
      const live = unformat(el.textContent);
      const raw = el.getAttribute('data-raw');
      const cur = (raw !== null && raw === live) ? raw : live;
      if (raw !== cur) el.setAttribute('data-raw', cur);
      const next = fn(cur);
      if (el.textContent !== next) el.textContent = next;
    });
    /* 体内所有 .fx-num */
    document.querySelectorAll('.fx-num[data-raw]').forEach(el => {
      const v = this.fmtNum(el.getAttribute('data-raw'));
      if (el.textContent !== v) el.textContent = v;
    });
  },

  setTips(){
    const defs = [
      ['coins', () => '金币：' + this.fmtNum(state.coins) + ' 🪙\n集市、加工与出售所得'],
      ['petCoins', () => '爪印币：' + this.fmtNum(World.w().petCoins || 0) + ' 🐾\n宠物店与宠物秀专用'],
      ['happy', () => '幸福指数：' + (typeof Happiness !== 'undefined' && Happiness.get ? Happiness.get() : 50) +
                      '/100 😊\n影响体力上限、经验与售价'],
      ['staminaTxt', () => '体力：' + Math.round(state.stamina) + '/' + state.maxStamina +
                           '\n收获、下矿、约会都要花'],
      ['lvTxt', () => '农场等级：Lv.' + state.level + '\n升级解锁作物与地图'],
      ['dayLabel', () => '第 ' + state.day + ' 天 · ' + seasonName() + '\n每 10 天换一季'],
      ['weatherIcon', () => '今日天气：' + (state.weather || 'sun') + '\n雨雪天自动浇水'],
      ['clock', () => '山谷时间 ' + fmtClock(state.clockMin)],
      ['playerName', () => '点一下可以改名字']
    ];
    defs.forEach(([id, fn]) => {
      const el = $(id);
      if (!el) return;
      el.setAttribute('data-tip', '1');
      el._fxTip = fn;
      if (!el.title) el.title = '';
    });
  },

  showTip(el, text){
    let tip = this._tipEl;
    if (!tip){
      tip = document.createElement('div');
      tip.id = 'fxTip';
      tip.className = 'fx-tip';
      document.getElementById('app').appendChild(tip);
      this._tipEl = tip;
    }
    tip.textContent = text;
    tip.classList.add('show');
    const r = el.getBoundingClientRect(), hr = document.getElementById('app').getBoundingClientRect();
    let left = r.left - hr.left + r.width / 2;
    left = Math.max(70, Math.min(hr.width - 70, left));
    tip.style.left = left + 'px';
    tip.style.top = (r.bottom - hr.top + 6) + 'px';
  },
  hideTip(){
    if (this._tipEl) this._tipEl.classList.remove('show');
  },

  /* =========================================================
     四、初始化：包装全局函数 + 挂钩子
     ========================================================= */
  init(){
    try { this.reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch(e){ this.reduceMotion = false; }

    /* --- 包装 showSheet：所有弹层打开时自动启用打字机 --- */
    if (typeof showSheet === 'function' && !showSheet._fxWrapped){
      const orig = showSheet;
      const wrapped = function(id){
        orig(id);
        const el = $(id);
        if (!el) return;
        /* 每次打开先恢复入场动画，让有帧刷新的环境仍有柔和滑入 */
        el.style.animation = '';
        /* 清掉上一个弹层可能留下的内联背景/内边距（如深渊深色底），
           否则剧情弹层会变成「深底深字」不可读 */
        const body = el.id === 'picker' ? $('pickerBody') : el.querySelector('.picker-body');
        if (body){ body.style.background = ''; body.style.padding = ''; }
        FX.typeInto(el);
        /* 兜底：后台窗口 / 截图 / 低帧率下 CSS 动画可能不推进，
           会把弹层永远留在 translateY(100%)。超过动画时长后强制复位。 */
        clearTimeout(el._fxSheetGuard);
        el._fxSheetGuard = setTimeout(() => {
          if (!el.classList.contains('hidden')){
            el.style.animation = 'none';
            el.style.transform = 'none';
            el.style.opacity = '1';
          }
        }, 280);
      };
      wrapped._fxWrapped = true;
      try { showSheet = wrapped; } catch(e){ window.showSheet = wrapped; }
    }

    /* --- 包装 toast：带 +N / 获得 / 解锁 的提示自动加飞入反馈 --- */
    if (typeof toast === 'function' && !toast._fxWrapped){
      const orig = toast;
      const wrapped = function(msg){
        orig(msg);
        const s = String(msg);
        if (/(?:\+\d|获得|解锁|达成|升级|收获)/.test(s)){
          const t = $('toast');
          if (t){ t.classList.remove('fx-toast-pop'); void t.offsetWidth; t.classList.add('fx-toast-pop'); }
          FX.gain(s, /幸福|好感|♥|❤/.test(s) ? 'love' : (/金币|🪙/.test(s) ? 'coin' : 'gain'));
        }
      };
      wrapped._fxWrapped = true;
      try { toast = wrapped; } catch(e){ window.toast = wrapped; }
    }

    /* --- 包装 popAt：升级为带弹跳的飞入数字 --- */
    if (typeof popAt === 'function' && !popAt._fxWrapped){
      const orig = popAt;
      const wrapped = function(x, y, text, color){
        orig(x, y, text, color);
        FX.gain(text, /^\+/.test(String(text)) ? 'coin' : 'gain');
      };
      wrapped._fxWrapped = true;
      try { popAt = wrapped; } catch(e){ window.popAt = wrapped; }
    }

    /* --- 音效扩展：婚礼钟声/掌声、吃菜包咀嚼音、深渊战斗音 --- */
    if (typeof Sound !== 'undefined' && Sound.play && !Sound.play._fx14Wrapped){
      const origPlay = Sound.play.bind(Sound);
      const wrapped = function(name){
        switch(name){
          case 'wedding': /* 教堂钟：低频 + 泛音，三响 */
            [0,0.55,1.1].forEach(t => {
              [262,392,523].forEach((f,i) => Sound.tone(f, 0.9 - i*0.16, 'sine', 0.055 - i*0.012, t));
            });
            break;
          case 'applause': /* 掌声：短噪声簇，用高频方波模拟 */
            for (let i = 0; i < 14; i++)
              Sound.tone(1200 + Math.random()*900, 0.035, 'square', 0.012, i*0.045 + Math.random()*0.02);
            break;
          case 'chew': /* 咀嚼：两下低闷短音 */
            Sound.tone(210, 0.07, 'triangle', 0.035);
            Sound.tone(180, 0.09, 'triangle', 0.03, 0.11);
            Sound.tone(240, 0.06, 'triangle', 0.025, 0.21);
            break;
          case 'abyssHit':
            Sound.tone(120, 0.11, 'sawtooth', 0.05);
            Sound.tone(300, 0.08, 'triangle', 0.035, 0.03);
            break;
          case 'abyssWin':
            [392,523,659,784].forEach((f,i) => Sound.tone(f, 0.2, 'triangle', 0.05, i*0.1));
            break;
          default: return origPlay(name);
        }
      };
      wrapped._fx14Wrapped = true;
      try { Sound.play = wrapped; } catch(e){}
    }

    /* --- HUD：千分位 + Tooltip 数据 --- */
    Hooks.on('hud', () => { this.refreshNumbers(); this.setTips(); });
    Hooks.on('render', () => { this.refreshNumbers(); });
    Hooks.on('loaded', () => { setTimeout(() => { this.refreshNumbers(); this.setTips(); }, 60); });

    /* --- 全局 Tooltip 委托 --- */
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest ? e.target.closest('[data-tip]') : null;
      if (!el) return;
      let text = '';
      if (el._fxTip){ try { text = el._fxTip(); } catch(err){ text = ''; } }
      if (!text) text = el.getAttribute('data-tip-text') || el.getAttribute('aria-label') || '';
      if (!text) return;
      this.showTip(el, text);
    });
    document.addEventListener('mouseout', (e) => {
      const el = e.target.closest ? e.target.closest('[data-tip]') : null;
      if (el) this.hideTip();
    });
    document.addEventListener('click', () => this.hideTip(), true);

    /* --- 按钮语义：给确认面板与选项按钮补 accept / reject --- */
    this.decorateButtons();
    Hooks.on('sheet', () => setTimeout(() => this.decorateButtons(), 0));

    /* --- 标题栏「山谷记录」入口 --- */
    const rec = $('fx14RecordsBtn');
    if (rec) rec.addEventListener('click', () => {
      Sound.play('click');
      if (typeof UI10 !== 'undefined' && UI10.openRecords) UI10.openRecords();
    });

    /* --- 首屏 --- */
    setTimeout(() => { this.refreshNumbers(); this.setTips(); this.decorateButtons(); }, 120);
  },

  decorateButtons(){
    const ok = $('cfOk'), cancel = $('cfCancel');
    if (ok) ok.classList.add('btn-accept');
    if (cancel) cancel.classList.add('btn-reject');
    document.querySelectorAll('.fxd-btns .btn-s').forEach((b, i, arr) => {
      if (b.classList.contains('btn-accept') || b.classList.contains('btn-reject')) return;
      if (i === 0 && arr.length === 2) b.classList.add('btn-accept');
      if (i === arr.length - 1 && arr.length === 2) b.classList.add('btn-reject');
    });
  }
};

/* 脚本在 body 末尾，DOM 已就绪；必须早于 boot.js 注册钩子 */
FX.init();
