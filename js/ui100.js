/* =========================================================
   ui100.js —— FX10.0 世界页信息卡暖色收口（纯样式覆盖层，零逻辑零经济）
   背景：fx83/fx94/fx97 三张世界页卡片由各自 UI 层用 JS 注入 <style>，
        底色是冷灰蓝 rgba(30,42,56,.42)，在暖木牧场基调上像三块补丁。
        按"只加增量层不改旧层"铁律，本层最后加载，注入 #fx100-style，
        用 #app 前缀提升特异性，把三卡统一到风格提案的暖色 token。
   不改任何卡片的 DOM、标记、动作、数据；只覆盖呈现颜色。
   ========================================================= */
'use strict';

const UI100 = {
  diag: { installed:false, ringFixed:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx100', versionless:true, wrappers:1, readOnly:true, styleOnly:false, noEconomy:true, ringTokenized:true };
  },
  css(){
    return [
      /* 卡底：冷灰蓝 -> 纸白半透；描边 -> 木棕淡 */
      '#app .fx83-foot,#app .fx94-timeline,#app .fx97-health{',
      '  border:1px solid rgba(138,90,53,.32);border-radius:10px;',
      '  background:rgba(255,249,236,.72);}',
      /* 标题/次要文字：冷白蓝 -> 深褐/辅助褐 */
      '#app .fx83-t,#app .fx94-t,#app .fx97-t{color:#4A3018;}',
      '#app .fx83-c,#app .fx94-c,#app .fx83-d,#app .fx83-n{color:#6A5238;}',
      '#app .fx83-empty,#app .fx94-empty,#app .fx97-sub{color:#6A5238;}',
      /* 展开按钮：冷蓝底 -> 奶油底木棕框深褐字 */
      '#app .fx83-btn,#app .fx94-btn,#app .fx97-btn{',
      '  border:1px solid #C9B48F;background:#F3E4C4;color:#4A3018;border-radius:6px;}',
      '#app .fx83-btn:hover,#app .fx94-btn:hover,#app .fx97-btn:hover{background:#FFF9EC;border-color:#8A5A35;}',
      /* 明细行分隔线：冷蓝 -> 木棕淡 */
      '#app .fx83-row,#app .fx94-row{border-bottom:1px solid rgba(138,90,53,.14);}',
      /* 状态徽标：ok 绿保留语义但降到低饱和草绿；attention 用木棕警示 */
      '#app .fx97-st.ok{color:#3F7024;border-color:rgba(111,163,74,.5);background:rgba(111,163,74,.16);}',
      '#app .fx97-st.att{color:#8A5A35;border-color:rgba(138,90,53,.5);background:rgba(243,228,196,.7);}',
      /* 足迹里程碑徽章：冷绿 -> 草绿系 */
      '#app .fx83-badge{color:#3F7024;border-color:rgba(111,163,74,.5);background:rgba(111,163,74,.14);}',
      '#app .fx83-mstone{color:#4A3018;}',
      '#app .fx83-msday{color:#6A5238;}',
      '#app .fx94-detail,#app .fx97-detail{color:#4A3018;}',
      '#app .fx97-foot{color:#6A5238;}',
      /* 初见回顾选中态：冷蓝 -> 木棕 */
      '#app .fx94-sel{color:#8A5A35;}'
    ].join('');
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  /* 圆环颜色由 core.renderTimer() 每次写 inline stroke（focus珊瑚红/timer蓝/break绿），
     CSS 类压不过 inline。按增量铁律不改旧层，包装 renderTimer，在 prev 写入后
     用"后写的 inline 覆盖先写的 inline"把三色映射到低饱和 token。 */
  patchTimer(){
    try {
      if (typeof renderTimer !== 'function' || renderTimer._fx100Wrapped) return;
      const prev = renderTimer;
      const self = this;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        try {
          const ring = document.getElementById('ringProg');
          if (ring && ring.style){
            const cur = String(ring.style.stroke || '').toLowerCase();
            let tone = null;
            if (cur.indexOf('231, 111, 81') >= 0 || cur === '#e76f51') tone = '#8A5A35'; // focus 木棕
            else if (cur.indexOf('74, 144, 217') >= 0 || cur === '#4a90d9') tone = '#8FB8D0'; // timer 天青
            else if (cur.indexOf('90, 168, 60') >= 0 || cur === '#5aa83c') tone = '#6FA34A'; // break 草绿
            if (tone){ ring.style.stroke = tone; self.diag.ringFixed++; }
          }
        } catch(e){ self.diag.errors++; }
        return out;
      };
      wrapped._fx100Wrapped = true;
      wrapped._fx100Prev = prev;
      this.inherit(wrapped, prev);
      /* 顶层 function 声明本身就是全局绑定，直接赋值即可覆盖；
         不额外挂到全局对象，保持新层无全局逃逸的门禁铁律。 */
      renderTimer = wrapped;
    } catch(e){ this.diag.errors++; }
  },
  install(){
    try {
      if (typeof document === 'undefined') return;
      let st = document.getElementById('fx100-style');
      if (!st){
        st = document.createElement('style');
        st.id = 'fx100-style';
        (document.head || document.documentElement).appendChild(st);
      }
      st.textContent = this.css();
      this.diag.installed = true;
      this.patchTimer();
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.install();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI100 = UI100;
try { UI100.init(); } catch(e){}
