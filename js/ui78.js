/* =========================================================
   ui78.js —— FX7.8 上线前展示/交互状态修复
   1) 农场页种收后引导条不刷新，状态与显示脱节
   2)「带我去小镇」只切页签不切场景，玩家没到小镇就被判完成
   3) 归来面板有条目时底部却写「都安顿好了」
   4) 已领当日小费后按钮仍显示可领
   5) 跨现实日专注统计最多晚一个游戏日归零
   ========================================================= */
'use strict';

const UI78 = {
  diag: { guideRefreshes:0, townFixes:0, footFixes:0, tipFixes:0, dayStats:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx78Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
  },
  offWorld(){
    try { return !(typeof activeTab === 'function' && activeTab() === 'world'); } catch(e){ return false; }
  },

  /* 1) 非世界页的 plant/harvest 不会走 afterRender，这里直接补引导条 */
  patchGuideHooks(){
    try {
      if (typeof Hooks === 'undefined' || !Hooks.on) return;
      const refresh = () => {
        try {
          if (!this.offWorld()) return;
          if (typeof UI71 === 'undefined' || typeof UI71.renderGuide !== 'function') return;
          UI71.renderGuide();
          this.diag.guideRefreshes++;
        } catch(e){ this.diag.errors++; }
      };
      Hooks.on('plant', refresh);
      Hooks.on('harvest', refresh);
    } catch(e){ this.diag.errors++; }
  },

  /* 2) 走标准场景导航，确保 w.scene 真的到小镇 */
  patchGo(){
    try {
      if (typeof UI71 === 'undefined' || typeof UI71.go !== 'function' || UI71.go._fx78Wrapped) return;
      const prev = UI71.go;
      const wrapped = function(id){
        if (id === 'focusTown'){
          try {
            if (typeof UI5 !== 'undefined' && typeof UI5.goScene === 'function') UI5.goScene('town');
            else if (typeof World !== 'undefined' && World.w()) World.w().scene = 'town';
            if (typeof UI78 !== 'undefined') UI78.diag.townFixes++;
          } catch(e){ if (typeof UI78 !== 'undefined') UI78.diag.errors++; }
        }
        return prev.apply(this, arguments);
      };
      this.install(UI71, 'go', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 3) 底部文案按实际条目写，别在有条目时说空态 */
  patchPanel(){
    try {
      if (typeof UI72 === 'undefined' || typeof UI72.render !== 'function' || UI72.render._fx78Wrapped) return;
      const prev = UI72.render;
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        try {
          const host = (typeof UI72 !== 'undefined' && UI72.host) ? UI72.host() : null;
          const foot = host ? host.querySelector('.fx72-foot') : null;
          if (foot){
            const items = (typeof FX72 !== 'undefined' && FX72.scan) ? FX72.scan() : [];
            const text = items.length ? '' : String((typeof DATA !== 'undefined' && DATA.FX72_EMPTY) || '');
            if (foot.textContent !== text){
              foot.textContent = text;
              if (typeof UI78 !== 'undefined') UI78.diag.footFixes++;
            }
          }
        } catch(e){ if (typeof UI78 !== 'undefined') UI78.diag.errors++; }
        return r;
      };
      this.install(UI72, 'render', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 4) 当日已领小费后按钮改成已领并禁用，避免误导性点击 */
  patchDiner(){
    try {
      if (typeof UI3 === 'undefined' || typeof UI3.dinerHTML !== 'function' || UI3.dinerHTML._fx78Wrapped) return;
      const prev = UI3.dinerHTML;
      const wrapped = function(){
        let html = String(prev.apply(this, arguments) || '');
        try {
          const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
          const key = (typeof Season !== 'undefined' && Season.today) ? Season.today().key : '';
          if (w && key && w._fx77TipDay === key && html.indexOf('data-act="dinerTip"') >= 0){
            html = html.replace('data-act="dinerTip"', 'data-act="dinerTip" disabled')
                       .replace('🧾 收摊领小费（限当日全部做完）', '🧾 今日小费已领');
            if (typeof UI78 !== 'undefined') UI78.diag.tipFixes++;
          }
        } catch(e){ if (typeof UI78 !== 'undefined') UI78.diag.errors++; }
        return html;
      };
      this.install(UI3, 'dinerHTML', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 5) world64 的专注日重置挂在 gameDay；真实日先到时先清 */
  patchSeasonDay(){
    try {
      if (typeof Hooks === 'undefined' || !Hooks.on) return;
      Hooks.on('seasonDay', () => {
        try {
          if (typeof state === 'undefined' || !state) return;
          const ts = (typeof todayStr === 'function') ? todayStr() : '';
          if (!ts || state.statDate === ts) return;
          state.statDate = ts;
          state.pomoToday = 0;
          state.focusMinToday = 0;
          this.diag.dayStats++;
        } catch(e){ this.diag.errors++; }
      });
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchGuideHooks();
    this.patchGo();
    this.patchPanel();
    this.patchDiner();
    this.patchSeasonDay();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI78 = UI78;
try { UI78.init(); } catch(e){}
