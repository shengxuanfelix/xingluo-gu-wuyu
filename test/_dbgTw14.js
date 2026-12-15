const {app,BrowserWindow}=require('electron');const path=require('path');
app.whenReady().then(async()=>{const w=new BrowserWindow({width:520,height:880,show:false,webPreferences:{contextIsolation:false,partition:'dbgtw14'}});
await w.loadFile(path.join(__dirname,'..','index.html'));await new Promise(r=>setTimeout(r,1500));
const r=await w.webContents.executeJavaScript(`(()=>{
  const o={};hideSheets();
  const body=FX.say('测试',['第一句台词内容','第二句台词内容','第三句台词内容'],{speaker:'菜包'});
  const sheet=$('picker');
  const line=body.querySelector('[data-tw]');
  const snap=(tag)=>{const cs=getComputedStyle(line);o[tag]={sheetCls:sheet.className,clip:cs.clipPath,anim:cs.animationName,fill:cs.animationFillMode,delay:cs.animationDelay,dur:cs.animationDuration,text:line.textContent,innerText:body.innerText.slice(0,40)};};
  snap('beforeClick');
  body.click();
  snap('afterBodyClick');
  sheet.click();
  snap('afterSheetClick');
  return o;})()`);
console.log(JSON.stringify(r,null,1));app.exit(0);});
