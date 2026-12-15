/* =========================================================
   ui72.js —— FX7.2 归来状态面板（HUD 兄弟节点）
   每秒 tick 纯读聚合状态；无可收无进行中则隐藏，不打扰。
   有可收 → 高亮 + 数字角标；点击展开清单，行内直达场景。
   全部 data-extra="fx72-*" 幂等，不改旧层。
   ========================================================= */
'use strict';

const UI72 = {
  diag: { renders:0, opens:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  esc(s){
    try { if (typeof UI !== 'undefined' && typeof UI.esc === 'function') return UI.esc(s); } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  },

  host(){
    if (typeof document === 'undefined') return null;
    const nb = document.getElementById('noticeBar');
    if (!nb || !nb.parentNode) return null;
    let host = document.querySelector('[data-extra="fx72-panel"]');
    if (!host){
      host = document.createElement('div');
      host.setAttribute('data-extra', 'fx72-panel');
      host.className = 'fx72-panel hidden';
      nb.parentNode.insertBefore(host, nb.nextSibling);
    }
    return host;
  },

  fmtMin(m){
    const n = Math.ceil(m);
    if (n >= 60) return Math.floor(n/60) + ' 时 ' + (n%60) + ' 分';
    return Math.max(1, n) + ' 分钟';
  },

  label(item){
    const L = (typeof DATA !== 'undefined' && DATA.FX72_LABELS) || {};
    let t = L[item.key] || '';
    if (item.ready) t = t.replace('{n}', String(item.n || 1));
    else t = t.replace('{m}', this.fmtMin(item.left));
    return t;
  },

  render(){
    try {
      const host = this.host(); if (!host) return;
      const items = (typeof FX72 !== 'undefined' && FX72.scan) ? FX72.scan() : [];
      if (!items.length){
        host.classList.add('hidden');
        host.innerHTML = '';
        return;
      }
      const readyItems = items.filter(x => x.ready);
      const readyN = readyItems.reduce((s,x) => s + (x.n || 1), 0);
      // 折叠态：一行摘要
      let summary = '';
      if (readyN > 0) summary = '🔔 ' + readyN + ' 件可收 · 点开看看';
      else summary = this.label(items[0]);
      host.classList.remove('hidden');
      host.classList.toggle('hot', readyN > 0);
      if (!host.classList.contains('open')){
        host.innerHTML = '<button class="fx72-sum" data-act="fx72Toggle">' + this.esc(summary) +
          (readyN > 0 ? '<span class="fx72-badge">' + readyN + '</span>' : '') + '</button>';
      } else {
        let rows = '';
        items.forEach(it => {
          const scene = (typeof DATA !== 'undefined' && DATA.FX72_SCENE && DATA.FX72_SCENE[it.key]) || 'pethome';
          const act = it.ready ? 'switchScene' : 'fx72Noop';
          rows += '<button class="fx72-row' + (it.ready ? ' ready' : '') + '"' +
            ' data-act="' + act + '" data-id="' + this.esc(it.ready ? scene : '') + '">' +
            '<span>' + this.esc(this.label(it)) + '</span>' +
            (it.ready ? '<span class="fx72-go">去收 →</span>' : '') + '</button>';
        });
        host.innerHTML = '<button class="fx72-sum" data-act="fx72Toggle">' + this.esc(summary) +
          (readyN > 0 ? '<span class="fx72-badge">' + readyN + '</span>' : '') + '</button>' +
          '<div class="fx72-list">' + rows + '</div>' +
          '<div class="fx72-foot">' + this.esc((typeof DATA !== 'undefined' && DATA.FX72_EMPTY) || '') + '</div>';
      }
      this.diag.renders++;
    } catch(e){ this.diag.errors++; }
  },

  toggle(){
    const host = this.host(); if (!host) return;
    host.classList.toggle('open');
    this.diag.opens++;
    this.render();
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    if (typeof UI === 'undefined' || !UI.afterRender) return this._init;
    const self = this;
    UI.afterRender.push(() => self.render());
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('tick', () => self.render());
      Hooks.on('loaded', () => setTimeout(() => { try { self.render(); } catch(e){} }, 150));
    }
    if (!UI.actions) UI.actions = {};
    if (!UI.actions.fx72Toggle){
      UI.actions.fx72Toggle = function(){ return self.toggle(); };
      UI.actions.fx72Toggle._fx72Wrapped = true;
    }
    if (!UI.actions.fx72Noop){
      UI.actions.fx72Noop = function(){ /* 进行中项不可点，纯占位 */ };
      UI.actions.fx72Noop._fx72Wrapped = true;
    }
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI72 = UI72;
try { UI72.init(); } catch(e){}
