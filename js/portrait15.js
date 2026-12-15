/* =========================================================
   portrait15.js —— FX1.5 真实立绘加载层（增量 / 零侵入）
   ---------------------------------------------------------
   · 优先 assets/portraits/<id>.png；图片缺失或加载失败时自动
     回落到 Portrait14.frame(id, opts) 的程序化 SVG 半身立绘。
   · 绝不出现空白框：兜底层同步输出，<img> 加载成功后才淡入覆盖。
   · 无 DOM / 无 Portrait14 环境同样安全（极简 emoji 框兜底）。
   · 本层所有立绘框类名以 art- 前缀，样式见 style15-art.css。
   加载顺序：js/portrait14.js 之后、任何调用方之前。
   ========================================================= */
'use strict';

const Portrait15 = {
  /* A/B 校验开关：false 时全部走 Portrait14.frame(id, opts) 兜底 */
  useRealImages: true,

  /* 单一变量 = 应援色（16 位角色，与上表 / 提示词清单严格一致） */
  colors: {
    tianyi:'#66CCFF',  miku:'#39C5BB',  teto:'#D93A49',  ling:'#EE0000',
    yanhe:'#00FFCC',   qingxian:'#FFFF00', longya:'#006666', moke:'#0080FF',
    xiangling:'#E8792B', caibao:'#8FBF63', juzi:'#F2A65A', yiluo:'#7FB8D8',
    fengge:'#C4593A',  ju:'#F5A9B8',   shengxuan:'#C88A3C', caibao_god:'#C7E39A'
  },

  /* 显示名：用于 alt / aria-label / 名字条 */
  names: {
    tianyi:'洛天依',   miku:'初音未来', teto:'重音 Teto', ling:'乐正绫',
    yanhe:'言和',      qingxian:'墨清弦', longya:'乐正龙牙', moke:'徵羽摩柯',
    xiangling:'香菱',  caibao:'菜包姑娘', juzi:'橘子小黑', yiluo:'伊洛',
    fengge:'枫哥',     ju:'鞠婧祎',    shengxuan:'晟轩', caibao_god:'菜包之神'
  },

  /* 真实图配置：删掉某 id 即视为「未配置图」，frame 直接回落 SVG，无 404 */
  images: {
    tianyi:'assets/portraits/tianyi.png',
    miku:'assets/portraits/miku.png',
    teto:'assets/portraits/teto.png',
    ling:'assets/portraits/ling.png',
    yanhe:'assets/portraits/yanhe.png',
    qingxian:'assets/portraits/qingxian.png',
    longya:'assets/portraits/longya.png',
    moke:'assets/portraits/moke.png',
    xiangling:'assets/portraits/xiangling.png',
    caibao:'assets/portraits/caibao.png',
    juzi:'assets/portraits/juzi.png',
    yiluo:'assets/portraits/yiluo.png',
    fengge:'assets/portraits/fengge.png',
    ju:'assets/portraits/ju.png',
    shengxuan:'assets/portraits/shengxuan.png',
    caibao_god:'assets/portraits/caibao_god.png'
  },

  /* 圆形小头像专用脸特写（FX1.9 新增，可选）。
     全身构图的图（如天依新版立绘）塞进圆圈会显得人物很小，
     这里给一张 1:1 的头部裁切顶替；未配置的角色继续用 images 本体。 */
  faces: {
    tianyi:'assets/portraits/tianyi_face.png',
    shengxuan:'assets/portraits/shengxuan_face.png',
    fengge:'assets/portraits/fengge_face.png'
  },

  _idList: [
    'tianyi','miku','teto','ling','yanhe','qingxian','longya','moke',
    'xiangling','caibao','juzi','yiluo','fengge','ju','shengxuan','caibao_god'
  ],

  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  },

  ids(){ return this._idList.slice(); },

  /* 该 id 是否配置了真实图（供测试与降级断言） */
  hasImage(id){
    return Object.prototype.hasOwnProperty.call(this.images, String(id));
  },

  /* 圆形头像用图：有脸特写就优先，没有就回落到立绘本体。
     调用方一律走这里，不要直接读 images，否则加了特写也不会生效。 */
  faceOf(id){
    const key = String(id);
    if (this.faces && Object.prototype.hasOwnProperty.call(this.faces, key)) return this.faces[key];
    return this.images[key] || '';
  },

  color(id){ return this.colors[id] || '#C8A878'; },

  /* 与 Portrait14.mood 的分档保持一致 */
  moodOf(aff){
    if (aff === undefined || aff === null) return 'calm';
    const a = Number(aff);
    if (!isFinite(a)) return 'calm';
    if (a >= 70) return 'joy';
    if (a >= 40) return 'smile';
    if (a >= 15) return 'soft';
    return 'calm';
  },

  /* 兜底：明确回落 Portrait14.frame(id, opts)；再退化为极简 emoji 框 */
  _fallback(id, opts){
    if (typeof Portrait14 !== 'undefined' && Portrait14 && typeof Portrait14.frame === 'function'){
      try { return Portrait14.frame(id, opts); } catch(e){}
    }
    return this._emojiFrame(id, opts);
  },

  /* 极端兜底：连 Portrait14 都不存在时，也绝不出空白框 */
  _emojiFrame(id, opts){
    opts = opts || {};
    const c = this.color(id), nm = this.names[id] || id;
    const size = (opts.size === 'sm' || opts.size === 'lg') ? opts.size : 'md';
    const labelText = (typeof opts.label === 'string') ? opts.label : nm;
    const label = (opts.label !== false)
      ? '<div class="art-pt-label" title="' + this.esc(labelText) + '">' + this.esc(labelText) + '</div>'
      : '';
    const badge = (opts.aff !== undefined)
      ? '<span class="art-pt-aff">♥ ' + this.esc(opts.aff) + '</span>'
      : '';
    return '<div class="art-pt-frame art-pt-' + size + ' art-pt-emoji" ' +
      'style="--art-pt:' + c + '" data-char="' + this.esc(id) + '" ' +
      'role="img" aria-label="' + this.esc(nm) + ' 立绘">' +
      '<div class="art-pt-emoji-face" aria-hidden="true">🌾</div>' +
      label + badge + '</div>';
  },

  /* 图片加载失败：隐藏 <img>，并把兜底层换成 Portrait14.frame 输出 */
  _imgFail(img){
    try {
      if (!img) return;
      if (img.classList) img.classList.add('is-failed');
      if (img.style) img.style.display = 'none';
      const stage = img.parentNode;
      const fb = stage && stage.querySelector ? stage.querySelector('.art-pt-fallback') : null;
      if (!fb) return;
      if (fb.classList) fb.classList.add('is-active');
      const id = img.getAttribute('data-char') || '';
      if (typeof Portrait14 !== 'undefined' && Portrait14 && typeof Portrait14.frame === 'function'){
        const o = { label:false };
        const raw = img.getAttribute('data-aff');
        if (raw !== null && raw !== '') o.aff = Number(raw);
        fb.innerHTML = Portrait14.frame(id, o);
      }
    } catch(e){}
  },

  /* 带框立绘：优先真实图；缺失 / 失败自动回落 Portrait14.frame */
  frame(id, opts){
    opts = opts || {};
    const key = String(id);
    const c = this.color(key);
    const nm = this.names[key] || key;
    const size = (opts.size === 'sm' || opts.size === 'lg') ? opts.size : 'md';
    const aff = opts.aff;
    const mood = opts.mood || this.moodOf(aff);

    /* 关闭开关 / 该 id 未配置图 → 直接回落 Portrait14.frame(id, opts) */
    if (!this.useRealImages || !this.hasImage(key)) return this._fallback(key, opts);

    /* 兜底层同步输出，保证绝不空白：优先 Portrait14.svg，退化 _fallback */
    let fbInner = '';
    if (typeof Portrait14 !== 'undefined' && Portrait14 && typeof Portrait14.svg === 'function'){
      try { fbInner = Portrait14.svg(key, { mood: mood }); } catch(e){ fbInner = ''; }
    }
    if (!fbInner) fbInner = this._fallback(key, Object.assign({}, opts, { label:false }));

    const src = this.images[key];
    const alt = this.esc(nm + ' 立绘');
    const labelText = (typeof opts.label === 'string') ? opts.label : nm;
    const label = (opts.label !== false)
      ? '<div class="art-pt-label" title="' + this.esc(labelText) + '">' + this.esc(labelText) + '</div>'
      : '';
    const badge = (aff !== undefined)
      ? '<span class="art-pt-aff" aria-label="好感 ' + this.esc(aff) + '">♥ ' + this.esc(aff) + '</span>'
      : '';
    const affAttr = (aff !== undefined) ? ' data-aff="' + this.esc(aff) + '"' : '';

    return '<div class="art-pt-frame art-pt-' + size + ' art-pt-real" ' +
      'style="--art-pt:' + c + '" data-char="' + this.esc(key) + '" ' +
      'data-mood="' + this.esc(mood) + '" role="img" aria-label="' + alt + '">' +
      '<div class="art-pt-stage">' +
        '<div class="art-pt-fallback" aria-hidden="true">' + fbInner + '</div>' +
        '<img class="art-pt-img" src="' + this.esc(src) + '" alt="' + alt + '" ' +
          'data-char="' + this.esc(key) + '"' + affAttr + ' decoding="async" ' +
          'onload="this.classList.add(\'is-ready\')" ' +
          'onerror="this.style.display=\'none\';if(window.Portrait15){window.Portrait15._imgFail(this)}">' +
      '</div>' + label + badge + '</div>';
  },

  /* 物品图标：优先像素风 SVG 兜底，直接委托 Portrait14.icon */
  icon(id, size){
    if (typeof Portrait14 !== 'undefined' && Portrait14 && typeof Portrait14.icon === 'function'){
      try { return Portrait14.icon(id, size); } catch(e){}
    }
    const s = Number(size) > 0 ? Number(size) : 34;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" ' +
      'width="' + s + '" height="' + s + '" class="art-pixel-icon" role="img" ' +
      'aria-label="' + this.esc(String(id)) + '">' +
      '<rect width="16" height="16" rx="3" fill="#FBF3E2"/>' +
      '<rect x="1" y="1" width="14" height="14" rx="2.5" fill="none" stroke="#8A6A42" stroke-width="1"/>' +
      '<text x="8" y="12" font-size="10" text-anchor="middle">❔</text></svg>';
  },

  /* 静默预加载全部图片，不抛异常；无 DOM 环境返回 0 */
  preload(){
    try {
      if (typeof document === 'undefined' || typeof Image === 'undefined') return 0;
      let n = 0;
      const self = this;
      this.ids().forEach(function(id){
        if (!self.hasImage(id)) return;
        try {
          const im = new Image();
          im.decoding = 'async';
          im.src = self.images[id];
          n++;
        } catch(e){}
      });
      return n;
    } catch(e){ return 0; }
  }
};

/* 挂到全局：浏览器内联 onerror 通过 window.Portrait15 访问；
   node vm 无 DOM 自检通过 globalThis.Portrait15 访问。 */
try {
  if (typeof window !== 'undefined') window.Portrait15 = Portrait15;
  if (typeof globalThis !== 'undefined') globalThis.Portrait15 = Portrait15;
} catch(e){}
