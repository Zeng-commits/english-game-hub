'use strict';

(function () {
  const STORAGE_KEY = 'detective-word-lists';
  const PLAYER_KEY = 'detective-player-name';

  const SAMPLE_WORDS = [
    { en: 'dog', zh: '狗' },
    { en: 'book', zh: '书' },
    { en: 'house', zh: '房子' },
    { en: 'red', zh: '红色的' },
    { en: 'big', zh: '大的' },
    { en: 'run', zh: '跑' },
    { en: 'happy', zh: '高兴的' },
    { en: 'school', zh: '学校' }
  ];

  const CASES = [
    {
      id: 'noodle',
      title: '忘情牛肉面馆失窃案',
      code: 'CASE 001',
      tagline: '单词卡擂台 · 全店失踪',
      art: 'assets/case-noodle.svg',
      words: [
        { en: 'menu', zh: '菜单' },
        { en: 'bowl', zh: '碗' },
        { en: 'spoon', zh: '勺子' },
        { en: 'cook', zh: '厨师' },
        { en: 'hungry', zh: '饿的' },
        { en: 'delicious', zh: '好吃的' },
        { en: 'waiter', zh: '服务员' },
        { en: 'parrot', zh: '鹦鹉' }
      ],
      opening: '放学铃一响，奶龙拉着 Thomas 冲进新开的“忘情牛肉面馆”。老板的手机循环曲目是《忘情牛肉面》《孤勇者》《蜜雪冰城主题曲》三连播。他急得直转圈：“家人们谁懂啊，单词卡擂台今晚开张，卡片全没了！”奶龙掏了掏口袋：“V我50，我帮你找回来。”Thomas 看了一眼半碗面：“先取证，再答题。线索不会说谎。”',
      beats: [
        { text: '菜单背面印着歌词，老板说这是“企业文化”。奶龙：“尊嘟假嘟？”老板：“尊嘟。”', word: '老板翻开点单的 {word}（菜单）：“背面印着歌词，企业文化。”奶龙凑过来：“尊嘟假嘟？”', clue: '菜单背面用铅笔写着一个词：“{word}”。' },
        { text: '奶龙把半碗面汤一口喝完：“证物我保存到肚子里了。”Thomas 扶额：“我真的会谢。”', word: '奶龙端起那碗 {word}（碗）里剩下的汤一饮而尽：“取证完毕，可以销毁了。”Thomas：“我真的会谢。”', clue: '碗底压着一张纸条：“{word}”。' },
        { text: '奶龙从口袋里掏出一把勺子：“我试吃了一下，够判吗？”Thomas：“够判你偷勺，你个老六。”', word: '奶龙从口袋里掏出一把 {word}（勺子）：“物证，我替你们保管着。”Thomas：“够判你偷勺，你个老六。”', clue: '勺子柄上刻着“{word}”。' },
        { text: '厨师说他半夜在炖汤，锅可以作证。奶龙：“你个老六，锅都会作证了。”', word: '{word}（厨师）系着围裙站在锅边：“半夜在炖汤，锅看着呢。”奶龙：“你个老六，锅都会作证了。”', clue: '灶台边贴着“{word}”。' },
        { text: '奶龙捂着肚子：“破案之前能不能先吃饭？我饿。”Thomas：“你从进门就饿到现在。”', word: '奶龙蹲在冰箱前：“我是真的 {word}（饿）了，办案归办案，饭不能停，不然我这个吗喽要饿成猴干。”', clue: '冰箱贴背面写着“{word}”。' },
        { text: '奶龙尝了一口面，眼睛放光：“泰裤辣！这碗面我愿意当证人！”', word: '奶龙尝了一口，激动得直拍桌子：“太 {word}（好吃）了，泰裤辣！这碗面先留作证物，我负责保管！”', clue: '餐巾纸上写着“{word}”。' },
        { text: '服务员小哥一脸无辜：“我只负责上菜，不负责看卡片。”奶龙：“卡片算菜品吗？”小哥：“算意外。”', word: '穿着制服的 {word}（服务员）摇头：“我只负责上菜，卡片属于意外。”奶龙：“栓Q，你这回答我很难接。”', clue: '制服口袋里的纸条写着“{word}”。' },
        { text: '鹦鹉开口“忘情”，又接《孤勇者》前奏，还哼了两句蜜雪冰城。奶龙：“遥遥领先。”', word: '笼子里的 {word}（鹦鹉）清了清嗓子：“忘情——爱你孤身走暗巷——你爱我我爱你。”奶龙竖起大拇指：“遥遥领先。”', clue: '鹦鹉笼边贴着“{word}”。' }
      ],
      choices: [
        {
          prompt: '先查菜单，还是先查面碗？',
          a: { label: '查菜单', result: '菜单背面印着歌词，企业文化被爪印盖住了一个词。' },
          b: { label: '查面碗', result: '面碗被奶龙喝空了，他坚称这叫“灭迹式取证”。' }
        },
        {
          prompt: '查后厨，还是查收银台？',
          a: { label: '查后厨', result: '厨师说锅可以作证，汤表示自己什么都不知道。奶龙：“锅都开始摆烂了。”' },
          b: { label: '查收银台', result: '抽屉里少了一把勺子，多了一根羽毛，像故意的。奶龙：“你个老六，藏得挺深。”' }
        },
        {
          prompt: '查服务员，还是查鹦鹉笼？',
          a: { label: '查服务员', result: '服务员小哥只会端面，但制服口袋里真的有根羽毛。' },
          b: { label: '查鹦鹉笼', result: '笼顶码着一排卡片，正好是《忘情牛肉面》的歌词顺序。奶龙：“这反转，电子榨菜级别。”' }
        }
      ],
      ending: '反转揭底：不是盗窃案，是鹦鹉把卡片叼上笼顶，按歌词排成“单词卡合唱团”，主唱位还空着，就等奶龙。老板沉默三秒，给鹦鹉加了一罐小鱼干，并把店内循环改成“忘情牛肉面+孤勇者+蜜雪冰城”三连播。奶龙小声问：“这波……算工伤吗？”Thomas 合上记录本：“算。”奶龙：“爱你老己，明天见。”'
    },
    {
      id: 'kingdom',
      title: '天花板里的单词王国',
      code: 'CASE 002',
      tagline: '单词卡展览 · 一夜清空',
      art: 'assets/case-kingdom.svg',
      words: [
        { en: 'card', zh: '卡片' },
        { en: 'music', zh: '音乐' },
        { en: 'sing', zh: '唱歌' },
        { en: 'loud', zh: '大声的' },
        { en: 'song', zh: '歌曲' },
        { en: 'voice', zh: '声音' },
        { en: 'king', zh: '国王' },
        { en: 'queen', zh: '女王' }
      ],
      opening: '学校图书馆的“单词卡展览”一夜之间被搬空，只剩一张写着 COME 的卡片。监控显示，当晚只有奶龙进过隔壁音乐教室。Thomas 吹掉卡片上的灰：“命运的齿轮开始转动了。你昨晚到底唱了什么？”奶龙眼神躲闪：“就……忘情牛肉面。”',
      beats: [
        { text: '展柜里只剩一张写着 COME 的卡片。奶龙：“它在邀请我们破案。”Thomas：“也可能在赶我们走。”', word: '展柜里只剩一张 {word}（卡片）写着 COME，像在门口等你。奶龙：“命运的齿轮已经开始转动。”', clue: '展柜角落的小纸条写着“{word}”。' },
        { text: '音箱的音量停在最大档，歌还在放。奶龙：“它自己放着歌，我想关，但它不理我。”', word: '音箱旁边的 {word}（音乐）还开着，音量停在最大档，像故意等你关。奶龙：“电子榨菜都比它好关。”', clue: '谱架上夹着“{word}”。' },
        { text: '监控里奶龙一开口，所有灯同时闪了一下。奶龙：“这是特效。”Thomas：“这是电路被吓到了。”', word: '监控回放显示：你一 {word}（唱歌），灯都抖了三抖。奶龙：“泰裤辣，我把灯唱抖了。”', clue: '麦克风架上写着“{word}”。' },
        { text: '检测仪显示音量严重超标。奶龙：“这说明我很投入。”Thomas：“这说明你该上声乐课。”', word: '检测仪显示，昨晚的音量 {word}（大声）到可以申请“校园广播事故”。奶龙：“芭比Q了，这下出名了。”', clue: '声控灯贴纸写着“{word}”。' },
        { text: '奶龙承认练了八百遍。Thomas：“难怪天花板想搬家。”', word: '那首 {word}（歌曲），他单曲循环了八百遍，连天花板都在抖。奶龙：“栓Q，我练得有点上头。”', clue: '手机歌单上写着“{word}”。' },
        { text: '夹层里沙沙响。奶龙：“它们在上面鼓掌。”Thomas：“它们是在找出口。”', word: 'Thomas 竖起耳朵：“这 {word}（声音）不是老鼠，是卡片在夹层里开会。”奶龙：“那它们开会怎么不叫我？”', clue: '通风口边写着“{word}”。' },
        { text: 'KING 卡掉下来，画着王冠。奶龙：“它想当国王！”Thomas：“我要验牌。”', word: '那张 {word}（国王）卡自己画了顶王冠，像是早有预谋。奶龙：“我要验牌！”Thomas：“你连牌都没有。”', clue: '夹层口的纸条写着“{word}”。' },
        { text: 'QUEEN 卡站在王座旁。奶龙：“我见证了历史。”Thomas：“你制造了历史。”', word: '{word}（女王）卡站在王座旁边，纸边卷起来，像在说“我也要当国王”。奶龙：“你已急哭 QUEEN 卡了。”', clue: '王座背面写着“{word}”。' }
      ],
      choices: [
        {
          prompt: '先查展柜，还是先查音乐教室？',
          a: { label: '查展柜', result: '锁是好的，玻璃内侧的灰被吹出了波纹，像有人对着它唱歌。' },
          b: { label: '查音乐教室', result: '谱架歪着，音浪贴纸掉了两张，音箱还在放《忘情牛肉面》。' }
        },
        {
          prompt: '看监控，还是听录音？',
          a: { label: '看监控', result: '奶龙一张嘴，所有卡片同时飞起，灯光闪了一下。' },
          b: { label: '听录音', result: '录音里只有一段高音，结尾是“忘情”，然后录音笔关机了。奶龙：“录音笔已急哭。”' }
        },
        {
          prompt: '撬开夹层，还是开演唱会？',
          a: { label: '撬开夹层', result: '夹层里躺着全部卡片，排成一个王国，国王还在点兵。' },
          b: { label: '开演唱会', result: '奶龙再唱一遍，天花板掉下最后三张卡，还有一层灰。' }
        }
      ],
      ending: '反转揭底：奶龙练《忘情牛肉面》飙高音，把展柜卡片全部震上天花板，气流把它们排成“单词王国”，KING 卡自立为王，QUEEN 卡被迫上岗。Thomas 掏出一张牌：“我要验牌。”奶龙鞠躬：“感谢各位听众，你们是我最好的电子榨菜。”Thomas 补刀：“听众都在天花板里，记得请它们吃饭。”奶龙：“爱你老己，明天见。”'
    },
    {
      id: 'catcan',
      title: '流浪猫的单词罐头',
      code: 'CASE 003',
      tagline: '单词小卖部 · 夜半失窃',
      art: 'assets/case-catcan.svg',
      words: [
        { en: 'night', zh: '夜晚' },
        { en: 'cat', zh: '猫' },
        { en: 'meat', zh: '肉' },
        { en: 'fish', zh: '鱼' },
        { en: 'box', zh: '盒子' },
        { en: 'door', zh: '门' },
        { en: 'roof', zh: '屋顶' },
        { en: 'hungry', zh: '饿的' }
      ],
      opening: '单词小卖部夜里失窃，柜台留着猫爪印和一股牛肉面香味。监控里闪过一个黑影，尾巴像把扫帚。店门口的水豚卡皮巴拉全程围观，淡定得像在拍纪录片。Thomas 量了量爪印：“比普通猫小一号，但比普通猫饿。”奶龙吸吸鼻子：“这香味……和面馆的一模一样！命运的齿轮开始转动了。”',
      beats: [
        { text: '案发在夜晚，监控里只有一个黑影。奶龙：“它肯定不想被老师点名。”', word: '整个案发过程都发生在 {word}（夜晚），黑影还专门挑了关店之后。奶龙：“这猫比我还会挑时间，吗喽表示羡慕。”', clue: '监控画面里写着“{word}”。' },
        { text: '爪印带面粉。Thomas：“它先进货，再结账，很有规划。”奶龙：“你说的是猫还是打工人？”', word: '爪印的尺寸说明凶手是一只 {word}（猫），而且经常来店里蹭饭。奶龙：“猫都比我这个打工人有规划。”', clue: '爪印旁的小纸条写着“{word}”。' },
        { text: '肉罐头被推到门口排队。Thomas：“罐头在排队等结账。”奶龙：“谁排的？猫吗？”', word: '仓库里那箱 {word}（肉）罐头被推到门口，像在排队结账。奶龙：“家人们谁懂啊，罐头都比我自律。”', clue: '罐头箱上写着“{word}”。' },
        { text: '猫叼着最贵的那罐鱼罐头跳上柜台。奶龙：“它真会挑。”Thomas：“你确定它是流浪猫？”', word: '它叼着一罐 {word}（鱼）罐头，像在挑年货。奶龙：“尊嘟假嘟？它比我还会过日子。”', clue: '兑换机贴纸写着“{word}”。' },
        { text: '盒子里叠着卡片。奶龙：“这是它的存钱罐。”Thomas：“这是它的购物车。”', word: 'Thomas 打开那个 {word}（盒子），里面整整齐齐码着卡片。奶龙：“这波叫泼天的富贵。”', clue: '盒盖上写着“{word}”。' },
        { text: '后门门缝很窄。奶龙想钻：“我要是瘦点也能当嫌疑人。”Thomas：“你更可能当口粮。”', word: '它是从这扇 {word}（门）侧身挤进来的，奶龙试了试，卡在门口。奶龙：“退退退，这门欺负我。”', clue: '门框上写着“{word}”。' },
        { text: '猫蹲在屋顶盘点存货。奶龙举着牛肉面：“下来，管够！”猫不为所动。', word: '那只猫蹲在 {word}（屋顶）上，面前摆着罐头和卡片，像在开年终总结会。奶龙：“它比我这个吗喽还忙。”', clue: '屋檐下的小纸条写着“{word}”。' },
        { text: '真相：它把卡片当购物卡，因为广告写得太像刷卡，而它真的很饿。', word: '它把卡片叼给兑换机，因为广告写着“卡片换罐头”，而它真的很 {word}（饿）。奶龙：“猫都想刷卡，我还在要饭。”', clue: '猫窝里的纸条写着“{word}”。' }
      ],
      choices: [
        {
          prompt: '先查爪印，还是先问卡皮巴拉？',
          a: { label: '查爪印', result: '爪印带面粉，说明它先去仓库进货，再来柜台结账。' },
          b: { label: '问卡皮巴拉', result: '卡皮巴拉看了你三秒，然后继续发呆，等于什么都没说。奶龙：“它把淡定写在了脸上。”' }
        },
        {
          prompt: '查仓库罐头，还是查兑换机？',
          a: { label: '查仓库罐头', result: '罐头箱被翻过，肉罐头被推到门口排队等结账。' },
          b: { label: '查兑换机', result: '兑换机的广告纸被咬下一角，像被认真读过。' }
        },
        {
          prompt: '上屋顶，还是蹲后门？',
          a: { label: '上屋顶', result: '屋顶猫窝里堆着罐头盒和少量卡片，像年终盘点。' },
          b: { label: '蹲后门', result: '你蹲了一夜，等到它叼着卡片大摇大摆进来，还对你点头。奶龙：“它这是显眼包吧？”' }
        }
      ],
      ending: '反转揭底：猫叫“小面”，它把单词卡片当成购物卡，叼给兑换机换罐头，攒了一窝“兑换券”，还给自己办了张“会员卡”。老板当场改广告：卡片不能换罐头，猫可以蹭饭。卡皮巴拉全程目睹，最后只说了句“嗯”。奶龙蹲下来：“猫赢，你是全店最显眼包。”Thomas 补刀：“你输在不会用爪。”奶龙：“小丑竟是我自己，爱你老己，明天见。”'
    },
    {
      id: 'soup',
      title: '失踪的丝瓜汤',
      code: 'CASE 004',
      tagline: '完整剧情型 · 丝瓜汤文学',
      art: 'assets/case-soup.svg',
      words: [
        { en: 'soup', zh: '汤' },
        { en: 'bowl', zh: '碗' },
        { en: 'spoon', zh: '勺子' },
        { en: 'cook', zh: '烹饪' },
        { en: 'kitchen', zh: '厨房' },
        { en: 'hot', zh: '热的' },
        { en: 'drink', zh: '喝' },
        { en: 'taste', zh: '尝' }
      ],
      opening: '妈妈炖了一锅丝瓜汤，准备晚上喝，结果汤锅空了。妈妈：“家人们谁懂啊，我的汤没了。”没人承认，连锅都沉默了。奶龙自告奋勇：“办案之前，先让我验一下汤底。V我50，我帮你破案。”Thomas 拦住他：“先取证，再答题。这锅汤不会说谎。”',
      beats: [
        { text: '锅是空的，但锅沿还挂着一滴汤。奶龙：“这是关键证物，我先尝尝。”', word: '这锅 {word}（汤）被喝得干干净净，连葱花都没剩。奶龙：“我真的会谢，一滴都不给我留。”', clue: '锅沿的纸条写着“{word}”。' },
        { text: '灶台上有一只碗，碗里有一圈汤渍，像刚被用过。', word: '灶台上的 {word}（碗）还带着一圈汤渍，像刚被用过。奶龙：“尊嘟假嘟？碗都洗得不够干净。”', clue: '碗底写着“{word}”。' },
        { text: '奶龙抓起勺子就要试喝，被 Thomas 按住了。', word: '奶龙抓起 {word}（勺子）：“我先验验味！”Thomas：“你这是销毁证物，你个老六。”', clue: '勺子柄上写着“{word}”。' },
        { text: '厨房的门没关，锅里还温着水，像刚有人动过火。', word: 'Thomas 看着灶台：“有人在这里 {word}（烹饪）过，而且手法很急。”奶龙：“手法急得像赶着看电子榨菜。”', clue: '灶台边贴着“{word}”。' },
        { text: '冰箱里少了一瓶豆浆，位置也被挪过了。', word: '这间 {word}（厨房）的冰箱少了一瓶豆浆，像是被顺手拿走的。奶龙：“豆浆是无辜的，它被嫁祸了。”', clue: '冰箱贴写着“{word}”。' },
        { text: '汤碗还是温的，说明喝汤的人离开不超过十分钟。', word: '汤还是 {word}（热的），说明喝汤的人刚走不久。奶龙：“凶手就在现场附近，芭比Q了。”', clue: '碗边的纸条写着“{word}”。' },
        { text: '杯子放在茶几上，杯底有一层豆浆渣。', word: '有人把汤当豆浆 {word}（喝）了，还配了根吸管。奶龙：“这操作，猫看了都摇头。”', clue: '杯底写着“{word}”。' },
        { text: '奶龙终于尝到最后一滴，当场给出鉴定报告。', word: '奶龙小心翼翼地 {word}（尝）了一口，眼泪流了下来：“好喝，但这不是豆浆。栓Q，我的汤。”', clue: '奶龙的鉴定报告上写着“{word}”。' }
      ],
      choices: [
        {
          prompt: '查灶台，还是查冰箱？',
          a: { label: '查灶台', result: '灶台还温着，说明汤是刚被端走的。' },
          b: { label: '查冰箱', result: '冰箱里少了一瓶豆浆，位置被挪过。奶龙：“豆浆：我招了，我被喝掉了。”' }
        },
        {
          prompt: '查杯子，还是查吸管？',
          a: { label: '查杯子', result: '杯底有豆浆渣，但杯沿有汤渍。奶龙：“这杯子是双面间谍。”' },
          b: { label: '查吸管', result: '吸管只有一根，插在空汤碗里，像在摆拍。' }
        },
        {
          prompt: '叫醒爸爸，还是让奶龙复检？',
          a: { label: '叫醒爸爸', result: '爸爸睡得正香，嘴角还挂着一滴汤。' },
          b: { label: '让奶龙复检', result: '奶龙复检到一半，把最后一口汤也喝了，然后说“证物无了”。' }
        }
      ],
      ending: '反转揭底：爸爸半夜起来找水喝，把丝瓜汤当成豆浆一饮而尽，还嫌“今天的豆浆有点鲜”。奶龙当场哭出声：“那是我的汤！”爸爸：“泼天的富贵轮不到我，只有泼天的丝瓜汤。”Thomas 合上记录本：“线索不会说谎，但人会喝错。”奶龙：“爱你老己，明天见。”'
    }
  ];

  const RANK_LINES = {
    S: '推理等级 S：档案完好，条理清晰，堪称模范。',
    A: '推理等级 A：关键环节都抓住了，只差一点完美。',
    B: '推理等级 B：案件已破，但有几处线索需要回看。',
    C: '推理等级 C：档案找回了，下次把词根词缀记牢再出发。'
  };

  const TYPE_LABEL = {
    en2zh: '英译中',
    zh2en: '中译英',
    listen_spell: '听音拼写',
    spell_zh: '看中拼英',
    en2zh_choice: '选择 · 英译中',
    zh2en_choice: '选择 · 中译英',
    listen_choice: '选择 · 听音'
  };

  const LEVELS = [
    { id: 'easy', name: '启蒙级', grade: '小学低年级', forms: '四选一 · 听音选义', types: ['en2zh_choice', 'zh2en_choice', 'listen_choice'], timer: 0 },
    { id: 'medium', name: '进阶级', grade: '小学高年级', forms: '口头互译 · 听音选义', types: ['en2zh', 'zh2en', 'listen_choice'], timer: 0 },
    { id: 'hard', name: '挑战级', grade: '初中', forms: '口头互译 · 听音拼写', types: ['en2zh', 'zh2en', 'listen_spell'], timer: 0 },
    { id: 'expert', name: '大师级', grade: '高中', forms: '口头互译 · 看中拼英 · 听音拼写 · 限时', types: ['en2zh', 'zh2en', 'spell_zh', 'listen_spell'], timer: 30 }
  ];

  const store = { lists: [], memoryOnly: false };
  let editingListId = null;
  let game = null;
  let currentView = 'setup';
  let selectedCaseId = CASES[0].id;
  let selectedLevelId = 'hard';
  let playerName = '';

  function $(id) {
    return document.getElementById(id);
  }

  function makeId(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function setStorageWarning() {
    const el = $('storageStatus');
    if (el) el.hidden = false;
  }

  function protagonistName() {
    const n = playerName.trim();
    return n || 'Thomas';
  }

  function withProtagonist(text) {
    return String(text).replace(/Thomas/g, protagonistName());
  }

  function loadPlayerName() {
    try {
      const saved = window.localStorage.getItem(PLAYER_KEY);
      if (saved) playerName = saved;
    } catch (err) {
      // 存储不可用时忽略，名字仅在本次打开期间生效
    }
    const input = $('playerNameInput');
    if (input) input.value = playerName;
  }

  function cleanList(list) {
    return {
      id: list.id,
      name: list.name || '未命名词单',
      words: list.words
        .filter(function (w) {
          return w && typeof w.en === 'string' && w.en.trim() && typeof w.zh === 'string' && w.zh.trim();
        })
        .map(function (w) {
          return { id: w.id || makeId('w'), en: w.en.trim(), zh: w.zh.trim() };
        })
    };
  }

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      store.lists = Array.isArray(parsed) ? parsed.filter(function (l) {
        return l && typeof l.id === 'string' && typeof l.name === 'string' && Array.isArray(l.words);
      }).map(cleanList) : [];
    } catch (err) {
      store.memoryOnly = true;
      setStorageWarning();
    }
  }

  function saveStore() {
    if (store.memoryOnly) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store.lists));
    } catch (err) {
      store.memoryOnly = true;
      setStorageWarning();
    }
  }

  function renderLists() {
    const grid = $('listGrid');
    const empty = $('listEmpty');
    grid.innerHTML = '';
    if (!store.lists.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    store.lists.forEach(function (list) {
      const card = document.createElement('article');
      card.className = 'list-card';

      const head = document.createElement('div');
      head.className = 'list-card-head';
      const title = document.createElement('h3');
      title.textContent = list.name;
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = list.words.length + ' 词';
      head.append(title, count);

      const preview = document.createElement('p');
      preview.className = 'list-preview';
      preview.textContent = list.words.slice(0, 3).map(function (w) { return w.en; }).join(' · ') +
        (list.words.length > 3 ? ' …' : '');

      const actions = document.createElement('div');
      actions.className = 'list-actions';
      const defs = [
        ['start', '开始游戏', 'btn-primary'],
        ['edit', '编辑', 'btn-ghost'],
        ['copy', '复制', 'btn-ghost'],
        ['delete', '删除', 'btn-danger']
      ];
      defs.forEach(function (d) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ' + d[2];
        b.dataset.action = d[0];
        b.dataset.id = list.id;
        b.textContent = d[1];
        actions.appendChild(b);
      });

      card.append(head, preview, actions);
      grid.appendChild(card);
    });
  }

  function renderCasePicker() {
    const box = $('caseOptions');
    box.innerHTML = '';
    CASES.forEach(function (c) {
      const card = document.createElement('div');
      card.className = 'case-option' + (c.id === selectedCaseId ? ' selected' : '');
      card.dataset.case = c.id;
      const code = document.createElement('span');
      code.className = 'case-code';
      code.textContent = c.code;
      const title = document.createElement('strong');
      title.textContent = c.title;
      const tag = document.createElement('span');
      tag.className = 'case-tag';
      tag.textContent = c.tagline;
      const art = document.createElement('img');
      art.className = 'case-thumb';
      art.src = c.art;
      art.alt = '';
      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'btn btn-primary case-start';
      startBtn.dataset.startCase = c.id;
      startBtn.textContent = '用词库开始';
      card.append(code, title, tag, art, startBtn);
      box.appendChild(card);
    });
  }

  function renderLevelPicker() {
    const box = $('levelOptions');
    box.innerHTML = '';
    LEVELS.forEach(function (l) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-option' + (l.id === selectedLevelId ? ' selected' : '');
      card.dataset.level = l.id;
      const name = document.createElement('strong');
      name.textContent = l.name;
      const grade = document.createElement('span');
      grade.className = 'level-grade';
      grade.textContent = l.grade;
      const forms = document.createElement('span');
      forms.className = 'level-forms';
      forms.textContent = l.forms;
      card.append(name, grade, forms);
      box.appendChild(card);
    });
  }

  function onListAction(e) {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === 'start') startGame(id);
    else if (action === 'edit') openEditor(id);
    else if (action === 'copy') copyList(id);
    else if (action === 'delete') deleteList(id);
  }

  function addWordRow(en, zh) {
    const row = document.createElement('div');
    row.className = 'word-row';
    const enInput = document.createElement('input');
    enInput.type = 'text';
    enInput.placeholder = '英文单词';
    enInput.value = en || '';
    const zhInput = document.createElement('input');
    zhInput.type = 'text';
    zhInput.placeholder = '中文释义';
    zhInput.value = zh || '';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'row-del';
    del.title = '删除这一行';
    del.textContent = '×';
    del.addEventListener('click', function () {
      if ($('wordRows').children.length > 1) row.remove();
    });
    row.append(enInput, zhInput, del);
    $('wordRows').appendChild(row);
  }

  function setEditorError(msg, isInfo) {
    const box = $('editorError');
    box.hidden = !msg;
    box.textContent = msg || '';
    box.classList.toggle('info', !!isInfo);
  }

  function openEditor(id) {
    editingListId = id || null;
    const list = id ? store.lists.find(function (l) { return l.id === id; }) : null;
    $('editorTitle').textContent = list ? '编辑词单' : '新建词单';
    $('listNameInput').value = list ? list.name : '';
    $('wordRows').innerHTML = '';
    setEditorError('');
    if (list && list.words.length) {
      list.words.forEach(function (w) { addWordRow(w.en, w.zh); });
    } else {
      addWordRow('', '');
    }
    $('editorPanel').hidden = false;
    $('listNameInput').focus();
  }

  function closeEditor() {
    $('editorPanel').hidden = true;
    editingListId = null;
  }

  function saveList() {
    const name = $('listNameInput').value.trim() || '未命名词单';
    const rows = Array.from($('wordRows').querySelectorAll('.word-row'));
    const words = [];
    const seen = new Set();
    const duplicates = [];
    let missing = null;
    rows.forEach(function (row) {
      const inputs = row.querySelectorAll('input');
      const en = inputs[0].value.trim();
      const zh = inputs[1].value.trim();
      if (!en && !zh) return;
      if (!en || !zh) {
        if (!missing) missing = en ? '有单词缺少中文释义' : '有单词缺少英文单词';
        return;
      }
      const key = en.toLowerCase();
      if (seen.has(key)) {
        duplicates.push(en);
        return;
      }
      seen.add(key);
      words.push({ id: makeId('w'), en: en, zh: zh });
    });
    if (missing) {
      setEditorError(missing);
      return;
    }
    if (!words.length) {
      setEditorError('至少需要填写一个单词');
      return;
    }
    if (editingListId) {
      const list = store.lists.find(function (l) { return l.id === editingListId; });
      if (list) {
        list.name = name;
        list.words = words;
      }
    } else {
      store.lists.unshift({ id: makeId('list'), name: name, words: words });
    }
    saveStore();
    renderLists();
    if (duplicates.length) {
      setEditorError('已保存，并忽略重复词：' + duplicates.join('、'), true);
      return;
    }
    closeEditor();
  }

  function deleteList(id) {
    const list = store.lists.find(function (l) { return l.id === id; });
    if (!list) return;
    if (!window.confirm('删除词单“' + list.name + '”？')) return;
    store.lists = store.lists.filter(function (l) { return l.id !== id; });
    saveStore();
    renderLists();
  }

  function copyList(id) {
    const list = store.lists.find(function (l) { return l.id === id; });
    if (!list) return;
    store.lists.unshift({
      id: makeId('list'),
      name: list.name + ' 副本',
      words: list.words.map(function (w) { return { id: makeId('w'), en: w.en, zh: w.zh }; })
    });
    saveStore();
    renderLists();
  }

  function loadSample() {
    store.lists.unshift({
      id: makeId('list'),
      name: '示例词单',
      words: SAMPLE_WORDS.map(function (w) { return { id: makeId('w'), en: w.en, zh: w.zh }; })
    });
    saveStore();
    renderLists();
  }

  function showView(name) {
    currentView = name;
    $('setupView').hidden = name !== 'setup';
    $('gameView').hidden = name !== 'game';
    $('resultView').hidden = name !== 'result';
    if (name !== 'game' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function isTtsSupported() {
    return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  }

  function speak(word) {
    if (!isTtsSupported()) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US';
      u.rate = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); });
      if (enVoice) u.voice = enVoice;
      window.speechSynthesis.speak(u);
    } catch (err) {
      // 朗读失败时由老师直接领读，不影响游戏流程
    }
  }

  function assignTypes(n, ttsOk, level) {
    let pool = level.types.slice();
    if (!ttsOk) {
      pool = pool.filter(function (t) { return t !== 'listen_choice' && t !== 'listen_spell'; });
    }
    if (n < 2) {
      pool = pool.filter(function (t) { return t.indexOf('_choice') < 0 && t !== 'listen_choice'; });
    }
    if (!pool.length) pool = ['en2zh', 'zh2en'];
    const types = new Array(n);
    const base = shuffle(pool).slice(0, Math.min(3, n));
    base.forEach(function (t, i) { types[i] = t; });
    for (let i = base.length; i < n; i++) {
      types[i] = pool[Math.floor(Math.random() * pool.length)];
    }
    return types;
  }

  function beginGame(caseData, words, source, listName) {
    if (!words.length) return;
    const ordered = source === 'case' ? words.slice() : shuffle(words);
    const level = LEVELS.find(function (l) { return l.id === selectedLevelId; }) || LEVELS[0];
    const types = assignTypes(ordered.length, isTtsSupported(), level);
    game = {
      listId: null,
      listName: listName,
      case: caseData,
      wordsSource: source,
      level: level,
      total: ordered.length,
      questions: ordered.map(function (w, i) {
        return {
          word: { id: w.id || makeId('w'), en: w.en.trim(), zh: w.zh.trim() },
          type: types[i],
          attempts: 0,
          done: false
        };
      }),
      index: 0,
      correctCount: 0,
      score: 0,
      choicesTaken: 0,
      choiceIndex: -1,
      reviewWords: [],
      recovered: [],
      phase: 'story',
      timerId: null,
      timerRemaining: 0
    };
    $('gameListName').textContent = listName;
    $('gameCaseName').textContent = caseData.title;
    $('gameLevelName').textContent = level.name;
    $('gamePlayerName').textContent = '主角 · ' + protagonistName();
    $('storyScene').src = caseData.art;
    showView('game');
    showStory(0);
  }

  function startGame(listId) {
    const list = store.lists.find(function (l) { return l.id === listId; });
    if (!list) return;
    const words = list.words.filter(function (w) {
      return w.en && w.en.trim() && w.zh && w.zh.trim();
    });
    if (!words.length) return;
    const caseData = CASES.find(function (c) { return c.id === selectedCaseId; }) || CASES[0];
    beginGame(caseData, words, 'list', list.name);
  }

  function startCaseGame(caseId) {
    const caseData = CASES.find(function (c) { return c.id === caseId; });
    if (!caseData) return;
    beginGame(caseData, caseData.words, 'case', '案件词库');
  }

  function renderStats() {
    const done = game.questions.filter(function (q) { return q.done; }).length;
    $('progressText').textContent = done + '/' + game.total;
    $('progressBar').style.width = (done / game.total * 100) + '%';
    $('scoreText').textContent = String(game.score);
    $('clueText').textContent = String(game.correctCount);
  }

  function renderClueChips() {
    const box = $('clueChips');
    box.innerHTML = '';
    game.questions.filter(function (q) { return q.done; }).forEach(function (q) {
      const chip = document.createElement('span');
      chip.className = 'clue-chip';
      chip.textContent = q.word.en + ' · ' + q.word.zh;
      box.appendChild(chip);
    });
  }

  function showStory(beat) {
    game.phase = 'story';
    clearTimer();
    $('questionArea').hidden = true;
    $('wrongFeedback').hidden = true;
    $('storyArea').hidden = false;
    $('choiceArea').hidden = true;
    $('continueBtn').hidden = false;
    $('storyStep').textContent = beat === 0 ? '案件交接' : '线索 ' + beat;
    const c = game.case;
    if (beat === 0) {
      $('storyText').textContent = withProtagonist(c.opening);
    } else {
      const b = c.beats[Math.min(beat - 1, c.beats.length - 1)];
      const w = game.recovered[beat - 1];
      let line = b.text;
      if (w) {
        if (game.wordsSource === 'case' && b.word) {
          line = b.word.replace(/\{word\}/g, w.en);
        } else {
          line += ' ' + b.clue.replace(/\{word\}/g, w.en) + '（' + w.zh + '）';
        }
      }
      $('storyText').textContent = withProtagonist(line);
    }
    renderClueChips();
    renderStats();
  }

  function showChoice(choiceIndex) {
    game.phase = 'choice';
    clearTimer();
    game.choiceIndex = choiceIndex;
    $('questionArea').hidden = true;
    $('wrongFeedback').hidden = true;
    $('storyArea').hidden = false;
    $('continueBtn').hidden = true;
    const c = game.case.choices[choiceIndex];
    $('choicePrompt').textContent = c.prompt;
    $('choiceABtn').textContent = 'A · ' + c.a.label;
    $('choiceBBtn').textContent = 'B · ' + c.b.label;
    $('choiceArea').hidden = false;
    $('storyStep').textContent = '调查选择';
    $('storyText').textContent = '';
    renderClueChips();
    renderStats();
  }

  function choose(which) {
    if (game.phase !== 'choice' || game.choiceIndex < 0) return;
    const c = game.case.choices[game.choiceIndex];
    game.choicesTaken++;
    game.score += 2;
    game.phase = 'story';
    $('choiceArea').hidden = true;
    $('continueBtn').hidden = false;
    $('storyText').textContent = c[which].result;
    $('storyStep').textContent = '线索 ' + game.correctCount;
    renderClueChips();
    renderStats();
  }

  function renderQuestion() {
    const q = game.questions[game.index];
    game.phase = 'question';
    $('storyArea').hidden = true;
    $('wrongFeedback').hidden = true;
    $('questionArea').hidden = false;
    $('typeBadge').textContent = TYPE_LABEL[q.type];
    $('attemptsText').textContent = q.attempts === 0 ? '首次作答' : '第 ' + (q.attempts + 1) + ' 次作答';

    const word = $('wordDisplay');
    const speakBtn = $('speakBtn');
    const spellArea = $('spellArea');
    const spellInput = $('spellInput');
    const choiceBox = $('choiceOptions');
    $('letterFeedback').hidden = true;
    spellArea.hidden = true;
    choiceBox.hidden = true;
    word.hidden = true;
    speakBtn.hidden = true;
    let prompt = '';

    if (q.type === 'en2zh' || q.type === 'en2zh_choice') {
      prompt = q.type === 'en2zh_choice' ? '选出正确的中文意思' : '说出这个线索词的中文意思';
      word.textContent = q.word.en;
      word.hidden = false;
    } else if (q.type === 'zh2en' || q.type === 'zh2en_choice') {
      prompt = q.type === 'zh2en_choice' ? '选出对应的英文单词' : '说出线索词对应的英文单词';
      word.textContent = q.word.zh;
      word.hidden = false;
    } else if (q.type === 'listen_choice') {
      prompt = '听音，选出正确的中文意思';
      word.textContent = q.word.en;
      word.hidden = false;
      speakBtn.hidden = false;
      speak(q.word.en);
    } else if (q.type === 'listen_spell') {
      prompt = '听音，拼出这个线索词';
      speakBtn.hidden = false;
      spellArea.hidden = false;
      spellInput.value = '';
      spellInput.disabled = false;
      $('submitSpellBtn').disabled = false;
      spellInput.focus();
      speak(q.word.en);
    } else if (q.type === 'spell_zh') {
      prompt = '看中文，拼出英文单词';
      word.textContent = q.word.zh;
      word.hidden = false;
      spellArea.hidden = false;
      spellInput.value = '';
      spellInput.disabled = false;
      $('submitSpellBtn').disabled = false;
      spellInput.focus();
    }
    $('promptText').textContent = prompt;

    if (isChoiceType(q.type)) {
      renderChoiceOptions(q, choiceBox);
      choiceBox.hidden = false;
    }

    clearTimer();
    if (game.level.timer > 0) startTimer();
    renderStats();
  }

  function isChoiceType(type) {
    return type === 'en2zh_choice' || type === 'zh2en_choice' || type === 'listen_choice';
  }

  function renderChoiceOptions(q, box) {
    box.innerHTML = '';
    const words = game.questions.map(function (x) { return x.word; });
    let options;
    if (q.type === 'zh2en_choice') {
      options = shuffle(words.filter(function (w) {
        return w.en.toLowerCase() !== q.word.en.toLowerCase();
      }).map(function (w) { return w.en; })).slice(0, 3);
      options.push(q.word.en);
    } else {
      options = shuffle(words.filter(function (w) {
        return w.zh !== q.word.zh;
      }).map(function (w) { return w.zh; })).slice(0, 3);
      options.push(q.word.zh);
    }
    shuffle(options).forEach(function (value) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn choice-answer';
      b.dataset.value = value;
      b.textContent = value;
      b.addEventListener('click', function () { chooseOption(value); });
      box.appendChild(b);
    });
  }

  function chooseOption(value) {
    const q = game.questions[game.index];
    if (!q || q.done) return;
    if (q.type === 'zh2en_choice') {
      if (value.toLowerCase() === q.word.en.toLowerCase()) markCorrect();
      else markWrong();
    } else {
      if (value === q.word.zh) markCorrect();
      else markWrong();
    }
  }

  function clearTimer() {
    if (game && game.timerId) {
      clearInterval(game.timerId);
      game.timerId = null;
    }
    const stat = $('timerStat');
    if (stat) stat.hidden = true;
  }

  function startTimer() {
    game.timerRemaining = game.level.timer;
    $('timerStat').hidden = false;
    $('timerText').textContent = String(game.timerRemaining);
    game.timerId = setInterval(function () {
      game.timerRemaining--;
      $('timerText').textContent = String(Math.max(0, game.timerRemaining));
      if (game.timerRemaining <= 0) {
        clearTimer();
        if (game.phase === 'question') markWrong();
      }
    }, 1000);
  }

  function afterCorrect() {
    const k = game.correctCount;
    if ((k === 2 || k === 4 || k === 6) && k < game.total) {
      showChoice((k - 2) / 2);
      return;
    }
    showStory(k);
  }

  function markCorrect() {
    const q = game.questions[game.index];
    if (!q || q.done) return;
    clearTimer();
    const points = q.attempts === 0 ? 3 : q.attempts === 1 ? 2 : 1;
    q.done = true;
    game.correctCount++;
    game.score += points;
    game.recovered.push({ en: q.word.en, zh: q.word.zh });
    renderStats();
    afterCorrect();
  }

  function addReview(en) {
    if (!game.reviewWords.includes(en)) game.reviewWords.push(en);
  }

  function buildLetterFeedback(box, typed, correct) {
    box.innerHTML = '';
    const len = Math.max(typed.length, correct.length);
    for (let i = 0; i < len; i++) {
      const t = typed[i] || '';
      const c = correct[i] || '';
      const cell = document.createElement('span');
      cell.className = 'lf';
      const top = document.createElement('span');
      top.className = 'top';
      top.textContent = t;
      const bottom = document.createElement('span');
      bottom.className = 'bottom';
      bottom.textContent = c;
      cell.append(top, bottom);
      if (t && c && t.toLowerCase() === c.toLowerCase()) cell.classList.add('ok');
      else if (t) cell.classList.add('bad');
      box.appendChild(cell);
    }
  }

  function showWrong(q, typed) {
    game.phase = 'wrong';
    clearTimer();
    $('questionArea').hidden = true;
    $('storyArea').hidden = true;
    $('wrongFeedback').hidden = false;
    $('wrongInfo').textContent = '正确答案：' + q.word.en + '（' + q.word.zh + '）';
    const fb = $('letterFeedbackWrong');
    if ((q.type === 'listen_spell' || q.type === 'spell_zh') && typeof typed === 'string') {
      buildLetterFeedback(fb, typed, q.word.en);
      fb.hidden = false;
    } else {
      fb.hidden = true;
    }
    renderStats();
  }

  function markWrong() {
    const q = game.questions[game.index];
    if (!q || q.done) return;
    clearTimer();
    q.attempts++;
    addReview(q.word.en);
    showWrong(q, null);
  }

  function submitSpell() {
    const q = game.questions[game.index];
    if (!q || q.done || (q.type !== 'listen_spell' && q.type !== 'spell_zh')) return;
    const typed = $('spellInput').value.trim();
    if (!typed) return;
    if (typed.toLowerCase() === q.word.en.toLowerCase()) {
      markCorrect();
    } else {
      q.attempts++;
      addReview(q.word.en);
      showWrong(q, typed);
    }
  }

  function retryQuestion() {
    renderQuestion();
  }

  function continueStory() {
    if (game.phase !== 'story') return;
    const allDone = game.questions.every(function (q) { return q.done; });
    if (allDone) {
      showResult();
      return;
    }
    const next = game.questions.findIndex(function (q) { return !q.done; });
    if (next < 0) {
      showResult();
      return;
    }
    game.index = next;
    renderQuestion();
  }

  function showResult() {
    if (!game) return;
    game.phase = 'result';
    clearTimer();
    const n = game.total;
    const done = game.questions.filter(function (q) { return q.done; }).length;
    const possibleChoices = Math.min(3, Math.max(0, Math.floor((n - 1) / 2)));
    const maxScore = n * 3 + possibleChoices * 2;
    const pct = maxScore > 0 ? game.score / maxScore : 0;
    const rank = pct >= 0.9 ? 'S' : pct >= 0.75 ? 'A' : pct >= 0.6 ? 'B' : 'C';

    $('rankBadge').textContent = rank;
    $('resultEnding').textContent = withProtagonist(game.case.ending) + ' ' + RANK_LINES[rank];
    $('resultScore').textContent = game.score + ' / ' + maxScore;
    $('resultFound').textContent = done + ' / ' + n;
    const firstOk = game.questions.filter(function (q) { return q.done && q.attempts === 0; }).length;
    $('resultAccuracy').textContent = Math.round((done ? firstOk / done : 0) * 100) + '%';
    $('resultChoices').textContent = game.choicesTaken + ' / ' + possibleChoices;

    const box = $('reviewWords');
    box.innerHTML = '';
    if (!game.reviewWords.length) {
      const empty = document.createElement('span');
      empty.className = 'review-empty';
      empty.textContent = done < n ? '已完成题目均一次答对' : '本局全部一次答对，无需复习';
      box.appendChild(empty);
    } else {
      game.reviewWords.forEach(function (en) {
        const q = game.questions.find(function (q) { return q.word.en === en; });
        if (!q) return;
        const chip = document.createElement('span');
        chip.className = 'review-word';
        const b = document.createElement('b');
        b.textContent = q.word.en;
        chip.append(b, document.createTextNode(q.word.zh));
        box.appendChild(chip);
      });
    }
    showView('result');
  }

  function endGame() {
    showResult();
  }

  function onKeydown(e) {
    if (currentView !== 'game' || !game) return;
    const tag = e.target && e.target.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA';
    if (e.key === 'ArrowRight') {
      if (typing) return;
      e.preventDefault();
      if (game.phase === 'question') markCorrect();
      else if (game.phase === 'story') continueStory();
      else if (game.phase === 'wrong') retryQuestion();
    } else if (e.key === 'ArrowLeft') {
      if (typing) return;
      e.preventDefault();
      if (game.phase === 'question') markWrong();
    } else if (game.phase === 'choice') {
      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') {
        e.preventDefault();
        choose('a');
      } else if (key === '2' || key === 'b') {
        e.preventDefault();
        choose('b');
      }
    }
  }

  function init() {
    loadStore();
    loadPlayerName();
    renderLists();
    renderCasePicker();
    renderLevelPicker();

    $('newListBtn').addEventListener('click', function () { openEditor(null); });
    $('cancelEditBtn').addEventListener('click', closeEditor);
    $('addWordBtn').addEventListener('click', function () { addWordRow('', ''); });
    $('saveListBtn').addEventListener('click', saveList);
    $('sampleListBtn').addEventListener('click', loadSample);
    $('listGrid').addEventListener('click', onListAction);
    $('caseOptions').addEventListener('click', function (e) {
      const startBtn = e.target.closest('[data-start-case]');
      if (startBtn) {
        startCaseGame(startBtn.dataset.startCase);
        return;
      }
      const card = e.target.closest('.case-option');
      if (!card) return;
      selectedCaseId = card.dataset.case;
      renderCasePicker();
    });
    $('levelOptions').addEventListener('click', function (e) {
      const card = e.target.closest('.level-option');
      if (!card) return;
      selectedLevelId = card.dataset.level;
      renderLevelPicker();
    });
    $('playerNameInput').addEventListener('input', function () {
      playerName = this.value;
      try {
        window.localStorage.setItem(PLAYER_KEY, playerName);
      } catch (err) {
        // 存储不可用时忽略
      }
    });

    $('correctBtn').addEventListener('click', markCorrect);
    $('wrongBtn').addEventListener('click', markWrong);
    $('retryBtn').addEventListener('click', retryQuestion);
    $('continueBtn').addEventListener('click', continueStory);
    $('choiceABtn').addEventListener('click', function () { choose('a'); });
    $('choiceBBtn').addEventListener('click', function () { choose('b'); });
    $('speakBtn').addEventListener('click', function () {
      if (game && game.questions[game.index]) speak(game.questions[game.index].word.en);
    });
    $('submitSpellBtn').addEventListener('click', submitSpell);
    $('spellInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitSpell();
      }
    });
    $('endGameBtn').addEventListener('click', endGame);
    $('againBtn').addEventListener('click', function () {
      if (!game) return;
      if (game.wordsSource === 'case') startCaseGame(game.case.id);
      else startGame(game.listId);
    });
    $('backToListsBtn').addEventListener('click', function () {
      showView('setup');
      renderLists();
    });

    document.addEventListener('keydown', onKeydown);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
