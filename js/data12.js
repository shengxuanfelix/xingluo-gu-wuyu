/* data12.js
   FX1.5 叙事内容包。加载顺序在 data11.js 之后，core.js 之前。
   本文件只往已有 DATA 追加新字段，不改动任何既有字段。
   全部文案按活人感写法，对白用中文引号。
*/
'use strict';

/* =========================================================
   一、中度好感门槛参数
   ========================================================= */
DATA.FX15_AFFINITY = {
  needPerHeart: 4,
  crossDay: 1,
  minInteractions: 3,
  label: '相处值',
  desc: '一颗心要攒够四次相处，中间至少隔一天，还得聊上三回才作数。一天里送再多东西也跳不过下一颗心。'
};

/* =========================================================
   二、每颗心的专属剧情与约会事件
   ========================================================= */
DATA.FX15_HEART_STORIES = {

  /* 洛天依 */
  tianyi: [
    { heart:1, kind:'story', title:'后台多出的一张凳', mood:'quiet', place:'剧院后台',
      lines:['她把谱子按演出的顺序理好，又从墙边多搬一张凳子摆在侧幕。','摆完退开半步看了看，把凳脚挪正。','「唔……位置空着，我看着心里踏实。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'蒸笼里数错了一次', mood:'warm', place:'面点铺门口',
      lines:['她数小笼包数到第七个停住了，眉头皱起来，又从头数一遍。','第八个她先夹到你碗里，自己那个还搁在蒸笼边。','「那个……这个还烫，你慢点。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'雨后田埂那串脚印', mood:'warm', place:'雨后的田埂',
      lines:['她蹲下看泥里一串脚印，怕踩着苗，绕开半步才落脚。','走一段回头一次，确认你跟上了。','「唔……我跟着你走，你别走太快。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'唱片店最里面那排', mood:'quiet', place:'唱片店',
      lines:['最上层那张旧唱片她够不着，你把凳子挪过去，她扶着架子上去了。','抽出来没急着放，先在袖子上擦了擦封套。','「这个我听过，前奏很长，我们坐一会儿听完再走。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'谱子边上的铅笔印', mood:'quiet', place:'剧院后台',
      lines:['唱错那一句被她用铅笔轻轻圈住，第二天圈还在，旁边多了一行小字。','她把谱子往你这边推了推，手指按着那行字没松。','「那个……我改了三遍，你别笑我。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市那碗端了很久的汤', mood:'warm', place:'夜市',
      lines:['汤太烫，她两只手换着端碗，换了几回还是不肯放下。','找了张空凳坐下，把碗搁在中间，勺子摆成两边都够得着。','「唔……等凉一点，我分你一半。」'],
      reward:{ hearts:0, coins:0, item:'dish_xiaolongbao', n:1 } },
    { heart:7, kind:'date', title:'晒谷场扬起的谷粒', mood:'playful', place:'晒谷场',
      lines:['她学着把谷粒扬起来，力道没拿准，落了自己一头。','伸手去拍头发，越拍越乱，自己先笑出声。','「唔……这个比换气难。」'],
      reward:{ hearts:0, coins:30, item:'', n:0 } },
    { heart:8, kind:'story', title:'空了半页的笔记本', mood:'melancholy', place:'剧院后台',
      lines:['她翻本子给你看，好几页只写了一句就停住，后面全是空白。','翻到最新那页，把笔搁在纸上没动。','「那个……我总怕写完了，就没话跟你说了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'剧院侧门那两级台阶', mood:'warm', place:'剧院侧门的台阶',
      lines:['散场很久，台阶上摆着两杯温水，靠外那杯一直没动过。','她把杯盖揭开又盖回去，听见脚步才抬头。','「唔……我算着你会从这个门出来，等了一会儿。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:10, kind:'story', title:'灯亮之前叫了名字', mood:'warm', place:'剧院台口',
      lines:['幕布还没拉开，她手贴在上面，这回先叫了你的名字才闭眼。','台下有人咳嗽了一声，她没受影响，呼吸放得很慢。','「那个……今天这首，我唱慢一点，你别急着走。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 初音未来 */
  miku: [
    { heart:1, kind:'story', title:'后台那捆插进花瓶的葱', mood:'playful', place:'剧院后台',
      lines:['她把整捆大葱插进空花瓶，扶正，退开看了一眼，又上前扶了一次。','瓶口太窄，最外那根歪出来，她拿手指压了回去。','「嘿咻！这个位置刚好，谁都别动啊。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'鞋带系了两遍才起身', mood:'warm', place:'剧院后台',
      lines:['上台前她蹲下系鞋带，系完盯着看了两秒，又拆开重系一遍。','起身在地板上跺了跺，确认不松才往台口走。','「交给我吧，今天不会出岔子。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'葱地尽头那根指挥棒', mood:'playful', place:'葱地尽头',
      lines:['她挑了最直的一根比划着挥，用力过猛，甩掉一截叶子。','弯腰把叶子捡起来插回土边，当没事发生。','「预备，起！诶，这根不太听话。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'河湾浮桥上数到三', mood:'warm', place:'河湾的浮桥',
      lines:['桥板一晃，她两步跳了过去，鞋底在木头上蹭出一声响。','回身伸手，另一只手扶着绳子稳住桥。','「快跟上，水不深，我数到三。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'节拍器拧回来一格', mood:'quiet', place:'剧院排练厅',
      lines:['她把节拍器拧到最快，听了几秒，手指停在旋钮上。','往回拧了一格，摆锤重新晃起来，她跟着轻轻点头。','「……刚才那个太快了，我想留点时间听你说话。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'面包炉头一炉的两个', mood:'playful', place:'面包炉边',
      lines:['六点开炉，她排在第一个，买了两个，出门就把烫的那个塞进你手里。','自己咬了一口，被烫得直吸气，还非要说话。','「趁热，别问多少钱，我请。」'],
      reward:{ hearts:0, coins:0, item:'dish_scallion_noodle', n:1 } },
    { heart:7, kind:'date', title:'钟表铺里走得慢的那只', mood:'quiet', place:'钟表铺',
      lines:['她趴在柜台上看一排旧秒表，挑了半天，指着走得最慢的那只。','店主说这只一天差三秒，她听完反而更高兴了。','「这个我算过，一天差三秒，够我多唱一句。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'安可多唱的那半首', mood:'melancholy', place:'剧院后台',
      lines:['观众走光了，她把谱子重新摊开，灯只剩一盏。','唱到半句停住，把谱子合上，没再往下翻。','「……就半首。灯都关了，没人听见也没关系。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'夜市收摊前最后一盏灯', mood:'warm', place:'夜市',
      lines:['摊子收了大半，她把找零的硬币一枚枚摁进你掌心，摁得很实。','数完自己那份，随手塞进兜里，没看。','「交给我吧，你数不清这个。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'桥头没赶上的那班车', mood:'warm', place:'桥头',
      lines:['远处那班车开走了，她这回没追，站在桥栏边把鞋带又系了一遍。','系完直起身，往你那边挪了半步。','「嘿咻……今天不赶时间了，你慢慢说。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 重音 Teto */
  teto: [
    { heart:1, kind:'story', title:'法棍敲了谱架一下', mood:'playful', place:'剧院后台',
      lines:['她把法棍立在谱架上比划，听见动静，先一步把棍子藏到背后。','藏完又觉得明显，索性拿出来在谱架上轻轻敲了一下。','「哈？你看什么看，我在量尺寸。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'面包少了一口的那天', mood:'playful', place:'面包房门口',
      lines:['她咬了一口法棍，发现你正看着，掰下一块递过来，脸偏到另一边。','递出去的手没收回，等你接了才松。','「才、才不是为了你，这根太硬了我咬不动。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'雨后田埂上的水洼', mood:'playful', place:'雨后的田埂',
      lines:['她专挑水洼踩，靴子湿了半只，回头瞪你一眼。','又往前踩了一个，这回跳得远了些。','「你真是个大笨蛋啊，也不知道拽我一把。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'夜市打靶摊连中三发', mood:'playful', place:'夜市',
      lines:['三发全中，摊主把奖品递过来，她接了转手塞给你。','塞完把手插进兜里，眼睛看着别处。','「少管我，拿着就行，我家里堆不下。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'压着枫叶的那块小糕', mood:'warm', place:'点心铺',
      lines:['她买了两块枫糖小糕，把压着枫叶的那块推到你面前。','自己啃没花纹的那块，啃了两口才抬眼看你动了没有。','「别误会，我只爱吃没花纹的那块。」'],
      reward:{ hearts:0, coins:0, item:'dish_maple_cake', n:1 } },
    { heart:6, kind:'date', title:'剧院屋顶风大的傍晚', mood:'quiet', place:'剧院屋顶',
      lines:['风把她两条辫子吹得一前一后，她坐下来，两手撑在身后。','半天没说话，鞋尖在瓦片上轻轻磕了两下。','「……坐会儿。下面太吵。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'河湾石阶比扔石子', mood:'warm', place:'河湾石阶',
      lines:['她非要比谁扔的石子跳得远，连扔三回，水花一次比一次小。','输了也不认，把剩下的石子全收进兜里。','「这局不算，我鞋带松了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'排练厅练到只剩一盏灯', mood:'melancholy', place:'排练厅',
      lines:['节拍器早停了，她还在重复同一段，脚下的地板磨出一道浅印。','你走近，她抬手挡了一下，没回头。','「……你别出声，我再来一遍就走。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'唱片店门口那张封面', mood:'playful', place:'唱片店',
      lines:['她挑了张封面上画着钻头的，举起来问你像不像。','没等你答，已经拿去柜台付了钱。','「哈？我说像就像，你点头就行。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'侧门没拐弯的半根法棍', mood:'warm', place:'剧院侧门',
      lines:['她这回没先顶人，把手里那半根法棍掰开，掰得两边差不多齐。','递过来一半，另一半攥着，眼睛看着门框。','「……你明天还来吧。别迟到了，我懒得等。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 乐正绫 */
  ling: [
    { heart:1, kind:'story', title:'后台隔着半间屋喊人', mood:'playful', place:'剧院后台',
      lines:['她隔着半间屋子喊你名字，喊完自己先笑出声。','绕过堆着的灯架走过来，顺手把挡路的箱子踢正。','「要得！你站那儿别动，我过来。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'河湾不敢看鱼眼睛', mood:'playful', place:'河湾',
      lines:['她帮着把鱼捞上岸，手底下一点没含糊，眼睛却一直看着岸上的草。','把桶挪远了半尺，才回过头来跟你说话。','「莫得问题，我不看它就完了嘛。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'晒谷场石碾上的高音', mood:'playful', place:'晒谷场',
      lines:['她站上石碾唱了一句，摊开的谷粒震得跳起来。','底下有人拍手，她把袖子一撸，等回声落干净。','「再来一个？巴适得很。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'夜市辣摊推来的清汤', mood:'warm', place:'夜市',
      lines:['她要了最辣那碗，吃得额头冒汗，看你呛得咳嗽。','什么也没说，把自己那碗清汤推过来，筷子换了个方向。','「搞快点，先喝这个，别硬撑。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'单呆毛被风吹歪那回', mood:'quiet', place:'村口大树下',
      lines:['风把那根呆毛吹歪了，她抬手按了两次，第三回干脆放下手。','靠着树干站了一会儿，没再管它。','「……随它去，反正你也认得出我。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'唱片店试听间分耳机', mood:'quiet', place:'唱片店',
      lines:['她把耳机分你一只，自己跟着节拍轻轻点脚，点着点着停了。','侧过头听你那边的动静，没问听清没有。','「这段你听低音，别听我。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'雨后田埂伸来的竹竿', mood:'warm', place:'雨后的田埂',
      lines:['她一步跨过水沟，站定，回手把竹竿横着伸过来。','等你抓稳了才往回收，脚下踩着湿泥没打滑。','「抓稳，滑下去我可不捞你。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'谱上先欠着的半句', mood:'melancholy', place:'剧院后台',
      lines:['谱子上有一行空着，她用手指点了点，没唱出声。','把谱子翻过去，又翻回来，还是停在那一页。','「……这半句我先欠着，等哪天凑齐了再补。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'散场台阶上等了很久', mood:'warm', place:'剧院散场的台阶',
      lines:['她把外套搭在栏杆上，坐着看人一个个走光，没起身。','看见你从人群里出来，才把外套捞起来搭在臂弯。','「搞快点，菜要凉了，我订了位。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'大树下没绕弯的一句', mood:'warm', place:'村口大树下',
      lines:['她手里多买了一串糖，这回没先说别的，直接递过来。','递完站定看着你，没把手收回去。','「我就说一遍啊，往后有空，你先来找我。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 言和 */
  yanhe: [
    { heart:1, kind:'story', title:'耳机分过来的一边', mood:'quiet', place:'剧院后台',
      lines:['她摘下一边耳机递过来，自己那边的线还绕在指头上。','递完没松手，等你说听见了才放开。','「嗯。你听。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'薄荷糖盒少了一颗', mood:'quiet', place:'排练厅',
      lines:['糖盒推到你面前，里头少了一颗，盒盖没合上。','她自己没拿，把盒子又往你那边挪了半寸。','「别急。先坐下说。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'河湾背阴的那方石台', mood:'quiet', place:'河湾背阴的石台',
      lines:['她把两只脚悬在水面上方，很久没动，鞋尖离水一指宽。','水面上的影子晃了晃，她低头看了一会儿。','「……这里安静。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'旧书库靠窗那一排', mood:'quiet', place:'旧书库',
      lines:['她抽出一本书翻到中间，把书脊朝你转过来，手指压着那一行。','窗外有风，书页要翻，她拿另一只手按住。','「行。你念这一段。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'后台踩着凳子换灯泡', mood:'quiet', place:'剧院后台',
      lines:['灯泡坏了一盏，她踩着凳子换好，下来先把凳子归回墙边。','拍了拍手上的灰，抬头看灯亮了没有。','「好了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市尽头凉了的茶', mood:'warm', place:'夜市尽头的茶摊',
      lines:['茶凉了她也没催，把杯子往你那边挪了半寸。','摊主来添水，她抬手挡了一下，说不用。','「嗯。不赶。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'唱片店试听机拧到最小', mood:'quiet', place:'唱片店',
      lines:['她把音量拧到刚能听见，两个人各站一边，谁也没说话。','一面放完了，她伸手换面，动作放得很轻。','「……听完了再走。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'台阶下折了两回的信', mood:'melancholy', place:'村长家门口的台阶',
      lines:['她站在台阶下，手里那封信折了两回，边角压得发白。','看见你出来，把信收进袖子，停了一会儿。','「我在想怎么开口。想了挺久。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'雨后田埂停下的脚步', mood:'quiet', place:'雨后的田埂',
      lines:['她走在前头，遇到水洼就停一下，等你跟上来再迈。','一路停了四次，最后一次停得比前几回久。','「别急。路不短。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'侧门收起两只耳机', mood:'warm', place:'剧院侧门',
      lines:['她把两边耳机都收进兜里，线也理顺了，站定看着你。','没再往台里让，肩膀朝着你这边。','「嗯。今天不听歌了，听你说。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 墨清弦 */
  qingxian: [
    { heart:1, kind:'story', title:'谱架放低的那一格', mood:'quiet', place:'剧院排练厅',
      lines:['她把谱架调低一格，说个子矮的人够着费劲，说完停了一下。','看了看你，又想把螺丝拧回去，手停在半路。','「唔……稍等，我记错了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'温着没动的那壶酒', mood:'warm', place:'剧院后台',
      lines:['桌上温着一小壶桂花酒酿，她倒了两杯，自己那杯一直没端。','杯口冒了会儿气，她把壶转了个方向，壶把朝向你。','「你再说一遍，刚才那句我没听清。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'河湾老柳树下的书页', mood:'quiet', place:'河湾老柳树下',
      lines:['她拿书垫在膝上，风把书页翻过去三页，她没去按。','柳条落在书脊上，她拈起来搁到一边。','「不急。让它翻。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'旧书库最里间那册', mood:'quiet', place:'旧书库最里间',
      lines:['最上一层你够不着，她替你把那册抽下来，掸了掸封面的灰。','翻到一处折角，把书合上才递过来。','「唔……这卷你拿去，别折角。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'排练散得最晚那晚', mood:'melancholy', place:'排练厅',
      lines:['灯灭了一半，她还在把椅子一张张推回桌下，推得很齐。','最后一张推完，手扶着椅背站了一会儿。','「稍等。剩三张。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市桂花糖拆了又包', mood:'warm', place:'夜市',
      lines:['她挑了两块桂花糖，纸包拆开看了一眼，又照原样包回去。','把包好的那块放进你手里，自己留了一块没拆。','「你先尝。我不爱吃太甜的。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'后台窗台转了半圈', mood:'quiet', place:'剧院后台的窗台',
      lines:['两个人分一壶温酒，她把自己那只杯子转了半圈，缺口朝向里侧。','倒酒时先给你斟，壶嘴收得很干净。','「唔……这样放着稳当。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'被夸之后停了两秒', mood:'quiet', place:'晒谷场',
      lines:['你说了句什么，她低头把卷发别到耳后，隔了一会儿才应声。','别了两次才别住，手指在发梢上停了停。','「……你再说一遍。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'雨后石阶先踩一步', mood:'warm', place:'雨后的石阶',
      lines:['石阶湿，她先踩一步试了试，鞋底没打滑才回头。','伸手过来，掌心朝上，没催。','「慢些。我扶你。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'侧门没用文言的一句', mood:'warm', place:'剧院侧门',
      lines:['她把那本旧册子放进你手里，这回没停顿，也没先说稍等。','手指在册子封面上按了一下才松开。','「往后你若要借书，直接来找我，不必托人。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 乐正龙牙 */
  longya: [
    { heart:1, kind:'story', title:'侧幕提前开的那盏灯', mood:'quiet', place:'剧院侧幕',
      lines:['他把侧幕那盏灯提前打开，见你进来，往旁边让了半步。','让完靠着墙站，没再动。','「……行吧，站这儿。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'灯架扶了整场没说话', mood:'quiet', place:'剧院后台',
      lines:['灯架松了，他一只手托着站到散场，全程没换姿势。','下来拍了拍袖子上的灰，把工具搁回原处。','「我就知道。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'河湾浮桥重新系的结', mood:'warm', place:'河湾浮桥',
      lines:['他蹲下把松了的绳结拆开重系，拽了两下试牢不牢。','起身用脚踩了踩桥板，才往旁边站开。','「别慌。踩中间。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'铁匠铺后院换的锄柄', mood:'quiet', place:'铁匠铺后院',
      lines:['他替你把裂了的锄头柄换成新的，木屑扫成一堆，拢到墙角。','把旧柄留下来，靠在墙边没扔。','「交给我。旧的留着当柴。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'嘴上嫌麻烦的那只风筝', mood:'playful', place:'村口大树下',
      lines:['树梢上挂着一只风筝，他嘴上嫌麻烦，人已经踩着石头够下来了。','线绕成一团，他顺了两下才解开。','「麻烦。……给，拿好。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市一趟拎了两只箱', mood:'warm', place:'夜市',
      lines:['摊主的木箱卡在台阶上，他一手一个拎过去，放得轻轻的。','回头看你空着手，把小的那只又递回来。','「搭把手。轻的那个。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'雨后田埂垫上的石头', mood:'quiet', place:'雨后的田埂',
      lines:['田埂塌了一角，他搬来两块石头垫上，踩实了才直起身。','自己先走了一趟，回头把泥印抹平。','「好了。走吧。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'散场后收侧幕的绳', mood:'melancholy', place:'剧院侧幕',
      lines:['人都走了，他没急着关灯，把侧幕的绳一道道绕好挂上。','绕到最后一圈，手上停了停。','「……习惯了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'唱片店门口倾过来的伞', mood:'warm', place:'唱片店门口',
      lines:['雨没停，他把伞往你那边倾了倾，自己半边肩膀淋着。','换手的时候把伞柄擦了擦，才递过来让你扶一下。','「别慌。我淋着没事。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'掌心那把发亮的钥匙', mood:'warm', place:'村长家门口',
      lines:['他把一把磨得发亮的钥匙放在你手心，手指收回去得很快。','门没敲，先替你把檐下的灯拉亮了。','「行吧。往后你直接推门，别敲了。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 徵羽摩柯 */
  moke: [
    { heart:1, kind:'story', title:'后台帽檐往下压了压', mood:'quiet', place:'剧院后台',
      lines:['你多看了两眼那顶深蓝帽子，他把帽檐往下压了压。','压完又觉得太刻意，抬手把帽正了回去。','「诶……这个我算过，今天风大。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'线路重排到三点钟', mood:'quiet', place:'剧院后台',
      lines:['他蹲在地上理线，每一根都贴了小纸条，最晚那根留给自己。','理完从这头走到那头，蹲回去把一根线又挪了半寸。','「简单，从这边走一圈就顺了。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'钟表铺算错的一格', mood:'playful', place:'钟表铺',
      lines:['他跟店主比划齿轮齿数，比划到一半停住，重新数了一遍。','声音小下去，帽子又低了点。','「……当我没说，我回去重算。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'唱片店分开理顺的线', mood:'quiet', place:'唱片店',
      lines:['他把两只耳机的线分开理顺，绕了两圈，递过来一只，没抬眼。','自己戴上另一只，音量先拧到最小。','「诶，你听左声道，我听右边。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'本子上划掉的那行', mood:'warm', place:'排练厅',
      lines:['本子上记着一串数字，最上面那行被划掉了，旁边补了个新的。','他翻给你看，指尖压着新那行没挪。','「这个我算过……你今天比我预想的早到了两分钟。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市套圈算过的角度', mood:'playful', place:'夜市',
      lines:['他先站着比了比角度才出手，套中了却把圈往你手里一塞。','塞完转身去看别的摊子，耳朵有点红。','「诶……运气，纯运气。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'河湾石阶上数波纹', mood:'quiet', place:'河湾石阶',
      lines:['他蹲着看水里一圈一圈的影子，手指跟着点，点到第三下停住。','石头凉，他换了只手撑着，没起身。','「简单，你数到第三圈就停。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'侧门被戳穿之后那句', mood:'melancholy', place:'剧院侧门',
      lines:['你问他是不是特意留了侧幕那盏灯，他张了张嘴，帽子又压低了。','脚尖在地上蹭了两下，话没接上。','「……这个、这个不好算。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'旧书库靠窗留的笔', mood:'warm', place:'旧书库靠窗',
      lines:['他把自己那本笔记推过来，翻到空白处，旁边留了支笔。','推完把手收回去，坐得笔直，眼睛看着窗外。','「你写。我等着看。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'后台没打草稿的一句', mood:'warm', place:'剧院后台',
      lines:['他这回没先算，帽子也没压，话说完自己愣了一下。','手里那卷线还攥着，忘了放下。','「诶……明天那个时段，我留着了。你别让给别人。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 菜包姑娘 */
  caibao: [
    { heart:1, kind:'story', title:'井台上掀开的竹篮', mood:'warm', place:'井台',
      lines:['她把竹篮搁下，掀开布，里头一个菜包还冒着气。','数了一遍，把布重新盖上又掀开一次。','「菜包数过了，今天头一个，趁热。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'井台碗底刷过三遍', mood:'quiet', place:'井台',
      lines:['昨天那只空碗刷过三遍，她蹲着把碗底举到光底下看。','看清了才起身，把碗倒扣在井台边。','「菜包之神看这个，看碗底。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'蒸笼边多出的一个', mood:'playful', place:'餐厅后厨',
      lines:['她盯着蒸笼数到八，多出一个，认真记进小本子。','记完把笔别回本子脊上，笔尖朝里。','「多出来的这个算加试，你别客气。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'雨后田埂举过头顶', mood:'warm', place:'雨后的田埂',
      lines:['过水洼时她把菜包举过头顶，自己半条裤腿湿了，布包还是干的。','上了岸先摸了摸包底，确认没沾水才放下手。','「菜包不能沾水，我有数。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'台账上已收勿问那栏', mood:'quiet', place:'村长家',
      lines:['她踮脚看台账，看到那一栏写着已收勿问，点了点头。','看完把本子合上，退回原来的位置，没再问。','「写了十年了，菜包懂规矩。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'晒谷场把菜包点名', mood:'playful', place:'晒谷场',
      lines:['她把菜包摆成一排，按大小调了两次顺序，说这叫点名。','点到最后一个，拿手指轻轻碰了碰皮。','「今天齐了，一个都没少。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'夜市收摊前掰两半', mood:'warm', place:'夜市',
      lines:['摊主收摊，她把最后一个菜包买下，掰成两半，大的那半递过来。','递完拍了拍手上的碎皮，站着等你先咬。','「考验也算你一份，别推。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'檐下没去敲门那回', mood:'melancholy', place:'井台',
      lines:['下雨那天篮子空着，她站在檐下等，没去敲门，鞋边洇湿了一圈。','等到你出来，才把布掀开，里头那个还温着。','「菜包不催人，凉了我再回去蒸。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'后厨捏坏的三个褶子', mood:'warm', place:'餐厅后厨',
      lines:['她学着捏褶子，捏坏三个，第四个终于像样，摆在最上面。','手上沾了面，往围裙上擦了两回才把笼屉推过来。','「这个留给你，形状我练过。」'],
      reward:{ hearts:0, coins:0, item:'dish_caibao', n:1 } },
    { heart:10, kind:'story', title:'井台倒扣的空竹篮', mood:'warm', place:'井台',
      lines:['她把空篮倒扣在井台上，破例没提考验，把碗推到你面前。','推完两只手叠在身前，站得很直。','「菜包今天想说一句，你天天来，我记着呢。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 伊洛 */
  yiluo: [
    { heart:1, kind:'story', title:'小凳垫着的那片瓦', mood:'quiet', place:'河湾',
      lines:['她把小凳一条腿垫上瓦片，晃了晃，坐稳了才下竿。','瓦片挪了两次，第三次才不摇。','「这样就不摇了，你也搬块石头坐。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'巴掌大的那条放回去', mood:'warm', place:'河湾',
      lines:['鱼篓里一条巴掌大的，她两手捧着放回水里，蹲着看它游远。','起身把篓子往深处浸了浸，没换地方。','「再长一季吧，不急。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'下游石滩各守一根竿', mood:'quiet', place:'河湾下游的石滩',
      lines:['两个人各守一根竿，浮子半天没动，她也不换地方。','把脚边一块碎石踢开，给自己腾平了坐处。','「等的时候正好想事情，你别出声。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'唱片店门口哼了一半', mood:'playful', place:'唱片店门口',
      lines:['她哼了一段调子，哼到一半忘了词，自己先笑出来。','笑完又从头哼，这回把跑掉的那句补上了。','「这歌我攒了好久的票才听着，跑调了别笑。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'那部游戏里的一桩案', mood:'melancholy', place:'河湾',
      lines:['她把那部大家互相辩论的推理游戏里一桩没想通的案子讲给你听。','讲到一半停住，手指在膝上点了两下。','「你先别猜，我想自己弄明白。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市旧书摊翻了半本', mood:'warm', place:'夜市旧书摊',
      lines:['她翻到一本讲辩论的旧册子，蹲在那儿看了半本，摊主没催。','把书角抚平，回头问你带没带袋子。','「他们互相辩的时候最好看，我想带回去慢慢读。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'雨后田埂举高的鱼篓', mood:'warm', place:'雨后的田埂',
      lines:['她拎着鱼篓走前头，遇泥坑把篓子举高，回头等你。','等你跨过来，才把篓子放回身侧。','「慢点，这边滑，鱼可经不起摔。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'仓鼠蹲在鱼篓边上', mood:'playful', place:'河湾',
      lines:['那只仓鼠蹲在篓子边不走，她掰了点饼给它，没让它碰鱼。','饼渣掉进水里，浮子跟着晃了一下。','「它也来陪着，就是帮不上忙。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'浮子上贴的白纸片', mood:'quiet', place:'河湾夜里的浮子',
      lines:['天黑了，她给浮子贴了小片白纸，说这样看得清。','贴完把竿往里收了半尺，两个人挨着坐。','「你要是困了就先回，我再看一会儿。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'多垫了一块瓦的石凳', mood:'warm', place:'河湾',
      lines:['她这回带了两只小凳，瓦片也多带了一块，摆好没多解释。','坐下把其中一只拍了拍，自己先下了竿。','「昨天收竿早了点，今天这块石头我给你留着了。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 枫哥 */
  fengge: [
    { heart:1, kind:'story', title:'风筝线解了半时辰', mood:'warm', place:'村口大树下',
      lines:['他蹲着给小孩解缠成一团的风筝线，两米的个子折成一团。','指头粗，穿线眼却稳，解到最后一个结才起身。','「绳子要顺，不能硬拽。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'册子折角那一页呢喃', mood:'quiet', place:'村口大树下',
      lines:['他翻那本厚册子，翻到画着枫叶的一页折个角，指腹把角压平。','压完又折回去，嘴里低低念了一句。','「……为了帝皇。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'大树下摆好的棋盘', mood:'playful', place:'村口大树下',
      lines:['他把棋子一颗颗摆正，让你先走，自己每下一步都要先摸摸下巴。','摸完迟迟不落子，等着看你催不催。','「你先，我不急，这盘能下到天黑。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'林场枫树道拨开的枝', mood:'warm', place:'林场枫树道',
      lines:['他抬手把低枝拨开，撑着等你先过，自己弯腰跟着。','过去之后把枝子慢慢放回原处，没让它弹回去。','「这边枝子矮，我替你挡着。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'折毛了又压平的角', mood:'melancholy', place:'村口大树下',
      lines:['册子翻到同一页好几次，角都折毛了，他拿指腹压平又折回去。','合上册子搁在膝上，望着林子那边出神。','「读到这儿总得停一下。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'夜市台阶上挪开的箱', mood:'warm', place:'夜市',
      lines:['摊主的木箱卡在台阶上，他一手一个挪开，码得齐整。','回头看你站着，把袖子上的灰掸了掸。','「不沉，你别伸手，边上干净。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'雨后田埂让你走里侧', mood:'quiet', place:'雨后的田埂',
      lines:['田埂窄，他侧身让你走里侧，自己半只脚踩在泥里。','走一段停下来，等你跟平了再迈。','「里头实，你走里头。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'村长家续上的那杯茶', mood:'playful', place:'村长家',
      lines:['他又低低念了一句，晟轩把笔帽敲了敲，没接话，给他续了杯茶。','他把茶端起来，冲你抬了抬下巴。','「别笑他，他每次都给我续。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'唱片店门口怀里护书', mood:'warm', place:'唱片店门口',
      lines:['雨大，他把册子塞进怀里，用外套遮着，肩膀淋了一片。','进店先把书抽出来翻了翻，确认没湿才收好。','「书怕水，人不要紧。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'树旁多搬的那只矮凳', mood:'warm', place:'村口大树下',
      lines:['他这回多搬了只矮凳放在自己旁边，拍了拍凳面，没说话。','把棋子摆得比往常慢，等你坐下了才走第一步。','「坐吧，今天这局我摆慢点。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 鞠婧祎 */
  ju: [
    { heart:1, kind:'story', title:'后排坐到散场那天', mood:'quiet', place:'星海剧院',
      lines:['她来那天没惊动谁，在后排坐到散场，起身把座位收拾干净才走。','椅背上的节目单她带走了，折成两折收进包里。','「我看一下台上的走位，不打扰你们。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'空台上走了一遍八拍', mood:'warm', place:'剧院后台',
      lines:['灯暗了，她一个人把一段八拍走了一遍，鞋底在地板上蹭出轻响。','走完回到起点，把抬手的高度改了一点。','「这个转身还差一点，我再走一遍。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'后台镜子前停住的手', mood:'quiet', place:'剧院后台的镜子',
      lines:['她对着镜子抬手，抬到一半停住，把角度改了两度。','没回头，眼睛从镜子里看你站的位置。','「你站侧面帮我看一下，手是不是高了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'夜市糖水摊推来的碗', mood:'warm', place:'夜市',
      lines:['她要了碗温的，勺子搅了两圈没喝，先把碗推到你那边。','自己那份等了会儿才要，说不着急。','「太烫了，你先尝一口，我等会儿。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'练到稳才点头的动作', mood:'quiet', place:'排练厅',
      lines:['同一个动作她做了十几遍，最后一遍和第一遍看着一样，她才点头。','把鞋带解开重系，坐下来喝了口水。','「今天算过了，明天再接着练。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'唱片店数了三遍的拍', mood:'quiet', place:'唱片店',
      lines:['她把一段伴奏听了三遍，手指在膝上数拍子，第三遍数到某处停了。','跟店主要了张纸，把那一处记下来。','「这里少半拍，我记一下。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'雨后田埂换的平底鞋', mood:'warm', place:'雨后的田埂',
      lines:['她换了双平底鞋，走得很慢，遇到水洼先停一步。','停完看看你脚下，才绕开走。','「鞋滑，你等我一下。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'合上谱子没提唱什么', mood:'melancholy', place:'剧院后台',
      lines:['有人问她唱什么，她笑了笑，把谱子合上，手指压着封面。','等人走了才把谱子重新摊开，翻到中间那页。','「今天先不唱，我想把动作练完。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'散场台阶上两瓶水', mood:'warm', place:'剧院散场的台阶',
      lines:['她拿着两瓶水，一瓶开了盖放在栏杆上，等人走空。','另一瓶一直攥着，瓶身捂得温了。','「站着别动，我从这边过来。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'谱架边压着的纸条', mood:'warm', place:'剧院后台',
      lines:['她把明天排练的时刻写在纸条上，压在谱架边，字写得很正。','压完拿指腹把纸角按平，才收回手。','「下回我练给你看，你坐第三排就行。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 晟轩 */
  shengxuan: [
    { heart:1, kind:'story', title:'村长家茶一直温着', mood:'warm', place:'村长家',
      lines:['他把茶壶往你那边挪了挪，笔帽在桌沿敲了两下。','壶盖掀开又盖上，水汽冒了一小会儿。','「来啦？坐，这事儿我熟。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'台账翻到最后一页', mood:'quiet', place:'村长家',
      lines:['他翻台账，指头点着一行不动，半天才把本子合上。','合上又抽开一条缝，看了眼那行字。','「你听我说，这笔记了十年，有一栏我一直没敢写。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'date', title:'夜市旧书摊那摞案卷', mood:'playful', place:'夜市',
      lines:['旧书摊上一摞案卷，他抽了最薄一本，蹲那儿翻到忘了时间。','摊主收摊他才站起来，膝盖搓了两下。','「得嘞，这案子我熬过两宿，今儿再对一遍。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'河湾石阶重摆的棋', mood:'warm', place:'河湾石阶',
      lines:['他蹲在石阶上跟你下棋，输了一局，把棋子一颗颗重新摆过。','摆完把袖子卷起来，说这回认真点。','「再来一盘，这回我不看台账了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'熬到三点的三张纸', mood:'melancholy', place:'村长家',
      lines:['桌上摊着三张纸，蜡烛烧短了一截，他用笔帽敲着桌沿比划时间线。','三张纸换了个顺序，又换回去。','「凌晨三点那笔对不上，我总觉得有人把顺序调过。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'门口擦了又戴的眼镜', mood:'warm', place:'村长家门口的台阶',
      lines:['他把猫耳眼镜摘下来擦了擦，对着光看了看，又戴回去。','戴歪了一点，没再调。','「你别笑，这副戴着不累。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'雨后田埂赌输的糖', mood:'playful', place:'雨后的田埂',
      lines:['他跟人打赌说田埂第三道缺口今天会积水，走过去一看，干的。','从兜里掏出一把糖，数了数，全塞给你。','「愿赌服输，拿去，别记台账上。」'],
      reward:{ hearts:0, coins:0, item:'sx_candy', n:1 } },
    { heart:8, kind:'story', title:'画了图的水渠那回', mood:'quiet', place:'村长家',
      lines:['东头水渠堵了，他画了张图，标了三个可疑的地方，挨个划掉。','剩最后一个，拿笔在旁边写了个时辰。','「这事儿我熟，先把不该有的排干净。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'唱片店听完一整面', mood:'quiet', place:'唱片店',
      lines:['他挑了张旧唱片，说封面上的票根眼熟，站着听完一整面。','中间想说什么，摆了摆手，等放完了才开口。','「这张我攒过票，你坐，听完再走。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'桌上那把备用钥匙', mood:'warm', place:'村长家',
      lines:['他把一把钥匙放在桌上，推过来，这回没拿笔帽敲桌子。','推到一半停了停，还是松了手。','「往后我不在，你自己烧水，茶罐在左边第二格。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 香菱 */
  xiangling: [
    { heart:1, kind:'story', title:'灶台窜上来的火苗', mood:'warm', place:'餐厅后厨',
      lines:['她颠锅，火苗窜上来，她没躲，手腕一转把菜兜住。','落锅那下声音很脆，灶沿溅了点油。','「站远点，油溅着我不负责。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'碗里深一指的那一勺', mood:'warm', place:'餐厅后厨',
      lines:['你碗里的比别人深一指，她背过身去擦灶台，没提这事。','擦完把勺子搁回锅里，顺手又添了半勺。','「盛多了，倒回去可惜，你吃完。」'],
      reward:{ hearts:0, coins:0, item:'dish_caibao', n:1 } },
    { heart:3, kind:'date', title:'后院辣椒架最红一根', mood:'playful', place:'餐厅后院的辣椒架',
      lines:['她挑最红的一根，掰开闻了闻，眯了下眼，塞进围裙兜里。','又挑了两根，说这两根留给明天。','「这个够劲儿，晚上拿它试个新方子。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'date', title:'夜市香料摊只买两包', mood:'warm', place:'夜市',
      lines:['她一样样捏着闻，摊主报了三回价，她只买了两小包。','包好塞进兜里，还捏了捏分量。','「别抓大把，放多了压味，我算过。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:5, kind:'story', title:'五只小碗差一撮盐', mood:'quiet', place:'餐厅后厨',
      lines:['台面上摆了五只小碗，每碗只差一撮盐，她挨个尝，皱眉记在小本上。','尝到第五碗停住，把笔尖在纸上点了点。','「第五碗对了，前四碗算交学费。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'date', title:'雨后田埂拎着的菜篮', mood:'warm', place:'雨后的田埂',
      lines:['她拎着一篮刚摘的菜走在前头，泥点溅到围裙上也没管。','过坎时把篮子换到里手，空出来的那只手往后伸了伸。','「趁新鲜，回去我给你炒一盘，别点别的。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:7, kind:'date', title:'后厨飞出去的半片菜', mood:'playful', place:'餐厅后厨的灶台',
      lines:['她让你试着翻一次锅，菜飞出去半片，她拿铲子接住了。','接完把火调小，站到你身侧比了个手腕的角度。','「行吧，至少没扣地上，下回手腕别抬那么高。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:8, kind:'story', title:'打烊后留的那盏灯', mood:'melancholy', place:'餐厅后厨',
      lines:['灶火熄了，她还坐着，把明天要试的配比写了半页。','写完把本子合上，压在调料罐底下。','「今天那锅咸了半分，我记着呢。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:9, kind:'date', title:'河湾石阶上洗的手', mood:'quiet', place:'河湾石阶',
      lines:['她难得没围围裙，蹲在石阶上洗手，指缝里的辣味还没散。','甩了甩水，没拿帕子，就着风晾着。','「坐会儿，我今晚不赶单。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } },
    { heart:10, kind:'story', title:'菜单背面写的那行', mood:'warm', place:'餐厅后厨',
      lines:['她把新写的单子翻过来，指着背面的字，没读出来，把笔递给你。','递完转到灶那边，留了半张台面给你。','「你先看，看完再点，别又点那个最辣的。」'],
      reward:{ hearts:0, coins:80, item:'', n:0 } }
  ],

  /* 橘子小黑，只可互动，纯相处线 */
  juzi: [
    { heart:1, kind:'story', title:'门槛边伞柄朝里放', mood:'warm', place:'村长家门口',
      lines:['她把伞靠在门槛边，伞柄朝里，顺手就能拿，人已经走开了。','走到院门口回头看了一眼，确认伞没倒。','「放这儿吧，回头谁用得上谁拿。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:2, kind:'story', title:'窗台上摆正的那份礼', mood:'warm', place:'村长家门口',
      lines:['你送的东西她没退回，转手搁在窗台上，摆正了才松手。','退开半步看了看，把朝向又调了一点。','「搁这儿大家都看得见，多好。」'],
      reward:{ hearts:0, coins:20, item:'', n:0 } },
    { heart:3, kind:'story', title:'柜台边多买的一个', mood:'quiet', place:'面包房门口',
      lines:['她多买了一个面包，放在柜台边上，说给晚来的人留着，没留名字。','店主要写纸条，她摆了摆手。','「不用写，放着就行了。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:4, kind:'story', title:'长椅上留下的那份糖', mood:'warm', place:'广场',
      lines:['她把喜糖拆开，一份递给你，一份留在长椅上，纸摆得平平整整。','起身时把椅子上的碎屑拂到掌心带走。','「甜的东西分着吃，剩那份给路过的人。」'],
      reward:{ hearts:0, coins:0, item:'sx_candy', n:1 } },
    { heart:5, kind:'story', title:'柜子最上层腾出的格', mood:'quiet', place:'村长家柜前',
      lines:['她把柜子最上层腾出一格，把那根拆了塑封的收进去，比了比位置。','往里推了半寸，又拉出来一点，才关上柜门。','「这个高度刚好，我够得着。」'],
      reward:{ hearts:0, coins:0, item:'', n:0 } },
    { heart:6, kind:'story', title:'婚礼前一天擦的窗台', mood:'warm', place:'村长家门口',
      lines:['她把窗台擦了一遍，把该摆的都摆好，站着看了一会儿。','抹布叠成方块搭在窗沿，没带走。','「明天人齐了，你坐前排吧，别站门口。」'],
      reward:{ hearts:0, coins:40, item:'', n:0 } }
  ]
};

/* =========================================================
   三、新厨师香菱
   ========================================================= */
DATA.FX15_XIANGLING = {
  id: 'xiangling', name: '香菱', emoji: '🍳', color: '#E8792B', role: 'chef',
  romance: true, scene: 'restaurant',
  bio: '早先在镇上帮人掌勺，菜端出去，吃的人连头都不抬。攒了两年钱，她盘下谷口那间屋，灶台自己砌，辣椒种在后院。有人劝她去大地方，她把锅刷净挂好，说这儿水甜，试坏的方子也有人肯替她吃完。',
  greet: [
    '来了？灶上正忙，自己找凳子，别挡着门。',
    '今天有新方子，咸淡我还没定，你先别点。',
    '手别伸那么近，油溅着我不负责。'
  ],
  daily: [
    '五只小碗摆了一排，就为试一撮盐差多少，前四碗都倒了。',
    '后院那几株辣椒今年结得旺，红透的我留着做酱。',
    '打烊晚，灯就留一盏，反正回去也是一个人对着灶。'
  ],
  dates: [
    '难得出来一趟，你还点最辣那个，我早给你换了一盘。',
    '坐会儿吧，今晚不赶单，水凉，正好醒醒神。',
    '下回试新菜，你别客气，咸了直接说，我记本子上。'
  ],
  loveFoods: ['dish_caibao', 'dish_xiaolongbao', 'food_tofu', 'food_hotpot'],
  chefLines: [
    '火大一点，别急着翻，等边上焦了再说。',
    '盛多了，倒回去可惜，你吃完。'
  ]
};

/* =========================================================
   四、晟轩人物关系网，聊一聊里随口提起的老朋友
   ========================================================= */
DATA.FX15_RELATIONS = [
  { id:'rl01', about:'deduction', requires:'always', title:'凌晨三点那笔',
    lines:[
      '「这事儿我熟。上礼拜那桩案子我熬到三点，把三个人的时间线抄了三张纸，贴了半面墙。」',
      '「你听我说，凌晨那笔怎么算都对不上。第二天把纸重新排了一遍，才看出有人把先后调过。」',
      '「得嘞，破案那会儿天都亮了，茶也凉透了，我还挺高兴。」'
    ] },
  { id:'rl02', about:'deduction', requires:'always', title:'跟老周打的那次赌',
    lines:[
      '「老周非说那案子的凶手是园丁，我说不对，赌了一笼小笼包。」',
      '「结果翻到最后一页，是他记岔了一行。包子他照给了，还嘴硬，说下回换个题目。」',
      '「我把那页折了个角，到现在没舍得摊平。」'
    ] },
  { id:'rl03', about:'deduction', requires:'always', title:'水渠当谜题解',
    lines:[
      '「前阵子东头水渠堵了，我没急着派人挖，先画了张图，标了三个可疑的地方。」',
      '「挨个划掉，剩最后那个，一锹下去果然是树根。村务这么办，比翻台账快。」',
      '「你别笑，我这叫顺手练手。」'
    ] },
  { id:'rl04', about:'yiluo', requires:'unlocked:yiluo', title:'河湾那张小凳',
    lines:[
      '「伊洛啊，我头回见她是在河湾，蹲在一张垫瓦片的小凳上，鱼篓半浸在水里，半天不说话。」',
      '「我过去问要不要帮忙，她把手指竖在嘴边，说鱼在上钩，让我先别出声。」',
      '「得嘞，我就在岸边站了小半个时辰，那一条最后还是被她放回去了。」'
    ] },
  { id:'rl05', about:'yiluo', requires:'unlocked:yiluo', title:'争到没结论那回',
    lines:[
      '「那部大家互相辩论的推理游戏，她比我熟。上回为一处证词，我俩从下午争到掌灯。」',
      '「我说那人当天没出门，她翻出一句闲话，说我漏了送柴的时辰。」',
      '「后来谁也没说服谁，她把鱼竿收了，说下回接着来，语气还挺高兴。」'
    ] },
  { id:'rl06', about:'yiluo', requires:'unlocked:yiluo', title:'一起蹲河湾那阵',
    lines:[
      '「有阵子我天天往河湾跑，带两个杯子，她那杯总凉了才喝。」',
      '「浮子不动的时候她就想案子，想到一半停下来，说这里有人撒了谎，然后又不出声了。」',
      '「我也不催。蹲着看水，比坐在屋里翻台账松快。」'
    ] },
  { id:'rl07', about:'miku', requires:'unlocked:yiluo', title:'攒了半年的票',
    lines:[
      '「伊洛喜欢初音未来，这事儿河谷那边都知道。她攒了半年的票钱，票根还夹在小本子里。」',
      '「我说别省成那样，她把本子合上，说攒着才像回事。」',
      '「得嘞，我一个当村长的，劝不动她。」'
    ] },
  { id:'rl08', about:'miku', requires:'unlocked:yiluo', title:'哼跑调的那段',
    lines:[
      '「她等鱼的时候老哼一段，哼到一半准跑调，自己先笑出来。」',
      '「我问是哪首，她说是攒了好久的票才听着的那场，回来路上学的，记不全。」',
      '「我听完没敢说话，怕她不好意思，下回不哼了。」'
    ] },
  { id:'rl09', about:'caibao', requires:'unlocked:caibao', title:'井台上那只碗',
    lines:[
      '「菜包姑娘每天拎竹篮来，一天留一个，第二天篮子空了，碗却是洗干净的。」',
      '「我翻了十年台账，那一栏永远写着已收勿问，笔迹换过几回，规矩没换过。」',
      '「有回我多问了一句，她认真看着我，说菜包之神看碗底，我就不问了。」'
    ] },
  { id:'rl10', about:'caibao', requires:'unlocked:caibao', title:'菜包数错了那天',
    lines:[
      '「那天蒸笼多出一个，她数了三遍，记进小本子，说这算加试。」',
      '「我说不用这么较真，她把本子摊给我看，一页一页全是数。」',
      '「后来那个多出来的，她掰两半，硬塞了我一半。」'
    ] },
  { id:'rl11', about:'fengge', requires:'unlocked:fengge', title:'大树下那盘棋',
    lines:[
      '「枫哥两米的个子，蹲在树下摆棋能把腿折成一团。我俩下棋，他每步都要先摸下巴。」',
      '「上回我赢了半目，他不服，把棋子重新摆过，说这盘能下到天黑。」',
      '「得嘞，台账我没记，茶倒是续了三回。」'
    ] },
  { id:'rl12', about:'fengge', requires:'unlocked:fengge', title:'他又念了一句',
    lines:[
      '「他翻那本厚册子，翻到画着枫叶的一页就折个角，嘴里低低念一句『为了帝皇』。」',
      '「我头回听见把笔帽敲了一下，没接话，给他续了杯茶。」',
      '「后来听惯了，他念他的，我记我的，谁也不打扰谁。」'
    ] }
];

/* =========================================================
   五、晟轩与橘子小黑婚礼的邀请，与既有成婚文本并存
   ========================================================= */
DATA.FX15_WEDDING_INVITE = {
  title: '请帖送到田边',
  inviteLines: [
    '「这个……我本来想让老周捎过来，走到半路又折回来了。」',
    '「你听我说，第三天村长家办个小席，人不多，红布还是那块旧的。」',
    '「我跟她提了两次，都没好意思把你的名字写上去，这回我自己写的。」',
    '「得嘞，请帖搁你筐里了，来不来都行，茶我照温着。」'
  ],
  reminder: [
    '明天村长家那张桌上会多摆一副碗筷，晟轩擦了三遍。',
    '今天红布铺上了，门口那盏灯亮着，从田埂往北走就是。',
    '记得那天早点来，我和晟轩在门口等你。'
  ],
  acceptLabel: '我把那天留出来',
  declineLabel: '这回怕是赶不上',
  ceremony: [
    '橘子小黑站在门边，把每个人的位子都指了一遍，连你那张椅子都摆得正。',
    '她把拆了塑封的那根收进柜子最上层，回身替晟轩把领口压平，没说话。',
    '晟轩把誓词纸捏皱了一角，起头停了半拍，台下有人替他轻轻数了一下。',
    '他抬眼看见你坐在前排，后半句一口气念完，一遍就过了，侧身给上菜的人让路。'
  ],
  reward: { item: 'sx_photo', n: 1, coins: 0 },
  albumText: '那天的红布洗过一回，前排那张椅子摆得最正，照片洗了两张，一张夹进了这里。'
};

/* =========================================================
   六、全体故事文案优化，规则层按 key 查表覆盖
   ========================================================= */
DATA.FX15_TEXTS = {
  hud_tired: '眼皮有点沉，灶上还温着水，坐一会儿再下地。',
  hud_rain: '雨把田埂泡软了，今天别往洼地里踩。',
  hud_night: '灯亮到这会儿，山谷里只剩虫叫。',
  hud_stamina_low: '手上的劲快用完了，筐先搁下吧。',
  hud_new_day: '鸡叫过头一遍，东边那块地该浇水了。',
  hud_save: '本子合上了，明天接着写。',
  hud_festival: '广场摆开了桌子，去晚了就只剩凳子。',
  gift_loved: '她把礼接过去，摆到窗台上，转了个方向让光正好落在上面。',
  gift_liked: '他道了声谢，顺手搁进抽屉，没多说什么。',
  gift_disliked: '东西收下了，搁在门边，一直没挪过地方。',
  gift_neutral: '他把纸包拆开看了一眼，又照原样包回去。',
  gift_birthday: '今天这包比平日多裹了一层纸，她拆得慢了些。',
  gift_repeat: '又是这个，他笑了下，还是收了。',
  gift_first: '头回收礼，她把纸绳解下来，捋直了夹进本子。',
  date_rain: '雨说来就来，两个人挤在檐下，谁也没提改天。',
  date_late: '你来晚了一刻，她把那杯水挪到背风的地方，没动过。',
  date_good: '回去的路上话不多，脚下倒是走得很慢。',
  date_quiet: '坐了半晌，只听见炉子里柴火响了一声。',
  date_cancel: '摊子收了，她把写好的纸条折起来，塞回兜里。',
  date_place: '地方是她挑的，凳子擦过两遍。',
  date_end: '送到岔路口，她站住，等你先转身。',
  caibao_summon: '井台边那只碗今天空着，碗底却洗得发亮。',
  caibao_count: '竹篮里的数又对上了一天，她记得比台账还清楚。',
  caibao_god: '问起那位，她只把碗翻过来给你看，没接话。',
  orange95: '数到第九十五个，剧院那边多摆了一张椅子。',
  hamster_name: '仓鼠听见这名字，腮帮子鼓了鼓，没跑。',
  maple_full: '整片林子红透那天，树底下多了一只矮凳。',
  theatre_bell: '午夜那声钟又响了一下，后台没人去问。',
  abyss_enter: '提灯只照脚下三格，往下走的时候别数层数。',
  abyss_win: '守卫碎成一小块，握在手里是温的，你把它收进了口袋。',
  abyss_lose: '卡打完了，人还在阶上坐着，缓一会儿再上去。',
  abyss_floor: '石壁上又多一道刻痕，谁刻的没写名字。',
  abyss_card: '残页边缘磨白了，花色已经认不出来。',
  abyss_boss: '谷底那位站起来的时候，灯芯短了一截。',
  abyss_retreat: '往回走的路比下来时短，脚步却沉。',
  gossip_done: '这段他讲完了，把茶杯往你那边推了推。',
  gossip_repeat: '还是那几句，他讲得跟头回一样认真。',
  gossip_set: '一整组凑齐那天，他把台账翻到最后一页，划了个勾。',
  gossip_new: '抽屉底下又翻出一张旧纸，字挤得很密。',
  gossip_ring: '戒指搁在掌心，凉的，他没多解释来路。',
  album_open: '相册摊在桌上，边角磨圆了，照片压得很平。',
  album_letter: '信写得挤，像怕纸不够用，末尾还添了一行。',
  album_year: '第四十天，信封照旧塞在门缝里，没贴邮票。',
  album_photo: '照片洗了两张，一张夹进这里，一张不知给了谁。',
  wedding_invite: '请帖压在筐底，红纸边上沾了点土。',
  wedding_attend: '前排那张椅子摆得最正，红布还是去年那块。',
  wedding_miss: '那天田里活没完，赶过去时人已经散了。',
  wedding_vow: '誓词起头停了半拍，底下有人轻轻数了一下。',
  wedding_photo: '三个人都在笑，有一个笑得慢了些。',
  wedding_divorce: '戒指收进抽屉最底层，本子那一页折了角。',
  restaurant_open: '门口木牌挂上了，锅先烧着，菜单还没写完。',
  restaurant_order: '单子递进去，灶上应了一声，没抬头。',
  restaurant_soldout: '今天那份卖完了，她把锅刷干净挂起来，说明天早些来。',
  restaurant_chef: '火大一点，别急着翻，等边上焦了再说。',
  restaurant_spicy: '辣得吸气，她从后头推来一碗清汤，没说话。',
  restaurant_caibao: '菜包姑娘把竹篮搁在灶边，掀开布，数了一遍。',
  restaurant_tip: '碗底压着两枚硬币，谁放的没人看见。',
  restaurant_close: '灯留了一盏，灶台擦过，明天的配比写在纸上。',
  affinity_gate: '相处值还差一点，明天再来，别急着跳心。',
  affinity_day: '隔了一天，她把上次那句话接着说完了。',
  affinity_next: '这颗心得慢慢攒，急了就尝不出味了。',
  item_full: '背篓塞满了，先把筐里的旧东西腾一腾。',
  coins_low: '钱袋轻了，柜台上那笔账先记着。',
  save_done: '笔搁下，窗外的天已经黑透。'
};

/* =========================================================
   七、谷底餐厅
   ========================================================= */
DATA.FX15_RESTAURANT = {
  name: '星洛谷餐厅',
  desc: '谷口那间空屋改的，灶台自己砌，后院种着辣椒。门脸不大，饭点一过凳子还留着，谁坐下都能添一双筷子。',
  menuNote: '菜单每天换一页，写错了就用纸条贴上，香菱不让重抄，说留着看得见试过什么。',
  caibaoJoin: [
    '她把竹篮搁在灶台边，掀开布，先数了一遍。',
    '蒸笼多出来的那个，她认真记进小本子，说这算加试。',
    '菜包在店里也照规矩，一天一个，碗底洗得发亮。'
  ],
  chefNote: '咸了淡了直接说，我记本子上，下回改。别夸，夸了我容易多放一勺。'
};
