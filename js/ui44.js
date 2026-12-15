/* =========================================================
   ui44.js —— FX4.4「图鉴里程碑」界面层
   只在陈列室顶部加一条进度条和已到的档位，不放按钮：
   档位是渲染后被动结算的，没有可点的东西，也就没有死按钮。
   ========================================================= */
'use strict';

const UI44 = {
  C(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  R(){ return (typeof FX44 !== 'undefined' && FX44) ? FX44 : null; },

  esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  stripHTML(){
    const R = this.R(); if (!R) return '';
    let pct = 0, tiers = [];
    try { pct = R.pct(); tiers = R.tiers(); } catch(e){ return ''; }
    if (!tiers.length) return '';
    const got = {};
    try { const f = R.ensure(); (f && f.claimed) && Object.keys(f.claimed).forEach(k => { got[k] = 1; }); } catch(e){}

    let h = '<div class="fx44-strip">';
    h += '<div class="fx44-hd"><span class="fx44-t">📚 ' + this.esc(R.txt('stripTitle', '图鉴进度')) + '</span>' +
         '<span class="fx44-pct">' + pct + '%</span></div>';
    h += '<div class="fx44-track"><i class="fx44-fill" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>';
    h += '<div class="fx44-chips">';
    tiers.forEach(t => {
      const on = !!got[String(t.key)];
      h += '<span class="fx44-chip' + (on ? ' on' : '') + '">' +
           (on ? '✓ ' : '') + this.esc(String(t.pct)) + '% · ' + this.esc(t.name || '') + '</span>';
    });
    h += '</div>';
    const letters = (function(){ try { return R.letters(); } catch(e){ return []; } })();
    if (letters.length){
      h += '<div class="fx44-note">' +
        letters.map(l => '<div class="fx44-line">' + this.esc(l.line || '') + '</div>').join('') + '</div>';
    } else {
      h += '<div class="fx44-hint">' + this.esc(R.txt('stripHint', '')) + '</div>';
    }
    h += '</div>';
    return h;
  },

  /* 陈列室顶部插一条。取不到就直接还原文，不让整页跟着挂 */
  install(){
    const C = this.C();
    if (!C || typeof C.museumHTML !== 'function') return false;
    if (C.museumHTML._fx44Wrapped) return true;
    const prev = C.museumHTML, orig = prev.bind(C), self = this;
    const wrapped = function(){
      const html = orig.apply(C, arguments);
      try { return self.stripHTML() + html; } catch(e){ return html; }
    };
    Object.keys(prev).forEach(k => { if (k.indexOf('_fx') === 0) wrapped[k] = prev[k]; });
    wrapped._fx44Wrapped = true;
    wrapped._fx44Orig = orig;
    C.museumHTML = wrapped;
    return true;
  },

  boot(){
    try { this.install(); } catch(e){ console.warn('[fx44 ui]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.UI44 = UI44;

/* 本文件在 boot.js 之前、所有被包装对象之后加载，直接在这里挂上就行。
   两处都用 try 包住：新层挂失败不该挡住游戏启动。 */
try { if (typeof FX44 !== 'undefined' && FX44 && FX44.install) FX44.install(); } catch(e){ console.warn('[fx44 install]', e); }
try { UI44.boot(); } catch(e){ console.warn('[fx44 boot]', e); }
