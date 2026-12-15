/* =========================================================
   ui64.js —— FX6.4 交互体验与反馈修复（界面层）
   1. 切页签先关已打开的 sheet 与遮罩，避免弹层盖住新页面
   2. 标题栏第 2/3 个圆点补齐关闭动作与指针反馈
   只加冷路径监听与样式钩子；不改旧层、不动硬断言表。
   ========================================================= */
'use strict';

const UI64 = {
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 切页签：sheet 是 #app 下与页面平级的浮层，切页不会自动收起。
     在捕获阶段先 hideSheets，再让原 tab 处理逻辑跑，保证新页面不被遮。 */
  patchTabSheet(){
    if (this._tabBound) return true;
    this._tabBound = true;
    document.addEventListener('click', (e) => {
      let tab = null;
      try { tab = e && e.target && e.target.closest ? e.target.closest('.tab') : null; } catch(err){}
      if (!tab) return;
      try {
        if (typeof hideSheets !== 'function') return;
        const open = Array.prototype.slice.call(document.querySelectorAll('.sheet'))
          .some(s => s && !s.classList.contains('hidden'));
        if (open) hideSheets();
      } catch(err){}
    }, true);
    return true;
  },

  /* 圆点：core.js 只给第一个绑了关闭，另两个是死按钮。
     这里给第 2/3 个补同样的关闭动作与反馈，保持三个视觉等价点行为一致。 */
  patchDots(){
    try {
      const dots = document.querySelectorAll('.dots i');
      if (!dots || dots.length < 3) return false;
      const close = () => {
        try { if (typeof save === 'function') save(); } catch(e){}
        try { if (window.petAPI) window.petAPI.close(); else window.close(); } catch(e){}
      };
      for (let i = 1; i < dots.length; i++){
        dots[i].style.cursor = 'pointer';
        dots[i].title = '关闭（会自动保存）';
        dots[i].setAttribute('data-act', 'fx64DotClose');
        dots[i].addEventListener('click', close);
      }
      return true;
    } catch(e){ return false; }
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.tabSheet = !!this.patchTabSheet(); } catch(e){ r.tabSheet = false; }
    try { r.dots = !!this.patchDots(); } catch(e){ r.dots = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI64 = UI64;
try { UI64.init(); } catch(e){}
