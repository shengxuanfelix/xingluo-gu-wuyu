/* =========================================================
   world85.js —— FX8.5 migrate 清洗契约门面（可维护性，纯只读）
   world79/81/82/83 四层各自包装 World.migrateWorld 清洗不同字段，
   world80 走 applyImport 导入链。历史坑：新增层容易漏挂/漏同步副本。
   本层只声明契约并提供运行时核对，不包装、不改状态。
   ========================================================= */
'use strict';

const FXMigrate = {
  /* 契约：层 -> 包装标记 + 职责 */
  contract(){
    return {
      layer:'fx85', versionless:true, wrappers:0, readOnly:true,
      migrate:[
        { id:'fx79', marker:'_fx79Wrapped', scope:'双伴侣 divaPartner / confessed 保留' },
        { id:'fx81', marker:'_fx81Wrapped', scope:'divas[id] 非对象项重建' },
        { id:'fx82', marker:'_fx82Wrapped', scope:'skills / inv / 世界数值归一' },
        { id:'fx83', marker:'_fx83Wrapped', scope:'_fx83Foot 足迹脏档清洗' }
      ],
      importChain:[
        { id:'fx80', marker:'_fx80Wrapped', scope:'applyImport 今日统计跨日归零' }
      ]
    };
  },
  /* 运行时核对：声明的标记是否都真的挂在目标函数上 */
  verify(){
    const c = this.contract(), out = { ok:true, missing:[], checked:0, importMissing:[] };
    try {
      const mig = (typeof World !== 'undefined' && World) ? World.migrateWorld : null;
      c.migrate.forEach(x => {
        out.checked++;
        if (!mig || !mig[x.marker]){ out.ok = false; out.missing.push(x.id + '.' + x.marker); }
      });
      c.importChain.forEach(x => {
        const imp = (typeof applyImport === 'function') ? applyImport : null;
        if (!imp || !imp[x.marker]){ out.ok = false; out.importMissing.push(x.id + '.' + x.marker); }
      });
    } catch(e){ out.ok = false; out.missing.push('FXMigrate:' + String(e).slice(0,60)); }
    return out;
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FXMigrate = FXMigrate;
try { FXMigrate.init(); } catch(e){}
