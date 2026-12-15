/* =========================================================
   regression63.js —— FX6.3 Lab 立绘匹配勘误
   被测 data63 / ui63
   A 四种说话人映射  B 四人播片真实立绘  C 旁白不误切
   D 功能保持与资源零变动  E 静态  Z 控制台
   隔离：临时 userData + 清 localstorage + save no-op。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const PKG = require(path.join(ROOT, 'package.json'));
const VER = PKG.version;
const wait = ms => new Promise(r => setTimeout(r, ms));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name:name, pass:!!cond, extra:extra }); }

app.setPath('userData', path.join(os.tmpdir(), 'reg63-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 760, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg63' }
  });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|ERR_FILE_NOT_FOUND|Failed to load resource/i.test(String(msg)))
      consoleErrors.push(String(msg).slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var out={};
      var U=UI,U57=UI57,U63=UI63,D=DATA;
      if(!U||!U57||!U63||!D) return {fatal:'modules '+[!!U,!!U57,!!U63,!!D].join(',')};
      function coins(){return [state.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function clearTw(){if(U57._tw){clearInterval(U57._tw);U57._tw=null;}}
      function closeCine(){clearTw();if(document.getElementById('fx57Cine'))try{U57.close(false)}catch(e){}}
      function advanceToQ(whoPart){
        var guard=0;
        while(guard++<12){
          var who=document.getElementById('fx57Who');
          if(who&&who.textContent&&who.textContent.indexOf(whoPart)>=0) return true;
          clearTw();
          try{U57.nextBeat()}catch(e){return false;}
        }
        return false;
      }

      out.version = D.FX63_VERSION === '6.3.0';
      out.c0 = coins();

      /* A. 四种说话人映射（精确相等） */
      out.A={};
      try {
        var cases={ '冈部':'okarin', '真由理':'mayuri', '桶子':'darwin', '红莉栖':'kurisu' };
        out.A.map={};
        Object.keys(cases).forEach(function(w){
          var src=U57.ptFor('x',{t:'q',w:w,s:'x'});
          out.A.map[w]={src:src,ok:src===('assets/portraits/lab/'+cases[w]+'.png')};
        });
        out.A.allOk=Object.keys(cases).every(function(w){return out.A.map[w].ok;});
        out.A.unknown=U57.ptFor('x',{t:'q',w:'路人甲',s:'x'});
      } catch(e){ out.A.err=String(e&&e.message||e); }

      /* B. 四人播片真实首帧立绘 */
      out.B={};
      try {
        try{U.actions.fx57Go()}catch(e){}
        var w=World.w();w.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};
        var roster=[['okarin','冈部'],['mayuri','真由理'],['darwin','桶子'],['kurisu','红莉栖']];
        out.B.frames={};
        roster.forEach(function(pair){
          closeCine();
          try{U.actions.fx57Meet('z:'+pair[0])}catch(e){}
          var p=document.getElementById('fx57Pt');
          out.B.frames[pair[0]]={first:p?p.getAttribute('src'):null,reached:advanceToQ(pair[1])};
          var p2=document.getElementById('fx57Pt');
          out.B.frames[pair[0]].atQ=p2?p2.getAttribute('src'):null;
          out.B.frames[pair[0]].who=(document.getElementById('fx57Who')||{}).textContent||'';
        });
        out.B.allCorrect=roster.every(function(pair){
          var f=out.B.frames[pair[0]];
          return f.first==='assets/portraits/lab/'+pair[0]+'.png' &&
                 f.atQ==='assets/portraits/lab/'+pair[0]+'.png' && f.reached;
        });
        closeCine();
      } catch(e){ out.B.err=String(e&&e.message||e); }

      /* C. 旁白不误切立绘：w 为空返回空（UI 保留上一张） */
      out.C={};
      try {
        out.C.empty=U57.ptFor('x',{t:'n',s:'旁白'});
        out.C.noBeat=U57.ptFor('x',{});
      } catch(e){ out.C.err=String(e&&e.message||e); }

      /* D. 功能保持 */
      out.D={};
      try {
        out.D.wrap=!!(U57.ptFor&&U57.ptFor._fx63Wrapped);
        out.D.init=!!(U63._init&&U63._init.portrait);
        out.D.roster=D.FX57_ROSTER&&D.FX57_ROSTER.length===4;
        out.D.leading=D.FX56B_STORY&&Object.keys(D.FX56B_STORY).length===16;
        out.D.tables=D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383;
        var c1=coins();
        out.D.zero=c1[0]===out.c0[0]&&c1[1]===out.c0[1];
      } catch(e){ out.D.err=String(e&&e.message||e); }

      // 复位
      try{World.w().fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};}catch(e){}
      return out;
    } catch(err){ return {fatal:String(err&&err.stack||err)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal);
  } else {
    ok('V.version', out.version, out.version ? '' : VER);
    ok('A.okarin', out.A && out.A.map && out.A.map['冈部'] && out.A.map['冈部'].ok, out.A && out.A.map && out.A.map['冈部']);
    ok('A.mayuri', out.A && out.A.map && out.A.map['真由理'] && out.A.map['真由理'].ok, out.A && out.A.map && out.A.map['真由理']);
    ok('A.darwin', out.A && out.A.map && out.A.map['桶子'] && out.A.map['桶子'].ok, out.A && out.A.map && out.A.map['桶子']);
    ok('A.kurisu', out.A && out.A.map && out.A.map['红莉栖'] && out.A.map['红莉栖'].ok, out.A && out.A.map && out.A.map['红莉栖']);
    ok('A.allOk', out.A && out.A.allOk === true);
    ok('A.unknownSafe', out.A && out.A.unknown === '', out.A && out.A.unknown);
    ok('B.allFrames', out.B && out.B.allCorrect === true, out.B && out.B.frames);
    ok('C.narrationNoCut', out.C && out.C.empty === '' && out.C.noBeat === '');
    ok('D.wrap', out.D && out.D.wrap);
    ok('D.init', out.D && out.D.init);
    ok('D.roster', out.D && out.D.roster);
    ok('D.leading', out.D && out.D.leading);
    ok('D.tables', out.D && out.D.tables);
    ok('D.zeroResource', out.D && out.D.zero);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data63.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/ui63.js') > idx.indexOf('js/ui57.js') &&
     idx.indexOf('js/ui63.js') < idx.indexOf('js/boot.js'));
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0, 3));

  const pass = RESULTS.filter(x => x.pass).length;
  const fail = RESULTS.length - pass;
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + fail + ' CONSOLE_ERRORS=' + consoleErrors.length);
  RESULTS.filter(x => !x.pass).forEach(x => console.log('  ✗ ' + x.name + (x.extra !== undefined ? ' :: ' + JSON.stringify(x.extra) : '')));
  app.quit();
}).catch(e => {
  console.log('TOTAL=1 PASS=0 FAIL=1 CONSOLE_ERRORS=0');
  console.log('  ✗ runtime :: ' + String(e && e.stack || e));
  try { app.quit(); } catch(e2){}
});
