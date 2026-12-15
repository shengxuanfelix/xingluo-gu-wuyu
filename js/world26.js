/* =========================================================
   world26.js —— FX2.7 深渊规则层 FX30
   · 杀戮尖塔式「进阶」：通关一次升一级，效果逐级累加
   · 每个商店节点限购 + 阶梯涨价，堵死「金币无限→随便通关」
   · 精英 / 首领在生成阶段注入，不动 DATA.ABYSS.enemies
   · 自带难度曲线模拟器，供质量门反复跑
   全部幂等包装，不改旧文件返回值结构
   ========================================================= */
'use strict';

const FX30 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v,d){ const n=Number(v); return isFinite(n)?n:(d||0); },

  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx30 || typeof w.fx30 !== 'object' || Array.isArray(w.fx30)) w.fx30 = {};
    const f = w.fx30;
    if (typeof f.asc !== 'number') f.asc = 0;
    if (typeof f.cleared !== 'number') f.cleared = 0;
    if (!f.shop || typeof f.shop !== 'object' || Array.isArray(f.shop)) f.shop = {};
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    if (typeof f.lastResult !== 'object' || f.lastResult === null) f.lastResult = null;
    f.asc = Math.max(0, Math.min(this.cfg('maxAsc',20), Math.floor(f.asc)));
    return f;
  },
  cfg(k,d){ const c=this.D().FX30_CFG||{}; return c[k]===undefined?d:c[k]; },
  /* 模拟器专用旋钮：只影响推演模型，不参与游戏结算 */
  sim(k,d){ const c=this.D().FX30_CFG||{}; const v=c[k];
    return (v===undefined||!isFinite(Number(v)))?d:Number(v); },
  asc(){ const f=this.ensure(); return f?f.asc:0; },
  setAsc(n){
    const f=this.ensure(); if(!f) return 0;
    f.asc=Math.max(0,Math.min(this.cfg('maxAsc',20),Math.floor(this.num(n,0))));
    return f.asc;
  },
  cleared(){ const f=this.ensure(); return f?f.cleared:0; },
  levelOf(n){ return (this.D().FX30_ASCENSION||[])[Math.max(0,Math.floor(this.num(n,1))-1)]||null; },
  nextLevel(){ const n=this.asc()+1; return n<=this.cfg('maxAsc',20)?this.levelOf(n):null; },

  /* 把 1..asc 级的效果累加成一份系数表 */
  mod(asc){
    const A = this.D().FX30_ASCENSION||[];
    const o = { hp:0, dmg:0, shop:0, heal:0, elite:0, potion:0,
      bossHp:0, bossDmg:0, startHp:0, shopLimit:0, thorns:0, strength:0 };
    const n = Math.max(0, Math.min(this.cfg('maxAsc',20),
      Math.floor(asc === undefined ? this.asc() : this.num(asc,0))));
    for (let i=1;i<=n;i++){
      const fx=(A[i-1]||{}).fx||{};
      Object.keys(fx).forEach(k=>{
        if (k==='hand'||k==='curse') o.strength += Math.abs(fx[k]);  /* 起手吃亏 → 对手先攒一口气 */
        else if (o[k]!==undefined) o[k] += fx[k];
      });
    }
    return o;
  },

  /* ---------------- 商店限购 ---------------- */
  shopKey(){
    let floor=1, step=1;
    try { const a=(typeof FX14!=='undefined'&&FX14.abyss)?FX14.abyss():null; if(a) floor=this.num(a.floor,1); } catch(e){}
    try { const r=(typeof FX18!=='undefined'&&FX18.run)?FX18.run():null; if(r) step=this.num(r.step,1); } catch(e){}
    return 'f'+floor+'s'+step;
  },
  limit(){
    const m=this.mod();
    return Math.max(1, this.cfg('baseShopLimit',3) + Math.floor(m.shopLimit));
  },
  used(key){ const f=this.ensure(); return f?this.num((f.shop||{})[key||this.shopKey()],0):0; },
  left(key){ return Math.max(0, this.limit() - this.used(key)); },
  priceMul(key){
    const u=this.used(key), m=this.mod();
    return 1 + u*this.cfg('priceStep',0.30) + this.asc()*this.cfg('priceAscStep',0.04) + Math.max(0,m.shop);
  },
  noteBuy(key, kind){
    const f=this.ensure(); if(!f) return;
    const k=key||this.shopKey();
    f.shop[k]=this.used(k)+1;
    f.stats.buys=(f.stats.buys||0)+1;
    f.stats[kind]=(f.stats[kind]||0)+1;
  },
  resetFloorShop(){
    const f=this.ensure(); if(!f) return;
    /* 只清当前层的键，别的层不影响 */
    const key=this.shopKey(), pre='f'+key.slice(1).split('s')[0]+'s';
    Object.keys(f.shop).forEach(k=>{ if(k.indexOf(pre)===0) delete f.shop[k]; });
  },

  /* ---------------- 生成阶段：精英 / 首领 ---------------- */
  eliteFor(floor){
    const L=this.D().FX30_ELITES||[];
    if(!L.length) return null;
    return L[(Math.floor(floor)+this.asc())%L.length];
  },
  bossFor(floor){
    const B=this.D().FX30_BOSSES||[];
    if(!B.length) return null;
    if(floor>=12) return B[Math.min(B.length-1, 1+Math.floor(this.asc()/8))];
    return B[0];
  },
  applyFoe(foe, def, tier){
    if(!foe||!def) return foe;
    const m=this.mod();
    /* enemyId 留给战斗引擎查原敌人（立绘 / 意图 / 老断言都认它），
       新身份只写进 id 与 fx30Def，不把 no_name 这类原型 id 抹掉 */
    foe.id=def.id; foe.fx30Def=def.id; foe.name=def.name; foe.emoji=def.em;
    let hpMul=this.num(def.hp,1.5);
    let dmgMul=this.num(def.dmg,1.2);
    if(tier==='boss'){ hpMul*=1+m.bossHp; dmgMul*=1+m.bossDmg; }
    foe.hp=foe.maxHp=Math.max(8,Math.round(foe.hp*hpMul));
    (foe.intents||[]).forEach(it=>{ if(it.value) it.value=Math.max(1,Math.round(it.value*dmgMul)); });
    foe.buffs=Object.assign({},foe.buffs||{},def.buffs||{});
    /* 进阶系数是叠加出来的小数，战斗引擎的 buff 层数必须是整数；
       只要效果存在就至少给 1 层，别让「全场带刺」被四舍五入抹掉 */
    if(m.strength) foe.buffs.STRENGTH=(foe.buffs.STRENGTH||0)+Math.max(1,Math.round(m.strength));
    if(m.thorns) foe.buffs.THORNS=(foe.buffs.THORNS||0)+Math.max(1,Math.round(m.thorns));
    foe.tier=tier; foe.line=def.line||'';
    return foe;
  },

  /* ---------------- 难度曲线模拟器 ----------------
     不碰游戏状态，纯规则推演：
     每层 3 个节点（战斗 / 事件 / 营火）+ 1 场层末战；
     玩家 DPS 随层数与「买到的东西」缓慢成长，血量 80 上限；
     每场按回合数折算掉血，营火与层末回血受进阶系数削减。
     返回通关率，用于反复调参。 */
  simulate(asc, runs, seed){
    const m=this.mod(asc==null?0:asc);
    const R=Math.max(1,Math.floor(this.num(runs,200)));
    const S=this.num(seed,1);
    /* 玩家侧模型：DPS 基准 / 卡组成长 / 层数成长 / 实际吃伤系数 / 回复 */
    const dB=this.sim('simDpsBase',10), dK=this.sim('simDpsDeck',2.6),
      dF=this.sim('simDpsFloor',0.75), hurt=this.sim('simHurt',0.34),
      eHpK=this.sim('simEnemyHp',1.05), gHpK=this.sim('simGuardHp',1.20),
      healNode=this.sim('simHealNode',0.26), healBattle=this.sim('simHealBattle',0.08),
      healFloor=this.sim('simHealFloor',0.40),
      bossHpK=this.sim('simBossHp',2.05), bossDmgK=this.sim('simBossDmg',1.26),
      guardHpK=this.sim('simGuardHp',1.35), guardDmgK=this.sim('simGuardDmg',1.18);
    const rnd=(i,j)=>{
      let x=Math.sin((i*127.1+j*311.7+S*74.7))*43758.5453;
      return x-Math.floor(x);
    };
    const floors=12, maxHp=Math.max(20,Math.round(80*(1+m.startHp)));
    let win=0, totalTurns=0, deaths=0;
    for(let run=0;run<R;run++){
      let hp=maxHp, deck=3.0, ok=true;
      for(let fl=1;fl<=floors&&ok;fl++){
        let shopBuys=0;
        const shopLimit=Math.max(1,this.cfg('baseShopLimit',3)+Math.floor(m.shopLimit));
        /* 层内三个节点 */
        for(let st=1;st<=3&&ok;st++){
          const roll=rnd(run*97+fl*13+st,3);
          if(roll<0.24){   /* 营火 / 事件：回血或拿牌 */
            if(rnd(run*31+fl,st)<0.55)
              hp=Math.min(maxHp,hp+maxHp*healNode*(1+m.heal+m.potion*0.5));
            else deck+=0.30;
            continue;
          }
          if(roll<0.36){   /* 商店：限购内才补得到强度 */
            const u=rnd(run*53+fl,st);
            if(u<0.45&&shopBuys<shopLimit){ deck+=0.28; shopBuys++; }
            continue;
          }
          /* 战斗：玩家有格挡，实际吃到的伤害远低于意图值 */
          const eliteRate=this.cfg('eliteBase',0.10)+m.elite+
            ((this.cfg('eliteFloors',[]).indexOf(fl)>=0)?0.16:0);
          const isElite=rnd(run*71+fl,st)<eliteRate;
          const eHp=(20+fl*3.8)*eHpK*(1+m.hp)*(isElite?1.55:1)*
            (1+(fl>=4?0.18:0));
          const eDmg=(5+fl*0.9)*(0.78+0.022*fl)*(1+m.dmg+m.strength*0.06)*
            (isElite?1.22:1);
          const dps=dB+deck*dK+fl*dF;
          const turns=Math.max(1,Math.ceil(eHp/dps));
          totalTurns+=turns;
          hp-=Math.max(1,Math.round(turns*eDmg*hurt));
          hp+=Math.round(maxHp*healBattle*(1+m.heal));
          if(hp<=0){ ok=false; deaths++; }
        }
        if(!ok) break;
        /* 层末守卫 / 首领 */
        const isBoss=this.cfg('bossFloors',[6,12]).indexOf(fl)>=0&&(fl===12||asc>=3);
        const bHp=(20+fl*3.8)*gHpK*(1+m.hp)*(isBoss?bossHpK*(1+m.bossHp):guardHpK);
        const bDmg=(5+fl*0.9)*(0.78+0.022*fl)*(1+m.dmg+m.strength*0.06)*
          (isBoss?bossDmgK*(1+m.bossDmg):guardDmgK);
        const dps=dB+deck*dK+fl*dF;
        const turns=Math.max(1,Math.ceil(bHp/dps));
        totalTurns+=turns;
        hp-=Math.max(1,Math.round(turns*bDmg*hurt));
        hp=Math.min(maxHp,hp+Math.round(maxHp*healFloor*(1+m.heal)));
        deck+=0.34;
        if(hp<=0){ ok=false; deaths++; }
      }
      if(ok) win++;
    }
    return { asc:Math.floor(this.num(asc,0)),
      runs:R, win:win, rate:Math.round(win/R*1000)/10,
      avgTurns:Math.round(totalTurns/R*10)/10, deaths:deaths };
  },

  /* =========================================================
     包装层
     ========================================================= */
  patchScale(){
    if(typeof FX18==='undefined'||!FX18||FX18.scaleEnemy._fx30Wrapped) return false;
    const self=this, orig=FX18.scaleEnemy.bind(FX18);
    const wrapped=function(base,floor,kind,pool){
      const e=orig(base,floor,kind,pool);
      if(!e) return e;
      const m=self.mod();
      const isBoss=base&&base.tier==='boss';
      const hpMul=1+m.hp+(isBoss?m.bossHp:0);
      const dmgMul=1+m.dmg+(isBoss?m.bossDmg:0);
      e.hp=e.maxHp=Math.max(8,Math.round(e.hp*hpMul));
      (e.intents||[]).forEach(it=>{ if(it.value) it.value=Math.max(1,Math.round(it.value*dmgMul)); });
      e.buffs=e.buffs||{};
      if(m.strength) e.buffs.STRENGTH=(e.buffs.STRENGTH||0)+Math.max(1,Math.round(m.strength));
      if(m.thorns) e.buffs.THORNS=(e.buffs.THORNS||0)+Math.max(1,Math.round(m.thorns));
      return e;
    };
    wrapped._fx30Wrapped=true;
    FX18.scaleEnemy=wrapped;
    return true;
  },

  patchFoes(){
    if(typeof FX18==='undefined'||!FX18||FX18.rollFoes._fx30Wrapped) return false;
    const self=this, orig=FX18.rollFoes.bind(FX18);
    const wrapped=function(floor,kind){
      const foes=orig(floor,kind);
      if(!Array.isArray(foes)||!foes.length) return foes;
      const f=Math.max(1,Math.floor(self.num(floor,1))), m=self.mod();
      const bossFloors=self.cfg('bossFloors',[6,12]);
      if((kind==='guard'||kind==='elite')&&bossFloors.indexOf(f)>=0&&(f===12||self.asc()>=3)){
        const boss=self.bossFor(f);
        if(boss) return [self.applyFoe(foes[0],boss,'boss')];
      }
      if(kind==='battle'){
        const rate=self.cfg('eliteBase',0.06)+m.elite+
          ((self.cfg('eliteFloors',[]).indexOf(f)>=0)?0.16:0);
        if(Math.random()<rate){
          const elite=self.eliteFor(f);
          if(elite) foes[0]=self.applyFoe(foes[0],elite,'elite');
        }
      }
      return foes;
    };
    wrapped._fx30Wrapped=true;
    FX18.rollFoes=wrapped;
    return true;
  },

  patchShop(){
    if(typeof FX19==='undefined'||!FX19) return false;
    const self=this;
    /* 货架价格一次性抬高，所有 buy 方法自然扣到涨价后的钱 */
    if(FX19.shopRef&&!FX19.shopRef._fx30Wrapped){
      const origRef=FX19.shopRef.bind(FX19);
      const wrappedRef=function(){
        const shop=origRef();
        if(!shop||shop._fx30Priced) return shop;
        const mul=self.priceMul(self.shopKey());
        const bump=it=>{ if(it&&typeof it.price==='number'&&isFinite(it.price))
          it.price=Math.max(1,Math.round(it.price*mul)); };
        (shop.cards||[]).forEach(bump);
        bump(shop.relic); bump(shop.potion); bump(shop.remove);
        if(shop.upgrade) bump(shop.upgrade);
        shop._fx30Priced=true;
        return shop;
      };
      wrappedRef._fx30Wrapped=true;
      FX19.shopRef=wrappedRef;
    }
    /* 每个 buy 方法统一限购闸 */
    const names=['buyCard','buyRelic','buyPotion','buyRemove','buyUpgrade'];
    names.forEach(name=>{
      if(typeof FX19[name]!=='function'||FX19[name]._fx30Wrapped) return;
      const orig=FX19[name].bind(FX19);
      const wrapped=function(){
        const key=self.shopKey();
        if(self.used(key)>=self.limit()){
          return { ok:false, msg:'这家铺子今天只收 '+self.limit()+' 件，换条路吧' };
        }
        const r=orig.apply(this,arguments);
        if(r&&r.ok!==false) self.noteBuy(key,name);
        return r;
      };
      wrapped._fx30Wrapped=true;
      FX19[name]=wrapped;
    });
    return true;
  },

  patchAfterFloor(){
    if(typeof FX18==='undefined'||!FX18||FX18.afterFloorWin._fx30Wrapped) return false;
    const self=this, orig=FX18.afterFloorWin.bind(FX18);
    const wrapped=function(kind){
      let floor=1;
      try { const a=(typeof FX14!=='undefined'&&FX14.abyss)?FX14.abyss():null;
            if(a) floor=self.num(a.floor,1); } catch(e){}
      const r=orig.call(this,kind);
      self.resetFloorShop();
      if(floor>=this.floors()){
        const f=self.ensure();
        if(f){
          f.cleared=(f.cleared||0)+1;
          const before=f.asc;
          f.asc=Math.min(self.cfg('maxAsc',20),f.asc+1);
          f.lastResult={ floor:floor, from:before, to:f.asc, day:(typeof state!=='undefined'?state.day:1) };
          try { toast(f.asc>before?('🕯️ 谷底记住了你 · 进阶 '+f.asc+'「'+((self.levelOf(f.asc)||{}).name||'')+'」')
                                 :'🕯️ 谷底已经没有更深的地方了'); } catch(e){}
        }
      }
      return r;
    };
    wrapped._fx30Wrapped=true;
    FX18.afterFloorWin=wrapped;
    return true;
  },

  patchRunStart(){
    if(typeof FX18==='undefined'||!FX18) return false;
    const self=this;
    ['beginRun','restartRun'].forEach(name=>{
      if(typeof FX18[name]!=='function'||FX18[name]._fx30Wrapped) return;
      const orig=FX18[name].bind(FX18);
      const wrapped=function(){
        const r=orig.apply(this,arguments);
        try {
          const f=self.ensure(); if(f) f.shop={};
          const m=self.mod();
          if(m.startHp){
            const run=this.run?this.run():this.ensure();
            if(run&&typeof run.hp==='number') run.hp=Math.max(1,Math.round(run.hp*(1+m.startHp)));
          }
        } catch(e){}
        return r;
      };
      wrapped._fx30Wrapped=true;
      FX18[name]=wrapped;
    });
    return true;
  },

  init(){
    const r={ensure:false,scale:false,foes:false,shop:false,after:false,start:false};
    r.ensure=!!this.ensure();
    r.scale=this.patchScale();
    r.foes=this.patchFoes();
    r.shop=this.patchShop();
    r.after=this.patchAfterFloor();
    r.start=this.patchRunStart();
    return r;
  }
};

if(typeof globalThis!=='undefined') globalThis.FX30=FX30;
