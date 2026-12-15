/* =========================================================
   ui26.js —— FX2.7 深渊「进阶」界面层 UI30
   只在深渊页追加一张卡，不接管旧界面、不改旧逻辑
   ========================================================= */
'use strict';

const UI30 = {
  F(){
    if(typeof FX30!=='undefined'&&FX30) return FX30;
    return (typeof globalThis!=='undefined'&&globalThis.FX30)?globalThis.FX30:null;
  },
  D(){ return (typeof DATA!=='undefined'&&DATA)?DATA:null; },
  esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); },
  txt(k,d){ const T=this.D().FX30_TEXTS||{}; return T[k]||d||''; },
  _busy:false,

  html(){
    const F=this.F(); if(!F) return '';
    const D=this.D(), T=D.FX30_TEXTS||{};
    const asc=F.asc(), cur=F.levelOf(asc), next=F.nextLevel();
    const m=F.mod(), max=F.cfg('maxAsc',20);
    let h='<div class="card fx30-asc" data-extra="fx30">' +
      '<div class="card-t">'+this.esc(T.ascTitle||'🕯️ 谷底进阶')+'</div>' +
      '<div class="fx30-top"><span class="fx30-num">'+asc+' / '+max+'</span>' +
        '<span class="fx30-curname">'+this.esc(cur?cur.name:'初次下潜')+'</span></div>' +
      '<div class="fx30-desc">'+this.esc(cur?cur.desc:(T.first||''))+'</div>';
    if(next){
      h+='<div class="fx30-next"><span class="fx30-badge">'+this.esc(T.ascNext||'下一阶')+'</span> '+
        this.esc(next.name)+' · '+this.esc(next.desc)+'</div>';
    } else if(asc>=max){
      h+='<div class="fx30-next">'+this.esc(T.maxed||'')+'</div>';
    }
    h+='<div class="fx30-grid">' +
      '<div><span>'+this.esc(T.cleared||'通关次数')+'</span><b>'+F.cleared()+'</b></div>' +
      '<div><span>'+this.esc(T.shopLeft||'这家铺子还能成交')+'</span><b>'+F.left()+' 件</b></div>' +
      '<div><span>怪物血量</span><b>+'+Math.round(m.hp*100)+'%</b></div>' +
      '<div><span>怪物伤害</span><b>+'+Math.round(m.dmg*100)+'%</b></div>' +
      '</div>';
    const elites=D.FX30_ELITES||[], bosses=D.FX30_BOSSES||[];
    if(elites.length||bosses.length){
      h+='<div class="fx30-foes"><div class="card-d">越往下，路上遇见的越不好说话。</div><div class="fx30-foe-list">';
      elites.slice(0,3).forEach(e=>{ h+='<span class="fx30-foe elite">'+this.esc(T.eliteBadge||'精英')+' '+e.em+' '+this.esc(e.name)+'</span>'; });
      bosses.slice(0,2).forEach(e=>{ h+='<span class="fx30-foe boss">'+this.esc(T.bossBadge||'首领')+' '+e.em+' '+this.esc(e.name)+'</span>'; });
      h+='</div></div>';
    }
    h+='<div class="card-d fx30-hint">'+this.esc(T.cardHint||'')+'</div></div>';
    return h;
  },

  tick(){
    if(this._busy) return;
    this._busy=true;
    try {
      const body=document.getElementById('sceneBody');
      if(!body) return;
      let sc=''; try { sc=World.w().scene; } catch(e){}
      const old=body.querySelector('.fx30-asc');
      if(sc!=='abyss'){ if(old) old.parentNode.removeChild(old); return; }
      if(old) old.outerHTML=this.html();
      else body.insertAdjacentHTML('beforeend',this.html());
    } finally { this._busy=false; }
  },

  init(){
    const r={rules:false,hook:false};
    try { const F=this.F(); r.rules=F?!!F.init():false; } catch(e){}
    try {
      if(typeof UI!=='undefined'&&UI&&Array.isArray(UI.afterRender)){
        const self=this;
        UI.afterRender.push(()=>self.tick());
        r.hook=true;
      }
    } catch(e){}
    return r;
  }
};

if(typeof globalThis!=='undefined') globalThis.UI30=UI30;
try { UI30.init(); } catch(e){ console.error('[UI30 init]',e); }
