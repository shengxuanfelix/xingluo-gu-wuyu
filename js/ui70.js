/* =========================================================
   ui70.js —— FX7.0 交互层：修 F3 死标记
   ui64.patchDots 给圆点 2/3 绑了直接 click 关闭监听（功能正常），
   却同时打了 data-act="fx64DotClose"，委托层无对应 handler，
   _actcheck 判为「渲染出来但无人接」的唯一红项。
   这里移除该 data-act，直接监听照常工作，功能不变，红项归零。
   不改 ui64.js 旧层。
   ========================================================= */
'use strict';

const UI70 = {
  diag: { marksRemoved:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },

  cleanDots(){
    try {
      const dots = document.querySelectorAll('.dots i[data-act="fx64DotClose"]');
      let n = 0;
      for (let i = 0; i < dots.length; i++){
        dots[i].removeAttribute('data-act');
        n++;
      }
      this.diag.marksRemoved += n;
      return n;
    } catch(e){ this.diag.errors++; return 0; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    // ui64 在脚本加载时同步 init，本层在其后加载，圆点已就位；立即清一次。
    this.cleanDots();
    // 双保险：若后续层重建圆点，DOMContentLoaded 后再清一次。
    if (document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', () => this.cleanDots(), { once:true });
    }
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI70 = UI70;
try { UI70.init(); } catch(e){}
