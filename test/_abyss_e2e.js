const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  const errs=[]; win.webContents.on('console-message',(e,l,m)=>{if(l>=2&&!/Security Warning/.test(m))errs.push(m)});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2300));
  const o = await win.webContents.executeJavaScript(`(function(){
    const out={steps:[]};
    hideSheets();
    World.w().scene='abyss'; UI.renderWorld(true);
    UI.actions.fx14StartRun();
    let a = FX14.abyss();
    out.steps.push('start inBattle='+a.inBattle+' floor='+a.floor);
    const b = a.battle;
    let st = b ? b.getState() : null;
    out.steps.push('hand='+(st?st.hand.length:'-')+' energy='+(st?st.energy:'-')+' foeHp='+(st?st.enemies.map(e=>e.hp).join('/'):'-'));
    // 打第一张能打的牌
    let played=false;
    for (let i=0;i<6;i++){
      const s2=b.getState();
      if (i>=s2.hand.length) break;
      if (s2.hand[i].cost<=s2.energy){ UI.actions.fx14PlayCard(String(i)); played=true; break; }
    }
    st=b.getState();
    out.steps.push('afterPlay played='+played+' energy='+st.energy+' foeHp='+st.enemies.map(e=>e.hp).join('/')+' playerHp='+st.player.hp);
    UI.actions.fx14EndTurn();
    st=b.getState();
    out.steps.push('afterEndTurn turn='+st.turn+' playerHp='+st.player.hp+' hand='+st.hand.length);
    // 直接结算到胜利（引擎侧）
    out.steps.push('log='+(b.getLog?b.getLog().slice(-4).map(x=>x.type||x.event).join(','):'-'));
    out.dom = document.getElementById('page-world').innerText.replace(/\\s+/g,' ').slice(0,220);
    return out;
  })()`);
  console.log(JSON.stringify(o,null,1));
  console.log('ERRS', errs.slice(0,6).join(' | ')||'none');
  app.exit(0);
});
