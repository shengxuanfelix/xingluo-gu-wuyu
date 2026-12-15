'use strict';
/* FX8.2 扩展（R92）：商店货架 / 饭馆订单的脏档经济清洗（负价格、字符串限购、负数量） */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg92-' + Date.now()));
const wait = ms => new Promise(r => setTimeout(r, ms));
let PASS = 0, FAIL = 0;
function ok(name, cond, info){ if (cond) { PASS++; console.log('PASS ' + name); } else { FAIL++; console.log('FAIL ' + name + ' ' + JSON.stringify(info)); } }

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false, webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  let consoleErrors = 0;
  win.webContents.on('console-message', (e, level) => { if (level === 3) consoleErrors++; });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const o = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){}; window.saveSoon=function(){};
    var R={};
    function imp(fn){ var s=JSON.parse(buildSaveText()); fn(s.data); applyImport(JSON.stringify(s)); }
    var dish=(DATA.DISHES&&DATA.DISHES[0])?DATA.DISHES[0].id:'dish_milk';
    /* A 负价格：脏格被清洗掉（清洗后货架价格全为正）。
       注意：applyImport 的 stateReset 会让 refreshStock 在空货架上补正常货，
       所以再买第 0 格是合法商品、会正常扣钱；真正的安全不变量是"不违规加钱"(delta<=0)
       且负价格脏格不再存在。历史断言 delta===0 假设"导入后无货可买"，已过时。 */
    imp(function(d){ d.world.shop.stock=[{id:'wood',price:-100,limit:99}]; d.world.shop.boughtToday={}; });
    var wsA=World.w().shop.stock;
    R.negPrice={stock:wsA.length, allPos:wsA.every(function(x){return Number(x.price)>0;})};
    var c0=state.coins; Market.buy(0); R.negPrice.delta=state.coins-c0;
    /* B 字符串限购：脏格被清洗（货架 limit 全是合法正整数），购买受正常限购约束，不加钱 */
    imp(function(d){ d.world.shop.stock=[{id:'wood',price:1,limit:'abc'}]; d.world.shop.boughtToday={}; });
    var wsB=World.w().shop.stock;
    R.strLimit={stock:wsB.length, limitsOk:wsB.every(function(x){
      var n=Number(x.limit); return n>=1 && Math.floor(n)===n; })};
    var c1=state.coins; for(var i=0;i<5;i++) Market.buy(0);
    R.strLimit.delta=state.coins-c1;
    R.strLimit.bought=World.w().shop.boughtToday[0]||0;
    // C 负数量订单：订单被删，上菜不凭空加物品
    imp(function(d){ d.world.diner.orders=[{dish:dish,qty:-5,reward:10,done:false,guest:'g1'}]; });
    var inv0=World.inv(dish); Diner.serve(0);
    R.negQty={delta:World.inv(dish)-inv0,orders:World.w().diner.orders.length};
    // D 负 reward：洗净为0，上菜不倒扣（订单保留）
    imp(function(d){ d.world.diner.orders=[{dish:dish,qty:1,reward:-500,done:false,guest:'g1'}]; World.add(dish,5); });
    var c2=state.coins; Diner.serve(0);
    R.negReward={delta:state.coins-c2,orders:World.w().diner.orders.length,reward:World.w().diner.orders[0]&&World.w().diner.orders[0].reward};
    // E 合法数据不误清：正常货架 + 正常订单
    imp(function(d){
      d.world.shop.stock=[{id:'wood',price:12,tier:'t1',limit:3}]; d.world.shop.boughtToday={};
      d.world.diner.orders=[{dish:dish,qty:2,reward:100,done:false,guest:'g1'}];
    });
    R.legit={stock:World.w().shop.stock.length,price:World.w().shop.stock[0]&&World.w().shop.stock[0].price,
      orders:World.w().diner.orders.length,qty:World.w().diner.orders[0]&&World.w().diner.orders[0].qty,reward:World.w().diner.orders[0]&&World.w().diner.orders[0].reward};
    R.ecoFixed=FX82.diagnostics().ecoFixed;
    R.errors=FX82.diagnostics().errors+FX83.diagnostics().errors;
    return R;
  })()`);
  ok('A.negPriceNoGain', o.negPrice && o.negPrice.allPos === true && o.negPrice.delta <= 0, o.negPrice);
  ok('B.strLimitNoBuy', o.strLimit && o.strLimit.limitsOk === true && o.strLimit.delta <= 0, o.strLimit);
  ok('C.negQtyNoAdd', o.negQty && o.negQty.delta === 0, o.negQty);
  ok('D.negRewardCleaned', o.negReward && o.negReward.delta >= 0 && o.negReward.orders === 1 && o.negReward.reward === 0, o.negReward);
  ok('E.legitKept', o.legit && o.legit.stock === 1 && o.legit.price === 12 && o.legit.orders === 1 && o.legit.qty === 2 && o.legit.reward === 100, o.legit);
  ok('F.cleanedCount', o.ecoFixed >= 3, o.ecoFixed);
  ok('G.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
