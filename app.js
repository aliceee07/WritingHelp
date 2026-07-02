const seedCharacters = [
  { id: "lin", name: "林砚", short: "林", color: "#6e89ae", role: "主角 · 港口测绘员", goal: "查清父亲失踪与来信之间的真相", conflict: "她习惯用事实保护自己，却必须接受有些告别无法被证明。", arc: "从等待父亲给出答案，到允许自己做出没有答案的选择。" },
  { id: "su", name: "苏荻", short: "苏", color: "#b98269", role: "共同主角 · 无线电修理师", goal: "阻止雾港重演三年前的海难", conflict: "她掌握关键秘密，却害怕坦白会失去林砚。", arc: "从以隐瞒保护关系，到用诚实承担关系的代价。" },
  { id: "zhou", name: "周船长", short: "周", color: "#8174a8", role: "守门人 · 老船长", goal: "让所有人远离那片异常海域", conflict: "保护港口的选择，也让他成为谎言的维护者。", arc: "从封锁真相，到承认恐惧并交出航道。" },
  { id: "qiao", name: "乔伊", short: "乔", color: "#5f9687", role: "盟友 · 邮局管理员", goal: "找出幽灵信件进入邮政系统的路径", conflict: "她相信制度，却不断发现制度保存着错误的记忆。", arc: "从记录事实，到主动帮助人物改写事实的解释。" },
  { id: "mother", name: "母亲", short: "母", color: "#a47783", role: "情感锚点 · 林砚母亲", goal: "让女儿停止追逐一个可能不存在的答案", conflict: "她的沉默既是保护，也是对丈夫秘密的共谋。", arc: "从回避旧事，到允许女儿以自己的方式告别。" }
];

const actPresets = [
  {
    title: "建置",
    subtitle: "日常世界与裂缝",
    description: "建立雾港、人物欲望，以及那封不该出现的来信。",
    color: "#829c37"
  },
  {
    title: "对抗上",
    subtitle: "进入未知水域",
    description: "主角主动越过门槛，旧规则开始失效。",
    color: "#4c86a8"
  },
  {
    title: "对抗下",
    subtitle: "代价与真相",
    description: "关系破裂，真相逼近，所有选择都开始收取代价。",
    color: "#aa7653"
  },
  {
    title: "终局",
    subtitle: "选择与回响",
    description: "人物以新的自我完成最后选择，故事余波落定。",
    color: "#795e99"
  }
];

const actColors = ["#829c37", "#4c86a8", "#aa7653", "#795e99", "#6d8c87", "#a16b82", "#7b7fba", "#a48c51"];
const MAX_ACT_COUNT = 8;

const theoryOptions = [
  "未标记",
  "开场画面",
  "主题呈现",
  "铺垫",
  "催化剂",
  "争执",
  "进入第二幕",
  "B故事",
  "游戏时间",
  "中点",
  "坏人逼近",
  "一无所有",
  "灵魂黑夜",
  "进入第三幕",
  "终场",
  "终场画面"
];

const seedBlocks = [
  {
    id: "b1",
    act: 0,
    title: "潮汐中的葬礼",
    summary: "林砚在父亲的海葬上，收到一封署名为父亲的信。",
    characters: ["lin", "mother", "zhou"],
    emotion: -2,
    theory: "开场画面",
    notes: "以雾、盐和沉默建立全片触感。信必须在仪式结束后出现。"
  },
  {
    id: "b2",
    act: 0,
    title: "不存在的寄信人",
    summary: "邮局记录显示，这封信在父亲失踪三年后才被寄出。",
    characters: ["lin", "qiao"],
    emotion: 1,
    theory: "主题呈现",
    notes: "主题问题：我们相信的是事实，还是自己需要的告别？"
  },
  {
    id: "b3",
    act: 0,
    title: "封港令",
    summary: "暴风雨即将到来，全港船只被禁止离岸。",
    characters: ["lin", "zhou"],
    emotion: -1,
    theory: "铺垫",
    notes: "给出行动时限，也把周船长放到守门人的位置。"
  },
  {
    id: "b4",
    act: 1,
    title: "偷走引航船",
    summary: "林砚说服苏荻，趁夜借走老旧的引航船。",
    characters: ["lin", "su"],
    emotion: 3,
    theory: "进入第二幕",
    notes: "从被动调查转为主动出海，必须有轻盈的冒险感。"
  },
  {
    id: "b5",
    act: 1,
    title: "雾里的灯塔",
    summary: "海图上不存在的灯塔，在雾中重复闪烁父亲的求救信号。",
    characters: ["lin", "su"],
    emotion: 2,
    theory: "游戏时间",
    notes: "视觉奇观段落。让两人的关系第一次真正放松。"
  },
  {
    id: "b6",
    act: 1,
    title: "第二封信",
    summary: "船舱里出现第二封信，准确预言了苏荻即将说的话。",
    characters: ["lin", "su"],
    emotion: -1,
    theory: "B故事",
    notes: "让超自然规则与人物关系同时升级。"
  },
  {
    id: "b7",
    act: 2,
    title: "沉船坐标",
    summary: "两人找到父亲船只的残骸，却发现事故发生在官方记录之前。",
    characters: ["lin", "su", "zhou"],
    emotion: -3,
    theory: "中点",
    notes: "伪胜利转为更大的谜团。周船长的谎言第一次被证实。"
  },
  {
    id: "b8",
    act: 2,
    title: "苏荻的隐瞒",
    summary: "苏荻承认自己早就收到过同样的信，只是没有告诉林砚。",
    characters: ["lin", "su"],
    emotion: -4,
    theory: "坏人逼近",
    notes: "冲突来自信任，不要只写成信息揭露。"
  },
  {
    id: "b9",
    act: 2,
    title: "雾港熄灯",
    summary: "全港灯光同时熄灭，归航的路从海面消失。",
    characters: ["lin", "su", "qiao", "mother"],
    emotion: -5,
    theory: "一无所有",
    notes: "全片最低点。让宏观危机压回人物的私人选择。"
  },
  {
    id: "b10",
    act: 3,
    title: "烧掉最后一封信",
    summary: "林砚终于明白，父亲留下的不是指令，而是让她自行选择的许可。",
    characters: ["lin", "su"],
    emotion: 1,
    theory: "进入第三幕",
    notes: "主动放弃答案，才获得行动自由。"
  },
  {
    id: "b11",
    act: 3,
    title: "逆潮归港",
    summary: "两人用灯塔旧频率重新点亮航道，引导所有船只穿过风暴。",
    characters: ["lin", "su", "zhou", "qiao"],
    emotion: 5,
    theory: "终场",
    notes: "能力、关系与主题三线合一。"
  },
  {
    id: "b12",
    act: 3,
    title: "没有署名的明信片",
    summary: "数月后，林砚寄出一张没有署名的明信片，然后走向新的航船。",
    characters: ["lin"],
    emotion: 3,
    theory: "终场画面",
    notes: "呼应开场的信，但这次她是寄信的人。"
  }
];

const seedNotes = [
  {
    id: "n1",
    title: "雾的规则",
    category: "世界观",
    content: "雾不会制造幻觉，它只会让被压抑的记忆以可见形式重新出现。越接近真相，导航设备越可靠，人类的记忆反而越不可靠。",
    pinned: true,
    updatedAt: "2026-06-09T12:00:00.000Z"
  },
  {
    id: "n2",
    title: "中点需要一个不可逆证据",
    category: "待解决",
    content: "沉船坐标不能只是又一条线索。考虑让林砚在残骸里找到自己童年时才拥有的物件，证明父亲曾在错误的时间返回过。",
    pinned: true,
    updatedAt: "2026-06-08T16:30:00.000Z"
  },
  {
    id: "n3",
    title: "林砚与苏荻的关系节奏",
    category: "人物",
    content: "第一幕保持礼貌距离；第二幕上半建立共同冒险的默契；第二幕下半让隐瞒击穿信任；终局不是和好，而是共同承担后果。",
    pinned: false,
    updatedAt: "2026-06-07T09:15:00.000Z"
  }
];

const legacyJadeCharacters = [
  {
    id: "player",
    name: "少侠",
    short: "侠",
    color: "#6d87a8",
    role: "玩家 · 受托寻玉之人",
    goal: "找回玉佩，并决定是否追查白家旧事的真相",
    conflict: "完成委托只需要拿到玉佩，救下白行舟却需要理解一个早已无人相信的选择。",
    arc: "从旁观一则旧闻，到为被误读百年的善意作证。"
  },
  {
    id: "shen",
    name: "沈青萝",
    short: "沈",
    color: "#a97886",
    role: "故人 · 玉佩原持有者",
    goal: "不让门内灾祸伤及无辜",
    conflict: "她不知道门内究竟是什么，也没有复国使命，只记得父亲说过绝不能让玉佩开门。",
    arc: "她的选择始终简单，复杂的是后来所有人的解释。"
  },
  {
    id: "younger",
    name: "白行舟",
    short: "舟",
    color: "#7b6fa7",
    role: "阻拦者 · 白家次子 · 守门人 · Boss宿主",
    goal: "阻止兄长开门，并弄明白沈青萝临死前为何回头",
    conflict: "他知道门后危险，却误以为毁掉玉佩就能绝患；他也把沈青萝回头的一眼误读成留恋，最终被门内意志侵蚀。",
    arc: "从用阻拦和执念守门，到在HE中放下误解、主动归还玉佩；BE中则带着误解死去。"
  },
  {
    id: "elder",
    name: "白行简",
    short: "简",
    color: "#9b7658",
    role: "委托人 · 白家长子 · 旧事推手",
    goal: "取回玉佩，借门内力量重振白家",
    conflict: "他以祭祖和家业为名委托玩家，实际从一开始就想开门；民间故事却把他写成被夺妻的受害者。",
    arc: "通过密账与断信，从体面的委托人还原为百年前悲剧与当下危机的同一个推动者。"
  },
  {
    id: "relative",
    name: "沈照",
    short: "照",
    color: "#ae815b",
    role: "线索提供者 · 沈家守物人后裔",
    goal: "把玉佩送回封印槽，不让白家兄弟任何一人占有",
    conflict: "她被当作盗玉人，也只掌握半份家训，不知道沈青萝最后为何进门。",
    arc: "从被围堵的闯入者，成为玩家理解沈青萝的关键证人。"
  },
  {
    id: "ember",
    name: "门中余烬",
    short: "烬",
    color: "#a45045",
    role: "反派 · 由旧战怨念凝成的门内意志",
    goal: "借白行舟的误解把玉佩变成开门之钥",
    conflict: "它不能凭力量开门，只能让守门人相信沈青萝曾想开门，再以这份执念改写封印。",
    arc: "它不断把朴素善意解释成爱情、复国与后悔，直到真相使这些解释失效。"
  },
  {
    id: "storyteller",
    name: "说书人",
    short: "书",
    color: "#8d7861",
    role: "叙事镜面 · 民间版本的讲述者",
    goal: "讲一个听客愿意付钱的圆满故事",
    conflict: "他并非说谎者，只是在重复一百年来最容易流传的解释。",
    arc: "结尾仍在讲同一出戏，衬托真相无人知晓。"
  }
];

const legacyJadeActs = [
  {
    title: "旧戏",
    subtitle: "传说与委托",
    description: "先让兄弟争情的民间版本成立，再用玉佩失窃把玩家送入旧宅。",
    color: "#8d923e",
    capacity: 4
  },
  {
    title: "疑痕",
    subtitle: "三重矛盾",
    description: "依次质疑玉佩归属、兄弟态度和各方用玉目的，让探查成为玩家主动选择。",
    color: "#4f839e",
    capacity: 5
  },
  {
    title: "问心",
    subtitle: "误解成为钥匙",
    description: "玩家决定追查还是交差，并在封印门前回答沈青萝回头那一眼的含义。",
    color: "#a16f52",
    capacity: 5
  },
  {
    title: "余烬",
    subtitle: "战斗与回响",
    description: "让调查结果改变Boss战的解决方式，并以HE或BE回应被误解的善意。",
    color: "#735d91",
    capacity: 4
  }
];

const legacyJadeBlocks = [
  {
    id: "jade-opening",
    title: "茶棚演旧戏",
    summary: "说书人将白家旧事讲成兄弟争妻、烈女殉情的圆满悲剧，玩家却注意到故事从未说明玉佩为何重要。",
    characters: ["player", "storyteller", "shen", "younger", "elder"],
    emotion: 1,
    theory: "开场画面",
    notes: "以轻巧市井口吻开场，不用旁白宣布真相。钩子是说书人口中的空白：人人记得情债，没人说得清玉佩从何而来。"
  },
  {
    id: "jade-commission",
    title: "白堂接玉令",
    summary: "白行简委托玩家从废宅取回祖传玉佩，弟弟白行舟当众阻拦，却同样坚持玉佩不能落到外人手里。",
    characters: ["player", "elder", "younger"],
    emotion: 0,
    theory: "主题呈现",
    notes: "主题句由白行舟说出：人总爱替死人补一个像样的理由。兄长说取玉为祭祖，弟弟说拦玉为守门，双方都没有说全。两人都因封印余力活过百年。"
  },
  {
    id: "jade-three-parties",
    title: "同求一玉",
    summary: "白行简要求玩家带玉回正堂，白行舟暗示拿到后应立刻交给自己，沈家后人沈照也在同夜潜入旧宅。",
    characters: ["player", "elder", "younger", "relative"],
    emotion: -1,
    theory: "铺垫",
    notes: "提前建立三人目标，避免人物后续突然出现。共同目标是先找到玉佩，冲突在找到以后怎么处置。"
  },
  {
    id: "jade-empty-case",
    title: "空匣与新脚印",
    summary: "玩家进入旧宅，击退两名失控守卫，在祠堂发现玉匣已空，湿泥脚印一路通向东厢房。",
    characters: ["player", "relative"],
    emotion: -2,
    theory: "催化剂",
    notes: "明确即时目标：追上先一步取玉的人。守卫受封印波动影响，第一次提示玉佩不是普通家产。"
  },
  {
    id: "jade-owner-clue",
    title: "玉本不姓白",
    summary: "断碑与嫁妆簿表明玉佩来自沈家，沈青萝嫁入白家是为托付钥匙，并非把它赠给白行简。",
    characters: ["player", "shen", "elder"],
    emotion: 0,
    theory: "争执",
    notes: "第一重矛盾：归属权。断碑写“玉随其身，非白氏产”，嫁妆簿又有被刮去的沈家印记。玩家可以忽略，也可以记录为证据一。"
  },
  {
    id: "jade-brothers-clue",
    title: "两封相反的信",
    summary: "白行简的密信谈论门后大业，白行舟的未寄信却只反复追问沈青萝是否愿意留下，兄弟所求从来不同。",
    characters: ["player", "elder", "younger", "shen"],
    emotion: -1,
    theory: "进入第二幕",
    notes: "第二重矛盾：兄弟态度。民间版本把他们都写成争情，实际兄长想要力量，弟弟想要一个私人答案。"
  },
  {
    id: "jade-relative",
    title: "沈照不是盗玉贼",
    summary: "玩家在东厢房追上沈照。她出示半枚守物人铜印，说明沈家后人每代都要确认玉佩仍压在门前。",
    characters: ["player", "relative", "younger"],
    emotion: 1,
    theory: "B故事",
    notes: "沈照不是来抢遗产，而是被白行简提前移动玉佩惊动。白行舟赶到后仍想夺玉并将其毁掉，迫使玩家判断谁只是在说得更像真话。"
  },
  {
    id: "jade-purpose-clue",
    title: "三方各要一扇门",
    summary: "沈照要把玉佩归槽，白行舟想毁玉绝患，白行简则要求完整带回并开启地宫，三种处置都指向同一扇石门。",
    characters: ["player", "relative", "younger", "elder"],
    emotion: -2,
    theory: "游戏时间",
    notes: "第三重矛盾：玉佩用途。毁玉会直接松动封印，交给兄长会被用于开门，只有先查清旧事才能知道正确用法。"
  },
  {
    id: "jade-midpoint-choice",
    title: "要玉，还是要答案",
    summary: "沈照已拿到玉佩，地下却传来石门低鸣。玩家必须决定先追查三处矛盾，还是夺玉后直接完成委托。",
    characters: ["player", "relative", "younger", "elder", "ember"],
    emotion: -2,
    theory: "中点",
    notes: "显性分支点。HE路线需要玩家主动探查；BE路线不是选错一句话，而是此前始终把线索当作可跳过的背景。"
  },
  {
    id: "jade-he-ledger",
    title: "密账中的开门人",
    summary: "玩家折返白行简的旧库，找到他百年前亲笔写下的密账，证实是他逼沈青萝用玉开门，并亲手把失败改写成争情丑闻。",
    characters: ["player", "elder", "shen"],
    emotion: -3,
    theory: "坏人逼近",
    notes: "证据二升级为因果：眼前的委托人正是百年前的推动者。兄长不是单纯情敌，而是最先将她的善意解释成复国使命的人。"
  },
  {
    id: "jade-he-letter",
    title: "她只知道不能动",
    summary: "枯井夹层中的残信写明，沈青萝不知道门内是什么，只记得父亲说过一旦启封便会害死许多人。",
    characters: ["player", "shen", "relative"],
    emotion: -4,
    theory: "一无所有",
    notes: "真相去宏大化。她没有等待被理解，也没有用死亡完成使命；她只在危险出现时做了最直接的判断。"
  },
  {
    id: "jade-he-question",
    title: "回头那一眼",
    summary: "石门开裂，白行舟从阴影中走出。他不问沈青萝是否后悔，只问玩家：她进门前回头，是不是在等我跟上去？",
    characters: ["player", "younger", "ember", "shen"],
    emotion: -5,
    theory: "灵魂黑夜",
    notes: "这个问题是门中余烬的开锁机制。只要白行舟继续相信那一眼属于爱情或复国，怪物就能借他的执念扩大裂缝。"
  },
  {
    id: "jade-he-answer",
    title: "不是等你",
    summary: "玩家用嫁妆簿、两封信和沈家残信还原真相：沈青萝回头不是挽留，而是在告诉白行舟不要再跟来。",
    characters: ["player", "younger", "shen", "ember"],
    emotion: 1,
    theory: "进入第三幕",
    notes: "答案必须来自前三重矛盾，而不是主角灵光一现。白行舟第一次承认，自己守的不是她的使命，只是自己的误解。"
  },
  {
    id: "jade-he-boss",
    title: "以记忆破执",
    summary: "门中余烬强行接管白行舟。每个血量阶段都会篡改一段回忆，玩家用已查明的事实逐次拆掉它的解释。",
    characters: ["player", "younger", "ember", "shen"],
    emotion: 2,
    theory: "终场",
    notes: "70%：她问“你为何而来”，正确回应是她在确认谁会被牵连。40%：她回头，不是不舍。10%：她说“不用等我”，不是诀别情话，而是让他离开。答对削弱余烬，答错则转入BE战斗逻辑。"
  },
  {
    id: "jade-he-ending",
    title: "玉门余烬",
    summary: "白行舟放下执念，与玩家共同将玉佩归槽。白行简的开门计划落空，门彻底闭合，玩家看见沈青萝最后的记忆：她只说了一句，别让它出来。",
    characters: ["player", "elder", "younger", "shen", "relative"],
    emotion: 4,
    theory: "终场画面",
    notes: "HE。白行舟没有获得爱情证明，只获得停止等待的许可。茶棚仍在讲兄弟争情，真正的善意没有留名，但已经完成。"
  },
  {
    id: "jade-be-descent",
    title: "带玉直入地宫",
    summary: "玩家夺回玉佩，按白行简的委托进入地宫。被忽略的断碑、残信和兄弟争执都只剩下无法解释的噪音。",
    characters: ["player", "relative", "younger", "elder"],
    emotion: -3,
    theory: "坏人逼近",
    notes: "BE路线不惩罚玩家没收集百分百道具，而是表现其选择：只把所有人视作阻碍委托的麻烦。"
  },
  {
    id: "jade-be-wrong-answer",
    title: "错答成了钥匙",
    summary: "白行舟问沈青萝为何回头，玩家只能重复民间故事，猜她舍不得离开。门中余烬借这句解释彻底占据他的身体。",
    characters: ["player", "younger", "ember", "shen"],
    emotion: -5,
    theory: "一无所有",
    notes: "怪物不是因答案错误而突然变强，而是百年误解终于得到活人确认。玉佩从封印物变成开门钥匙。"
  },
  {
    id: "jade-be-boss",
    title: "借命求死",
    summary: "玩家只能以武力击溃附身者。白行舟短暂清醒，请玩家快一点，因为他已经分不清哪些念头属于自己。",
    characters: ["player", "younger", "ember"],
    emotion: -4,
    theory: "终场",
    notes: "BE Boss战保留三次意识回笼，但没有解谜回应，只能造成处决窗口。余烬被压回门内，白行舟也随之死亡。"
  },
  {
    id: "jade-be-ending",
    title: "旧戏仍未说完",
    summary: "白行简看着弟弟的尸身，只命人对外宣称白行舟为情发狂。茶棚再次响起兄弟争情的旧戏，画面闪回所有人曾试图说出的半句话。",
    characters: ["player", "elder", "storyteller", "younger", "shen", "relative"],
    emotion: -3,
    theory: "终场画面",
    notes: "BE。遗憾来自玩家已经见过所有人，却没有真正理解任何人。结尾不给真相字幕，只让缺失的线索在回忆中重新出现。"
  }
];

const legacyJadeBranchNodes = [
  { id: "node-jade-opening", blockId: "jade-opening", kind: "story", lane: 0, step: 0, act: 0 },
  { id: "node-jade-commission", blockId: "jade-commission", kind: "story", lane: 0, step: 1, act: 0 },
  { id: "node-jade-three-parties", blockId: "jade-three-parties", kind: "story", lane: 0, step: 2, act: 0 },
  { id: "node-jade-empty-case", blockId: "jade-empty-case", kind: "story", lane: 0, step: 3, act: 0 },
  { id: "node-jade-owner-clue", blockId: "jade-owner-clue", kind: "story", lane: 0, step: 4, act: 1 },
  { id: "node-jade-brothers-clue", blockId: "jade-brothers-clue", kind: "story", lane: 0, step: 5, act: 1 },
  { id: "node-jade-relative", blockId: "jade-relative", kind: "story", lane: 0, step: 6, act: 1 },
  { id: "node-jade-purpose-clue", blockId: "jade-purpose-clue", kind: "story", lane: 0, step: 7, act: 1 },
  { id: "node-jade-midpoint-choice", blockId: "jade-midpoint-choice", kind: "choice", lane: 0, step: 8, act: 2 },
  { id: "node-jade-he-ledger", blockId: "jade-he-ledger", kind: "story", lane: 0, step: 9, act: 2 },
  { id: "node-jade-he-letter", blockId: "jade-he-letter", kind: "story", lane: 0, step: 10, act: 2 },
  { id: "node-jade-he-question", blockId: "jade-he-question", kind: "story", lane: 0, step: 11, act: 2 },
  { id: "node-jade-he-answer", blockId: "jade-he-answer", kind: "story", lane: 0, step: 12, act: 2 },
  { id: "node-jade-he-boss", blockId: "jade-he-boss", kind: "story", lane: 0, step: 13, act: 3 },
  { id: "node-jade-he-ending", blockId: "jade-he-ending", kind: "ending", lane: 0, step: 14, act: 3 },
  { id: "node-jade-be-descent", blockId: "jade-be-descent", kind: "story", lane: 1, step: 9, act: 2 },
  { id: "node-jade-be-wrong-answer", blockId: "jade-be-wrong-answer", kind: "story", lane: 1, step: 10, act: 2 },
  { id: "node-jade-be-boss", blockId: "jade-be-boss", kind: "story", lane: 1, step: 11, act: 3 },
  { id: "node-jade-be-ending", blockId: "jade-be-ending", kind: "ending", lane: 1, step: 12, act: 3 }
];

const legacyJadeBranchEdges = [
  { id: "edge-jade-01", from: "node-jade-opening", to: "node-jade-commission", label: "" },
  { id: "edge-jade-02", from: "node-jade-commission", to: "node-jade-three-parties", label: "" },
  { id: "edge-jade-03", from: "node-jade-three-parties", to: "node-jade-empty-case", label: "" },
  { id: "edge-jade-04", from: "node-jade-empty-case", to: "node-jade-owner-clue", label: "" },
  { id: "edge-jade-05", from: "node-jade-owner-clue", to: "node-jade-brothers-clue", label: "" },
  { id: "edge-jade-06", from: "node-jade-brothers-clue", to: "node-jade-relative", label: "" },
  { id: "edge-jade-07", from: "node-jade-relative", to: "node-jade-purpose-clue", label: "" },
  { id: "edge-jade-08", from: "node-jade-purpose-clue", to: "node-jade-midpoint-choice", label: "" },
  {
    id: "edge-jade-he",
    from: "node-jade-midpoint-choice",
    to: "node-jade-he-ledger",
    label: "停下，追查三处矛盾"
  },
  {
    id: "edge-jade-be",
    from: "node-jade-midpoint-choice",
    to: "node-jade-be-descent",
    label: "夺回玉佩，直接交差"
  },
  { id: "edge-jade-he-10", from: "node-jade-he-ledger", to: "node-jade-he-letter", label: "" },
  { id: "edge-jade-he-11", from: "node-jade-he-letter", to: "node-jade-he-question", label: "" },
  { id: "edge-jade-he-12", from: "node-jade-he-question", to: "node-jade-he-answer", label: "" },
  { id: "edge-jade-he-13", from: "node-jade-he-answer", to: "node-jade-he-boss", label: "" },
  { id: "edge-jade-he-14", from: "node-jade-he-boss", to: "node-jade-he-ending", label: "" },
  { id: "edge-jade-be-10", from: "node-jade-be-descent", to: "node-jade-be-wrong-answer", label: "" },
  { id: "edge-jade-be-11", from: "node-jade-be-wrong-answer", to: "node-jade-be-boss", label: "" },
  { id: "edge-jade-be-12", from: "node-jade-be-boss", to: "node-jade-be-ending", label: "" }
];

const legacyJadeNotes = [
  {
    id: "jade-note-truth",
    title: "真相递进：三重矛盾",
    category: "结构",
    content: "第一重质疑玉佩归属，第二重质疑兄弟所求，第三重质疑各方拿玉的用途。每一重都必须同时提供新事实和下一处可行动的调查目标。",
    pinned: true,
    updatedAt: "2026-06-10T00:00:00.000Z"
  },
  {
    id: "jade-note-factions",
    title: "兄弟冲突不要写成好坏阵营",
    category: "人物",
    content: "白行简想开门，白行舟想毁玉，沈照想归槽。三人各自掌握部分事实，也各有会扩大灾难的盲点，因此玩家需要调查，而不是在兄弟之间简单站队。",
    pinned: true,
    updatedAt: "2026-06-10T00:00:00.000Z"
  },
  {
    id: "jade-note-boss",
    title: "Boss机制：解释即钥匙",
    category: "机制",
    content: "门中余烬不能直接开门，它只能利用白行舟对沈青萝的错误解释改写封印。HE用证据拆解回忆，BE则因缺少证据只能击杀宿主。",
    pinned: true,
    updatedAt: "2026-06-10T00:00:00.000Z"
  },
  {
    id: "jade-note-tone",
    title: "语言节奏",
    category: "文风",
    content: "减少破折号和连续解释句。场景文本优先写动作、物件和人物对答；主题只在关键节点落一句，避免所有角色轮流替作者总结。",
    pinned: false,
    updatedAt: "2026-06-10T00:00:00.000Z"
  }
];

const JADE_STORY_REVISION = "deep-door-2026-06-11";

const jadeCharacters = [
  {
    id: "player",
    name: "少侠",
    short: "侠",
    color: "#6d87a8",
    role: "玩家 · 无执念的变量 · 将军候选",
    goal: "找回玉佩，查明沈青萝走进内门的真相，并决定由谁接替她守门",
    conflict: "最不容易被执念控制，因此被白行简选为解法；是否进门仍必须由玩家主动决定。",
    arc: "从受托寻玉的局外人，成为看清真相后仍拥有选择权的变量。"
  },
  {
    id: "shen",
    name: "沈青萝",
    short: "沈",
    color: "#a97886",
    role: "故人 · 前任将军 · 百年守门者",
    goal: "以清醒的意志压制故国阴兵，不让内门彻底裂开",
    conflict: "玉佩会把被选中的人变成失去自我的将军；她读完父母的信后仍主动走了进去。",
    arc: "她从颤抖地写下“我还不知道”，走到平静写下“我已经看清了”，并独自完成选择。"
  },
  {
    id: "younger",
    name: "白行舟",
    short: "舟",
    color: "#7b6fa7",
    role: "执念者 · 白家次子 · 沈青萝旧识",
    goal: "找到沈青萝回头那一眼的真正含义，补上自己一百年前没有迈出的那一步",
    conflict: "他的旧情让他无法成为无私念的将军；他必须先承认，那一眼不是求救，而是沈青萝最后的告别。",
    arc: "从靠误解支撑自己站立，到放下执念；若玩家拒绝进门，他会以正确的理由完成她做过的事。"
  },
  {
    id: "elder",
    name: "白行简",
    short: "简",
    color: "#9b7658",
    role: "委托人 · 解法寻求者 · 功利主义者",
    goal: "找到一个意志足够强、没有私念的人，主动接替沈青萝成为将军",
    conflict: "他不想死，也不允许弟弟去死，所以把玩家带到门前；他认为功利的选择也可以是对的，并不为此道歉。",
    arc: "他平静地交出考虑百年的解法；若白行舟最终进门，他必须独自面对自己这一百年究竟算什么。"
  },
  {
    id: "relative",
    name: "沈照",
    short: "照",
    color: "#ae815b",
    role: "沈家旁系 · 玉佩持有者 · 余烬宿主",
    goal: "拿回沈家的东西，成为沈家最了不起、让所有人仰视的人",
    conflict: "想被高看一眼的念头本来就在他心里，门中余烬只是把它无限放大，借他的嘴和身体开门。",
    arc: "从不甘被轻视的旁系子弟走到失控的将军，战败后执念被掏空，只剩下活着的人。"
  },
  {
    id: "ember",
    name: "门中余烬",
    short: "烬",
    color: "#a45045",
    role: "反派 · 故国阴兵与控制欲留下的余烬",
    goal: "放大活人的执念，借沈照打开内门并重新取得将军",
    conflict: "它不是外来的恶，只能捡起人心里本来就有的东西作为武器；主动、清醒而无私的选择能够压制它。",
    arc: "它先借沈照的野心现形，最终在门前一战中被剥离，留下无法自行复原的内门。"
  },
  {
    id: "storyteller",
    name: "说书人",
    short: "书",
    color: "#8d7861",
    role: "叙事镜面 · 民间版本的讲述者",
    goal: "讲一个听客愿意付钱的圆满悲剧",
    conflict: "真相更难讲，也没有人付钱听；他只会继续重复兄弟争情、烈女殉情的旧戏。",
    arc: "副本结束时仍用和开场一字不差的收尾词，让玩家独自承受同一句话改变后的重量。"
  }
];

const jadeActs = [
  {
    title: "旧戏",
    subtitle: "传说与寻玉",
    description: "让兄弟争情、烈女殉情的民间版本先成立，再把玩家送到真正的玉佩面前。",
    color: "#8d923e",
    capacity: 4
  },
  {
    title: "疑痕",
    subtitle: "各怀白刃",
    description: "三方都说不服彼此，只能带着各自的判断与戒备，一同走向山腹中的宝库。",
    color: "#4f839e",
    capacity: 3
  },
  {
    title: "深门",
    subtitle: "真相在更深处",
    description: "进门之后没有财宝，只有壁画和阴冷。沈照的执念开始被放大，内门第一次露出真实面目。",
    color: "#a16f52",
    capacity: 2
  },
  {
    title: "烬迹",
    subtitle: "错的那一面",
    description: "宝库深处是沈青萝的一百年。白行舟得到找了一百年的答案，倒下，然后不再靠执念站起来。",
    color: "#735d91",
    capacity: 4
  },
  {
    title: "归处",
    subtitle: "门前最后一事",
    description: "内门仍在崩裂，沈照是战场，玩家是变量。所有人必须在门关上以前完成最后的选择。",
    color: "#8b704f",
    capacity: 3
  }
];

const jadeBlocks = [
  {
    id: "jade-opening",
    title: "茶棚演旧戏",
    summary: "说书人将白家旧事讲成兄弟争妻、烈女殉情的圆满悲剧，玩家却注意到故事从未说明玉佩为何重要。",
    characters: ["player", "storyteller", "shen", "younger", "elder"],
    emotion: 1,
    theory: "开场画面",
    notes: "以轻巧市井口吻开场，不用旁白宣布真相。说书人的收尾词必须固定下来，第五幕会一字不差地再说一次。"
  },
  {
    id: "jade-commission",
    title: "白堂接玉令",
    summary: "白行简委托玩家从废宅取回玉佩。白行舟当众阻拦，却没有解释他为何认定兄长不能碰那枚玉。",
    characters: ["player", "elder", "younger"],
    emotion: 0,
    theory: "主题呈现",
    notes: "白行简的委托必须显得合理而克制。白行舟此时仍以对抗的方式出现，和第二幕结尾那次平等开口形成对照。"
  },
  {
    id: "jade-three-parties",
    title: "同求一玉",
    summary: "白行简要玩家把玉带回，白行舟要玩家别信兄长，沈家旁系沈照也在同夜潜入旧宅。三方都知道玉佩不是普通遗物。",
    characters: ["player", "elder", "younger", "relative"],
    emotion: -1,
    theory: "铺垫",
    notes: "提前建立三种意图：白行简在找解法，白行舟在阻止兄长，沈照想拿回沈家的东西。三人都没有把真正的理由说全。"
  },
  {
    id: "jade-empty-case",
    title: "空匣与新脚印",
    summary: "玩家进入旧宅，在祠堂发现玉匣已空，湿泥脚印一路通向东厢房。沈照已经先一步拿到了玉佩。",
    characters: ["player", "relative"],
    emotion: -2,
    theory: "催化剂",
    notes: "明确即时目标：追上沈照。玉佩落在他手里之后，后续所有人都只能围绕他的选择行动。"
  },
  {
    id: "jade-relative",
    title: "玉落沈照手",
    summary: "玩家在东厢房追上沈照。他承认玉佩来自沈家，也知道它能打开郊外山腹中的宝库，但只说自己要拿回沈家的东西。",
    characters: ["player", "relative", "younger"],
    emotion: 1,
    theory: "B故事",
    notes: "沈照不是单纯的盗玉人。他对沈家身份的饥饿要在这里埋下，但只露出“想被承认”这一层，不提前写成失控的野心。"
  },
  {
    id: "jade-purpose-clue",
    title: "三方争执",
    summary: "沈照坚持持玉进库，白行舟认定玉佩会带来灾祸，玩家则要求先进去看清真相。争执没有结果，谁也没有说服谁。",
    characters: ["player", "relative", "younger"],
    emotion: -2,
    theory: "争执",
    notes: "这一节只把立场摆到桌面上，不急着判谁对。结尾必须确认玉佩仍在沈照手里，而且三人最终走的是同一条路。"
  },
  {
    id: "jade-wary-blades",
    title: "各怀白刃",
    summary: "争执搁置，三方谁都没有说服谁，但玉佩在沈照手里，路只有一条。沈照走在前面，白行舟跟在后面盯着他。走到一半，白行舟落后半步和玩家并排，只说了一句话：他不信沈照，不信他哥，但他愿意信玩家，走进去看一眼。他没有说原因。",
    characters: ["player", "younger", "relative"],
    emotion: -1,
    theory: "第二幕结",
    notes: "这是白行舟第一次以平等的方式开口，不是对抗，不是跟踪，是某种很克制的信任表态。他没解释原因。原因是他的执念让他对执念极度敏感，而玩家身上没有那种气息。这句话是副本里一个不显眼的伏笔：玩家“无执念”这件事，在这里就已经被白行舟本能地察觉到了。"
  },
  {
    id: "jade-vault-not-treasure",
    title: "宝库非库",
    summary: "宝库入口藏在郊外山腹之中。踏入之后看见的不是金银，而是故国覆灭时最后一段历史、沈家历代守门人的名录，以及一段残缺铭文：有人入门，以意志压制，门才能稳。沈照站在壁画前，手里的玉佩开始发热。他明白了这不是财宝，但没有退缩。",
    characters: ["player", "younger", "relative"],
    emotion: -3,
    theory: "大转折",
    notes: "壁画里藏几个细节，不需要专门点破：沈青萝父母的名字出现在守门人名录的最后一行，之后是空白。铭文里“将军”制度的描述不完整，玩家只能看懂一半，另一半要等进更深处才能拼完。白行舟走到名录前停了一下，手抖了一下，然后继续走。他认出了什么，但没有说话。"
  },
  {
    id: "jade-shenzhao-loses-control",
    title: "沈照失控",
    summary: "执念渗透不是瞬间发生的。沈照越往里走，说的话越大：从“拿回沈家的东西”，到“成为沈家最了不起的人”，再到“让所有人都得仰视我”。白行舟想强行夺回玉佩，沈照却先一步把它插入内门凹槽。门开了一条缝，阴兵的气息如烟漫出。",
    characters: ["player", "younger", "relative", "ember"],
    emotion: -4,
    theory: "危机",
    notes: "门中余烬在这里第一次以实体感出现。它不是妖怪，而是一种东西借着沈照的嘴说话。沈照说出来的话有一半已经不是他的了，但另一半仍然是。“被高看一眼”这个念头本来就在他心里，只是被无限放大。要让玩家感到不适：要打倒的不是外来的恶，是一个人自己心里的东西被捡起来当成武器。白行舟在内门开缝的瞬间往前走了两步，“青萝在里面”的念头冲上来；玩家可以拦他，也可以让他自己在门缝边停下。他还没有完全失去理智，但差一点。"
  },
  {
    id: "jade-parents-letter",
    title: "父母的信",
    summary: "内门暂时不会彻底裂开，因为沈青萝的意志还在里面压制。玩家和白行舟在一间没有阴兵气息的侧室找到沈青萝父母留下的信：宝库里不是财宝，是故国阴兵；开门需要一个将军；玉佩会选中将军，被选中的人将失去自我。他们不想让女儿成为傀儡，所以不到万不得已不要开门；但如果她不得不开，至少要让她知道，她不是被骗进去的。",
    characters: ["player", "younger"],
    emotion: -2,
    theory: "揭示一",
    notes: "这封信的口吻要平静克制，是父母在等死前尽量把事情向孩子说清楚。不要慷慨激昂，也不要使用“为了故国”一类大词。可以让玩家先拾起信，再递给白行舟，这个动作本身就是叙事。白行舟读完后沉默，不是崩溃，而是某个支点开始松动。"
  },
  {
    id: "jade-handwriting",
    title: "字迹",
    summary: "继续深入，玩家发现沈青萝独自在库中留下的痕迹：一件磨损的旧物，上面父母写给她的字已经快认不出来；石壁上的文字则越往里越稳。最开始是“我还不知道”，中间是她读完信后的挣扎，最后一行在内门旁边，字迹比之前都平：“我已经看清了。”",
    characters: ["player", "younger"],
    emotion: 1,
    theory: "揭示二",
    notes: "这一节是沈青萝弧光的核心，但她不在场。字迹从颤抖到平稳，就是她一个人在黑暗里想通一件事的全部过程。最后一行旁边什么都没有，她写完便走进去了。白行舟看到这行字时，手里的剑不知何时出鞘，又不知何时放回去。他一直以为她是恐惧的，但字迹告诉他她不是。"
  },
  {
    id: "jade-baixingjian-appears",
    title: "白行简现身",
    summary: "白行简在内门前走出，平静说出他找了一百年的解法：需要一个意志足够强、没有私念的人，主动走进内门，以清醒而无私心的状态接替沈青萝成为将军。不是被玉佩选中，而是主动选择，用主动性压制控制欲，用守护取代占有。他委托玩家，不只因为玩家找得到玉佩，也因为玩家是他见过最不容易被执念控制的人。",
    characters: ["player", "younger", "elder"],
    emotion: -3,
    theory: "揭示三 · 抉择前",
    notes: "白行简不能写成恶人告白，也不能写成好人辩解。他只是把考虑了一百年的逻辑说出来。他不想死，弟弟不能死，其他人都有私心，所以他找了玩家。他认为功利的事可以是对的，也知道玩家没有义务答应，所以他等，不催。他不道歉，因为他认为没有什么可道歉。白行舟爆发说自己进去，白行简只回一句：“你有旧情，你进去找不到她，你会在里面找她，而不是封住门。”这句话正确而残忍，白行舟也知道它是对的。"
  },
  {
    id: "jade-turning-back",
    title: "那一回头",
    summary: "白行舟说出记了一百年的那个回头：“她回头看我，是在求我救她。我那一步没跟进去，我走错了。”玩家把所有碎片指向同一个方向：父母的信说明她知情，石壁字迹说明她已经想通，旧物说明她从未放下这件事。她回头不是想被拉出来，而是知道白行舟会一直惦记，所以让他看清自己走进去的样子，而不是眼泪。那是她能给他的最后一件事：让他看见她没有哭。",
    characters: ["player", "younger", "elder"],
    emotion: 3,
    theory: "人物弧光完成",
    notes: "这是副本的情感核心，节奏要慢。白行舟的崩塌不是嚎啕大哭，而是“一百年的力气忽然用完了”。他可以站着，慢慢蹲下，或者靠住墙，没有声音，然后再站起来。站起来后的他不再绷着，也不再急迫。他不是变得快乐，而是终于不需要那个执念支撑自己站着。+3不是喜悦，是某种被承认之后更干净的痛。"
  },
  {
    id: "jade-door-battle",
    title: "门前一战",
    summary: "门中余烬完全占据沈照，以将军的姿态守在内门前。他的每一招、每一句话，都是“你们得仰视我”的变体，被放大到荒诞。战斗结束，余烬剥离，沈照倒下，还活着；执念被掏空后，他呆在原地，什么都不剩了。",
    characters: ["player", "younger", "elder", "relative", "ember"],
    emotion: -2,
    theory: "高潮战斗",
    notes: "战斗中要有一瞬间露出原本的沈照：不是被执念控制的将军，只是那个想被高看一眼的旁系子弟。他说一句很小、真正属于自己的话。这不是洗白，而是让玩家在打倒他后不只感到胜利。白行舟打得很平静，不再被执念带着；结束后他看一眼沈照，转身望向内门。白行简始终保持距离，观察玩家。"
  },
  {
    id: "jade-final-choice",
    title: "玩家的选择",
    summary: "内门仍在慢慢裂开，损伤无法自行复原。白行简把话说清楚：只有一个人主动、清醒、无私念地走进去，接替沈青萝成为将军，才能封门。这个人不会死，但不会再是人。白行简不劝、不催、不威胁。白行舟也没有开口阻拦。玩家若选择进门，便走到内门前，没有多余的话，走进去；门合拢，声音很小。玩家若选择不进门，白行舟会说由他去。他不再是去救她，而是去完成她已经做完的事。白行简最终没有再拦。",
    characters: ["player", "younger", "elder"],
    emotion: 0,
    theory: "最终抉择",
    notes: "两条分支都是完整的，没有好坏之分。玩家进去，是延续；白行舟进去，是一百年后终于以正确的理由走进去。后者对白行简是另一种代价：他找了一个不会有旧情的人，最后却是弟弟进去，因为弟弟说的是对的，他拦不住。无论哪条分支，门关上的瞬间都给一段完全的静止。不是音效，是空白，留给玩家自己填。情绪落点随分支变化，因此画布中记为 0。"
  },
  {
    id: "jade-old-play-ending",
    title: "旧戏收场",
    summary: "无论做了什么选择，最后一幕都回到茶棚。说书人还在讲同一个故事，一字未改：白家两兄弟争情，烈女殉情，佳话一段。台下有人叫好，有人擦眼泪，有人说“可惜了那姑娘”。说书人最后的收尾词，和第一幕开场完全一样，一字不差。",
    characters: ["player", "storyteller"],
    emotion: 0,
    theory: "尾声",
    notes: "说书人不会知道真相。他讲的故事会继续流传，因为那是人们想听的版本：有情有义，有爱有恨，圆满悲剧。真相更难讲，也没有人付钱听。副本最后一句必须是说书人的收尾词，不要旁白，不要标题，不要点破。玩家在第一幕和最后听见同一句话时，感受的重量已经完全不同。"
  }
];

const jadeBranchNodes = [
  { id: "node-jade-opening", blockId: "jade-opening", kind: "story", lane: 0, step: 0, act: 0 },
  { id: "node-jade-commission", blockId: "jade-commission", kind: "story", lane: 0, step: 1, act: 0 },
  { id: "node-jade-three-parties", blockId: "jade-three-parties", kind: "story", lane: 0, step: 2, act: 0 },
  { id: "node-jade-empty-case", blockId: "jade-empty-case", kind: "story", lane: 0, step: 3, act: 0 },
  { id: "node-jade-relative", blockId: "jade-relative", kind: "story", lane: 0, step: 4, act: 1 },
  { id: "node-jade-purpose-clue", blockId: "jade-purpose-clue", kind: "story", lane: 0, step: 5, act: 1 },
  { id: "node-jade-wary-blades", blockId: "jade-wary-blades", kind: "story", lane: 0, step: 6, act: 1 },
  { id: "node-jade-vault-not-treasure", blockId: "jade-vault-not-treasure", kind: "story", lane: 0, step: 7, act: 2 },
  { id: "node-jade-shenzhao-loses-control", blockId: "jade-shenzhao-loses-control", kind: "story", lane: 0, step: 8, act: 2 },
  { id: "node-jade-parents-letter", blockId: "jade-parents-letter", kind: "story", lane: 0, step: 9, act: 3 },
  { id: "node-jade-handwriting", blockId: "jade-handwriting", kind: "story", lane: 0, step: 10, act: 3 },
  { id: "node-jade-baixingjian-appears", blockId: "jade-baixingjian-appears", kind: "story", lane: 0, step: 11, act: 3 },
  { id: "node-jade-turning-back", blockId: "jade-turning-back", kind: "story", lane: 0, step: 12, act: 3 },
  { id: "node-jade-door-battle", blockId: "jade-door-battle", kind: "story", lane: 0, step: 13, act: 4 },
  { id: "node-jade-final-choice", blockId: "jade-final-choice", kind: "choice", lane: 0, step: 14, act: 4 },
  { id: "node-jade-old-play-ending", blockId: "jade-old-play-ending", kind: "ending", lane: 0, step: 15, act: 4 }
];

const jadeBranchEdges = [
  { id: "edge-jade-01", from: "node-jade-opening", to: "node-jade-commission", label: "" },
  { id: "edge-jade-02", from: "node-jade-commission", to: "node-jade-three-parties", label: "" },
  { id: "edge-jade-03", from: "node-jade-three-parties", to: "node-jade-empty-case", label: "" },
  { id: "edge-jade-04", from: "node-jade-empty-case", to: "node-jade-relative", label: "" },
  { id: "edge-jade-05", from: "node-jade-relative", to: "node-jade-purpose-clue", label: "" },
  { id: "edge-jade-06", from: "node-jade-purpose-clue", to: "node-jade-wary-blades", label: "" },
  { id: "edge-jade-07", from: "node-jade-wary-blades", to: "node-jade-vault-not-treasure", label: "" },
  { id: "edge-jade-08", from: "node-jade-vault-not-treasure", to: "node-jade-shenzhao-loses-control", label: "" },
  { id: "edge-jade-09", from: "node-jade-shenzhao-loses-control", to: "node-jade-parents-letter", label: "" },
  { id: "edge-jade-10", from: "node-jade-parents-letter", to: "node-jade-handwriting", label: "" },
  { id: "edge-jade-11", from: "node-jade-handwriting", to: "node-jade-baixingjian-appears", label: "" },
  { id: "edge-jade-12", from: "node-jade-baixingjian-appears", to: "node-jade-turning-back", label: "" },
  { id: "edge-jade-13", from: "node-jade-turning-back", to: "node-jade-door-battle", label: "" },
  { id: "edge-jade-14", from: "node-jade-door-battle", to: "node-jade-final-choice", label: "" },
  {
    id: "edge-jade-player-enters",
    from: "node-jade-final-choice",
    to: "node-jade-old-play-ending",
    label: "少侠选择进门"
  },
  {
    id: "edge-jade-xingzhou-enters",
    from: "node-jade-final-choice",
    to: "node-jade-old-play-ending",
    label: "少侠选择不进门，白行舟接替沈青萝"
  }
];

const jadeNotes = [
  {
    id: "jade-note-revision",
    title: "剧情版本",
    category: "结构",
    content: JADE_STORY_REVISION,
    pinned: false,
    updatedAt: "2026-06-11T00:00:00.000Z"
  },
  {
    id: "jade-note-trust",
    title: "白行舟第一次平等开口",
    category: "人物",
    content: "第二幕结尾，白行舟说他不信沈照，也不信兄长，但愿意信玩家进去看一眼。他没有解释，因为他只是本能地察觉玩家身上没有执念。这是“玩家无执念”的第一处伏笔。",
    pinned: true,
    updatedAt: "2026-06-11T00:00:00.000Z"
  },
  {
    id: "jade-note-general",
    title: "将军制度与主动选择",
    category: "机制",
    content: "玉佩选中的将军会失去自我。真正的解法不是再次被选择，而是由意志足够强、没有私念的人主动进入内门，用主动性压制控制欲，用守护取代占有。",
    pinned: true,
    updatedAt: "2026-06-11T00:00:00.000Z"
  },
  {
    id: "jade-note-turn",
    title: "那一回头",
    category: "人物",
    content: "沈青萝回头不是求救，也不是留恋。她知道白行舟会一直惦记，所以让他看清自己走进去的样子，而不是眼泪。白行舟的弧光完成于承认这一点，并不再依靠误解站立。",
    pinned: true,
    updatedAt: "2026-06-11T00:00:00.000Z"
  },
  {
    id: "jade-note-choice",
    title: "最终选择没有好坏",
    category: "分支",
    content: "玩家进门是延续；白行舟进门，是一百年后终于以正确的理由走进去。两条分支都完整，门关上的瞬间都必须留出完全静止的空白。",
    pinned: true,
    updatedAt: "2026-06-11T00:00:00.000Z"
  },
  {
    id: "jade-note-ending",
    title: "旧戏一字不改",
    category: "文风",
    content: "尾声回到茶棚。说书人的最后一句必须与第一幕开场一字不差，且是副本真正的最后一句。不要追加旁白、标题或真相说明。",
    pinned: false,
    updatedAt: "2026-06-11T00:00:00.000Z"
  }
];

const PROVIDED_JADE_STORY_REVISION = "restored-manuscript-2026-06-12";

const providedJadeCharacters = [
  {
    id: "player",
    name: "少侠",
    short: "侠",
    color: "#6d87a8",
    role: "玩家 · 受托寻玉之人",
    goal: "找回玉佩，并决定是否追查白家旧事的真相",
    conflict: "",
    arc: ""
  },
  {
    id: "shen",
    name: "沈青萝",
    short: "沈",
    color: "#a97886",
    role: "故人 · 玉佩原持有者",
    goal: "作为一个无父无女的孤女面对乱世和旁系逼迫保全自己。",
    conflict: "作为一个一致在舍弃以求生的人，面对不得不舍身取义的场景。",
    arc: "从一个依附他人求生存的孤女，陷入身不由己的感情漩涡，最终在灾难前做出舍身取义的生活，她曾经想要放弃自己的一切活下去，最终却放下了 自己的生命"
  },
  {
    id: "younger",
    name: "白行舟",
    short: "舟",
    color: "#7b6fa7",
    role: "白家次子/沈青萝旧爱/为了拯救爱人开门",
    goal: "拿走玉佩，开启沈家宝库，救出沈青萝",
    conflict: "被执念控制，执念说服他开启大门，拯救沈青萝的生命，但是他从来没有理解，为什么关上门是沈青萝和白行舟共同的选择",
    arc: "从想要救人开门，到弄清当年旧事，明白沈青萝以身取义，最终坦然受死"
  },
  {
    id: "elder",
    name: "白行简",
    short: "简",
    color: "#9b7658",
    role: "委托人 · 白家长子 · 旧事推手",
    goal: "取回玉佩",
    conflict: "上一代宝库开启的幸存者，知道宝库里存放着了不得的东西，玉佩是个烫手山芋，但为了大灾难不要殃及白家，还是得把玉佩找回来细细藏好，避免被有心人（比如他弟弟）拿去开门",
    arc: "上一代利欲熏心，所有人都指认他是凶手，实际上面对大灾难只是想保存家族并没有那么利欲熏心"
  },
  {
    id: "relative",
    name: "沈照",
    short: "照",
    color: "#ae815b",
    role: "偷宝人 · 沈家后裔",
    goal: "打开宝库，振兴沈家",
    conflict: "实际上是沈家旁系不起眼的一人，盗走玉佩也不是为了沈家，只是想成为改变沈家的人，被其他人高看一眼",
    arc: "出于个人利益盗取玉佩，被宝库中幽魂控制，放大成为人上人的执念，成为BOSS"
  },
  {
    id: "ember",
    name: "门中余烬",
    short: "烬",
    color: "#a45045",
    role: "反派-阴兵",
    goal: "开门",
    conflict: "没有肉身，只能借其他人的手开门",
    arc: "最开始选择白行简，没想到白行简不为所动，后来选择利用白行舟对沈青萝的感情，虽然增加了白行舟开门的欲望，但是迟迟没有彻底控制白行舟。最终战中依附于最好控制的沈照，想要冲破封印。"
  },
  {
    id: "storyteller",
    name: "说书人",
    short: "书",
    color: "#8d7861",
    role: "叙事镜面 · 民间版本的讲述者",
    goal: "讲一个听客愿意付钱的圆满故事",
    conflict: "他并非说谎者，只是在重复一百年来最容易流传的解释。",
    arc: "结尾仍在讲同一出戏，衬托真相无人知晓。"
  }
];

const providedJadeActs = [
  {
    title: "旧戏",
    subtitle: "传说与委托",
    description: "先让兄弟争情的民间版本成立，再用玉佩失窃把玩家送入旧宅。",
    color: "#8d923e",
    capacity: 3
  },
  {
    title: "疑痕",
    subtitle: "三重矛盾",
    description: "依次质疑玉佩归属、兄弟态度和各方用玉目的，让探查成为玩家主动选择。",
    color: "#4f839e",
    capacity: 3
  },
  {
    title: "深门",
    subtitle: "真相在更深处",
    description: "进门之后没有财宝，只有壁画和阴冷。沈照的执念开始被放大，内门第一次露出真实面目。",
    color: "#a16f52",
    capacity: 2
  },
  {
    title: "烬迹",
    subtitle: "错的那一面",
    description: "宝库深处是沈青萝的一百年，以碎片的形式等着被拼起来。白行舟在这里得到了他找了一百年的答案，然后被击倒，然后站起来。白行简从暗处走出来。",
    color: "#735d91",
    capacity: 4
  },
  {
    title: "归处",
    subtitle: "门前最后一事",
    description: "内门还在崩，沈照是战场，玩家是变量。",
    color: "#8b704f",
    capacity: 3
  }
];

const providedJadeBlocks = [
  {
    id: "jade-opening",
    title: "茶棚演旧戏",
    summary: "开场说书人说明旧事，说书人将白家旧事讲成兄弟争妻、烈女殉情的圆满悲剧，引出争执，玉佩等关键线索",
    characters: ["player", "shen", "younger", "elder", "storyteller"],
    emotion: 1,
    theory: "开场画面",
    notes: "以轻巧市井口吻开场，不用旁白宣布真相。钩子是说书人口中的空白：人人记得情债，没人说得清玉佩从何而来。"
  },
  {
    id: "jade-commission",
    title: "白堂接玉令",
    summary: "白行简表示玉佩失窃，委托玩家从废宅找到线索，取回被盗走的玉佩，弟弟白行舟在一旁行踪鬼祟的偷听。",
    characters: ["player", "younger", "elder"],
    emotion: 0,
    theory: "主题呈现",
    notes: "确认主要任务为寻找玉佩，埋下白行舟异常行为的钩子"
  },
  {
    id: "jade-empty-case",
    title: "空匣与新脚印",
    summary: "玩家进入旧宅，翻找遗迹，发现白家的事情似乎没有看上去这么简单，还涉及到一些陈年旧事，同时，跟随祠堂痕迹，一路跟随到郊外",
    characters: ["player", "relative"],
    emotion: -2,
    theory: "催化剂",
    notes: "明确即时目标：表面上是让玩家探索失窃玉佩，实际上是看白家旧事线索，意识到玉佩并不属于白家，同时意识到沈青萝嫁入白家一事并不简单。"
  },
  {
    id: "jade-relative",
    title: "盗玉之争",
    summary: "玩家追上沈照，沈照辩解玉佩本是沈家旧物，白家强占了白青萝和玉佩。一直偷偷跟随的白行舟出现，拆穿沈青萝早就和沈家决裂和沈家争夺沈青萝一个孤女财产，沈青萝自保加入白家之事。",
    characters: ["player", "younger", "relative"],
    emotion: 1,
    theory: "争执",
    notes: ""
  },
  {
    id: "jade-purpose-clue",
    title: "何去何从",
    summary: "沈照见被拆穿，直接明示不管白行简原来开价如何，他要以一半宝库财宝分给主角，让主角支持他；白行舟则表示自己分文不取，但是绝对不会将财宝交给觊觎沈青萝的沈白两家",
    characters: ["player", "younger", "elder", "relative"],
    emotion: -2,
    theory: "进入第二幕",
    notes: ""
  },
  {
    id: "jade-wary-blades",
    title: "各怀白刃",
    summary: "争执搁置，三方谁都没有说服谁，但玉佩在沈照手里，路只有一条。沈照走在前面，白行舟跟在后面盯着他，走到一半，白行舟落后半步和玩家并排，说了一句话：他不信沈照，不信他哥，但他愿意信玩家走进去看一眼。他没有说原因。",
    characters: ["player", "younger", "relative"],
    emotion: -1,
    theory: "第二幕结",
    notes: "这是白行舟第一次以平等的方式开口，不是对抗，不是跟踪，是某种很克制的信任表态。他没解释原因——原因是他的执念让他对执念极度敏感，而玩家身上没有那种气息。这句话是副本里一个不显眼的伏笔：玩家\"无执念\"这件事，在这里就已经被白行舟本能地察觉到了。"
  },
  {
    id: "jade-vault-not-treasure",
    title: "宝库非库",
    summary: "宝库入口藏在郊外山腹之中。踏入之后看见的不是金银，是壁画——故国覆灭时最后一段历史，沈家历代守门人的名录，以及一段残缺铭文，记载\"将军\"制度的只言片语：有人入门，以意志压制，门才能稳。沈照站在壁画前，手里的玉佩开始发热。他明白了这不是财宝，但他没有退缩。",
    characters: ["player", "younger", "relative"],
    emotion: -3,
    theory: "大转折",
    notes: "壁画里藏几个细节，不需要专门点破：沈青萝父母的名字出现在守门人名录的最后一行，之后是空白。铭文里\"将军\"制度的描述不完整，玩家只能看懂一半——另一半要等进更深处才能拼完。白行舟走到名录前停了一下，手抖了一下，然后继续走。他认出了什么，但没有说话。"
  },
  {
    id: "jade-shenzhao-loses-control",
    title: "沈照失控",
    summary: "执念渗透是过程，不是瞬间。沈照越往里走，说的话越来越大——从\"拿回沈家的东西\"，变成\"成为沈家最了不起的人\"，变成\"让所有人都得仰视我\"。白行舟想强行夺回玉佩，但沈照已经先一步到达内门前，把玉佩插入凹槽。内门开了一条缝，阴兵的气息如烟漫出。",
    characters: ["player", "younger", "relative", "ember"],
    characterDisplay: "少侠、白行舟、沈照、门中余烬（初现）",
    emotion: -4,
    theory: "危机",
    notes: "门中余烬在这里第一次以实体感出现——不是妖怪，是一种东西借着沈照的嘴说话。沈照说出来的那些话有一半已经不是他的了，但另一半仍然是——\"被高看一眼\"这个念头本来就在他心里，只是被无限放大了。这一节要让玩家感到不适：打倒的不是外来的恶，是一个人自己心里的东西被捡起来当成武器。\n白行舟在内门开缝的瞬间往前走了两步——\"青萝在里面\"的念头冲上来，玩家可以选择拦他，或者白行舟自己在门缝边停下来。这个细节要保留：他还没有完全失去理智，但差一点。"
  },
  {
    id: "jade-parents-letter",
    title: "父母的信",
    summary: "内门开了一条缝，但短时间内不会彻底裂开——沈青萝的意志还在里面压制着。玩家和白行舟需要在此之前找到解法。宝库有一间侧室，没有阴兵气息，是沈家主系留下的文字尚存的地方。桌上有一封信，是沈青萝父母写给她的。信写得很克制：宝库里不是财宝，是故国阴兵；开门需要一个将军才能控制；玉佩会选中将军，被选中的人将失去自我；他们不想让她成为傀儡，所以不到万不得已不要开门——但如果她不得不开，至少让她知道，她不是被骗进去的。",
    characters: ["player", "younger"],
    emotion: -2,
    theory: "揭示一",
    notes: "这封信的口吻很重要——是父母在等死前留给孩子的交代，平静，但每一句背后都有很多没写出来的东西。没有慷慨激昂，没有\"为了故国\"的大词，只是在尽量把事情说清楚。白行舟读完之后沉默。他的沉默不是崩溃，是某种支点开始松动了。可以让玩家先拾起这封信递给白行舟——这个动作本身就是叙事。"
  },
  {
    id: "jade-handwriting",
    title: "字迹",
    summary: "继续深入，玩家发现沈青萝进库后留下的痕迹。不是刻意留下的，是她独自在里面的时候自然留下的：一件磨损的旧物，上面有她父母给她写的字，字迹已经快认不出来了；几行刻在石壁上的文字，越往里越稳——最开始是\"我还不知道\"，中间几行是她读完信之后的挣扎，最后一行在内门旁边，字迹比之前都平：\"我已经看清了。\"没有多余的话。",
    characters: ["player", "younger"],
    emotion: 1,
    theory: "揭示二",
    notes: "这一节是沈青萝弧光的核心，但她不在场。字迹本身就是叙事：颤抖到平稳，是她一个人在黑暗里想通了一件事的全部过程。最后一行字旁边什么都没有——她写完就走进去了，不需要再写了。白行舟看到这行字的时候手里的剑不知什么时候出鞘了，又不知什么时候放回去了。他一直以为她是恐惧的，但这几个字的字迹告诉他她不是。"
  },
  {
    id: "jade-baixingjian-appears",
    title: "白行简现身",
    summary: "就在内门前，白行简走出来。他没有绕弯子：他知道宝库是什么，他花了一百年找解法，他找到了。解法是：需要一个意志力足够强、没有私念的人，主动走进内门，以清醒而无私心的状态接替沈青萝成为将军。不是被玉佩选中，而是主动选择——用主动性压制控制欲，用守护取代占有。他看着玩家说：他委托玩家找玉佩，不只因为玩家找得到，还因为玩家是他见过的最不容易被执念控制的人。\n他没有道歉。他认为这件事没有什么可以道歉的地方。",
    characters: ["player", "younger", "elder"],
    emotion: -3,
    theory: "揭示三 · 抉择前",
    notes: "白行简这段话要写得沉，但不能写成恶人告白，也不能写成好人辩解——他只是把一个他考虑了一百年的逻辑非常平静地说出来。他不想死，他弟弟不能死，其他人都有私心，所以他找了玩家。他认为功利的事可以是对的。他也知道玩家没有义务答应，所以他等，不催。\n白行舟在这里爆发——他不是不接受解法，是不接受让玩家去死。他说他要自己进去。白行简拦住他，说了一句最真实也最残忍的话：\"你有旧情，你进去找不到她，你会在里面找她，而不是封住门。\"然后是沉默。这句话是对的，白行舟知道是对的。"
  },
  {
    id: "jade-turning-back",
    title: "那一回头",
    summary: "沉默之后的对峙里，白行舟说出了他记了一百年的那个回头：\"她回头看我，是在求我救她。我那一步没跟进去，我走错了。\"\n白行简没有回应。\n玩家此时可以把宝库里拼到的所有碎片指向同一个方向：父母的信说她是知情进去的，石壁上的字迹说她在里面想通了，旧物上磨损的字说她从来没有放下这件事——她回头，不是因为她想被拉出来，是因为她知道白行舟会一直惦记，她要让他看清楚她走进去的样子，而不是她的眼泪。那个回头是她能给他的最后一件事：让他看见她没有哭。\n白行舟不说话很久。\n然后说了一句很平静的话。",
    characters: ["player", "younger", "elder"],
    emotion: 3,
    theory: "人物弧光完成",
    notes: "这是副本的情感核心，节奏要慢。白行舟的崩塌不是嚎啕大哭，是\"一百年的力气忽然用完了\"的感觉——他可能就站在那里，然后慢慢蹲下来，或者靠着墙，没有声音，然后站起来。站起来之后的他和之前明显不同：不再绷着，不再急迫。他的弧光完成不是他变得快乐，是他终于不需要那个执念支撑自己站着了。+3不是喜悦，是某种被承认之后的痛，那种痛比憋着时更干净。"
  },
  {
    id: "jade-door-battle",
    title: "门前一战",
    summary: "门中余烬完全占据沈照，以将军的姿态守在内门前。这场战斗的核心不是强弱，是沈照的执念被放大到极致之后的样子——他打出来的每一招、说出来的每一句话，都是\"你们得仰视我\"的变体，被放大到荒诞的程度。战斗结束，门中余烬剥离，沈照倒下，还活着，但执念被掏空后呆在原地，什么都不剩了。",
    characters: ["player", "younger", "elder", "relative", "ember"],
    emotion: -2,
    theory: "高潮战斗",
    notes: "沈照这场战斗有一个值得设计的瞬间：他在战斗中某个时刻会露出原本的自己——不是被执念控制时的样子，而是那个只想被高看一眼的旁系子弟。那一刻他说了一句他自己的话，不是口号，是某种很小的东西。这不是要洗白他，而是让玩家在打倒他之后不只感到胜利。\n白行舟这场战斗的状态是叙事细节：他打得很平静，不再被执念带着。战斗结束后他看着倒下的沈照，没有表情，然后转过去看内门。\n白行简在战斗里保持距离，始终在观察玩家。"
  },
  {
    id: "jade-final-choice",
    title: "玩家的选择",
    summary: "战斗结束，内门还在慢慢裂开，损伤无法自行复原。白行简把话说清楚：现在只有一条路，有人走进去，主动，清醒，无私念，接替沈青萝成为将军，以意志封住内门。这个人不会死，但不会再是人——就像她。\n他等玩家的回答，不劝，不催，不威胁，因为他知道那些对玩家没用。\n白行舟看着玩家，没有开口阻拦。他已经不再认为一个人的自我牺牲是应该被阻止的。\n〔分支节点〕\n→ 玩家选择进门：走到内门前，没有多余的话，走进去。白行简站在原处，没有说什么。白行舟站在原处，看着门关上。内门合拢，声音很小。\n→ 玩家选择不进门：白行舟说，那他去。白行简说他去了控制不住。白行舟说，他知道，但他不是去救她——他是去完成她已经做完的那件事。白行简没有再拦。白行舟走到门前，回头看了玩家和白行简一眼，走进去。门关上。白行简站在门外，他弟弟走进去了，他留下来了。他不想死，他现在不知道自己这一百年算什么。",
    characters: ["player", "younger", "elder"],
    emotion: 0,
    emotionLabel: "（分支）",
    theory: "最终抉择",
    notes: "两条分支都是完整的，没有好坏之分。玩家进去，是延续；白行舟进去，是\"一百年后，他终于以正确的理由走进去了\"。后者对白行简来说是另一种代价——他找了一个不会有旧情的人，但最后是他弟弟进去的，因为他弟弟说的是对的，他拦不住。\n无论哪条分支，门关上的瞬间，给一段完全的静止。不是音效，是空白。这个空白是留给玩家填的。"
  },
  {
    id: "jade-old-play-ending",
    title: "旧戏收场",
    summary: "无论做了什么选择，副本的最后一幕回到茶棚。\n说书人还在讲同一个故事，一字未改：白家两兄弟争情，烈女殉情，佳话一段。台下有人叫好，有人擦眼泪，有人说\"可惜了那姑娘\"。\n说书人最后收尾的那句话，和第一幕开场完全一样，一字不差。",
    characters: ["player", "storyteller"],
    emotion: 0,
    theory: "尾声",
    notes: "说书人不会知道真相，他讲的故事会继续流传，因为那是人们想听的那个版本——有情有义，有爱有恨，圆满悲剧。真相更难讲，也没有人付钱听。\n副本的最后一句话是说书人的收尾词，不需要旁白，不需要标题，不需要任何点破。玩家在第一幕听到这句话和在最后听到这句话，感受的重量完全不同。这个落差，就是这个副本最后想留下的东西。"
  }
];

const providedJadeBranchNodes = [
  { id: "node-jade-opening", blockId: "jade-opening", kind: "story", lane: 0, step: 0, act: 0 },
  { id: "node-jade-commission", blockId: "jade-commission", kind: "story", lane: 0, step: 1, act: 0 },
  { id: "node-jade-empty-case", blockId: "jade-empty-case", kind: "story", lane: 0, step: 2, act: 0 },
  { id: "node-jade-relative", blockId: "jade-relative", kind: "story", lane: 0, step: 3, act: 1 },
  { id: "node-jade-purpose-clue", blockId: "jade-purpose-clue", kind: "story", lane: 0, step: 4, act: 1 },
  { id: "node-jade-wary-blades", blockId: "jade-wary-blades", kind: "story", lane: 0, step: 5, act: 1 },
  { id: "node-jade-vault-not-treasure", blockId: "jade-vault-not-treasure", kind: "story", lane: 0, step: 6, act: 2 },
  { id: "node-jade-shenzhao-loses-control", blockId: "jade-shenzhao-loses-control", kind: "story", lane: 0, step: 7, act: 2 },
  { id: "node-jade-parents-letter", blockId: "jade-parents-letter", kind: "story", lane: 0, step: 8, act: 3 },
  { id: "node-jade-handwriting", blockId: "jade-handwriting", kind: "story", lane: 0, step: 9, act: 3 },
  { id: "node-jade-baixingjian-appears", blockId: "jade-baixingjian-appears", kind: "story", lane: 0, step: 10, act: 3 },
  { id: "node-jade-turning-back", blockId: "jade-turning-back", kind: "story", lane: 0, step: 11, act: 3 },
  { id: "node-jade-door-battle", blockId: "jade-door-battle", kind: "story", lane: 0, step: 12, act: 4 },
  { id: "node-jade-final-choice", blockId: "jade-final-choice", kind: "choice", lane: 0, step: 13, act: 4 },
  { id: "node-jade-old-play-ending", blockId: "jade-old-play-ending", kind: "ending", lane: 0, step: 14, act: 4 }
];

const providedJadeBranchEdges = [
  { id: "edge-jade-01", from: "node-jade-opening", to: "node-jade-commission", label: "" },
  { id: "edge-jade-02", from: "node-jade-commission", to: "node-jade-empty-case", label: "" },
  { id: "edge-jade-03", from: "node-jade-empty-case", to: "node-jade-relative", label: "" },
  { id: "edge-jade-04", from: "node-jade-relative", to: "node-jade-purpose-clue", label: "" },
  { id: "edge-jade-05", from: "node-jade-purpose-clue", to: "node-jade-wary-blades", label: "" },
  { id: "edge-jade-06", from: "node-jade-wary-blades", to: "node-jade-vault-not-treasure", label: "" },
  { id: "edge-jade-07", from: "node-jade-vault-not-treasure", to: "node-jade-shenzhao-loses-control", label: "" },
  { id: "edge-jade-08", from: "node-jade-shenzhao-loses-control", to: "node-jade-parents-letter", label: "" },
  { id: "edge-jade-09", from: "node-jade-parents-letter", to: "node-jade-handwriting", label: "" },
  { id: "edge-jade-10", from: "node-jade-handwriting", to: "node-jade-baixingjian-appears", label: "" },
  { id: "edge-jade-11", from: "node-jade-baixingjian-appears", to: "node-jade-turning-back", label: "" },
  { id: "edge-jade-12", from: "node-jade-turning-back", to: "node-jade-door-battle", label: "" },
  { id: "edge-jade-13", from: "node-jade-door-battle", to: "node-jade-final-choice", label: "" },
  { id: "edge-jade-player-enters", from: "node-jade-final-choice", to: "node-jade-old-play-ending", label: "" },
  { id: "edge-jade-xingzhou-enters", from: "node-jade-final-choice", to: "node-jade-old-play-ending", label: "" }
];

const restoredJadeCharacters = [
  {
    id: "player",
    name: "少侠",
    short: "侠",
    color: "#6d87a8",
    role: "玩家 · 受托寻玉之人",
    goal: "找回玉佩，并了解白家旧事的真相",
    conflict: "",
    arc: ""
  },
  {
    id: "shen",
    name: "沈青萝",
    short: "沈",
    color: "#a97886",
    role: "故人 · 玉佩原持有者",
    goal: "作为一个无父无女的孤女面对乱世和旁系逼迫保全自己。",
    conflict: "作为一个一致在舍弃以求生的人，面对不得不舍身取义的场景。",
    arc: "从一个依附他人求生存的孤女，陷入身不由己的感情漩涡，最终在灾难前做出舍身取义的生活，她曾经想要放弃自己的一切活下去，最终却放下了 自己的生命"
  },
  {
    id: "younger",
    name: "白行舟",
    short: "舟",
    color: "#7b6fa7",
    role: "白家次子/沈青萝旧爱/表面疯癫/内在清醒",
    goal: "拿走玉佩，开启沈家宝库",
    conflict: "表面被门内执念缠身，想要解放沈青萝开门，实际上一直以疯癫一面示人的方式，和执念达成了共存，他确实想要开门，却是为了帮助沈青萝彻底封印这道门，获得解脱",
    arc: "表面上不似正派人物，实际上是整个剧情里对主角最坦诚没有算计的人，从一开始就一心赴死，决意以自己的生命结束沈家和其他人由于阴暗愿望带来的不幸"
  },
  {
    id: "elder",
    name: "白行简",
    short: "简",
    color: "#9b7658",
    role: "委托人/白家长子/城府深",
    goal: "取回玉佩",
    conflict: "表面上拜托主角拿回玉佩，实际上暗中观察，想找一个心怀正义的替罪羊，打开宝库，成为宝库内傀儡，解决这个不知道何时会被再次引爆的定时炸弹",
    arc: "上一次事件中是个以利益为中心的人，面对可能殃及天下的灾难，主动谋划想要用他人的性命解决。虽然对主角机关算尽，但实际目的是知道白行舟的打算，不想让弟弟送死。"
  },
  {
    id: "relative",
    name: "沈照",
    short: "照",
    color: "#ae815b",
    role: "偷宝人 · 沈家后裔",
    goal: "打开宝库，振兴沈家",
    conflict: "实际上是沈家旁系不起眼的一人，盗走玉佩也不是为了沈家，只是想成为改变沈家的人，被其他人高看一眼",
    arc: ""
  },
  {
    id: "ember",
    name: "门中余烬",
    short: "烬",
    color: "#a45045",
    role: "反派-阴兵",
    goal: "开门",
    conflict: "没有肉身，只能借其他人的手开门",
    arc: "最开始选择白行简，没想到白行简不为所动，后来选择利用白行舟对沈青萝的感情，虽然增加了白行舟开门的欲望，但是迟迟没有彻底控制白行舟，反被白行舟蒙骗，在白行舟沈青萝两人控制之下，在主角手下烟消云散"
  },
  {
    id: "storyteller",
    name: "说书人",
    short: "书",
    color: "#8d7861",
    role: "叙事镜面 · 民间版本的讲述者",
    goal: "讲一个听客愿意付钱的圆满故事",
    conflict: "他并非说谎者，只是在重复一百年来最容易流传的解释。",
    arc: "结尾仍在讲同一出戏，衬托真相无人知晓。"
  }
];

const restoredJadeActs = [
  {
    title: "旧戏",
    subtitle: "传说与委托",
    description: "先让兄弟争情的民间版本成立，再用玉佩失窃把玩家送入旧宅。",
    color: "#8d923e",
    capacity: 2
  },
  {
    title: "疑痕",
    subtitle: "三重矛盾",
    description: "依次质疑玉佩归属、兄弟态度和各方用玉目的，让探查成为玩家主动选择。",
    color: "#4f839e",
    capacity: 3
  },
  {
    title: "深门",
    subtitle: "真相在更深处",
    description: "进入大门，各方势力在开门前逐个登场，揭晓真正的往事和各方谋略",
    color: "#a16f52",
    capacity: 3
  },
  {
    title: "烬迹",
    subtitle: "错的那一面",
    description: "打开宝库，放出的除了故国的野心，还有沈青萝面对这些妖怪挣扎的百年，两个原本只是想在乱世中找寻安稳生活的人，为了封印邪魔，展示了惊人的意志力",
    color: "#735d91",
    capacity: 2
  },
  {
    title: "归处",
    subtitle: "门前最后一事",
    description: "宝库终于被最终封印，失去亲人的白行简，白忙一场的主角，面对白行舟沈青萝逝去的生命，还要继续生活",
    color: "#8f744e",
    capacity: 1
  }
];

const restoredJadeBlocks = [
  {
    id: "jade-opening",
    title: "茶棚演旧戏",
    summary: "开场说书人说明旧事，说书人将白家旧事讲成兄弟争妻、烈女殉情的圆满悲剧，引出争执，玉佩等关键线索",
    characters: ["player", "shen", "younger", "elder", "storyteller"],
    emotion: 1,
    emotionLabel: "",
    theory: "开场画面",
    notes: "以轻巧市井口吻开场，不用旁白宣布真相。钩子是说书人口中的空白：人人记得情债，没人说得清玉佩从何而来。"
  },
  {
    id: "jade-commission",
    title: "白堂接玉令",
    summary: "白行简表示玉佩失窃，委托玩家从废宅找到线索，取回被盗走的玉佩，弟弟白行舟在一旁行踪鬼祟的偷听。",
    characters: ["player", "younger", "elder"],
    emotion: 0,
    emotionLabel: "",
    theory: "主题呈现",
    notes: "确认主要任务为寻找玉佩，埋下白行舟异常行为的钩子"
  },
  {
    id: "jade-empty-case",
    title: "空匣与新脚印",
    summary: "玩家进入旧宅，翻找遗迹，发现白家的事情似乎没有看上去这么简单，还涉及到一些陈年旧事，同时，跟随祠堂痕迹，一路跟随到郊外",
    characters: ["player", "younger"],
    emotion: -2,
    emotionLabel: "",
    theory: "催化剂",
    notes: "明确即时目标：表面上是让玩家探索失窃玉佩，实际上是看白家旧事线索，意识到玉佩并不属于白家，同时意识到沈青萝嫁入白家一事并不简单。"
  },
  {
    id: "jade-relative",
    title: "盗玉之争",
    summary: "玩家追上沈照，沈照辩解玉佩本是沈家旧物，白家强占了白青萝和玉佩。一直偷偷跟随的白行舟出现，拆穿沈青萝早就和沈家决裂和沈家争夺沈青萝一个孤女财产，沈青萝自保加入白家之事。",
    characters: ["player", "younger", "relative"],
    emotion: 1,
    emotionLabel: "",
    theory: "争执",
    notes: ""
  },
  {
    id: "jade-purpose-clue",
    title: "何去何从",
    summary: "沈照见被拆穿，直接明示不管白行简原来开价如何，他要以一半宝库财宝分给主角，让主角支持他；白行舟则表示自己分文不取，但是绝对不会将财宝交给觊觎沈青萝的沈白两家",
    characters: ["player", "younger", "elder", "relative"],
    emotion: -2,
    emotionLabel: "",
    theory: "进入第二幕",
    notes: ""
  },
  {
    id: "jade-wary-blades",
    title: "白行舟分支",
    summary: "玩家决定和白行舟一起去探索宝库。",
    characters: ["player", "younger"],
    emotion: -1,
    emotionLabel: "",
    theory: "未标记",
    notes: ""
  },
  {
    id: "jade-vault-not-treasure",
    title: "门前争执",
    summary: "白行舟和主角走到大门前，白行舟正要开启大门，白行简出现打断了他，说玉佩谁开门就会认谁为宝库之主，白行舟执念缠身，不是可信之人，信让主角开门",
    characters: ["player", "younger", "elder"],
    emotion: 1,
    emotionLabel: "",
    theory: "未标记",
    notes: ""
  },
  {
    id: "jade-shenzhao-loses-control",
    title: "逆水行舟",
    summary: "白行舟揭开白行简谎言，说明开门之人会成为活死人，被邪魔控制，而他在上一次灾难后一直被邪魔缠身，没有丧失理智，他就是最好的开门人选。",
    characters: [],
    emotion: 0,
    emotionLabel: "",
    theory: "未标记",
    notes: ""
  },
  {
    id: "jade-parents-letter",
    title: "冥府探秘",
    summary: "白行舟打开大门，真正的宝藏（怪物）出现，白行舟努力控制怪物，让主角赶紧击杀",
    characters: ["player", "younger", "elder", "ember"],
    emotion: 0,
    emotionLabel: "",
    theory: "未标记",
    notes: ""
  },
  {
    id: "jade-handwriting",
    title: "并肩作战",
    summary: "沈青萝的意志在这几十年间也一直没有消散，和白行舟共同控制玉佩中复国的执念侵蚀，众人知道沈青萝献身真相，正是为了控制这群怪物",
    characters: ["player", "shen", "younger", "elder", "ember"],
    emotion: 0,
    emotionLabel: "",
    theory: "未标记",
    notes: ""
  },
  {
    id: "jade-old-play-ending",
    title: "结局",
    summary: "主角战胜了怪物，白行舟沈青萝二人烟消云散。主角本想找白行简算算他欺骗自己的帐，没想到白行简大方分出所有家业作为道歉，还摆出任人摆布的架势。意识到白行简机关算计想要就的人（他弟弟）已经死了，主角也不想在对他过多纠缠。离开白家，说书人依然讲着二人争一女的白家旧事，只是和开始相比已经物是人非",
    characters: ["player", "shen", "younger", "elder", "ember", "storyteller"],
    emotion: 0,
    emotionLabel: "",
    theory: "未标记",
    notes: ""
  }
];

const restoredJadeBranchNodes = [
  { id: "node-jade-opening", blockId: "jade-opening", kind: "story", lane: 0, step: 0, act: 0 },
  { id: "node-jade-commission", blockId: "jade-commission", kind: "story", lane: 0, step: 1, act: 0 },
  { id: "node-jade-empty-case", blockId: "jade-empty-case", kind: "story", lane: 0, step: 2, act: 1 },
  { id: "node-jade-relative", blockId: "jade-relative", kind: "story", lane: 0, step: 3, act: 1 },
  { id: "node-jade-purpose-clue", blockId: "jade-purpose-clue", kind: "story", lane: 0, step: 4, act: 1 },
  { id: "node-jade-wary-blades", blockId: "jade-wary-blades", kind: "story", lane: 0, step: 5, act: 2 },
  { id: "node-jade-vault-not-treasure", blockId: "jade-vault-not-treasure", kind: "story", lane: 0, step: 6, act: 2 },
  { id: "node-jade-shenzhao-loses-control", blockId: "jade-shenzhao-loses-control", kind: "story", lane: 0, step: 7, act: 2 },
  { id: "node-jade-parents-letter", blockId: "jade-parents-letter", kind: "story", lane: 0, step: 8, act: 3 },
  { id: "node-jade-handwriting", blockId: "jade-handwriting", kind: "story", lane: 0, step: 9, act: 3 },
  { id: "node-jade-old-play-ending", blockId: "jade-old-play-ending", kind: "ending", lane: 0, step: 10, act: 4 }
];

const restoredJadeBranchEdges = restoredJadeBranchNodes.slice(1).map((node, index) => ({
  id: `edge-jade-restored-${String(index + 1).padStart(2, "0")}`,
  from: restoredJadeBranchNodes[index].id,
  to: node.id,
  label: ""
}));

const STORAGE_KEY = "actcanvas.workspace.v6";
const LEGACY_STORAGE_KEY = "actcanvas.workspace.v5";
const PREVIOUS_STORAGE_KEY = "actcanvas.workspace.v4";
const OLDEST_STORAGE_KEY = "actcanvas.workspace.v3";
let workspaceLoadIssue = null;
let lastSaveError = null;
let pendingJadeUpgradeSnapshot = null;
let aiTaskTicker = null;

const AI_TASK_LOCK_MESSAGE = "AI操作中已经锁定，待上一个任务完成后才可以点击";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createDefaultActs(count = 4, capacity = 10) {
  const templates = {
    3: [
      ["建置", "日常世界与触发事件", "建立人物、目标与世界规则，并用触发事件迫使主角行动。"],
      ["对抗", "尝试、升级与最低点", "让人物不断尝试解决问题，同时提高阻力、代价与关系压力。"],
      ["终局", "最终选择与余波", "让人物以新的认知完成最后选择，并展示选择造成的余波。"]
    ],
    4: [
      ["建置", "日常世界与裂缝", "建立人物欲望、世界规则，以及即将打破平衡的第一道裂缝。"],
      ["对抗上", "进入未知领域", "主角主动越过门槛，在新规则中尝试行动并获得阶段性进展。"],
      ["对抗下", "代价与真相", "让关系、计划与自我认知同时承压，把人物推向最低点。"],
      ["终局", "选择与回响", "让人物以新的自我完成最后选择，并呈现故事的最终回响。"]
    ],
    5: [
      ["开端", "人物与秩序", "建立人物、环境与故事开始前仍然成立的秩序。"],
      ["上升", "行动与阻力", "让人物进入行动，并让每次尝试产生更大的阻力。"],
      ["转折", "真相改变方向", "用一次关键发现或失败，彻底改变故事的意义与方向。"],
      ["下坠", "代价与最低点", "让人物失去旧有依靠，被迫面对最不愿承认的事实。"],
      ["终局", "选择与新秩序", "完成最终选择，解决核心冲突，并建立故事结束后的新秩序。"]
    ]
  };
  const selected = templates[count] || templates[4];
  return Array.from({ length: count }, (_, index) => ({
    title: selected[index]?.[0] || "新篇章",
    subtitle: selected[index]?.[1] || "自定义结构",
    description: selected[index]?.[2] || "为这一幕写下它在故事中的职责。",
    color: actColors[index % actColors.length],
    capacity
  }));
}

function createCustomAct(index, capacity = 10) {
  return {
    ...(actPresets[index] || {
      title: "新篇章",
      subtitle: "自定义结构",
      description: "为这一幕写下它在故事中的职责。"
    }),
    color: actColors[index % actColors.length],
    capacity: Math.max(1, capacity)
  };
}

const jadeManagedBlockIds = new Set([
  ...legacyJadeBlocks.map((block) => block.id),
  ...jadeBlocks.map((block) => block.id),
  ...providedJadeBlocks.map((block) => block.id),
  ...restoredJadeBlocks.map((block) => block.id)
]);
const jadeManagedCharacterIds = new Set([
  ...legacyJadeCharacters.map((character) => character.id),
  ...jadeCharacters.map((character) => character.id),
  ...providedJadeCharacters.map((character) => character.id),
  ...restoredJadeCharacters.map((character) => character.id)
]);
const jadeManagedNoteIds = new Set([
  ...legacyJadeNotes.map((note) => note.id),
  ...jadeNotes.map((note) => note.id)
]);

function applyJadeStoryRevision(project) {
  if (project?.id !== "project-jade-dungeon") return false;
  if (project.contentRevision === PROVIDED_JADE_STORY_REVISION) return false;

  const canvas = project.canvases?.find((candidate) => candidate.id === "canvas-jade-branch");
  if (!canvas || canvas.type !== "branch") return false;

  const now = new Date().toISOString();

  project.logline = "一枚被传成定情信物的玉佩，实际封着一扇灾门。玩家能否看懂一个被误解百年的回头，决定守门人得到解脱还是死于执念。";
  project.storyBlocks = [
    ...clone(restoredJadeBlocks),
    ...(project.storyBlocks || []).filter((block) => !jadeManagedBlockIds.has(block.id))
  ];
  project.characters = [
    ...clone(restoredJadeCharacters),
    ...(project.characters || []).filter(
      (character) => !jadeManagedCharacterIds.has(character.id)
    )
  ];
  project.notes = (project.notes || []).filter((note) => !jadeManagedNoteIds.has(note.id));
  project.contentRevision = PROVIDED_JADE_STORY_REVISION;
  canvas.name = "玉门余烬";
  canvas.acts = clone(restoredJadeActs);
  canvas.nodes = clone(restoredJadeBranchNodes);
  canvas.edges = clone(restoredJadeBranchEdges);
  canvas.actBreaks = deriveBranchActBreaks(canvas.nodes, canvas.acts.length);
  canvas.routeSelections = {};
  canvas.updatedAt = now;
  project.updatedAt = now;
  return true;
}

function applyJadeStoryRevisionToWorkspace(workspace) {
  return (workspace.projects || []).some((project) => applyJadeStoryRevision(project));
}

const JADE_HISTORY_CANVAS_ID = "canvas-jade-history-20260612";
const JADE_HISTORY_PREFIX = "jade-history-20260612";

function addJadeHistoryCanvasFromWorkspace(sourceWorkspace) {
  const targetProject = state.projects.find((project) => project.id === "project-jade-dungeon");
  if (!targetProject || targetProject.canvases.some((canvas) => canvas.id === JADE_HISTORY_CANVAS_ID)) {
    return false;
  }

  const sourceProject = sourceWorkspace?.projects?.find(
    (project) => project.id === "project-jade-dungeon"
  );
  const sourceCanvas = sourceProject?.canvases?.find(
    (canvas) => canvas.id === "canvas-jade-branch" && canvas.type === "branch"
  );
  const currentCanvas = targetProject.canvases.find(
    (canvas) => canvas.id === "canvas-jade-branch" && canvas.type === "branch"
  );
  if (
    !sourceProject ||
    !sourceCanvas ||
    !currentCanvas ||
    (sourceCanvas.nodes?.length || 0) <= (currentCanvas.nodes?.length || 0)
  ) {
    return false;
  }

  const referencedBlockIds = new Set((sourceCanvas.nodes || []).map((node) => node.blockId));
  const blockIdMap = new Map();
  const archivedBlocks = (sourceProject.storyBlocks || [])
    .filter((block) => referencedBlockIds.has(block.id))
    .map((block) => {
      const id = `${JADE_HISTORY_PREFIX}-block-${block.id}`;
      blockIdMap.set(block.id, id);
      return {
        ...clone(block),
        id,
        notes: block.notes
          ? `【历史画布】${block.notes}`
          : "【历史画布】由原稿更新前的版本归档。"
      };
    });
  if (archivedBlocks.length !== referencedBlockIds.size) return false;

  const nodeIdMap = new Map(
    sourceCanvas.nodes.map((node) => [
      node.id,
      `${JADE_HISTORY_PREFIX}-node-${node.id}`
    ])
  );
  const edgeIdMap = new Map(
    sourceCanvas.edges.map((edge) => [
      edge.id,
      `${JADE_HISTORY_PREFIX}-edge-${edge.id}`
    ])
  );
  const archivedCanvas = {
    ...clone(sourceCanvas),
    id: JADE_HISTORY_CANVAS_ID,
    name: "玉门余烬 · 历史画布",
    nodes: sourceCanvas.nodes.map((node) => ({
      ...clone(node),
      id: nodeIdMap.get(node.id),
      blockId: blockIdMap.get(node.blockId)
    })),
    edges: sourceCanvas.edges.map((edge) => ({
      ...clone(edge),
      id: edgeIdMap.get(edge.id),
      from: nodeIdMap.get(edge.from),
      to: nodeIdMap.get(edge.to)
    })),
    routeSelections: Object.fromEntries(
      Object.entries(sourceCanvas.routeSelections || {})
        .map(([nodeId, edgeId]) => [nodeIdMap.get(nodeId), edgeIdMap.get(edgeId)])
        .filter(([nodeId, edgeId]) => nodeId && edgeId)
    ),
    createdAt: sourceCanvas.updatedAt || sourceCanvas.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    historyArchive: {
      sourceCanvasId: sourceCanvas.id,
      sourceRevision: sourceProject.contentRevision || "legacy",
      archivedAt: new Date().toISOString()
    }
  };

  targetProject.storyBlocks = [
    ...targetProject.storyBlocks.filter(
      (block) => !String(block.id).startsWith(`${JADE_HISTORY_PREFIX}-block-`)
    ),
    ...archivedBlocks
  ];
  targetProject.canvases.push(archivedCanvas);
  targetProject.updatedAt = new Date().toISOString();
  return true;
}

async function ensureJadeHistoryCanvas() {
  const project = state.projects.find((item) => item.id === "project-jade-dungeon");
  if (!project || project.canvases.some((canvas) => canvas.id === JADE_HISTORY_CANVAS_ID)) {
    return false;
  }

  const snapshots = await window.actCanvasRuntime.listSnapshots();
  const currentCanvas = project.canvases.find(
    (canvas) => canvas.id === "canvas-jade-branch" && canvas.type === "branch"
  );
  const sourceSnapshot = snapshots
    .map((snapshot) => {
      const sourceProject = snapshot.document?.projects?.find(
        (item) => item.id === "project-jade-dungeon"
      );
      const sourceCanvas = sourceProject?.canvases?.find(
        (canvas) => canvas.id === "canvas-jade-branch" && canvas.type === "branch"
      );
      return {
        snapshot,
        nodeCount: sourceCanvas?.nodes?.length || 0
      };
    })
    .filter(({ nodeCount }) => nodeCount > (currentCanvas?.nodes?.length || 0))
    .sort((left, right) => right.nodeCount - left.nodeCount)[0]?.snapshot;
  if (!sourceSnapshot || !addJadeHistoryCanvasFromWorkspace(sourceSnapshot.document)) {
    return false;
  }

  loadActiveProject();
  render();
  if (persistState()) await window.actCanvasRuntime.flush();
  showToast("已从更新前快照恢复“玉门余烬 · 历史画布”");
  return true;
}

function createSeedProject() {
  const storyBlocks = clone(restoredJadeBlocks);
  const canvas = {
    id: "canvas-jade-branch",
    name: "玉门余烬",
    type: "branch",
    acts: clone(restoredJadeActs),
    nodes: clone(restoredJadeBranchNodes),
    edges: clone(restoredJadeBranchEdges),
    actBreaks: deriveBranchActBreaks(restoredJadeBranchNodes, restoredJadeActs.length),
    routeSelections: {},
    createdAt: "2026-06-10T00:00:00.000Z",
    updatedAt: new Date().toISOString()
  };
  return {
    id: "project-jade-dungeon",
    name: "玉佩副本",
    logline: "一枚被传成定情信物的玉佩，实际封着一扇灾门。玩家能否看懂一个被误解百年的回头，决定守门人得到解脱还是死于执念。",
    storyBlocks,
    canvases: [canvas],
    activeCanvasId: canvas.id,
    characters: clone(restoredJadeCharacters),
    notes: [],
    contentRevision: PROVIDED_JADE_STORY_REVISION,
    createdAt: "2026-06-10T00:00:00.000Z",
    updatedAt: new Date().toISOString()
  };
}

function createLinearCanvas(name, acts = createDefaultActs(), blockIds = []) {
  return {
    id: `canvas-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    type: "linear",
    acts: clone(acts),
    placements: blockIds.map((blockId, index) => ({
      id: `placement-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
      blockId,
      act: 0,
      order: index
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function createEmptyGameModule() {
  const worldMapId = createId("game-map-world");
  return {
    activeMapId: worldMapId,
    world: {
      overview: "",
      history: {
        summary: "",
        eras: []
      },
      maps: [
        {
          id: worldMapId,
          parentId: null,
          level: "world",
          timeSlice: "",
          name: "世界地图",
          description: "",
          points: []
        }
      ]
    }
  };
}

function createGameProject(name = "未命名游戏文案", logline = "") {
  const now = new Date().toISOString();
  const firstCanvas = createLinearCanvas("主线剧情画板", createDefaultActs(4, 10));
  return {
    id: createId("game"),
    name,
    logline,
    storyBlocks: [],
    canvases: [firstCanvas],
    activeCanvasId: firstCanvas.id,
    characters: [],
    notes: [],
    game: createEmptyGameModule(),
    createdAt: now,
    updatedAt: now
  };
}

function createWesternHistoryTemplate() {
  const now = new Date().toISOString();
  return {
    id: "template-western-history",
    name: "欧美历史参考",
    summary: "以欧洲与美洲真实历史切片，建立世界观、时代与地图资料的起点。",
    content: "将真实历史中的迁徙、联盟、城市化、帝国公民权、宗教共同体、海上扩张、殖民制度、疫病生态、强制劳役、边疆混合社会与身份分层，抽象为世界观机制。\n\n适用于：世界观底座、历史时代条目、时间切片地图与评审资料。",
    preset: "western-history",
    createdAt: now,
    updatedAt: now
  };
}

function ensureWorkspaceTemplates(templates) {
  const list = Array.isArray(templates) ? templates : [];
  const hasWesternReference = list.some((template) => template?.preset === "western-history");
  return hasWesternReference ? list : [createWesternHistoryTemplate(), ...list];
}

const WESTERN_HISTORY_REFERENCE = {
  overview: `【欧美历史参考层】
本项目当前采用真实欧美历史作为世界观底座，不把任何真实民族、人群或文明预设成物种。后续如果要做人类、兽人、精灵等多物种设定，只从这些历史机制中抽象：迁徙、联盟、城市化、帝国公民权、宗教共同体、海上扩张、殖民制度、疫病生态、强制劳役、边疆混合社会与身份分层。

核心地理轴：欧亚草原 → 地中海 → 北海/波罗的海 → 大西洋 → 北美林地与平原 → 中美洲城邦 → 安第斯高山帝国。核心冲突不是“血统天性”，而是地理条件、技术体系、制度能力、贸易路径和灾难冲击。`,
  historySummary: `【真实历史时间切片：欧洲与美洲参考】
1. 公元前4000-前1000：印欧语系扩散与印伊/雅利安分化。这里“雅利安”仅按历史学和语言学语境使用，主要指古代印度-伊朗人群自称 arya / airya，不采用近现代种族主义含义。可参考草原迁徙、马匹、战车、祭司诗歌、父系战士集团与语言扩散。
2. 公元前1000-前338：拉丁人、希腊人、伊特鲁里亚人、凯尔特人与早期意大利诸城邦。拉丁人最初是拉提乌姆地区的意大利族群，罗马只是拉丁城市之一；罗马扩张后，“拉丁”逐渐从民族/语言身份转向法律与文化身份。
3. 公元前338-公元476：罗马共和国与罗马帝国。罗马人不等于单一血缘民族：早期有拉丁罗马人、意大利同盟者；帝国时期有行省罗马公民、被拉丁化的高卢/伊比利亚/北非城市精英、希腊化东方臣民、军队中的日耳曼或其他边疆人群。
4. 公元300-900：晚期罗马崩解与欧洲民族大迁徙。日耳曼诸部、哥特、法兰克、汪达尔、伦巴第、盎格鲁-撒克逊、早期斯拉夫、匈人与阿瓦尔等进入旧罗马边疆，形成后罗马王国、封建前身与混合身份。
5. 公元793-1100：诺斯/维京海路时代。斯堪的纳维亚人沿北海、波罗的海、河流与北大西洋进行掠夺、贸易、定居和雇佣兵活动，形成诺曼、罗斯、都柏林、冰岛、格陵兰和北美短期据点等网络。
6. 公元1000-1450：中世纪欧洲的封建、教会、城市与边疆。拉丁基督教世界、拜占庭/希腊东方、伊斯兰地中海、汉萨与意大利城邦贸易共同塑造欧洲，不是单线“民族国家”历史。
7. 公元前2000-1492：前哥伦布美洲。北美有林地、平原、密西西比文化和易洛魁等联盟传统；中美洲有奥尔梅克、玛雅、特奥蒂瓦坎、阿兹特克/墨西加等城市与神权体系；安第斯有奇穆、印加等高山行政和道路网络。
8. 1492-1700：大航海、征服与哥伦布大交换。西班牙、葡萄牙、法国、英国、荷兰等跨大西洋扩张；天花、麻疹、流感等旧大陆疾病对美洲人口造成毁灭性冲击；马、牛、猪、甘蔗、小麦与美洲玉米、马铃薯、番茄、烟草等重组生态与经济。
9. 1500-1900：殖民地、奴隶贸易、混血社会与边疆国家。美洲形成半岛人、克里奥尔人、梅斯蒂索、原住民、非洲被奴役者及其后裔等复杂等级；北美定居殖民扩张持续挤压原住民土地，后期出现强制迁移、保留地和民族国家边疆治理。`,
  eras: [
    {
      id: "hist-ref-indo-european",
      title: "印欧语系扩散与印伊/雅利安分化",
      period: "约公元前4000-前1000",
      summary: "草原迁徙、马匹、战车、祭司诗歌与语言扩散，为后续欧洲、伊朗和南亚诸语言文化提供远源参考。",
      events: [
        {
          id: "hist-ref-indo-european-1",
          title: "草原迁徙网络",
          time: "约公元前4000-前2000",
          description: "以欧亚草原为轴的迁徙和语言扩散，适合作为古老游牧联盟与马车贵族的历史底稿。"
        },
        {
          id: "hist-ref-indo-european-2",
          title: "印伊/雅利安分化",
          time: "约公元前2000以后",
          description: "“雅利安”在此指古代印度-伊朗人群自称与语言文化传统，不使用近现代种族主义含义。"
        }
      ]
    },
    {
      id: "hist-ref-latin-rome",
      title: "拉丁人与罗马身份扩张",
      period: "公元前1000-公元476",
      summary: "从拉提乌姆的拉丁城市，到共和国、帝国、公民权和罗马化；罗马人是政治身份、法律身份与文化身份的长期扩张。",
      events: [
        {
          id: "hist-ref-latin-rome-1",
          title: "拉丁同盟与罗马扩张",
          time: "公元前1千纪-前338",
          description: "罗马最初是拉丁城市之一，击败并吸纳拉丁同盟后，拉丁身份逐步法律化。"
        },
        {
          id: "hist-ref-latin-rome-2",
          title: "帝国公民权与行省罗马人",
          time: "公元前27-公元476",
          description: "罗马人包括意大利人、行省精英、退伍军人、自由民、希腊化东方臣民与边疆军人，不是单一血缘群体。"
        }
      ]
    },
    {
      id: "hist-ref-migration-period",
      title: "民族大迁徙与后罗马王国",
      period: "公元300-900",
      summary: "罗马边疆压力、日耳曼诸部迁徙、斯拉夫扩张、匈人/阿瓦尔等草原力量，共同重组欧洲政治地图。",
      events: [
        {
          id: "hist-ref-migration-period-1",
          title: "哥特、法兰克、汪达尔等进入帝国世界",
          time: "公元4-6世纪",
          description: "许多群体以同盟军、移民、征服者或定居者身份进入旧罗马边疆，形成混合王国。"
        },
        {
          id: "hist-ref-migration-period-2",
          title: "斯拉夫扩张与东欧重组",
          time: "公元6-9世纪",
          description: "斯拉夫语群扩展到中东欧与巴尔干，为后续东欧文化区提供基础。"
        }
      ]
    },
    {
      id: "hist-ref-viking",
      title: "诺斯/维京海路时代",
      period: "约公元793-1100",
      summary: "斯堪的纳维亚海路把北海、波罗的海、英伦、法兰西、罗斯、冰岛、格陵兰和北美短期据点连成网络。",
      events: [
        {
          id: "hist-ref-viking-1",
          title: "长船与浅水河道",
          time: "公元8-11世纪",
          description: "船只技术让掠夺、贸易、雇佣兵和定居能沿海岸与河流迅速发生。"
        },
        {
          id: "hist-ref-viking-2",
          title: "从海盗到定居者",
          time: "公元9-11世纪",
          description: "诺曼底、都柏林、基辅罗斯等体现了掠夺者转为统治者和贸易中介的过程。"
        }
      ]
    },
    {
      id: "hist-ref-pre-columbian",
      title: "前哥伦布美洲多中心文明",
      period: "公元前2000-1492",
      summary: "北美林地/平原联盟、中美洲城市神权、安第斯高山行政与道路网络并存，不是单一“落后土著”叙事。",
      events: [
        {
          id: "hist-ref-pre-columbian-1",
          title: "中美洲城市与祭祀政治",
          time: "约公元前2000-1500s",
          description: "奥尔梅克、玛雅、特奥蒂瓦坎、阿兹特克/墨西加等形成城市、历法、贸易、战争和宗教权力。"
        },
        {
          id: "hist-ref-pre-columbian-2",
          title: "安第斯道路与高山行政",
          time: "约公元1200-1530s",
          description: "印加帝国依靠道路、驿站、仓储和高山生态带统合广阔区域。"
        }
      ]
    },
    {
      id: "hist-ref-columbian-exchange",
      title: "大航海、殖民与哥伦布大交换",
      period: "1492-1700",
      summary: "跨大西洋接触带来征服、传教、疾病、作物、牲畜、矿山和强制劳动制度，重组欧洲、美洲和非洲。",
      events: [
        {
          id: "hist-ref-columbian-exchange-1",
          title: "旧大陆疾病冲击美洲",
          time: "1492以后",
          description: "天花、麻疹、流感等疾病与战争、劳役叠加，导致许多美洲社群人口剧烈下降。"
        },
        {
          id: "hist-ref-columbian-exchange-2",
          title: "作物、牲畜与生态重组",
          time: "16-18世纪",
          description: "马、牛、猪、小麦、甘蔗进入美洲；玉米、马铃薯、番茄、烟草等进入旧大陆。"
        }
      ]
    },
    {
      id: "hist-ref-colonial-frontier",
      title: "殖民等级、奴隶贸易与边疆国家",
      period: "1500-1900",
      summary: "殖民地社会形成法律身份、肤色/出身等级、被迫迁徙、边疆战争和新民族国家。",
      events: [
        {
          id: "hist-ref-colonial-frontier-1",
          title: "卡斯塔与殖民等级",
          time: "16-18世纪",
          description: "西属美洲等地形成半岛人、克里奥尔人、梅斯蒂索、原住民、非洲被奴役者等复杂身份层级。"
        },
        {
          id: "hist-ref-colonial-frontier-2",
          title: "北美扩张与原住民迁移",
          time: "18-19世纪",
          description: "定居殖民和民族国家扩张持续压缩原住民土地，保留地、条约和强制迁移成为重要历史机制。"
        }
      ]
    }
  ],
  mapDescription: `【历史参考图说明】
这张图不是精确地理地图，而是世界观设计用的“时空机制图”：左侧为美洲，右侧为欧洲/旧大陆，中间为大西洋接触带。地图点标记真实历史参考区：印欧草原、拉丁-罗马核心、凯尔特西缘、日耳曼/斯拉夫/诺斯欧洲、北美林地与平原、中美洲、安第斯、大西洋交换和被迫迁徙。`,
  points: [
    { id: "hist-ref-point-steppe", name: "欧亚草原：印欧/印伊-雅利安远源", x: 0.64, y: 0.26, kind: "region", description: "参考印欧语系扩散、草原迁徙、马匹与战车文化。“雅利安”在此仅指古代印度-伊朗自称和语言文化语境。" },
    { id: "hist-ref-point-rome", name: "拉提乌姆-罗马：拉丁人与帝国公民权", x: 0.56, y: 0.48, kind: "faction", description: "拉丁人最初是意大利拉提乌姆地区族群；罗马从拉丁城市扩张为共和国和帝国，罗马人身份逐渐政治化、法律化、行省化。" },
    { id: "hist-ref-point-celts", name: "凯尔特西缘：高地、岛屿与边缘化", x: 0.46, y: 0.38, kind: "region", description: "参考高卢、不列颠、爱尔兰及欧洲西缘的凯尔特语文化与罗马/日耳曼扩张下的退守、混合和地方化。" },
    { id: "hist-ref-point-germanic", name: "日耳曼森林与北海边疆", x: 0.53, y: 0.32, kind: "region", description: "参考法兰克、哥特、撒克逊、汪达尔等日耳曼群体进入罗马边疆并建立后罗马王国。" },
    { id: "hist-ref-point-slavic", name: "东欧平原：斯拉夫扩张", x: 0.68, y: 0.36, kind: "region", description: "参考早期斯拉夫语群在中东欧、东欧和巴尔干的扩展，以及与拜占庭、草原力量和后续国家形成的关系。" },
    { id: "hist-ref-point-norse", name: "斯堪的纳维亚：诺斯/维京海路", x: 0.5, y: 0.18, kind: "event", description: "参考维京时代的长船、掠夺、贸易、定居、雇佣兵和北大西洋探索。" },
    { id: "hist-ref-point-north-america", name: "北美林地与平原联盟", x: 0.18, y: 0.38, kind: "region", description: "参考北美林地、平原、密西西比文化和易洛魁等联盟传统：地形知识、议会、贸易、战争和后期马匹改变。" },
    { id: "hist-ref-point-mesoamerica", name: "中美洲：玛雅、阿兹特克/墨西加等城市文明", x: 0.19, y: 0.6, kind: "faction", description: "参考中美洲城市、历法、玉米农业、神权政治、战争俘虏、黑曜石武器和西班牙征服前后的联盟博弈。" },
    { id: "hist-ref-point-andes", name: "安第斯：印加与高山行政", x: 0.23, y: 0.78, kind: "faction", description: "参考安第斯高山生态、梯田、道路、仓储、驿站和印加帝国的集中行政。" },
    { id: "hist-ref-point-atlantic", name: "大西洋接触带：殖民、疾病与作物交换", x: 0.36, y: 0.54, kind: "event", description: "1492年后欧洲、美洲、非洲被海路连接；疾病、作物、牲畜、贵金属、强制劳动与殖民制度共同重组世界。" },
    { id: "hist-ref-point-forced-migration", name: "大西洋被迫迁徙与奴隶贸易", x: 0.41, y: 0.7, kind: "event", description: "殖民经济与种植园体系推动大规模非洲人口被迫迁徙到美洲，形成殖民等级、混合社会与长期创伤。" }
  ],
  vectorDrawing: {
    width: 100,
    height: 100,
    shapes: [
      { id: "hist-ref-shape-americas", kind: "polygon", color: "#4f8f78", fill: "#9dbb88", points: [{ x: 10, y: 24 }, { x: 24, y: 30 }, { x: 27, y: 52 }, { x: 20, y: 86 }, { x: 12, y: 75 }, { x: 8, y: 48 }] },
      { id: "hist-ref-shape-europe", kind: "polygon", color: "#4e83c7", fill: "#c9b48d", points: [{ x: 44, y: 16 }, { x: 72, y: 20 }, { x: 78, y: 48 }, { x: 62, y: 66 }, { x: 42, y: 54 }] },
      { id: "hist-ref-shape-steppe", kind: "polygon", color: "#c39a38", fill: "#d8ca83", points: [{ x: 62, y: 18 }, { x: 90, y: 20 }, { x: 86, y: 36 }, { x: 64, y: 34 }] },
      { id: "hist-ref-route-atlantic", kind: "path", color: "#a45045", points: [{ x: 55, y: 50 }, { x: 45, y: 50 }, { x: 35, y: 53 }, { x: 22, y: 57 }] },
      { id: "hist-ref-route-viking", kind: "path", color: "#7458d8", points: [{ x: 50, y: 18 }, { x: 40, y: 15 }, { x: 30, y: 20 }, { x: 20, y: 26 }] },
      { id: "hist-ref-label-old", kind: "label", color: "#2d4d6e", x: 60, y: 13, text: "EUROPE" },
      { id: "hist-ref-label-new", kind: "label", color: "#2f654f", x: 18, y: 42, text: "AMERICAS" },
      { id: "hist-ref-label-atlantic", kind: "label", color: "#8b5e22", x: 37, y: 47, text: "ATLANTIC" },
      { id: "hist-ref-marker-rome", kind: "marker", color: "#a45045", x: 56, y: 48 },
      { id: "hist-ref-marker-meso", kind: "marker", color: "#7458d8", x: 19, y: 60 },
      { id: "hist-ref-marker-andes", kind: "marker", color: "#769616", x: 23, y: 78 }
    ]
  }
};

const WESTERN_HISTORY_TIME_MAPS = [
  {
    id: "hist-ref-map-indo-european",
    timeSlice: "约公元前4000-前1000",
    name: "印欧扩散与雅利安语境",
    description:
      "草原迁徙、马匹、战车、祭司诗歌与印伊/雅利安自称语境。这里的“雅利安”只作为古代印度-伊朗语言文化概念使用。",
    pointIds: ["hist-ref-point-steppe"],
    vectorShapeIds: ["hist-ref-shape-europe", "hist-ref-shape-steppe", "hist-ref-label-old"]
  },
  {
    id: "hist-ref-map-latin-rome",
    timeSlice: "公元前1000-公元476",
    name: "拉丁人、地中海与罗马世界",
    description:
      "从拉提乌姆的拉丁城市，到共和国、帝国、公民权和行省罗马人。罗马人是长期扩张出的法律、政治和文化身份。",
    pointIds: ["hist-ref-point-rome", "hist-ref-point-celts", "hist-ref-point-steppe"],
    vectorShapeIds: ["hist-ref-shape-europe", "hist-ref-shape-steppe", "hist-ref-label-old", "hist-ref-marker-rome"]
  },
  {
    id: "hist-ref-map-migration-viking",
    timeSlice: "公元300-1100",
    name: "民族大迁徙与诺斯海路",
    description:
      "日耳曼诸部、斯拉夫扩张、草原压力与诺斯/维京海路共同重组后罗马欧洲。关注迁徙、同盟军、定居、掠夺和贸易网络。",
    pointIds: [
      "hist-ref-point-germanic",
      "hist-ref-point-slavic",
      "hist-ref-point-norse",
      "hist-ref-point-celts"
    ],
    vectorShapeIds: ["hist-ref-shape-europe", "hist-ref-route-viking", "hist-ref-label-old"]
  },
  {
    id: "hist-ref-map-pre-columbian",
    timeSlice: "公元前2000-1492",
    name: "前哥伦布美洲多中心文明",
    description:
      "北美林地/平原联盟、中美洲城市神权、安第斯高山行政并存。不要写成单一落后叙事，要保留多中心、地理差异和制度复杂性。",
    pointIds: ["hist-ref-point-north-america", "hist-ref-point-mesoamerica", "hist-ref-point-andes"],
    vectorShapeIds: [
      "hist-ref-shape-americas",
      "hist-ref-label-new",
      "hist-ref-marker-meso",
      "hist-ref-marker-andes"
    ]
  },
  {
    id: "hist-ref-map-atlantic-contact",
    timeSlice: "1492-1700",
    name: "大航海、征服与哥伦布大交换",
    description:
      "欧洲、美洲、非洲被大西洋航线连接。疾病、作物、牲畜、金银、强制劳动与殖民制度共同重组世界。",
    pointIds: [
      "hist-ref-point-atlantic",
      "hist-ref-point-rome",
      "hist-ref-point-mesoamerica",
      "hist-ref-point-andes",
      "hist-ref-point-forced-migration"
    ],
    vectorShapeIds: [
      "hist-ref-shape-americas",
      "hist-ref-shape-europe",
      "hist-ref-route-atlantic",
      "hist-ref-label-old",
      "hist-ref-label-new",
      "hist-ref-label-atlantic"
    ]
  },
  {
    id: "hist-ref-map-colonial-frontier",
    timeSlice: "1700-1900",
    name: "殖民边疆、奴隶贸易与新国家",
    description:
      "殖民地等级、克里奥尔人/梅斯蒂索身份、非洲被迫迁徙、北美定居扩张、原住民土地压缩与民族国家边疆治理。",
    pointIds: [
      "hist-ref-point-forced-migration",
      "hist-ref-point-north-america",
      "hist-ref-point-atlantic",
      "hist-ref-point-mesoamerica"
    ],
    vectorShapeIds: [
      "hist-ref-shape-americas",
      "hist-ref-route-atlantic",
      "hist-ref-label-new",
      "hist-ref-label-atlantic"
    ]
  }
];

function deriveBranchActBreaks(nodes, actCount) {
  if (actCount <= 1) return [];
  const maxStep = Math.max(-1, ...nodes.map((node) => node.step || 0));
  let previous = 0;
  return Array.from({ length: actCount - 1 }, (_, breakIndex) => {
    const nextAct = breakIndex + 1;
    const matchingSteps = nodes
      .filter((node) => Number(node.act || 0) >= nextAct)
      .map((node) => Number(node.step || 0));
    const boundary = matchingSteps.length
      ? Math.min(...matchingSteps)
      : Math.min(maxStep + 1, previous + 1);
    previous = Math.max(previous, boundary);
    return previous;
  });
}

function createBranchCanvas(name, acts = createDefaultActs(), nodes = [], edges = []) {
  return {
    id: `canvas-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    type: "branch",
    acts: clone(acts),
    nodes: clone(nodes),
    edges: clone(edges),
    actBreaks: deriveBranchActBreaks(nodes, acts.length),
    routeSelections: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function sortedOutgoingEdges(nodes, edges, sourceId) {
  return edges
    .filter((edge) => edge.from === sourceId)
    .sort((a, b) => {
      const nodeA = nodes.find((node) => node.id === a.to);
      const nodeB = nodes.find((node) => node.id === b.to);
      return (nodeA?.lane || 0) - (nodeB?.lane || 0);
    });
}

function graphHasPath(edges, sourceId, targetId, ignoredNodeId = null) {
  const visited = new Set();
  const queue = [sourceId];
  while (queue.length) {
    const current = queue.shift();
    if (current === targetId) return true;
    if (visited.has(current) || current === ignoredNodeId) continue;
    visited.add(current);
    edges
      .filter((edge) => edge.from === current && edge.to !== ignoredNodeId)
      .forEach((edge) => queue.push(edge.to));
  }
  return false;
}

function removeBranchNodeAndReconnect(branchData, nodeId) {
  const nodes = branchData.nodes || [];
  const edges = branchData.edges || [];
  const routeSelections = { ...(branchData.routeSelections || {}) };
  const incoming = edges.filter((edge) => edge.to === nodeId);
  const outgoing = sortedOutgoingEdges(nodes, edges, nodeId);
  const selectedOutgoing =
    outgoing.find((edge) => edge.id === routeSelections[nodeId]) || outgoing[0] || null;
  const keptEdges = edges.filter((edge) => edge.from !== nodeId && edge.to !== nodeId);
  const bridges = [];
  if (incoming.length === 1 && outgoing.length === 1) {
    const incomingEdge = incoming[0];
    const outgoingEdge = outgoing[0];
    const createsCycle = graphHasPath(keptEdges, outgoingEdge.to, incomingEdge.from, nodeId);
    if (incomingEdge.from !== outgoingEdge.to && !createsCycle) {
      const bridge = {
        id: `edge-bridge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        from: incomingEdge.from,
        to: outgoingEdge.to,
        label: outgoingEdge.label || incomingEdge.label || ""
      };
      bridges.push(bridge);
      if (routeSelections[incomingEdge.from] === incomingEdge.id) {
        routeSelections[incomingEdge.from] = bridge.id;
      }
    }
  }

  incoming.forEach((incomingEdge) => {
    if (routeSelections[incomingEdge.from] === incomingEdge.id && !bridges.length) {
      delete routeSelections[incomingEdge.from];
    }
  });

  delete routeSelections[nodeId];
  const nextEdges = [...keptEdges, ...bridges];
  Object.keys(routeSelections).forEach((sourceId) => {
    if (!nextEdges.some((edge) => edge.id === routeSelections[sourceId])) {
      delete routeSelections[sourceId];
    }
  });

  branchData.nodes = nodes.filter((node) => node.id !== nodeId);
  branchData.edges = nextEdges;
  branchData.routeSelections = routeSelections;
  return {
    preferredNodeId: selectedOutgoing?.to || outgoing[0]?.to || incoming[0]?.from || null
  };
}

function dedupeCanvasBlocks(canvas) {
  if (canvas.type === "linear") {
    const seen = new Set();
    canvas.placements = (canvas.placements || []).filter((placement) => {
      if (!placement.blockId || seen.has(placement.blockId)) return false;
      seen.add(placement.blockId);
      return true;
    });
    return;
  }
  const seen = new Set();
  [...(canvas.nodes || [])]
    .sort((a, b) => a.step - b.step || a.lane - b.lane)
    .forEach((node) => {
      if (!node.blockId || seen.has(node.blockId)) {
        removeBranchNodeAndReconnect(canvas, node.id);
        return;
      }
      seen.add(node.blockId);
    });
}

function migrateProject(project) {
  if (Array.isArray(project.canvases)) {
    project.storyBlocks = Array.isArray(project.storyBlocks) ? project.storyBlocks : [];
    project.canvases.forEach((canvas) => {
      canvas.type = canvas.type || "linear";
      canvas.acts = canvas.acts || createDefaultActs();
      if (canvas.type === "linear") canvas.placements = canvas.placements || [];
      if (canvas.type === "branch") {
        canvas.nodes = canvas.nodes || [];
        canvas.edges = canvas.edges || [];
        canvas.actBreaks = Array.isArray(canvas.actBreaks)
          ? canvas.actBreaks
          : deriveBranchActBreaks(canvas.nodes, canvas.acts.length);
        canvas.routeSelections = canvas.routeSelections || {};
      }
      dedupeCanvasBlocks(canvas);
    });
    project.activeCanvasId =
      project.canvases.find((canvas) => canvas.id === project.activeCanvasId)?.id ||
      project.canvases[0]?.id ||
      null;
    return project;
  }

  const legacyBlocks = clone(project.blocks || []);
  project.storyBlocks = legacyBlocks.map(({ act, placementId, ...block }) => block);
  const canvas = createLinearCanvas(
    "正式线性稿",
    project.acts || createDefaultActs(),
    legacyBlocks.map((block) => block.id)
  );
  canvas.placements = legacyBlocks.map((block, index) => ({
    id: `placement-${block.id}-${index}`,
    blockId: block.id,
    act: Number.isInteger(block.act) ? block.act : 0,
    order: index
  }));
  project.canvases = [canvas];
  project.activeCanvasId = canvas.id;
  delete project.acts;
  delete project.blocks;
  return project;
}

function loadWorkspace() {
  const vaultState = window.actCanvasRuntime?.vault?.getState?.();
  if (vaultState?.connection === "reconnect-required") {
    const persistedWorkspace = window.actCanvasRuntime?.initialWorkspace;
    if (persistedWorkspace) {
      try {
        const migrated = window.actCanvasRuntime.migrate(persistedWorkspace);
        const validation = window.actCanvasRuntime.validate(migrated);
        if (validation.valid) {
          return migrated;
        }
      } catch {
        // fall through to reconnect empty state
      }
    }
    workspaceLoadIssue = {
      type: "vault-reconnect",
      source: "vault",
      key: "reconnect-required",
      raw: "",
      message: vaultState.vaultDirectoryName
        ? `Vault 目录「${vaultState.vaultDirectoryName}」需要重新授权；重连前不会保存任何更改。`
        : "Vault 需要重新授权；重连前不会保存任何更改。"
    };
    return {
      schemaVersion: 8,
      revision: 0,
      activeProjectId: null,
      projects: [],
      activeGameProjectId: null,
      gameProjects: []
    };
  }

  const persistedWorkspace = window.actCanvasRuntime?.initialWorkspace;
  if (persistedWorkspace) {
    try {
      const migrated = window.actCanvasRuntime.migrate(persistedWorkspace);
      const validation = window.actCanvasRuntime.validate(migrated);
      if (!validation.valid) {
        throw new Error(validation.issues.slice(0, 3).map((issue) => issue.message).join("；"));
      }
      const beforeJadeUpgrade = clone(migrated);
      if (applyJadeStoryRevisionToWorkspace(migrated)) {
        const upgradedValidation = window.actCanvasRuntime.validate(migrated);
        if (!upgradedValidation.valid) {
          throw new Error(
            upgradedValidation.issues.slice(0, 3).map((issue) => issue.message).join("；")
          );
        }
        pendingJadeUpgradeSnapshot = beforeJadeUpgrade;
      }
      return migrated;
    } catch (error) {
      workspaceLoadIssue = {
        type: "corrupt",
        source: "indexeddb",
        key: "current",
        raw: JSON.stringify(persistedWorkspace, null, 2),
        message: `无法读取 IndexedDB 工作区：${error?.message || "数据格式无效"}`
      };
      return {
        schemaVersion: 8,
        revision: 0,
        activeProjectId: null,
        projects: [],
        activeGameProjectId: null,
        gameProjects: []
      };
    }
  }

  const storageKeys = [STORAGE_KEY, LEGACY_STORAGE_KEY, PREVIOUS_STORAGE_KEY, OLDEST_STORAGE_KEY];
  for (const key of storageKeys) {
    let stored;
    try {
      stored = localStorage.getItem(key);
    } catch (error) {
      workspaceLoadIssue = {
        type: "storage",
        source: "localStorage",
        key,
        raw: "",
        message: `浏览器拒绝读取本地存储：${error?.message || "未知错误"}`
      };
        return {
          schemaVersion: 8,
          revision: 0,
          activeProjectId: null,
          projects: [],
          activeGameProjectId: null,
          gameProjects: []
        };
    }
    if (!stored) continue;

    try {
      const parsed = JSON.parse(stored);
      const migrated = window.actCanvasRuntime.migrate(parsed);
      const validation = window.actCanvasRuntime.validate(migrated);
      if (!validation.valid) {
        throw new Error(validation.issues.slice(0, 3).map((issue) => issue.message).join("；"));
      }
      const beforeJadeUpgrade = clone(migrated);
      if (applyJadeStoryRevisionToWorkspace(migrated)) {
        const upgradedValidation = window.actCanvasRuntime.validate(migrated);
        if (!upgradedValidation.valid) {
          throw new Error(
            upgradedValidation.issues.slice(0, 3).map((issue) => issue.message).join("；")
          );
        }
        pendingJadeUpgradeSnapshot = beforeJadeUpgrade;
      }
      return migrated;
    } catch (error) {
      workspaceLoadIssue = {
        type: "corrupt",
        source: "localStorage",
        key,
        raw: stored,
        message: `无法解析 ${key}：${error?.message || "数据格式无效"}`
      };
      return {
        schemaVersion: 8,
        revision: 0,
        activeProjectId: null,
        projects: [],
        activeGameProjectId: null,
        gameProjects: []
      };
    }
  }

  const project = createSeedProject();
  return {
    schemaVersion: 8,
    revision: 0,
    activeProjectId: project.id,
    projects: [project],
    activeGameProjectId: null,
    gameProjects: []
  };
}

const workspaceData = loadWorkspace();

const state = {
  schemaVersion: Number(workspaceData.schemaVersion || 8),
  revision: Number(workspaceData.revision || 0),
  projects: workspaceData.projects,
  activeProjectId: workspaceData.activeProjectId || workspaceData.projects[0]?.id || null,
  gameProjects: workspaceData.gameProjects || [],
  activeGameProjectId:
    workspaceData.activeGameProjectId || workspaceData.gameProjects?.[0]?.id || null,
  templates: ensureWorkspaceTemplates(workspaceData.templates),
  activeTemplateId:
    workspaceData.activeTemplateId || ensureWorkspaceTemplates(workspaceData.templates)[0]?.id || null,
  activeCanvasId: null,
  acts: [],
  blocks: [],
  branchNodes: [],
  branchEdges: [],
  branchActBreaks: [],
  branchRouteSelections: {},
  characters: [],
  notes: [],
  section: "home",
  workspaceMode: "home",
  // 初始空间按现有项目类型推断：优先戏剧作品，其次游戏文案，否则模板库。
  hubSpace: workspaceData.projects?.length
    ? "story"
    : workspaceData.gameProjects?.length
      ? "game"
      : "templates",
  expandedNav: new Set(),
  // 会话级：被用户折叠的一级空间集合（默认全部展开，不持久化进 WorkspaceDocument）。
  collapsedSpaces: new Set(),
  gameSection: "base",
  templateSection: "overview",
  view: "mid",
  canvasMode: "visual",
  docDirty: false,
  docModeBySection: {},
  canvasFloatCollapsed: false,
  canvasFloatPosition: null,
  canvasFloatSize: null,
  focusedAct: 0,
  zoom: 1,
  activeLayer: null,
  characterFilter: null,
  editingId: null,
  editingBranchNodeId: null,
  editingActIndex: null,
  editingCharacterId: null,
  editingNoteId: null,
  deletingProjectId: null,
  deletingProjectKind: "story",
  deletingCanvasId: null,
  deletingBlockId: null,
  bulkSelectionSection: null,
  selectedBlockIds: [],
  selectedCharacterIds: [],
  selectedBranchNodeId: null,
  activeGameMapPointId: null,
  branchNodeSource: "new",
  choiceSourceNodeId: null,
  canvasDraftType: "linear",
  projectModalMode: "create",
  aiSourceCanvasId: null,
  aiScope: "branch-full",
  aiConfigDraft: null,
  aiStatus: "idle",
  aiStatusMessage: "",
  aiTaskMinimized: false,
  aiTaskStartedAt: null,
  aiTaskSourceProjectId: null,
  aiTaskSourceCanvasId: null,
  aiTaskResultProjectId: null,
  aiTaskResultCanvasId: null,
  draggingId: null,
  draggingBranchNodeId: null,
  history: [],
  redoHistory: [],
  recoveryRequired: Boolean(workspaceLoadIssue)
};

const gameSectionLabels = {
  base: "项目与世界观",
  map: "地图",
  characters: "人物",
  story: "剧情"
};

function isGameWorkspaceActive() {
  return state.workspaceMode === "workbench" && state.section === "game";
}

function normalizeGameSection() {
  if (!gameSectionLabels[state.gameSection]) state.gameSection = "base";
  return state.gameSection;
}

function currentProject() {
  return state.projects.find((project) => project.id === state.activeProjectId) || null;
}

function currentGameProject() {
  return state.gameProjects.find((project) => project.id === state.activeGameProjectId) || null;
}

// 纠正活动选择：当 activeXxxId 失效（被删除/导入后不一致）但列表非空时，
// 显式选回首项并写回 state，避免每次渲染隐式回退到 [0] 写错项目。
function ensureActiveSelections() {
  if (state.projects.length) {
    if (!state.projects.some((project) => project.id === state.activeProjectId)) {
      state.activeProjectId = state.projects[0].id;
      loadActiveProject();
    }
  } else if (state.activeProjectId !== null) {
    state.activeProjectId = null;
    loadActiveProject();
  }
  if (state.gameProjects.length) {
    if (!state.gameProjects.some((project) => project.id === state.activeGameProjectId)) {
      state.activeGameProjectId = state.gameProjects[0].id;
    }
  } else if (state.activeGameProjectId !== null) {
    state.activeGameProjectId = null;
  }
  if (state.templates.length) {
    if (!state.templates.some((template) => template.id === state.activeTemplateId)) {
      state.activeTemplateId = state.templates[0].id;
    }
  } else if (state.activeTemplateId !== null) {
    state.activeTemplateId = null;
  }
}

function currentCanvas() {
  const project = currentProject();
  if (!project) return null;
  return project.canvases.find((canvas) => canvas.id === state.activeCanvasId) || project.canvases[0] || null;
}

function storyBlockById(blockId) {
  return currentProject()?.storyBlocks.find((block) => block.id === blockId) || null;
}

function upsertStoryBlock(block) {
  const project = currentProject();
  if (!project || !block) return;
  const blockId = block.blockId || block.id;
  const storyFields = {
    id: blockId,
    title: block.title,
    summary: block.summary,
    characters: clone(block.characters || []),
    emotion: Number(block.emotion || 0),
    emotionLabel: block.emotionLabel || "",
    characterDisplay: block.characterDisplay || "",
    theory: block.theory || "未标记",
    notes: block.notes || "",
    aiOptimization: block.aiOptimization ? clone(block.aiOptimization) : undefined
  };
  const existing = project.storyBlocks.find((item) => item.id === blockId);
  if (existing) Object.assign(existing, storyFields);
  else project.storyBlocks.push(storyFields);
}

function loadActiveCanvas() {
  const project = currentProject();
  const canvas = currentCanvas();
  if (!project || !canvas) {
    state.activeCanvasId = null;
    state.acts = [];
    state.blocks = [];
    state.branchNodes = [];
    state.branchEdges = [];
    state.branchActBreaks = [];
    state.branchRouteSelections = {};
    state.focusedAct = 0;
    return;
  }

  state.activeCanvasId = canvas.id;
  project.activeCanvasId = canvas.id;
  state.acts = canvas.acts || createDefaultActs();
  state.branchNodes = canvas.type === "branch" ? clone(canvas.nodes || []) : [];
  state.branchEdges = canvas.type === "branch" ? clone(canvas.edges || []) : [];
  state.branchActBreaks =
    canvas.type === "branch"
      ? clone(canvas.actBreaks || deriveBranchActBreaks(canvas.nodes || [], canvas.acts.length))
      : [];
  state.branchRouteSelections = canvas.type === "branch" ? clone(canvas.routeSelections || {}) : {};
  if (canvas.type === "linear") {
    state.blocks = [...(canvas.placements || [])]
      .sort((a, b) => a.order - b.order)
      .map((placement) => {
        const block = storyBlockById(placement.blockId);
        return block
          ? {
              ...clone(block),
              id: block.id,
              blockId: block.id,
              placementId: placement.id,
              act: placement.act
            }
          : null;
      })
      .filter(Boolean);
  } else {
    const referencedIds = [...new Set(state.branchNodes.map((node) => node.blockId).filter(Boolean))];
    state.blocks = referencedIds.map((blockId) => clone(storyBlockById(blockId))).filter(Boolean);
  }
  state.focusedAct = Math.min(state.focusedAct, Math.max(0, state.acts.length - 1));
}

function loadActiveProject() {
  const project = currentProject();
  if (!project) {
    state.activeProjectId = null;
    state.acts = [];
    state.blocks = [];
    state.characters = [];
    state.notes = [];
    state.activeCanvasId = null;
    state.branchNodes = [];
    state.branchEdges = [];
    state.branchActBreaks = [];
    state.branchRouteSelections = {};
    state.focusedAct = 0;
    return;
  }
  state.activeProjectId = project.id;
  project.canvases = project.canvases || [];
  if (!project.canvases.some((canvas) => canvas.id === state.aiSourceCanvasId)) {
    state.aiSourceCanvasId = project.activeCanvasId || project.canvases[0]?.id || null;
  }
  state.activeCanvasId =
    project.canvases.find((canvas) => canvas.id === project.activeCanvasId)?.id ||
    project.canvases[0]?.id ||
    null;
  state.characters = project.characters || [];
  state.notes = project.notes || [];
  loadActiveCanvas();
}

function storyCanvasViewFromState() {
  return {
    activeCanvasId: state.activeCanvasId,
    acts: state.acts,
    blocks: state.blocks,
    characters: state.characters,
    notes: state.notes,
    branchNodes: state.branchNodes,
    branchEdges: state.branchEdges,
    branchActBreaks: state.branchActBreaks,
    branchRouteSelections: state.branchRouteSelections
  };
}

/** ONE-WAY WRITE: UI story mirror -> projects[]. Only call from explicit save/command paths. */
function commitStoryCanvasEdits() {
  const project = currentProject();
  if (!project) return;
  window.actCanvasRuntime.commitStoryCanvasView(project, storyCanvasViewFromState());
}

function currentWorkspaceDocument() {
  return window.actCanvasRuntime.readWorkspaceDocument({
    schemaVersion: state.schemaVersion,
    revision: state.revision,
    activeProjectId: state.activeProjectId,
    projects: state.projects,
    activeGameProjectId: state.activeGameProjectId,
    gameProjects: state.gameProjects,
    activeTemplateId: state.activeTemplateId,
    templates: state.templates
  });
}

function workspaceDocumentForRead() {
  const document = currentWorkspaceDocument();
  const project = currentProject();
  if (!project) return document;
  return window.actCanvasRuntime.workspaceWithStoryCanvasView(
    document,
    storyCanvasViewFromState(),
    project.id
  );
}

function applyWorkspaceDocument(document) {
  state.schemaVersion = document.schemaVersion;
  state.revision = Math.max(state.revision, Number(document.revision || 0));
  state.projects = document.projects;
  state.activeProjectId = document.activeProjectId;
  state.gameProjects = document.gameProjects || [];
  state.activeGameProjectId = document.activeGameProjectId || state.gameProjects[0]?.id || null;
  state.templates = ensureWorkspaceTemplates(document.templates);
  state.activeTemplateId = document.activeTemplateId || state.templates[0]?.id || null;
  loadActiveProject();
}

function executeWorkspaceCommand(command) {
  commitStoryCanvasEdits();
  const nextDocument = window.actCanvasRuntime.execute(currentWorkspaceDocument(), command);
  applyWorkspaceDocument(nextDocument);
  if (window.actCanvasRuntime.vault.getMode() === "vault") {
    window.actCanvasRuntime.vault.markDirty();
  }
  persistState();
  return nextDocument;
}

async function createRecoverySnapshot(reason) {
  try {
    commitStoryCanvasEdits();
    await window.actCanvasRuntime.createSnapshot(currentWorkspaceDocument(), reason);
    return true;
  } catch (error) {
    lastSaveError = error;
    updateSaveStatus("error", "快照失败");
    showToast("无法创建恢复快照，操作已取消");
    return false;
  }
}

function persistState() {
  if (state.recoveryRequired) {
    updateSaveStatus("error", "已暂停保存");
    return false;
  }
  commitStoryCanvasEdits();
  const document = currentWorkspaceDocument();
  const validation = window.actCanvasRuntime.validate(document);
  if (!validation.valid) {
    lastSaveError = new Error(validation.issues.slice(0, 3).map((issue) => issue.message).join("；"));
    updateSaveStatus("error", "数据校验失败");
    return false;
  }
  if (window.actCanvasRuntime.vault.getMode() === "vault") {
    window.actCanvasRuntime.vault.markDirty();
  }
  state.revision = window.actCanvasRuntime.save(document);
  return true;
}

loadActiveProject();

const els = {
  stage: document.querySelector("#canvasStage"),
  viewport: document.querySelector("#canvasViewport"),
  viewTitle: document.querySelector("#viewTitle"),
  breadcrumbProjectName: document.querySelector("#breadcrumbProjectName"),
  canvasSwitcher: document.querySelector("#canvasSwitcher"),
  canvasNameLabel: document.querySelector("#canvasNameLabel"),
  canvasTypeLabel: document.querySelector("#canvasTypeLabel"),
  canvasTypeIcon: document.querySelector("#canvasTypeIcon"),
  canvasMenu: document.querySelector("#canvasMenu"),
  canvasMenuProjectName: document.querySelector("#canvasMenuProjectName"),
  canvasCountLabel: document.querySelector("#canvasCountLabel"),
  canvasList: document.querySelector("#canvasList"),
  projectSwitcher: document.querySelector("#projectSwitcher"),
  projectScopeLabel: document.querySelector("#projectScopeLabel"),
  projectNameLabel: document.querySelector("#projectNameLabel"),
  projectAvatarLabel: document.querySelector("#projectAvatarLabel"),
  projectInfoButton: document.querySelector("#projectInfoButton"),
  projectMenu: document.querySelector("#projectMenu"),
  projectList: document.querySelector("#projectList"),
  projectCountLabel: document.querySelector("#projectCountLabel"),
  newProjectButton: document.querySelector("#newProjectButton"),
  newProjectButtonLabel: document.querySelector("#newProjectButtonLabel"),
  workspaceMenu: document.querySelector("#workspaceMenu"),
  sectionToolbar: document.querySelector("#sectionToolbar"),
  sectionToolbarTitle: document.querySelector("#sectionToolbarTitle"),
  sectionToolbarSubtitle: document.querySelector("#sectionToolbarSubtitle"),
  sectionAddButton: document.querySelector("#sectionAddButton"),
  sectionBulkButton: document.querySelector("#sectionBulkButton"),
  completionText: document.querySelector("#completionText"),
  completionBar: document.querySelector("#completionBar"),
  activeFilter: document.querySelector("#activeFilter"),
  detailDrawer: document.querySelector("#detailDrawer"),
  drawerGuard: document.querySelector("#drawerGuard"),
  drawerSequence: document.querySelector("#drawerSequence"),
  blockTitle: document.querySelector("#blockTitle"),
  blockSummary: document.querySelector("#blockSummary"),
  blockActField: document.querySelector("#blockActField"),
  blockAct: document.querySelector("#blockAct"),
  branchSuccessorField: document.querySelector("#branchSuccessorField"),
  branchSuccessor: document.querySelector("#branchSuccessor"),
  branchSuccessorHint: document.querySelector("#branchSuccessorHint"),
  blockTheory: document.querySelector("#blockTheory"),
  characterPicker: document.querySelector("#characterPicker"),
  emotionRange: document.querySelector("#emotionRange"),
  emotionValue: document.querySelector("#emotionValue"),
  blockNotes: document.querySelector("#blockNotes"),
  removeBlockButton: document.querySelector("#removeBlock"),
  deleteBlockButton: document.querySelector("#deleteBlock"),
  structureModal: document.querySelector("#structureModal"),
  actCount: document.querySelector("#actCount"),
  beatCount: document.querySelector("#beatCount"),
  matrixResult: document.querySelector("#matrixResult"),
  structureActList: document.querySelector("#structureActList"),
  appendActButton: document.querySelector("#appendActButton"),
  analysisPanel: document.querySelector("#analysisPanel"),
  emotionChart: document.querySelector("#emotionChart"),
  zoomValue: document.querySelector("#zoomValue"),
  minimapContent: document.querySelector("#minimapContent"),
  projectModal: document.querySelector("#projectModal"),
  projectModalTitle: document.querySelector("#projectModalTitle"),
  projectModalDescription: document.querySelector("#projectModalDescription"),
  projectNameInput: document.querySelector("#projectNameInput"),
  projectLoglineInput: document.querySelector("#projectLoglineInput"),
  projectStructureInput: document.querySelector("#projectStructureInput"),
  projectBeatInput: document.querySelector("#projectBeatInput"),
  newProjectStructureFields: document.querySelector("#newProjectStructureFields"),
  saveProjectButton: document.querySelector("#saveProjectButton"),
  deleteProjectModal: document.querySelector("#deleteProjectModal"),
  deleteProjectAvatar: document.querySelector("#deleteProjectAvatar"),
  deleteProjectName: document.querySelector("#deleteProjectName"),
  deleteProjectStats: document.querySelector("#deleteProjectStats"),
  confirmDeleteProjectButton: document.querySelector("#confirmDeleteProjectButton"),
  canvasModal: document.querySelector("#canvasModal"),
  canvasNameInput: document.querySelector("#canvasNameInput"),
  canvasSourceInput: document.querySelector("#canvasSourceInput"),
  canvasActCountInput: document.querySelector("#canvasActCountInput"),
  canvasBeatCountInput: document.querySelector("#canvasBeatCountInput"),
  canvasStructureFields: document.querySelector("#canvasStructureFields"),
  saveCanvasButton: document.querySelector("#saveCanvasButton"),
  branchNodeModal: document.querySelector("#branchNodeModal"),
  branchNodeModalTitle: document.querySelector("#branchNodeModalTitle"),
  newNodeFields: document.querySelector("#newNodeFields"),
  reuseNodeFields: document.querySelector("#reuseNodeFields"),
  connectNodeFields: document.querySelector("#connectNodeFields"),
  branchNodeTitleInput: document.querySelector("#branchNodeTitleInput"),
  branchNodeSummaryInput: document.querySelector("#branchNodeSummaryInput"),
  branchStoryBlockInput: document.querySelector("#branchStoryBlockInput"),
  branchExistingNodeInput: document.querySelector("#branchExistingNodeInput"),
  branchPredecessorInput: document.querySelector("#branchPredecessorInput"),
  branchNodeCreationOptions: document.querySelector("#branchNodeCreationOptions"),
  branchNodeKindInput: document.querySelector("#branchNodeKindInput"),
  branchLaneInput: document.querySelector("#branchLaneInput"),
  branchEdgeLabelInput: document.querySelector("#branchEdgeLabelInput"),
  choiceModal: document.querySelector("#choiceModal"),
  choiceALabelInput: document.querySelector("#choiceALabelInput"),
  choiceATitleInput: document.querySelector("#choiceATitleInput"),
  choiceBLabelInput: document.querySelector("#choiceBLabelInput"),
  choiceBTitleInput: document.querySelector("#choiceBTitleInput"),
  deleteCanvasModal: document.querySelector("#deleteCanvasModal"),
  deleteCanvasAvatar: document.querySelector("#deleteCanvasAvatar"),
  deleteCanvasName: document.querySelector("#deleteCanvasName"),
  deleteCanvasStats: document.querySelector("#deleteCanvasStats"),
  confirmDeleteCanvasButton: document.querySelector("#confirmDeleteCanvasButton"),
  deleteBlockModal: document.querySelector("#deleteBlockModal"),
  deleteBlockName: document.querySelector("#deleteBlockName"),
  deleteBlockUsage: document.querySelector("#deleteBlockUsage"),
  confirmDeleteBlockButton: document.querySelector("#confirmDeleteBlockButton"),
  bulkDeleteModal: document.querySelector("#bulkDeleteModal"),
  bulkDeleteTitle: document.querySelector("#bulkDeleteTitle"),
  bulkDeleteDescription: document.querySelector("#bulkDeleteDescription"),
  bulkDeleteAvatar: document.querySelector("#bulkDeleteAvatar"),
  bulkDeleteSummary: document.querySelector("#bulkDeleteSummary"),
  bulkDeleteUsage: document.querySelector("#bulkDeleteUsage"),
  bulkDeleteImpact: document.querySelector("#bulkDeleteImpact"),
  confirmBulkDeleteButton: document.querySelector("#confirmBulkDeleteButton"),
  actModal: document.querySelector("#actModal"),
  actModalTitle: document.querySelector("#actModalTitle"),
  actTitleInput: document.querySelector("#actTitleInput"),
  actSubtitleInput: document.querySelector("#actSubtitleInput"),
  actDescriptionInput: document.querySelector("#actDescriptionInput"),
  actCapacityInput: document.querySelector("#actCapacityInput"),
  actColorInput: document.querySelector("#actColorInput"),
  addActAfterButton: document.querySelector("#addActAfterButton"),
  deleteActButton: document.querySelector("#deleteActButton"),
  characterModal: document.querySelector("#characterModal"),
  characterModalTitle: document.querySelector("#characterModalTitle"),
  characterNameInput: document.querySelector("#characterNameInput"),
  characterRoleInput: document.querySelector("#characterRoleInput"),
  characterGoalInput: document.querySelector("#characterGoalInput"),
  characterConflictInput: document.querySelector("#characterConflictInput"),
  characterArcInput: document.querySelector("#characterArcInput"),
  characterColorInput: document.querySelector("#characterColorInput"),
  deleteCharacterButton: document.querySelector("#deleteCharacterButton"),
  noteModal: document.querySelector("#noteModal"),
  noteModalTitle: document.querySelector("#noteModalTitle"),
  noteTitleInput: document.querySelector("#noteTitleInput"),
  noteCategoryInput: document.querySelector("#noteCategoryInput"),
  noteContentInput: document.querySelector("#noteContentInput"),
  notePinnedInput: document.querySelector("#notePinnedInput"),
  deleteNoteButton: document.querySelector("#deleteNoteButton"),
  aiConnectionModal: document.querySelector("#aiConnectionModal"),
  aiConnectionModalTitle: document.querySelector("#aiConnectionModalTitle"),
  aiConnectionModalDescription: document.querySelector("#aiConnectionModalDescription"),
  aiConnectionIndicator: document.querySelector("#aiConnectionIndicator"),
  aiConnectionStatusTitle: document.querySelector("#aiConnectionStatusTitle"),
  aiConnectionStatusMessage: document.querySelector("#aiConnectionStatusMessage"),
  aiConnectionEndpoint: document.querySelector("#aiConnectionEndpoint"),
  aiConnectionModel: document.querySelector("#aiConnectionModel"),
  aiConnectionReply: document.querySelector("#aiConnectionReply"),
  aiConnectionElapsed: document.querySelector("#aiConnectionElapsed"),
  aiConnectionModelCountRow: document.querySelector("#aiConnectionModelCountRow"),
  aiConnectionModelCount: document.querySelector("#aiConnectionModelCount"),
  aiConnectionTraceRow: document.querySelector("#aiConnectionTraceRow"),
  aiConnectionTrace: document.querySelector("#aiConnectionTrace"),
  closeAiConnectionModalIcon: document.querySelector("#closeAiConnectionModalIcon"),
  closeAiConnectionModalButton: document.querySelector("#closeAiConnectionModalButton"),
  aiTaskModal: document.querySelector("#aiTaskModal"),
  aiTaskModalTitle: document.querySelector("#aiTaskModalTitle"),
  aiTaskModalDescription: document.querySelector("#aiTaskModalDescription"),
  aiTaskOrbit: document.querySelector("#aiTaskOrbit"),
  aiTaskStatusTitle: document.querySelector("#aiTaskStatusTitle"),
  aiTaskStatusMessage: document.querySelector("#aiTaskStatusMessage"),
  aiTaskProgressBar: document.querySelector("#aiTaskProgressBar"),
  aiTaskSteps: document.querySelector("#aiTaskSteps"),
  aiTaskSourceCanvas: document.querySelector("#aiTaskSourceCanvas"),
  aiTaskScope: document.querySelector("#aiTaskScope"),
  aiTaskElapsed: document.querySelector("#aiTaskElapsed"),
  minimizeAiTaskButton: document.querySelector("#minimizeAiTaskButton"),
  minimizeAiTaskFooterButton: document.querySelector("#minimizeAiTaskFooterButton"),
  closeAiTaskButton: document.querySelector("#closeAiTaskButton"),
  viewAiTaskResultButton: document.querySelector("#viewAiTaskResultButton"),
  aiTaskDock: document.querySelector("#aiTaskDock"),
  aiTaskDockIcon: document.querySelector("#aiTaskDockIcon"),
  aiTaskDockTitle: document.querySelector("#aiTaskDockTitle"),
  aiTaskDockMessage: document.querySelector("#aiTaskDockMessage"),
  aiTaskDockTime: document.querySelector("#aiTaskDockTime"),
  saveState: document.querySelector("#saveState"),
  workspaceStorageState: document.querySelector("#workspaceStorageState"),
  recoveryModal: document.querySelector("#recoveryModal"),
  recoveryMessage: document.querySelector("#recoveryMessage"),
  exportRecoveryDataButton: document.querySelector("#exportRecoveryDataButton"),
  resetCorruptWorkspaceButton: document.querySelector("#resetCorruptWorkspaceButton"),
  workspaceImportInput: document.querySelector("#workspaceImportInput"),
  snapshotModal: document.querySelector("#snapshotModal"),
  snapshotList: document.querySelector("#snapshotList"),
  docEditor: document.querySelector("#docEditor"),
  docEditorPane: document.querySelector("#docEditorPane"),
  docApplyButton: document.querySelector("#docApplyButton"),
  docRegenButton: document.querySelector("#docRegenButton"),
  sectionDocPane: document.querySelector("#sectionDocPane"),
  sectionDocEditor: document.querySelector("#sectionDocEditor"),
  sectionDocEditorTitle: document.querySelector("#sectionDocEditorTitle"),
  sectionDocHint: document.querySelector("#sectionDocHint"),
  sectionDocApplyButton: document.querySelector("#sectionDocApplyButton"),
  sectionDocRegenButton: document.querySelector("#sectionDocRegenButton"),
  sectionDocPreview: document.querySelector("#sectionDocPreview"),
  sectionDocPreviewPane: document.querySelector("#sectionDocPreviewPane"),
  sectionDocPreviewTitle: document.querySelector("#sectionDocPreviewTitle"),
  sectionDocMapPreview: document.querySelector("#sectionDocMapPreview"),
  canvasFloatOpenButton: document.querySelector("#canvasFloatOpenButton"),
  canvasFloatWindow: document.querySelector("#canvasFloatWindow"),
  canvasFloatBar: document.querySelector("#canvasFloatBar"),
  canvasFloatToggle: document.querySelector("#canvasFloatToggle"),
  canvasFloatLauncher: document.querySelector("#canvasFloatLauncher"),
  toast: document.querySelector("#toast"),
  authoritySourceLabel: document.querySelector("#authoritySourceLabel"),
  workspaceAuthorityState: document.querySelector("#workspaceAuthorityState"),
  vaultConflictBanner: document.querySelector("#vaultConflictBanner"),
  vaultConflictModal: document.querySelector("#vaultConflictModal"),
  vaultConflictMessage: document.querySelector("#vaultConflictMessage"),
  vaultExportWarningModal: document.querySelector("#vaultExportWarningModal"),
  vaultExportWarningList: document.querySelector("#vaultExportWarningList"),
  openVaultButton: document.querySelector("#openVaultButton"),
  vaultExperimentalBadge: document.querySelector("#vaultExperimentalBadge"),
  vaultReconnectBanner: document.querySelector("#vaultReconnectBanner"),
  vaultReconnectMessage: document.querySelector("#vaultReconnectMessage"),
  vaultReconnectButton: document.querySelector("#vaultReconnectButton"),
  vaultSwitchLegacyButton: document.querySelector("#vaultSwitchLegacyButton")
};

function renderVaultBlockedSaveIndicator(blocked, message = "") {
  if (!els.saveState) return;
  if (blocked) {
    els.saveState.dataset.vaultBlocked = "true";
    els.saveState.dataset.status = "error";
    const label = els.saveState.querySelector("strong");
    if (label) label.textContent = "保存已阻断";
    if (els.workspaceStorageState) {
      els.workspaceStorageState.textContent = "不可用";
      els.workspaceStorageState.classList.add("storage-error");
    }
    els.saveState.title = message || "Vault 连接不可用，重连前不会写入任何存储。";
    return;
  }
  if (els.saveState.dataset.vaultBlocked !== "true") return;
  delete els.saveState.dataset.vaultBlocked;
  els.saveState.dataset.status = "idle";
  const label = els.saveState.querySelector("strong");
  if (label) label.textContent = "准备就绪";
  if (els.workspaceStorageState) {
    els.workspaceStorageState.textContent = "已开启";
    els.workspaceStorageState.classList.remove("storage-error");
  }
  els.saveState.title = "";
}

function applyVaultRuntimeState(vaultState) {
  const label = vaultState.authorityLabel || "IndexedDB 工作区";
  if (els.authoritySourceLabel) els.authoritySourceLabel.textContent = label;
  if (els.workspaceAuthorityState) els.workspaceAuthorityState.textContent = label;
  if (els.vaultExperimentalBadge) {
    els.vaultExperimentalBadge.hidden = !vaultState.experimentalVaultBadge;
  }
  const reconnectRequired = vaultState.connection === "reconnect-required";
  if (els.openVaultButton) {
    const showOpenVault =
      vaultState.vaultAuthorityEnabled &&
      reconnectRequired &&
      vaultState.connectionIssue === "handle-missing";
    els.openVaultButton.hidden = !showOpenVault;
  }
  document.querySelectorAll("[data-workspace-action='switch-vault-mode']").forEach((button) => {
    button.hidden = !vaultState.vaultAuthorityEnabled || vaultState.mode === "vault";
  });
  document.querySelectorAll("[data-workspace-action='switch-legacy-mode']").forEach((button) => {
    button.hidden = vaultState.mode !== "vault" || !vaultState.vaultAuthorityEnabled;
  });

  if (els.vaultReconnectBanner) {
    els.vaultReconnectBanner.hidden = !reconnectRequired;
    if (reconnectRequired && els.vaultReconnectMessage) {
      els.vaultReconnectMessage.textContent =
        vaultState.blockedActionMessage ||
        "Vault 连接不可用。重连前不会写入 Vault 或 IndexedDB。";
    }
  }
  if (els.vaultReconnectButton) {
    els.vaultReconnectButton.textContent = vaultState.blockedActionLabel || "恢复 Vault";
  }
  renderVaultBlockedSaveIndicator(reconnectRequired, vaultState.blockedActionMessage);

  const conflict = vaultState.sync?.conflict;
  if (els.vaultConflictBanner) {
    if (conflict?.conflicts?.length) {
      els.vaultConflictBanner.hidden = false;
      els.vaultConflictBanner.textContent = conflict.conflicts
        .map((item) => item.message)
        .slice(0, 2)
        .join("；");
      els.vaultConflictBanner.style.cursor = "pointer";
      els.vaultConflictBanner.title = "点击处理冲突";
    } else if (vaultState.sync?.invalidFiles?.length) {
      els.vaultConflictBanner.hidden = false;
      els.vaultConflictBanner.textContent = vaultState.sync.invalidFiles
        .map((item) => `${item.path}:${item.line ?? "?"} ${item.message}`)
        .slice(0, 2)
        .join("；");
      els.vaultConflictBanner.style.cursor = "pointer";
      els.vaultConflictBanner.title = "点击处理冲突";
    } else if (vaultState.sync?.lastExternalMessage) {
      els.vaultConflictBanner.hidden = false;
      els.vaultConflictBanner.textContent = vaultState.sync.lastExternalMessage;
      els.vaultConflictBanner.style.cursor = "";
      els.vaultConflictBanner.title = "";
    } else {
      els.vaultConflictBanner.hidden = true;
      els.vaultConflictBanner.textContent = "";
      els.vaultConflictBanner.style.cursor = "";
      els.vaultConflictBanner.title = "";
    }
  }
  if (conflict?.conflicts?.length && els.vaultConflictModal?.hidden) {
    openVaultConflictModal(conflict);
  }
}

function updateVaultUiState() {
  applyVaultRuntimeState(window.actCanvasRuntime.vault.getState());
}

function updateSaveStatus(status, label) {
  els.saveState.dataset.status = status;
  els.saveState.querySelector("strong").textContent = label;
  const failed = status === "error";
  els.workspaceStorageState.textContent = failed ? "不可用" : "已开启";
  els.workspaceStorageState.classList.toggle("storage-error", failed);
  els.saveState.title = failed && lastSaveError ? lastSaveError.message : "";
}

async function exportWorkspaceVault(confirmed = false) {
  if (blockAiTaskAction()) return;
  els.workspaceMenu.hidden = true;
  const document = currentWorkspaceDocument();
  const result = await window.actCanvasRuntime.vault.exportLegacyWorkspace(document, { confirmed });
  if (result.needsConfirmation && result.warnings?.length) {
    openVaultExportWarningModal(result.warnings);
    return;
  }
  if (!result.ok) {
    showToast(result.message || "Vault 导出失败");
    if (result.semanticIssues?.length) {
      console.warn("Vault export semantic issues", result.semanticIssues);
    }
    return;
  }
  showToast(`${result.message}（${result.fileCount} 个文件）`);
}

function openVaultExportWarningModal(warnings) {
  if (!els.vaultExportWarningModal || !els.vaultExportWarningList) return;
  els.vaultExportWarningList.replaceChildren(
    ...warnings.map((warning) => {
      const item = document.createElement("li");
      item.textContent = `${warning.path}: ${warning.message}`;
      return item;
    })
  );
  els.vaultExportWarningModal.hidden = false;
}

function closeVaultExportWarningModal() {
  if (els.vaultExportWarningModal) els.vaultExportWarningModal.hidden = true;
}

function openVaultConflictModal(conflict) {
  if (!els.vaultConflictModal) return;
  const message = conflict?.conflicts?.map((item) => item.message).join("；") || "外部文件与本地修改发生冲突。";
  if (els.vaultConflictMessage) els.vaultConflictMessage.textContent = message;
  els.vaultConflictModal.hidden = false;
}

function closeVaultConflictModal() {
  if (els.vaultConflictModal) els.vaultConflictModal.hidden = true;
}

async function resolveVaultConflict(resolution) {
  closeVaultConflictModal();
  const result = await window.actCanvasRuntime.vault.resolveConflict(
    resolution,
    currentWorkspaceDocument()
  );
  if (!result.ok) {
    showToast(result.message || "冲突处理失败");
    return;
  }
  if (result.document) applyVaultDocumentRefresh(result.document);
  showToast(result.message);
  updateVaultUiState();
}

async function activateVaultAuthority() {
  if (!window.actCanvasRuntime.vault.authorityModeEnabled) {
    showToast("Vault 权威模式尚未开放，请使用实验性导出");
    return;
  }
  try {
    els.workspaceMenu.hidden = true;
    const result = await window.actCanvasRuntime.vault.activateVaultAuthority(currentWorkspaceDocument());
    if (!result.ok) {
      showToast(result.message || "切换失败");
      return;
    }
    if (result.document) applyVaultDocumentRefresh(result.document);
    showToast(result.message);
    updateVaultUiState();
  } catch (error) {
    const canceled = error instanceof Error && error.name === "AbortError";
    showToast(canceled ? "已取消选择 Vault 目录" : error instanceof Error ? error.message : "切换失败");
    updateVaultUiState();
  }
}

async function confirmVaultBlockedAction(proceed) {
  await confirmDocumentDirtyBeforeSwitch(async () => {
    const vaultState = window.actCanvasRuntime.vault.getState();
    if (vaultState.saveBlocked && window.actCanvasRuntime.hasPendingChanges()) {
      const confirmed = window.confirm(
        "当前有未保存的修改（保存已阻断）。继续将放弃这些修改，确定吗？"
      );
      if (!confirmed) return;
    }
    await proceed();
  });
}

async function switchToLegacyMode() {
  await confirmVaultBlockedAction(async () => {
    try {
      els.workspaceMenu.hidden = true;
      const legacy = await window.actCanvasRuntime.vault.switchToLegacyMode();
      if (legacy) applyVaultDocumentRefresh(legacy);
      workspaceLoadIssue = null;
      showToast("已切回 IndexedDB 权威模式");
      updateVaultUiState();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "无法切回 IndexedDB");
      updateVaultUiState();
    }
  });
}

async function reconnectVaultAuthority() {
  await confirmVaultBlockedAction(async () => {
    const result = await window.actCanvasRuntime.vault.reconnectVaultAuthority();
    if (!result.ok) {
      showToast(result.message || "恢复失败");
      updateVaultUiState();
      return;
    }
    workspaceLoadIssue = null;
    if (result.document) applyVaultDocumentRefresh(result.document);
    showToast(result.message);
    updateVaultUiState();
  });
}

async function openVaultDirectory() {
  if (!window.actCanvasRuntime.vault.authorityModeEnabled) {
    showToast("Vault 权威模式尚未开放");
    return;
  }
  els.workspaceMenu.hidden = true;
  const vaultState = window.actCanvasRuntime.vault.getState();
  if (vaultState.saveBlocked) {
    await reconnectVaultAuthority();
    return;
  }
  await confirmVaultBlockedAction(async () => {
    await activateVaultAuthority();
  });
}

function applyVaultDocumentRefresh(document) {
  const migrated = window.actCanvasRuntime.migrate(document);
  const validation = window.actCanvasRuntime.validate(migrated);
  if (!validation.valid) {
    showToast("Vault 刷新后数据校验失败");
    return;
  }
  applyWorkspaceDocument(migrated);
  render();
  updateVaultUiState();
}

function openRecoveryModal() {
  if (!workspaceLoadIssue) return;
  els.recoveryMessage.textContent = workspaceLoadIssue.message;
  els.exportRecoveryDataButton.hidden = !workspaceLoadIssue.raw;
  els.recoveryModal.hidden = false;
  updateSaveStatus("error", "已暂停保存");
}

function exportRecoveryData() {
  if (!workspaceLoadIssue?.raw) return;
  const blob = new Blob([workspaceLoadIssue.raw], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `ActCanvas-待恢复原始数据-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast("原始数据已导出");
}

function closeSnapshotModal() {
  els.snapshotModal.hidden = true;
}

function snapshotReasonLabel(reason) {
  const labels = {
    "delete-project": "删除作品前",
    "delete-game-project": "删除游戏文案前",
    "game-history-reference": "填入历史参考前",
    "delete-canvas": "删除画布前",
    "delete-story-block": "删除剧情块前",
    "import-workspace": "导入备份前",
    "before-delete-project": "删除作品前",
    "before-delete-game-project": "删除游戏文案前",
    "before-game-history-reference": "填入历史参考前",
    "before-delete-canvas": "删除画布前",
    "before-delete-story-block": "删除剧情块前",
    "before-import": "导入备份前",
    "before-restore": "恢复快照前"
  };
  return labels[reason] || reason || "自动快照";
}

function currentTemplate() {
  return (
    state.templates.find((template) => template.id === state.activeTemplateId) ||
    state.templates[0] ||
    null
  );
}

function snapshotWorkspaceSummary(document) {
  const storyProjectCount = Array.isArray(document?.projects) ? document.projects.length : 0;
  const gameProjectCount = Array.isArray(document?.gameProjects) ? document.gameProjects.length : 0;
  return `${storyProjectCount} 个戏剧作品 · ${gameProjectCount} 个游戏文案 · 修订 ${Number(document?.revision || 0)}`;
}

async function openSnapshotModal() {
  els.workspaceMenu.hidden = true;
  els.snapshotModal.hidden = false;
  els.snapshotList.innerHTML = '<div class="snapshot-empty">正在读取本地快照…</div>';
  try {
    const snapshots = await window.actCanvasRuntime.listSnapshots();
    els.snapshotList.innerHTML = snapshots.length
      ? snapshots
          .map((snapshot) => `
            <article class="snapshot-row">
              <div>
                <strong>${escapeHtml(snapshotReasonLabel(snapshot.reason))}</strong>
                <span>${escapeHtml(new Date(snapshot.createdAt).toLocaleString("zh-CN"))}</span>
                <small>${escapeHtml(snapshotWorkspaceSummary(snapshot.document))}</small>
              </div>
              <button class="secondary-button" data-restore-snapshot="${escapeHtml(snapshot.id)}">恢复</button>
            </article>
          `)
          .join("")
      : '<div class="snapshot-empty">还没有历史快照。删除、导入或恢复前会自动创建。</div>';
  } catch (error) {
    lastSaveError = error;
    els.snapshotList.innerHTML = '<div class="snapshot-empty snapshot-error">无法读取本地快照。</div>';
  }
}

async function restoreWorkspaceSnapshot(snapshotId) {
  if (blockAiTaskAction()) return;
  try {
    const snapshots = await window.actCanvasRuntime.listSnapshots();
    const snapshot = snapshots.find((item) => item.id === snapshotId);
    if (!snapshot) throw new Error("快照不存在或已被清理");
    const migrated = window.actCanvasRuntime.migrate(snapshot.document);
    const validation = window.actCanvasRuntime.validate(migrated);
    if (!validation.valid) throw new Error(validation.issues[0]?.message || "快照校验失败");
    if (!(await createRecoverySnapshot("before-restore"))) return;
    pushHistory();
    applyWorkspaceDocument(migrated);
    closeDrawer();
    closeSnapshotModal();
    persistState();
    render();
    await window.actCanvasRuntime.flush();
    showToast("历史快照已恢复");
  } catch (error) {
    lastSaveError = error;
    updateSaveStatus("error", "恢复失败");
    showToast(`恢复失败：${error.message || "快照不可用"}`);
  }
}

async function resetCorruptWorkspace() {
  if (!workspaceLoadIssue) return;
  const confirmed = window.confirm("确认移除当前损坏记录并创建空工作区？建议先导出原始数据。");
  if (!confirmed) return;
  try {
    if (workspaceLoadIssue.source === "indexeddb") {
      await window.actCanvasRuntime.reset();
    } else {
      localStorage.removeItem(workspaceLoadIssue.key);
    }
  } catch (error) {
    lastSaveError = error;
    updateSaveStatus("error", "无法重置");
    showToast("浏览器拒绝修改本地存储");
    return;
  }
  workspaceLoadIssue = null;
  state.recoveryRequired = false;
  state.projects = [];
  state.activeProjectId = null;
  loadActiveProject();
  els.recoveryModal.hidden = true;
  render();
  showToast("已创建空工作区");
}

window.addEventListener("actcanvas-save-status", (event) => {
  const detail = event.detail;
  state.revision = Math.max(state.revision, Number(detail.revision || 0));
  lastSaveError = detail.error || null;
  const labels = {
    idle: "准备就绪",
    dirty: "等待保存",
    saving: "正在保存",
    saved: "已保存",
    error: "保存失败"
  };
  updateSaveStatus(detail.status, labels[detail.status] || "保存状态未知");
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeAttr(value) {
  const runtime = window.actCanvasRuntime;
  if (runtime?.escapeHtmlAttribute) return runtime.escapeHtmlAttribute(value);
  return escapeHtml(value);
}

function safeSvgColor(value, fallback = "#4e83c7") {
  const runtime = window.actCanvasRuntime;
  if (runtime?.safeHexColor) return runtime.safeHexColor(value, fallback);
  const color = String(value || "").trim();
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color) ? color : fallback;
}

function safeCharacterShort(character) {
  return escapeHtml(String(character?.short || character?.name?.charAt(0) || "?").slice(0, 4));
}

function renderGameVectorPoint(point) {
  if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) return null;
  return {
    x: Number(point.x),
    y: Number(point.y)
  };
}

function emotionText(block) {
  if (block?.emotionLabel) return block.emotionLabel;
  return `${block?.emotion > 0 ? "+" : ""}${Number(block?.emotion || 0)}`;
}

function blocksForAct(actIndex) {
  return state.blocks.filter((block) => block.act === actIndex);
}

function globalSequence(blockId) {
  const sorted = state.acts.flatMap((_, actIndex) => blocksForAct(actIndex));
  return sorted.findIndex((block) => block.id === blockId) + 1;
}

function actLabel(index) {
  const labels = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕", "第八幕"];
  return labels[index] || `第 ${index + 1} 幕`;
}

function characterById(id) {
  return state.characters.find((character) => character.id === id);
}

function createHistorySnapshot() {
  commitStoryCanvasEdits();
  return JSON.stringify({
    activeProjectId: state.activeProjectId,
    projects: state.projects,
    activeGameProjectId: state.activeGameProjectId,
    gameProjects: state.gameProjects,
    activeTemplateId: state.activeTemplateId,
    templates: state.templates
  });
}

function pushHistory() {
  state.history.push(createHistorySnapshot());
  if (state.history.length > 50) state.history.shift();
  state.redoHistory = [];
}

function restoreHistorySnapshot(snapshot) {
  const parsed = JSON.parse(snapshot);
  state.projects = parsed.projects || [];
  state.activeProjectId = parsed.activeProjectId || state.projects[0]?.id || null;
  state.gameProjects = parsed.gameProjects || [];
  state.activeGameProjectId = parsed.activeGameProjectId || state.gameProjects[0]?.id || null;
  state.templates = ensureWorkspaceTemplates(parsed.templates);
  state.activeTemplateId = parsed.activeTemplateId || state.templates[0]?.id || null;
  state.activeLayer = null;
  state.characterFilter = null;
  state.selectedBranchNodeId = null;
  state.activeGameMapPointId = null;
  loadActiveProject();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 1800);
}

function workspaceNavItem(label, attributes, active = false, short = "") {
  return `<button class="nav-item ${active ? "active" : ""}" ${attributes} data-short="${escapeHtml(short || label.charAt(0))}"><span>${escapeHtml(label)}</span></button>`;
}

function renderSidebarNavigation() {
  // 侧边栏在所有模式（主页/详情/工作台）下都渲染完整的多层级树：
  // 一级空间 → 作品（可折叠）→ 功能区叶子。一级空间按钮只控制本空间在左栏的
  // 折叠/展开，不切换右侧内容；右侧内容只由叶子点击（enterWorkbenchSection）改变。
  const containers = {
    game: document.querySelector("#gameWorkspaceNav"),
    story: document.querySelector("#storyWorkspaceNav"),
    templates: document.querySelector("#templateWorkspaceNav")
  };
  const workbench = state.workspaceMode === "workbench";
  const activeSpace = state.hubSpace;

  for (const [space, container] of Object.entries(containers)) {
    const spaceButton = document.querySelector(`.main-nav [data-hub-space="${space}"]`);
    const navSpace = spaceButton?.closest(".nav-space");
    const spaceCollapsed = state.collapsedSpaces.has(space);
    if (spaceButton) {
      // 高亮当前所在空间，便于定位；同时反映本空间在左栏的折叠态。
      spaceButton.classList.toggle("active", space === activeSpace);
      spaceButton.setAttribute("aria-expanded", String(!spaceCollapsed));
    }
    if (navSpace) navSpace.classList.toggle("collapsed", spaceCollapsed);

    const items = hubItems(space);
    const activeItem = hubActiveItem(space);
    const subEntries = navSubEntries(space);
    const itemMarkup = items.map((item) => {
      const key = `${space}:${item.id}`;
      const isActiveItem = activeSpace === space && activeItem?.id === item.id;
      // 工作台态下自动展开当前作品节点，让高亮的功能区可见。
      const expanded = state.expandedNav.has(key) || (workbench && isActiveItem);
      const mark = (item.name || "?").trim().charAt(0) || "?";
      const childMarkup = subEntries.map((entry) => {
        const active = isActiveItem && workbench && navSectionFor(space) === entry.target;
        return `<button class="nav-subentry ${active ? "active" : ""}" data-nav-space="${escapeHtml(space)}" data-nav-item="${escapeHtml(item.id)}" data-nav-target="${escapeHtml(entry.target)}" data-short="${escapeHtml(entry.short)}"><span>${escapeHtml(entry.label)}</span></button>`;
      }).join("");
      return `
        <div class="nav-tree-item ${expanded ? "expanded" : ""} ${isActiveItem ? "active" : ""}">
          <button class="nav-tree-row" data-nav-toggle="${space}:${escapeHtml(item.id)}" aria-expanded="${expanded}" data-short="${escapeHtml(mark)}">
            <svg class="nav-tree-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
            <span class="nav-tree-name">${escapeHtml(item.name || "未命名")}</span>
          </button>
          <div class="nav-tree-children" ${expanded ? "" : "hidden"}>${childMarkup}</div>
        </div>`;
    }).join("");
    // 一级按钮不再进主页，这里保留进入「主页卡片网格 / 作品总览」的入口。
    const overviewLabel = space === "templates" ? "模板总览" : "作品总览";
    const overviewActive = activeSpace === space && !workbench;
    const overviewMarkup = workspaceNavItem(overviewLabel, `data-hub-home="${space}"`, overviewActive, "总");
    const createLabel = space === "templates" ? "新建模板" : "新增";
    container.innerHTML = `${overviewMarkup}${itemMarkup}${workspaceNavItem(createLabel, `data-hub-create="${space}"`, false, "＋")}`;
  }
}

function navSubEntries(space) {
  if (space === "game") {
    return [
      { target: "base", label: "项目与世界观", short: "设" },
      { target: "map", label: "地图", short: "图" },
      { target: "characters", label: "人物", short: "人" },
      { target: "story", label: "剧情", short: "剧" }
    ];
  }
  if (space === "templates") {
    return [
      { target: "overview", label: "模板信息", short: "信" },
      { target: "content", label: "模板内容", short: "内" }
    ];
  }
  return [
    { target: "canvas", label: "剧情画布", short: "画" },
    { target: "blocks", label: "剧情块库", short: "块" },
    { target: "characters", label: "角色档案", short: "角" },
    { target: "notes", label: "创作笔记", short: "记" },
    { target: "ai", label: "AI 剧本优化", short: "AI" }
  ];
}

function navSectionFor(space) {
  if (space === "game") return state.gameSection;
  if (space === "templates") return state.templateSection;
  return state.section;
}

function toggleNavExpand(key) {
  if (state.expandedNav.has(key)) {
    state.expandedNav.delete(key);
  } else {
    state.expandedNav.add(key);
  }
  renderSidebarNavigation();
}

// 一级空间的折叠纯属左栏 UI：只改 collapsedSpaces，绝不动 workspaceMode/section/右侧内容。
function toggleSpaceCollapse(space) {
  if (state.collapsedSpaces.has(space)) {
    state.collapsedSpaces.delete(space);
  } else {
    state.collapsedSpaces.add(space);
  }
  renderSidebarNavigation();
}

function enterWorkbenchSection(space, itemId, target) {
  const item = hubItems(space).find((candidate) => candidate.id === itemId);
  if (!item) return;
  const proceed = () => {
    state.hubSpace = space;
    state.expandedNav.add(`${space}:${item.id}`);
    closeDrawer();
    if (space === "game") {
      state.activeGameProjectId = item.id;
      openNavigationTarget("game", target, { skipDirtyGuard: true });
    } else if (space === "story") {
      state.activeProjectId = item.id;
      loadActiveProject();
      openNavigationTarget(target, null, { skipDirtyGuard: true });
    } else {
      state.activeTemplateId = item.id;
      state.workspaceMode = "workbench";
      state.section = "templates";
      state.templateSection = target;
      state.activeLayer = null;
      state.characterFilter = null;
      render();
    }
  };
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function openHubHome(space, options = {}) {
  const proceed = () => {
    state.workspaceMode = "home";
    state.hubSpace = space;
    state.section = "home";
    state.activeLayer = null;
    state.characterFilter = null;
    closeDrawer();
    render();
  };
  if (options.skipDirtyGuard) {
    proceed();
    return;
  }
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function openHubDetail(space, itemId) {
  const item = hubItems(space).find((candidate) => candidate.id === itemId);
  if (!item) return;
  const proceed = () => {
    if (space === "game") state.activeGameProjectId = item.id;
    if (space === "story") {
      state.activeProjectId = item.id;
      loadActiveProject();
    }
    if (space === "templates") state.activeTemplateId = item.id;
    state.workspaceMode = "detail";
    state.hubSpace = space;
    state.section = "detail";
    state.activeLayer = null;
    state.characterFilter = null;
    closeDrawer();
    render();
  };
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function openHubWorkbench() {
  const space = state.hubSpace;
  state.workspaceMode = "workbench";
  state.activeLayer = null;
  state.characterFilter = null;
  if (space === "game") {
    state.section = "game";
    state.gameSection = "base";
  } else if (space === "story") {
    state.section = "canvas";
    state.view = "mid";
  } else {
    state.section = "templates";
    state.templateSection = "overview";
  }
  closeDrawer();
  render();
}

function createWorkspaceTemplate() {
  pushHistory();
  const now = new Date().toISOString();
  const template = {
    id: createId("template"),
    name: "未命名模板",
    summary: "写下它适合解决的创作问题。",
    content: "",
    createdAt: now,
    updatedAt: now
  };
  state.templates.push(template);
  state.activeTemplateId = template.id;
  state.hubSpace = "templates";
  state.workspaceMode = "detail";
  state.section = "detail";
  render();
  showToast("已新建模板");
}

function bindHubPageInteractions() {
  els.stage.querySelector("[data-hub-action='back-home']")?.addEventListener("click", () => openHubHome(state.hubSpace));
  els.stage.querySelector("[data-hub-action='enter-workbench']")?.addEventListener("click", openHubWorkbench);
  els.stage.querySelector("[data-template-action='apply-current']")?.addEventListener("click", () => applyCurrentTemplate());
  els.stage.querySelector("[data-hub-action='delete-project']")?.addEventListener("click", async () => {
    const isGameProject = state.hubSpace === "game";
    const project = isGameProject ? currentGameProject() : currentProject();
    if (project) await requestDeleteProject(project.id, isGameProject ? "game" : "story");
  });
}

function bindHubHomePageInteractions() {
  els.stage.querySelectorAll("[data-hub-item]").forEach((button) => {
    button.addEventListener("click", () => openHubDetail(button.dataset.hubItem, button.dataset.hubItemId));
  });
  els.stage.querySelectorAll("[data-hub-create]").forEach((button) => {
    button.addEventListener("click", (event) => {
      const space = event.currentTarget.dataset.hubCreate;
      if (space === "game") createGameProjectAndOpen();
      if (space === "story") openProjectModal("create");
      if (space === "templates") createWorkspaceTemplate();
    });
  });
}

function bindTemplateWorkspaceInteractions() {
  els.stage.querySelectorAll("[data-template-field]").forEach((field) => {
    field.addEventListener("input", updateTemplateField);
    field.addEventListener("change", updateTemplateField);
  });
  els.stage.querySelector("[data-template-action='apply-current']")?.addEventListener("click", () => applyCurrentTemplate());
}

function updateTemplateField(event) {
  const template = currentTemplate();
  if (!template) return;
  const field = event.currentTarget;
  const value = String(field.value || "");
  if (field.dataset.templateField === "name") template.name = value.trim() || "未命名模板";
  if (field.dataset.templateField === "summary") template.summary = value.trim();
  if (field.dataset.templateField === "content") template.content = value;
  template.updatedAt = new Date().toISOString();
  persistState();
  if (event.type === "change") render();
}

function syncNavigationChrome() {
  const space = state.hubSpace;
  const item = hubActiveItem(space);
  if (state.workspaceMode === "home") {
    els.breadcrumbProjectName.textContent = "创作主页";
    els.viewTitle.textContent = hubSpaceLabel(space);
    return;
  }
  if (state.workspaceMode === "detail") {
    els.breadcrumbProjectName.textContent = hubSpaceLabel(space);
    els.viewTitle.textContent = item?.name || "作品简介";
    return;
  }
  if (space === "templates") {
    els.breadcrumbProjectName.textContent = item?.name || "模板库";
    els.viewTitle.textContent = state.templateSection === "content" ? "模板内容" : "模板信息";
  }
}

function syncProjectChrome() {
  const gameSpace = isGameWorkspaceActive();
  const templateSpace = state.section === "templates";
  const menuTitle = els.projectMenu.querySelector("header span");
  if (templateSpace) {
    els.projectScopeLabel.textContent = "当前区域";
    els.projectNameLabel.textContent = "模板库";
    els.projectAvatarLabel.textContent = "模";
    els.breadcrumbProjectName.textContent = "模板库";
    els.projectCountLabel.textContent = "资料模板";
    if (menuTitle) menuTitle.textContent = "模板库";
    els.projectInfoButton.disabled = true;
    els.projectInfoButton.querySelector("span").textContent = "模板说明";
    els.newProjectButton.disabled = true;
    els.newProjectButtonLabel.textContent = "模板库中不可新建作品";
    els.projectSwitcher.disabled = true;
    els.projectList.innerHTML = `
      <div class="project-list-empty">
        <span>模</span>
        <strong>模板库</strong>
        <small>从右侧模板卡片导入到游戏文案。</small>
      </div>
    `;
    return;
  }
  els.projectSwitcher.disabled = false;
  els.newProjectButton.disabled = false;
  const project = gameSpace ? currentGameProject() : currentProject();
  const projectList = gameSpace ? state.gameProjects : state.projects;
  const activeId = gameSpace ? state.activeGameProjectId : state.activeProjectId;
  const initial = project?.name.trim().charAt(0) || "+";
  if (menuTitle) menuTitle.textContent = gameSpace ? "游戏文案项目" : "戏剧作品";
  els.projectScopeLabel.textContent = gameSpace
    ? `游戏文案项目 · 共 ${projectList.length} 个`
    : `戏剧作品 · 共 ${projectList.length} 个`;
  els.projectNameLabel.textContent = project?.name || (gameSpace ? "尚无游戏文案" : "尚无画布");
  els.projectAvatarLabel.textContent = initial;
  els.breadcrumbProjectName.textContent = project?.name || (gameSpace ? "游戏文案画布" : "空工作区");
  els.projectCountLabel.textContent = `共 ${projectList.length} 个`;
  els.projectInfoButton.disabled = !project;
  els.projectInfoButton.querySelector("span").textContent = gameSpace ? "编辑项目基底" : "编辑作品信息";
  els.newProjectButtonLabel.textContent = gameSpace ? "新建游戏文案" : "新建戏剧作品";
  els.projectList.innerHTML = projectList.length
    ? projectList
        .map((item) => {
          const itemId = escapeHtml(item.id);
          const itemName = escapeHtml(item.name);
          const blockCount = item.storyBlocks?.length || 0;
          const canvasCount = item.canvases?.length || 0;
          const itemActive = item.id === activeId;
          return `
            <div class="project-menu-row ${itemActive ? "active" : ""}">
              <button class="project-menu-item" ${gameSpace ? `data-game-project-id="${itemId}"` : `data-project-id="${itemId}"`}>
                <span class="project-mini-avatar">${escapeHtml(item.name.trim().charAt(0) || (gameSpace ? "游" : "作"))}</span>
                <span><strong>${itemName}</strong><small>${canvasCount} ${gameSpace ? "个剧情画板" : "张画布"} · ${blockCount} ${gameSpace ? "条剧情" : "个剧情块"}</small></span>
                ${itemActive ? '<i>当前</i>' : ""}
              </button>
              <button class="project-delete-icon" ${gameSpace ? `data-delete-game-project="${itemId}" aria-label="删除游戏文案 ${itemName}"` : `data-delete-project="${itemId}" aria-label="删除作品 ${itemName}"`}>
                <svg viewBox="0 0 24 24"><path d="M5 7h14M9 7V4h6v3M8 7l1 13h6l1-13"/></svg>
              </button>
            </div>
          `;
        })
        .join("")
    : `
      <div class="project-list-empty">
        <span>0</span>
        <strong>${gameSpace ? "还没有游戏文案" : "还没有画布"}</strong>
        <small>${gameSpace ? "先创建一个游戏文案项目。" : "从一个新故事开始。"}</small>
      </div>
    `;
  els.projectList.querySelectorAll("[data-project-id]").forEach((button) => {
    button.addEventListener("click", () => switchProject(button.dataset.projectId));
  });
  els.projectList.querySelectorAll("[data-game-project-id]").forEach((button) => {
    button.addEventListener("click", () => switchGameProject(button.dataset.gameProjectId));
  });
  els.projectList.querySelectorAll("[data-delete-project]").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      await requestDeleteProject(button.dataset.deleteProject);
    });
  });
  els.projectList.querySelectorAll("[data-delete-game-project]").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      await requestDeleteProject(button.dataset.deleteGameProject, "game");
    });
  });
}

function syncCanvasChrome() {
  const project = currentProject();
  const canvas = currentCanvas();
  const typeLabel = canvas?.type === "branch" ? "分支画布" : "线性画布";
  els.canvasNameLabel.textContent = canvas?.name || "尚无画布";
  els.canvasTypeLabel.textContent = canvas ? typeLabel : "点击创建";
  els.canvasTypeIcon.classList.toggle("branch", canvas?.type === "branch");
  els.canvasTypeIcon.classList.toggle("linear", canvas?.type !== "branch");
  els.canvasMenuProjectName.textContent = project?.name || "空工作区";
  els.canvasCountLabel.textContent = String(project?.canvases?.length || 0);
  els.canvasSwitcher.disabled = !project;
  els.canvasList.innerHTML = project?.canvases?.length
    ? project.canvases
        .map((item) => {
          const count = item.type === "branch" ? item.nodes?.length || 0 : item.placements?.length || 0;
          return `
            <div class="canvas-menu-row ${item.id === state.activeCanvasId ? "active" : ""}">
              <button class="canvas-menu-item" data-canvas-id="${safeAttr(item.id)}">
                <span class="canvas-list-icon ${item.type}">
                  <svg viewBox="0 0 24 24">${
                    item.type === "branch"
                      ? '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="m8 11 8-4M8 13l8 4"/>'
                      : '<path d="M4 7h16M4 12h16M4 17h16"/>'
                  }</svg>
                </span>
                <span><strong>${escapeHtml(item.name)}</strong><small>${item.type === "branch" ? "分支" : "线性"} · ${count} 个节点</small></span>
                ${item.id === state.activeCanvasId ? "<i>当前</i>" : ""}
              </button>
              <button class="canvas-delete-icon" data-delete-canvas="${safeAttr(item.id)}" aria-label="删除画布 ${escapeHtml(item.name)}">
                <svg viewBox="0 0 24 24"><path d="M5 7h14M9 7V4h6v3M8 7l1 13h6l1-13"/></svg>
              </button>
            </div>
          `;
        })
        .join("")
    : `
      <div class="canvas-list-empty">
        <span>0</span>
        <strong>当前作品还没有画布</strong>
        <small>角色、笔记和剧情块库仍属于作品。</small>
      </div>
    `;
  els.canvasList.querySelectorAll("[data-canvas-id]").forEach((button) => {
    button.addEventListener("click", () => switchCanvas(button.dataset.canvasId));
  });
  els.canvasList.querySelectorAll("[data-delete-canvas]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openDeleteCanvasModal(button.dataset.deleteCanvas);
    });
  });
}

function syncSectionChrome() {
  const gameSpace = isGameWorkspaceActive();
  const templateSpace = state.section === "templates";
  const hasProject = Boolean(currentProject());
  const hasGameProject = Boolean(currentGameProject());
  const hasCanvas = Boolean(currentCanvas());
  const canvas = currentCanvas();
  document.body.dataset.section = state.section;
  document.body.dataset.workspaceMode = state.workspaceMode;
  document.body.dataset.hubSpace = state.hubSpace;
  document.body.dataset.workspaceKind = templateSpace ? "templates" : gameSpace ? "game" : "story";
  document.body.dataset.emptyWorkspace = templateSpace
    ? "false"
    : gameSpace
      ? hasGameProject ? "false" : "true"
      : hasProject ? "false" : "true";
  document.body.dataset.emptyCanvas = hasProject && !hasCanvas ? "true" : "false";
  document.body.dataset.canvasType = canvas?.type || "none";
  document.body.dataset.canvasMode =
    hasCanvas &&
    state.section === "canvas" &&
    (canvas?.type === "linear" || canvas?.type === "branch")
      ? state.canvasMode
      : "visual";
  document.querySelectorAll(".canvas-only:not(#activeFilter)").forEach((element) => {
    element.hidden = !hasCanvas || state.section !== "canvas";
  });
  document.querySelectorAll(".linear-only").forEach((element) => {
    element.hidden = !hasCanvas || canvas.type !== "linear" || state.section !== "canvas";
  });
  document.querySelectorAll(".branch-only").forEach((element) => {
    element.hidden = !hasCanvas || canvas.type !== "branch" || state.section !== "canvas";
  });
  els.activeFilter.hidden = !hasCanvas || canvas.type !== "linear" || state.section !== "canvas" || !state.characterFilter;
  els.sectionToolbar.hidden =
    state.workspaceMode !== "workbench" ||
    !hasProject ||
    state.section === "canvas" ||
    state.section === "ai" ||
    gameSpace ||
    templateSpace;
  const supportsBulkSelection = state.section === "blocks" || state.section === "characters";
  const sectionItemCount =
    state.section === "blocks"
      ? currentProject()?.storyBlocks?.length || 0
      : state.section === "characters"
        ? state.characters.length
        : 0;
  els.sectionBulkButton.hidden = !supportsBulkSelection || sectionItemCount === 0;
  els.sectionBulkButton.classList.toggle(
    "active",
    state.bulkSelectionSection === state.section
  );
  els.sectionBulkButton.querySelector("span").textContent =
    state.bulkSelectionSection === state.section ? "退出批量" : "批量删除";
  document.querySelector(".sidebar-section").hidden =
    !hasCanvas || canvas.type !== "linear" || state.section !== "canvas";
  document.querySelector("[data-workspace-action='project-settings']").disabled = gameSpace
    ? !hasGameProject
    : templateSpace || !hasProject;
  document.querySelector("[data-workspace-action='delete-project']").disabled = gameSpace
    ? !hasGameProject
    : templateSpace || !hasProject;
  document.querySelector("[data-workspace-action='export-manuscript']").disabled = gameSpace || templateSpace || !hasProject;
  document
    .querySelectorAll("[data-workspace-action='export-game-json'], [data-workspace-action='export-game-markdown']")
    .forEach((button) => {
      button.disabled = templateSpace || !hasGameProject;
    });
  if (state.section === "characters") {
    els.sectionToolbarTitle.textContent = "角色档案";
    els.sectionToolbarSubtitle.textContent = "管理人物目标、冲突与故事线";
    els.sectionAddButton.querySelector("span").textContent = "新建角色";
  }
  if (state.section === "blocks") {
    els.sectionToolbarTitle.textContent = "剧情块库";
    els.sectionToolbarSubtitle.textContent = "统一管理内容、画布引用与删除";
    els.sectionAddButton.querySelector("span").textContent = "新建剧情块";
  }
  if (state.section === "notes") {
    els.sectionToolbarTitle.textContent = "创作笔记";
    els.sectionToolbarSubtitle.textContent = "集中整理灵感、问题与研究资料";
    els.sectionAddButton.querySelector("span").textContent = "新建笔记";
  }
  syncTextDocumentChrome();
}

function isStoryCanvasDocumentMode(canvas = currentCanvas()) {
  return (
    state.section === "canvas" &&
    (canvas?.type === "linear" || canvas?.type === "branch") &&
    state.canvasMode === "document"
  );
}

function isLinearDocumentCanvasMode(canvas = currentCanvas()) {
  return isStoryCanvasDocumentMode(canvas) && canvas?.type === "linear";
}

function getCanvasDocumentTargetKind(canvas = currentCanvas()) {
  if (!canvas) return null;
  if (canvas.type === "linear") return "linear-canvas";
  if (canvas.type === "branch") return "branch-canvas";
  return null;
}

function getGameStoryDocumentTargetKind(project = currentGameProject()) {
  const canvas = activeGameCanvas(project);
  if (!canvas) return null;
  if (canvas.type === "linear") return "linear-canvas";
  if (canvas.type === "branch") return "branch-canvas";
  return null;
}

const TEXT_DOCUMENT_TARGET_KINDS = {
  characters: "characters",
  notes: "notes",
  "game:base": "world",
  "game:map": "map",
  "game:characters": "characters",
  "game:story": "linear-canvas",
  templates: "template"
};

const SECTION_DOC_HINTS = {
  characters: "每角色用 ## 标题 + 字段行；保留隐藏的 <!--char:ID--> 标记以便精准回写。",
  notes: "每条笔记用 ## 标题 + 分类字段 + 正文；已有条目保留 <!--note:ID--> 标记，新增条目可省略标记。",
  "game:base": "世界观概述、历史概述、纪元与事件按 Markdown 结构编写；已有条目保留 <!--era:ID--> / <!--event:ID--> 标记，新增可省略。",
  "game:map": "每点位用 ## 名称 + 类型/关联字段 + 说明；保留 <!--point:ID--> 标记。坐标与矢量绘图留在可视化模式编辑。下方预览反映已应用数据，文本改动需点「应用」后刷新。",
  "game:characters":
    "每人物用 ## 标题 + 字段行；保留隐藏的 <!--char:ID--> 标记以便精准回写。删除人物会清理剧情条目与地图点引用。",
  "game:story":
    "线性画板：复用 ACT/剧情块 Markdown。分支画板：使用 ## 分支图、引用键（@key）、## 连线、## 幕分割线与 ## 路线选择。从文档删除节点/边仅影响当前画板，不会删除剧情块库。",
  templates:
    "多模板模式用 # 模板 标题与各 ## 小节；单模板内容模式直接编辑正文。已有条目保留 <!--template:ID--> 标记。"
};

function isGameStoryDocumentEligible(project = currentGameProject()) {
  if (state.section !== "game" || normalizeGameSection() !== "story") return false;
  const canvas = activeGameCanvas(project);
  return Boolean(canvas && (canvas.type === "linear" || canvas.type === "branch"));
}

function getTextDocumentSectionKey() {
  if (state.workspaceMode !== "workbench") return null;
  if (state.section === "characters") return "characters";
  if (state.section === "notes") return "notes";
  if (state.section === "game" && normalizeGameSection() === "base") return "game:base";
  if (state.section === "game" && normalizeGameSection() === "map") return "game:map";
  if (state.section === "game" && normalizeGameSection() === "characters") return "game:characters";
  if (state.section === "game" && normalizeGameSection() === "story" && isGameStoryDocumentEligible()) {
    return "game:story";
  }
  if (state.section === "templates" && currentTemplate()) return "templates";
  return null;
}

function getSectionDocMode(sectionKey = getTextDocumentSectionKey()) {
  if (!sectionKey) return "visual";
  return state.docModeBySection[sectionKey] || "visual";
}

function setSectionDocMode(sectionKey, mode) {
  if (!sectionKey) return;
  state.docModeBySection[sectionKey] = mode;
}

function isTextSectionDocumentMode() {
  const sectionKey = getTextDocumentSectionKey();
  return Boolean(sectionKey) && getSectionDocMode(sectionKey) === "document";
}

function getDocumentTargetKind(sectionKey = getTextDocumentSectionKey()) {
  if (sectionKey === "game:story") return getGameStoryDocumentTargetKind();
  return sectionKey ? TEXT_DOCUMENT_TARGET_KINDS[sectionKey] : null;
}

function buildTextDocumentContext(sectionKey = getTextDocumentSectionKey()) {
  if (!sectionKey) return null;
  const workspace = workspaceDocumentForRead();
  if (sectionKey === "game:base") {
    const project = currentGameProject();
    return project ? { workspace, projectId: project.id } : null;
  }
  if (sectionKey === "game:map") {
    const project = currentGameProject();
    const map = currentGameMap(project);
    return project && map ? { workspace, projectId: project.id, mapId: map.id } : null;
  }
  if (sectionKey === "game:characters") {
    const project = currentGameProject();
    return project ? { workspace, projectId: project.id, projectKind: "game" } : null;
  }
  if (sectionKey === "game:story") {
    const project = currentGameProject();
    const canvas = activeGameCanvas(project);
    if (!project || !canvas || (canvas.type !== "linear" && canvas.type !== "branch")) return null;
    return {
      workspace,
      projectId: project.id,
      canvasId: canvas.id,
      projectKind: "game"
    };
  }
  if (sectionKey === "templates") {
    const template = currentTemplate();
    if (!template) return null;
    if (state.templateSection === "content") {
      return { workspace, templateId: template.id };
    }
    return { workspace };
  }
  const project = currentProject();
  return project ? { workspace, projectId: project.id, projectKind: "story" } : null;
}

function updateSectionDocMapPreview() {
  if (!els.sectionDocMapPreview) return;
  const project = currentGameProject();
  const map = currentGameMap(project);
  if (!map || getTextDocumentSectionKey() !== "game:map") {
    els.sectionDocMapPreview.hidden = true;
    els.sectionDocMapPreview.innerHTML = "";
    return;
  }
  els.sectionDocMapPreview.hidden = false;
  els.sectionDocMapPreview.innerHTML = renderGameMapPreview(map);
}

let sectionDocPreviewDebounceTimer = null;
const SECTION_DOC_PREVIEW_DEBOUNCE_MS = 150;

function clearSectionDocPreviewDebounce() {
  if (sectionDocPreviewDebounceTimer !== null) {
    clearTimeout(sectionDocPreviewDebounceTimer);
    sectionDocPreviewDebounceTimer = null;
  }
}

function scheduleSectionDocPreviewUpdate() {
  clearSectionDocPreviewDebounce();
  sectionDocPreviewDebounceTimer = setTimeout(() => {
    sectionDocPreviewDebounceTimer = null;
    if (!isTextSectionDocumentMode()) return;
    updateSectionDocPreview();
  }, SECTION_DOC_PREVIEW_DEBOUNCE_MS);
}

function focusTextareaErrorLine(textarea, lineNumber) {
  if (!textarea || typeof lineNumber !== "number" || lineNumber < 1) return;
  const lines = textarea.value.split("\n");
  const lineIndex = Math.min(lineNumber - 1, lines.length - 1);
  if (lineIndex < 0) return;
  let charOffset = 0;
  for (let i = 0; i < lineIndex; i++) {
    charOffset += lines[i].length + 1;
  }
  textarea.focus();
  textarea.setSelectionRange(charOffset, charOffset);
  const style = window.getComputedStyle(textarea);
  const lineHeight = parseFloat(style.lineHeight);
  const paddingTop = parseFloat(style.paddingTop) || 0;
  if (Number.isFinite(lineHeight) && lineHeight > 0) {
    const scrollTarget = lineIndex * lineHeight + paddingTop - textarea.clientHeight * 0.3;
    textarea.scrollTop = Math.max(0, scrollTarget);
  }
}

function updateSectionDocPreview() {
  const sectionKey = getTextDocumentSectionKey();
  const isMapPreview = sectionKey === "game:map";
  if (els.sectionDocPreview) els.sectionDocPreview.hidden = isMapPreview;
  if (isMapPreview) {
    updateSectionDocMapPreview();
  } else if (els.sectionDocMapPreview) {
    els.sectionDocMapPreview.hidden = true;
    els.sectionDocMapPreview.innerHTML = "";
  }
  if (!isMapPreview && els.sectionDocPreview && els.sectionDocEditor) {
    els.sectionDocPreview.innerHTML = window.actCanvasRuntime.renderMarkdownPreview(
      els.sectionDocEditor.value
    );
  }
  if (els.sectionDocPreviewTitle) {
    els.sectionDocPreviewTitle.textContent = isMapPreview ? "已应用预览" : "阅读预览";
  }
}

function syncTextDocumentEditorContent() {
  const sectionKey = getTextDocumentSectionKey();
  const editor = els.sectionDocEditor;
  if (!sectionKey || !editor || !isTextSectionDocumentMode()) return;
  if (editor.matches(":focus") || state.docDirty) return;
  const kind = getDocumentTargetKind(sectionKey);
  const ctx = buildTextDocumentContext(sectionKey);
  if (!kind || !ctx) return;
  editor.value = window.actCanvasRuntime.serializeDocument(kind, ctx);
  updateSectionDocPreview();
}

function syncTextDocumentChrome() {
  clearSectionDocPreviewDebounce();
  const sectionKey = getTextDocumentSectionKey();
  const storySection = sectionKey === "characters" || sectionKey === "notes";
  const gameBaseSection = sectionKey === "game:base";
  const gameMapSection = sectionKey === "game:map";
  const gameCharactersSection = sectionKey === "game:characters";
  const gameStorySection = sectionKey === "game:story";
  const templateDocSection = sectionKey === "templates";
  const showStorySwitcher = storySection && Boolean(currentProject());
  const showGameSwitcher = gameBaseSection && Boolean(currentGameProject());
  const showGameMapSwitcher = gameMapSection && Boolean(currentGameProject());
  const showGameCharactersSwitcher = gameCharactersSection && Boolean(currentGameProject());
  const showGameStorySwitcher = gameStorySection && isGameStoryDocumentEligible();
  const showTemplateSwitcher = templateDocSection && Boolean(currentTemplate());
  document.querySelectorAll(".section-doc-capable").forEach((element) => {
    element.hidden = !showStorySwitcher;
  });
  document.querySelectorAll(".game-base-doc-capable").forEach((element) => {
    element.hidden = !showGameSwitcher;
  });
  document.querySelectorAll(".game-map-doc-capable").forEach((element) => {
    element.hidden = !showGameMapSwitcher;
  });
  document.querySelectorAll(".game-characters-doc-capable").forEach((element) => {
    element.hidden = !showGameCharactersSwitcher;
  });
  document.querySelectorAll(".game-story-doc-capable").forEach((element) => {
    element.hidden = !showGameStorySwitcher;
  });
  document.querySelectorAll(".template-doc-capable").forEach((element) => {
    element.hidden = !showTemplateSwitcher;
  });
  const activeMode = getSectionDocMode(sectionKey);
  document.querySelectorAll("[data-section-mode]").forEach((button) => {
    const inScope =
      (button.closest(".section-doc-capable") && showStorySwitcher) ||
      (button.closest(".game-base-doc-capable") && showGameSwitcher) ||
      (button.closest(".game-map-doc-capable") && showGameMapSwitcher) ||
      (button.closest(".game-characters-doc-capable") && showGameCharactersSwitcher) ||
      (button.closest(".game-story-doc-capable") && showGameStorySwitcher) ||
      (button.closest(".template-doc-capable") && showTemplateSwitcher);
    if (!inScope) return;
    button.classList.toggle("active", button.dataset.sectionMode === activeMode);
  });
  document.body.dataset.sectionDocMode = isTextSectionDocumentMode() ? "document" : "visual";
  document.body.dataset.sectionDocKey = sectionKey || "none";
  if (els.sectionDocPane) els.sectionDocPane.hidden = !isTextSectionDocumentMode();
  if (els.sectionDocEditorTitle) {
    const titles = {
      characters: "角色文档",
      notes: "笔记文档",
      "game:base": "世界观文档",
      "game:map": "地图文档",
      "game:characters": "人物文档",
      "game:story": "剧情文档",
      templates: state.templateSection === "content" ? "模板内容文档" : "模板文档"
    };
    els.sectionDocEditorTitle.textContent = titles[sectionKey] || "文档编辑";
  }
  if (els.sectionDocHint) {
    els.sectionDocHint.textContent =
      SECTION_DOC_HINTS[sectionKey] ||
      "编辑完成后点击「应用」写回数据；解析失败时会提示行号且不会修改任何内容。";
  }
  syncTextDocumentEditorContent();
}

function isAnyDocumentModeActive() {
  return isStoryCanvasDocumentMode() || isTextSectionDocumentMode();
}

async function applyActiveDocumentFromEditor() {
  if (isStoryCanvasDocumentMode()) return applyCanvasDocumentFromEditor();
  if (isTextSectionDocumentMode()) return applySectionDocumentFromEditor();
  return true;
}

async function confirmDocumentDirtyBeforeSwitch(proceed) {
  if (!state.docDirty || !isAnyDocumentModeActive()) {
    proceed();
    return;
  }
  const shouldApply = window.confirm("当前文档有未应用的修改。确定应用后再切换吗？");
  if (shouldApply) {
    if (!(await applyActiveDocumentFromEditor())) return;
    proceed();
    return;
  }
  if (!window.confirm("放弃未应用的修改并继续切换？")) return;
  state.docDirty = false;
  proceed();
}

async function applySectionDocumentFromEditor() {
  const sectionKey = getTextDocumentSectionKey();
  if (!sectionKey || !els.sectionDocEditor) return false;
  const kind = getDocumentTargetKind(sectionKey);
  const ctx = buildTextDocumentContext(sectionKey);
  if (!kind || !ctx) return false;
  const md = els.sectionDocEditor.value;
  const { workspace: _workspace, ...parseContext } = ctx;
  const { doc, issues } = window.actCanvasRuntime.parseDocument(kind, md, parseContext);
  if (issues && issues.length) {
    showToast(`文档解析失败（第 ${issues[0].line} 行）：${issues[0].message}`);
    focusTextareaErrorLine(els.sectionDocEditor, issues[0].line);
    return false;
  }
  let deletionPreview;
  try {
    deletionPreview = window.actCanvasRuntime.previewDocumentDeletions(
      kind,
      workspaceDocumentForRead(),
      ctx,
      doc
    );
  } catch (error) {
    showToast(`无法预估删除影响：${error.message || "数据异常"}`);
    return false;
  }
  if (deletionPreview.totalCount > 0) {
    let message = `应用将删除 ${deletionPreview.totalCount} 条实体，是否继续？`;
    const impact = deletionPreview.characterReferenceImpact;
    if (impact && impact.storyBlockReferenceCount > 0) {
      message += `\n将从 ${impact.storyBlockCount} 个剧情块移除 ${impact.storyBlockReferenceCount} 处角色引用。`;
    }
    if (impact && impact.mapPointReferenceCount > 0) {
      message += `\n将从 ${impact.mapPointCount} 个地图点移除 ${impact.mapPointReferenceCount} 处人物引用。`;
    }
    if (deletionPreview.pointIds?.length > 0) {
      message += `\n将删除 ${deletionPreview.pointIds.length} 个地图点位。`;
    }
    if (deletionPreview.templateIds?.length > 0) {
      message += `\n将删除 ${deletionPreview.templateIds.length} 个模板。`;
    }
    if (deletionPreview.nodeIds?.length > 0) {
      message += `\n将从当前画板移除 ${deletionPreview.nodeIds.length} 个分支节点（不删除共享剧情块）。`;
    }
    if (deletionPreview.edgeIds?.length > 0) {
      message += `\n将移除 ${deletionPreview.edgeIds.length} 条连线。`;
    }
    if (!window.confirm(message)) return false;
    const snapshotCreated = await createRecoverySnapshot("文档模式删除前");
    if (!snapshotCreated) return false;
  }
  pushHistory();
  try {
    const command = {
      type: "apply-document",
      target: kind,
      projectId: ctx.projectId || "",
      canvasId: ctx.canvasId || "",
      doc
    };
    if (ctx.mapId) command.mapId = ctx.mapId;
    if (ctx.templateId) command.templateId = ctx.templateId;
    if (ctx.projectKind) command.projectKind = ctx.projectKind;
    executeWorkspaceCommand(command);
  } catch (error) {
    state.history.pop();
    showToast(`应用失败：${error.message || "数据无效"}`);
    return false;
  }
  loadActiveProject();
  state.docDirty = false;
  render();
  showToast("已应用到数据");
  return true;
}

function clampCanvasFloatPosition(position, size) {
  if (!position) return null;
  const width = Math.max(240, Number(size?.width) || els.canvasFloatWindow?.offsetWidth || 392);
  const height = Math.max(180, Number(size?.height) || els.canvasFloatWindow?.offsetHeight || 320);
  const margin = 8;
  const maxX = Math.max(margin, els.viewport.clientWidth - width - margin);
  const maxY = Math.max(margin, els.viewport.clientHeight - height - margin);
  return {
    x: Math.round(Math.min(Math.max(position.x, margin), maxX)),
    y: Math.round(Math.min(Math.max(position.y, margin), maxY))
  };
}

function syncCanvasFloatWindowMetrics() {
  if (!els.canvasFloatWindow || els.canvasFloatWindow.hidden) return;
  const windowRect = els.canvasFloatWindow.getBoundingClientRect();
  const viewportRect = els.viewport.getBoundingClientRect();
  state.canvasFloatPosition = {
    x: Math.round(windowRect.left - viewportRect.left),
    y: Math.round(windowRect.top - viewportRect.top)
  };
  state.canvasFloatSize = {
    width: Math.round(windowRect.width),
    height: Math.round(windowRect.height)
  };
}

function applyCanvasFloatWindowState(renderLinearAsDocumentMid) {
  if (!els.canvasFloatWindow) return;

  if (!renderLinearAsDocumentMid) {
    els.canvasFloatWindow.hidden = false;
    if (els.canvasFloatLauncher) els.canvasFloatLauncher.hidden = true;
    if (els.canvasFloatOpenButton) els.canvasFloatOpenButton.hidden = true;
    els.canvasFloatWindow.style.left = "";
    els.canvasFloatWindow.style.top = "";
    els.canvasFloatWindow.style.right = "";
    els.canvasFloatWindow.style.bottom = "";
    els.canvasFloatWindow.style.width = "";
    els.canvasFloatWindow.style.height = "";
    return;
  }

  const collapsed = Boolean(state.canvasFloatCollapsed);
  els.canvasFloatWindow.hidden = collapsed;
  if (els.canvasFloatLauncher) els.canvasFloatLauncher.hidden = !collapsed;
  if (els.canvasFloatOpenButton) els.canvasFloatOpenButton.hidden = !collapsed;
  if (collapsed) return;

  if (state.canvasFloatSize?.width && state.canvasFloatSize?.height) {
    els.canvasFloatWindow.style.width = `${Math.round(state.canvasFloatSize.width)}px`;
    els.canvasFloatWindow.style.height = `${Math.round(state.canvasFloatSize.height)}px`;
  } else {
    els.canvasFloatWindow.style.width = "";
    els.canvasFloatWindow.style.height = "";
  }

  if (state.canvasFloatPosition) {
    const clamped = clampCanvasFloatPosition(state.canvasFloatPosition, state.canvasFloatSize);
    state.canvasFloatPosition = clamped;
    els.canvasFloatWindow.style.left = `${clamped.x}px`;
    els.canvasFloatWindow.style.top = `${clamped.y}px`;
    els.canvasFloatWindow.style.right = "auto";
    els.canvasFloatWindow.style.bottom = "auto";
  } else {
    els.canvasFloatWindow.style.left = "";
    els.canvasFloatWindow.style.top = "";
    els.canvasFloatWindow.style.right = "";
    els.canvasFloatWindow.style.bottom = "";
  }
}

function render() {
  ensureActiveSelections();
  syncProjectChrome();
  syncCanvasChrome();
  syncSectionChrome();
  syncNavigationChrome();
  renderSidebarNavigation();
  applyCanvasFloatWindowState(false);
  if (state.workspaceMode === "home") {
    els.stage.style.transform = "none";
    renderHubHomePage();
    renderMinimap();
    renderCompletion();
    syncLayerUI();
    els.analysisPanel.hidden = true;
    return;
  }
  if (state.workspaceMode === "detail") {
    els.stage.style.transform = "none";
    renderHubDetailPage();
    renderMinimap();
    renderCompletion();
    syncLayerUI();
    els.analysisPanel.hidden = true;
    return;
  }
  if (state.section === "game") {
    els.viewTitle.textContent = gameSectionLabels[normalizeGameSection()];
    els.stage.style.transform = "none";
    syncTextDocumentChrome();
    renderGamePage();
    renderMinimap();
    renderCompletion();
    syncLayerUI();
    els.analysisPanel.hidden = true;
    return;
  }
  if (state.section === "templates") {
    els.viewTitle.textContent = state.templateSection === "content" ? "模板内容" : "模板信息";
    els.stage.style.transform = "none";
    renderTemplateWorkspacePage();
    renderMinimap();
    renderCompletion();
    syncLayerUI();
    els.analysisPanel.hidden = true;
    return;
  }
  if (!currentProject()) {
    els.viewTitle.textContent = "暂无画布";
    els.stage.style.transform = "none";
    renderEmptyWorkspace();
    renderMinimap();
    renderCompletion();
    els.analysisPanel.hidden = true;
    return;
  }
  if (state.section === "canvas" && !currentCanvas()) {
    els.viewTitle.textContent = "暂无画布";
    els.stage.style.transform = "none";
    renderEmptyCanvas();
    renderMinimap();
    renderCompletion();
    els.analysisPanel.hidden = true;
    return;
  }
  els.stage.style.transform = state.section === "canvas" ? `scale(${state.zoom})` : "none";
  els.zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
  const activeCanvas = currentCanvas();
  const renderCanvasAsDocumentMid = isStoryCanvasDocumentMode(activeCanvas);
  const activeView = renderCanvasAsDocumentMid ? "mid" : state.view;
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === activeView);
  });
  document.querySelectorAll("[data-canvas-mode]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.canvasMode ===
        (state.section === "canvas" &&
        activeCanvas &&
        (activeCanvas.type === "linear" || activeCanvas.type === "branch")
          ? state.canvasMode
          : "visual")
    );
  });
  const docEditorPane = els.docEditorPane || document.querySelector("#docEditorPane");
  if (docEditorPane) docEditorPane.hidden = !renderCanvasAsDocumentMid;
  applyCanvasFloatWindowState(renderCanvasAsDocumentMid);

  const titles = {
    canvas:
      activeCanvas?.type === "branch"
        ? "分支结构"
        : { macro: "宏观结构", mid: "全局节拍", micro: `${actLabel(state.focusedAct)}聚焦` }[activeView],
    blocks: "剧情块库",
    characters: "角色档案",
    notes: "创作笔记",
    game: "游戏文案",
    ai: "AI 剧本优化"
  };
  els.viewTitle.textContent = titles[state.section];

  if (state.section === "canvas") {
    if (activeCanvas.type === "branch") {
      if (renderCanvasAsDocumentMid) {
        const editor = els.docEditor || document.querySelector("#docEditor");
        const targetKind = getCanvasDocumentTargetKind(activeCanvas);
        const project = currentProject();
        if (editor && targetKind && project && !editor.matches(":focus") && !state.docDirty) {
          editor.value = window.actCanvasRuntime.serializeDocument(targetKind, {
            workspace: workspaceDocumentForRead(),
            projectId: project.id,
            canvasId: activeCanvas.id,
            projectKind: "story"
          });
        }
      }
      renderBranchCanvas();
    } else {
      if (renderCanvasAsDocumentMid) {
        const editor = els.docEditor || document.querySelector("#docEditor");
        if (editor && !editor.matches(":focus") && !state.docDirty) {
          editor.value = window.actCanvasRuntime.serializeLinearCanvasDocument(
            currentProject(),
            activeCanvas
          );
        }
      }
      if (activeView === "macro") renderMacro();
      if (activeView === "mid") renderMid();
      if (activeView === "micro") renderMicro();
    }
  }
  if (state.section === "blocks") {
    if (!isTextSectionDocumentMode()) renderBlocksPage();
  }
  if (state.section === "characters") {
    if (!isTextSectionDocumentMode()) renderCharactersPage();
  }
  if (state.section === "notes") {
    if (!isTextSectionDocumentMode()) renderNotesPage();
  }
  if (state.section === "ai") renderAiPage();
  syncTextDocumentChrome();

  renderMinimap();
  renderCompletion();
  syncLayerUI();
}

function renderStoryHeader() {
  const project = currentProject();
  const canvas = currentCanvas();
  const totalCapacity = state.acts.reduce((sum, act) => sum + act.capacity, 0);
  return `
    <header class="story-header">
      <div>
        <span class="eyebrow">${escapeHtml(canvas?.name || "STORY MAP")} · ${state.acts.length}-ACT STRUCTURE</span>
        <div class="story-title-row">
          <h1>${escapeHtml(project.name)}</h1>
          <button class="story-info-edit" data-edit-project-info>
            <svg viewBox="0 0 24 24"><path d="m4 20 4-1 11-11-3-3L5 16zM14 7l3 3"/></svg>
            编辑作品信息
          </button>
        </div>
        <p>${escapeHtml(project.logline || "尚未填写剧本总简介，点击“编辑作品信息”补充。")}</p>
      </div>
      <div class="story-stat">
        <div><strong>${state.acts.length}</strong><span>幕结构</span></div>
        <div><strong>${state.blocks.length}</strong><span>已写节拍</span></div>
        <div><strong>${totalCapacity}</strong><span>规划插槽</span></div>
      </div>
    </header>
  `;
}

function bindProjectInfoButtons() {
  els.stage.querySelectorAll("[data-edit-project-info]").forEach((button) => {
    button.addEventListener("click", () => openProjectModal("edit"));
  });
}

function renderEmptyCanvas() {
  els.stage.innerHTML = `
    <div class="empty-workspace empty-canvas-state">
      <div class="empty-canvas-diagram">
        <span></span><span></span><span></span>
      </div>
      <span class="eyebrow">PROJECT READY · NO CANVAS</span>
      <h1>作品已经建立，选择一种叙事模型</h1>
      <p>创建线性画布规划唯一故事路径，或创建分支画布设计选择、汇合和多个结局。</p>
      <button class="primary-button" id="emptyCanvasCreate">
        <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
        新建画布
      </button>
    </div>
  `;
  document.querySelector("#emptyCanvasCreate").addEventListener("click", openCanvasModal);
}

function renderEmptyWorkspace() {
  els.stage.innerHTML = `
    <div class="empty-workspace">
      <div class="empty-workspace-mark">
        <span></span><span></span><span></span>
      </div>
      <span class="eyebrow">EMPTY WORKSPACE</span>
      <h1>这里还没有故事画布</h1>
      <p>画布数量可以保持为 0。准备好开始时，再创建一份新的戏剧结构。</p>
      <button class="primary-button" id="emptyWorkspaceCreate">
        <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
        新建第一份画布
      </button>
    </div>
  `;
  document.querySelector("#emptyWorkspaceCreate").addEventListener("click", () => openProjectModal("create"));
}

function ensureGameProjectScaffold(project) {
  if (!project) return false;
  let changed = false;
  project.storyBlocks = Array.isArray(project.storyBlocks) ? project.storyBlocks : [];
  project.canvases = Array.isArray(project.canvases) ? project.canvases : [];
  project.characters = Array.isArray(project.characters) ? project.characters : [];
  project.notes = Array.isArray(project.notes) ? project.notes : [];
  if (!project.game || typeof project.game !== "object") {
    project.game = createEmptyGameModule();
    changed = true;
  }
  project.game.world = project.game.world || createEmptyGameModule().world;
  project.game.world.history = project.game.world.history || { summary: "", eras: [] };
  project.game.world.history.eras = Array.isArray(project.game.world.history.eras)
    ? project.game.world.history.eras
    : [];
  project.game.world.maps = Array.isArray(project.game.world.maps) ? project.game.world.maps : [];
  if (!project.game.world.maps.length) {
    const scaffold = createEmptyGameModule();
    project.game.world.maps = scaffold.world.maps;
    project.game.activeMapId = scaffold.activeMapId;
    changed = true;
  }
  project.game.world.maps.forEach((map) => {
    map.parentId = map.parentId ?? null;
    map.points = Array.isArray(map.points) ? map.points : [];
    map.points.forEach((point) => {
      point.relatedCharacterIds = Array.isArray(point.relatedCharacterIds) ? point.relatedCharacterIds : [];
      point.relatedStoryBlockIds = Array.isArray(point.relatedStoryBlockIds)
        ? point.relatedStoryBlockIds
        : [];
    });
  });
  if (!project.game.world.maps.some((map) => map.id === project.game.activeMapId)) {
    project.game.activeMapId = project.game.world.maps[0]?.id || null;
    changed = true;
  }
  if (!project.canvases.length) {
    const canvas = createLinearCanvas("主线剧情画板", createDefaultActs(4, 10));
    project.canvases.push(canvas);
    project.activeCanvasId = canvas.id;
    changed = true;
  }
  if (!project.canvases.some((canvas) => canvas.id === project.activeCanvasId)) {
    project.activeCanvasId = project.canvases[0]?.id || null;
    changed = true;
  }
  if (changed) project.updatedAt = new Date().toISOString();
  return changed;
}

function activeGameCanvas(project = currentGameProject()) {
  if (!project) return null;
  ensureGameProjectScaffold(project);
  return project.canvases.find((canvas) => canvas.id === project.activeCanvasId) || project.canvases[0] || null;
}

function currentGameMap(project = currentGameProject()) {
  if (!project) return null;
  ensureGameProjectScaffold(project);
  return (
    project.game.world.maps.find((map) => map.id === project.game.activeMapId) ||
    project.game.world.maps[0] ||
    null
  );
}

function activeGameMapPoint(map = currentGameMap()) {
  if (!map?.points?.length) return null;
  return map.points.find((point) => point.id === state.activeGameMapPointId) || map.points[0];
}

function gameMapLevelLabel(level) {
  return { world: "世界", region: "大区域", local: "小区域" }[level] || level;
}

function gamePointKindLabel(kind) {
  return {
    region: "区域",
    location: "地点",
    landmark: "地标",
    faction: "势力",
    event: "事件"
  }[kind] || kind;
}

function gameCanvasBlockIds(canvas) {
  if (!canvas) return [];
  if (canvas.type === "linear") {
    return [...(canvas.placements || [])]
      .sort((left, right) => left.order - right.order)
      .map((placement) => placement.blockId);
  }
  return [...(canvas.nodes || [])]
    .sort((left, right) => left.step - right.step || left.lane - right.lane)
    .map((node) => node.blockId);
}

function gameStoryBlockById(project, blockId) {
  return project?.storyBlocks?.find((block) => block.id === blockId) || null;
}

function touchGameProject(project) {
  if (project) project.updatedAt = new Date().toISOString();
}

function upsertReferenceSection(current, marker, body) {
  const text = String(current || "").trim();
  const start = text.indexOf(marker);
  if (start >= 0) {
    const nextMarker = text.indexOf("\n\n【", start + marker.length);
    const before = text.slice(0, start).trim();
    const after = nextMarker >= 0 ? text.slice(nextMarker).trim() : "";
    return [before, body.trim(), after].filter(Boolean).join("\n\n");
  }
  return text ? `${text}\n\n${body.trim()}` : body.trim();
}

function westernHistoryTemplatePoint(pointId) {
  return WESTERN_HISTORY_REFERENCE.points.find((point) => point.id === pointId) || null;
}

function westernHistoryTemplateShape(shapeId) {
  return WESTERN_HISTORY_REFERENCE.vectorDrawing.shapes.find((shape) => shape.id === shapeId) || null;
}

function isWesternHistoryTemplateMap(map) {
  return (
    String(map?.id || "").startsWith("hist-ref-map-") ||
    String(map?.description || "").includes("【历史参考图说明】") ||
    (Array.isArray(map?.points) && map.points.some((point) => String(point.id || "").startsWith("hist-ref-point-")))
  );
}

function isBlankGameScaffoldMap(map) {
  return (
    map?.parentId === null &&
    map?.level === "world" &&
    (map?.name || "") === "世界地图" &&
    !(map?.timeSlice || "").trim() &&
    !(map?.description || "").trim() &&
    !map?.vectorDrawing &&
    (!Array.isArray(map?.points) || map.points.length === 0)
  );
}

function createWesternHistoryTimeMap(spec) {
  const points = spec.pointIds
    .map(westernHistoryTemplatePoint)
    .filter(Boolean)
    .map((point) => ({
      ...clone(point),
      relatedCharacterIds: [],
      relatedStoryBlockIds: []
    }));
  const shapes = spec.vectorShapeIds.map(westernHistoryTemplateShape).filter(Boolean).map(clone);
  return {
    id: spec.id,
    parentId: null,
    level: "world",
    timeSlice: spec.timeSlice,
    name: spec.name,
    description: upsertReferenceSection("", "【历史参考图说明】", `${WESTERN_HISTORY_REFERENCE.mapDescription}\n\n【当前切片】\n${spec.description}`),
    vectorDrawing: {
      width: WESTERN_HISTORY_REFERENCE.vectorDrawing.width,
      height: WESTERN_HISTORY_REFERENCE.vectorDrawing.height,
      shapes
    },
    points
  };
}

async function applyWesternHistoryReference() {
  if (blockAiTaskAction()) return;
  if (!(await createRecoverySnapshot("game-history-reference"))) return;
  pushHistory();
  let project = currentGameProject();
  if (!project) {
    project = createGameProject("欧美历史参考样稿", "以欧洲与美洲真实历史切片作为世界观参考。");
    state.gameProjects.push(project);
    state.activeGameProjectId = project.id;
  } else {
    state.activeGameProjectId = project.id;
  }
  ensureGameProjectScaffold(project);
  project.game.world.overview = upsertReferenceSection(
    project.game.world.overview,
    "【欧美历史参考层】",
    WESTERN_HISTORY_REFERENCE.overview
  );
  project.game.world.history.summary = upsertReferenceSection(
    project.game.world.history.summary,
    "【真实历史时间切片：欧洲与美洲参考】",
    WESTERN_HISTORY_REFERENCE.historySummary
  );
  project.game.world.history.eras = [
    ...project.game.world.history.eras.filter((era) => !String(era.id || "").startsWith("hist-ref-")),
    ...clone(WESTERN_HISTORY_REFERENCE.eras)
  ];

  const userMaps = project.game.world.maps.filter(
    (map) => !isWesternHistoryTemplateMap(map) && !isBlankGameScaffoldMap(map)
  );
  const historyMaps = WESTERN_HISTORY_TIME_MAPS.map(createWesternHistoryTimeMap);
  project.game.world.maps = [...userMaps, ...historyMaps];
  project.game.activeMapId = historyMaps[0]?.id || userMaps[0]?.id || null;
  state.activeGameMapPointId = null;

  touchGameProject(project);
  state.hubSpace = "game";
  state.workspaceMode = "workbench";
  state.section = "game";
  state.gameSection = "map";
  closeDrawer();
  render();
  showToast("已填入欧美历史参考与世界地图草图");
}

async function applyCurrentTemplate() {
  const template = currentTemplate();
  if (!template) return;
  if (template.preset === "western-history") {
    await applyWesternHistoryReference();
    return;
  }
  if (blockAiTaskAction()) return;
  if (!(await createRecoverySnapshot("game-template-reference"))) return;
  pushHistory();
  let project = currentGameProject();
  if (!project) {
    project = createGameProject("模板资料样稿", `基于“${template.name}”建立的游戏文案。`);
    state.gameProjects.push(project);
    state.activeGameProjectId = project.id;
  }
  ensureGameProjectScaffold(project);
  project.game.world.overview = upsertReferenceSection(
    project.game.world.overview,
    `【模板：${template.name}】`,
    template.content || template.summary || "（此模板尚未填写内容）"
  );
  touchGameProject(project);
  state.hubSpace = "game";
  state.workspaceMode = "workbench";
  state.section = "game";
  state.gameSection = "base";
  closeDrawer();
  persistState();
  render();
  showToast(`已将“${template.name}”应用到游戏世界观`);
}

function createGameProjectAndOpen() {
  pushHistory();
  const project = createGameProject();
  state.gameProjects.push(project);
  state.activeGameProjectId = project.id;
  state.activeGameMapPointId = null;
  state.hubSpace = "game";
  state.workspaceMode = "detail";
  state.section = "detail";
  closeDrawer();
  persistState();
  render();
  showToast("已创建游戏文案工作区");
}

function renderGamePage() {
  const project = currentGameProject();
  if (!project) {
    els.stage.innerHTML = `
      <div class="empty-workspace game-empty-state">
        <div class="empty-workspace-mark">
          <span></span><span></span><span></span>
        </div>
        <span class="eyebrow">GAME CONTENT</span>
        <h1>从世界、人物和任务线开始搭建游戏文案</h1>
        <p>游戏文案会保存在独立的 gameProjects 区域，不会混进现有剧情画布数据。地图只记录文字、坐标和可选矢量绘图，不保存大图片。</p>
        <button class="primary-button" data-game-action="create-project">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
          新建游戏文案
        </button>
      </div>
    `;
    bindGamePageInteractions();
    return;
  }

  if (ensureGameProjectScaffold(project)) persistState();
  state.activeGameProjectId = project.id;
  const sectionKey = normalizeGameSection();
  const activeMap = currentGameMap(project);
  const activeCanvas = activeGameCanvas(project);
  const mapCount = project.game.world.maps.length;
  const pointCount = project.game.world.maps.reduce((sum, map) => sum + map.points.length, 0);
  const orderedBlocks = gameCanvasBlockIds(activeCanvas)
    .map((blockId) => gameStoryBlockById(project, blockId))
    .filter(Boolean);
  const sectionMarkup = {
    base: renderGameProjectBaseSection(project),
    map: renderGameMapSection(project, activeMap),
    characters: renderGameCharactersSection(project),
    story: renderGameStorySection(project, activeCanvas, orderedBlocks)
  }[sectionKey];

  if (isTextSectionDocumentMode() && (sectionKey === "base" || sectionKey === "map" || sectionKey === "characters" || sectionKey === "story")) {
    els.stage.innerHTML = `<div class="section-page game-page section-doc-placeholder"></div>`;
    bindGamePageInteractions();
    return;
  }

  els.stage.innerHTML = `
    <div class="section-page game-page">
      <header class="section-page-header game-page-header">
        <div>
          <span class="eyebrow">GAME CONTENT · AI MARKDOWN REVIEW</span>
          <h1>${escapeHtml(project.name || "未命名游戏文案")}</h1>
          <p>${escapeHtml(project.logline || "写下游戏的一句话体验承诺、核心冲突或主线目标。")}</p>
        </div>
        <div class="section-stats game-stats">
          <div><strong>${mapCount}</strong><span>地图</span></div>
          <div><strong>${pointCount}</strong><span>地图点</span></div>
          <div><strong>${project.characters.length}</strong><span>人物</span></div>
          <div><strong>${project.storyBlocks.length}</strong><span>剧情条目</span></div>
        </div>
      </header>

      <div class="game-action-row">
        <button class="secondary-button" data-game-action="create-project">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
          新建游戏文案
        </button>
        <button class="secondary-button" data-game-action="export-json">
          <svg viewBox="0 0 24 24"><path d="M6 3h9l3 3v15H6zM9 8h5M9 12h7M9 16h4"/></svg>
          导出 JSON
        </button>
        <button class="primary-button" data-game-action="export-md">
          <svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>
          导出评审稿
        </button>
      </div>

      ${sectionMarkup}
    </div>
  `;
  bindGamePageInteractions();
}

function hubSpaceLabel(space) {
  return { game: "游戏文案画布", story: "戏剧创作画布", templates: "模板库" }[space] || "创作空间";
}

function hubItems(space) {
  if (space === "game") return state.gameProjects;
  if (space === "story") return state.projects;
  return state.templates;
}

function hubItemStats(space, item) {
  if (space === "templates") return item.preset ? "内置资料模板" : "自定义模板";
  const canvasCount = item.canvases?.length || 0;
  const blockCount = item.storyBlocks?.length || 0;
  return `${canvasCount} ${space === "game" ? "个剧情画板" : "张画布"} · ${blockCount} ${space === "game" ? "条剧情" : "个剧情块"}`;
}

function hubActiveItem(space) {
  if (space === "game") return currentGameProject();
  if (space === "story") return currentProject();
  return currentTemplate();
}

function renderHubHomePage() {
  const space = state.hubSpace;
  const label = hubSpaceLabel(space);
  const items = hubItems(space);
  const isTemplate = space === "templates";
  const createLabel = isTemplate ? "新建模板" : space === "game" ? "新建游戏文案" : "新建戏剧作品";
  els.stage.innerHTML = `
    <div class="section-page hub-home-page">
      <header class="section-page-header hub-home-header">
        <div>
          <span class="eyebrow">${isTemplate ? "TEMPLATE LIBRARY" : space === "game" ? "GAME CONTENT" : "NARRATIVE CANVAS"}</span>
          <h1>${escapeHtml(label)}</h1>
          <p>${isTemplate ? "把可复用的资料沉淀为模板；点击模板先查看简介，再进入工作台编辑内容或应用到游戏文案。" : "从作品首页开始了解创作目标与进度，再进入对应工作台继续编辑。"}</p>
        </div>
        <button class="primary-button" data-hub-create="${space}">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
          ${createLabel}
        </button>
      </header>
      <div class="hub-card-grid">
        ${items.length ? items.map((item) => `
          <button class="hub-card" data-hub-item="${space}" data-hub-item-id="${escapeHtml(item.id)}">
            <span class="hub-card-mark">${escapeHtml((item.name || "?").trim().charAt(0) || "?")}</span>
            <span class="hub-card-copy">
              <strong>${escapeHtml(item.name || "未命名")}</strong>
              <small>${escapeHtml(hubItemStats(space, item))}</small>
              <em>${escapeHtml(item.summary || item.logline || "尚未填写一句话简介")}</em>
            </span>
            <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        `).join("") : `
          <button type="button" class="hub-empty-card" data-hub-create="${space}" aria-label="${createLabel}">
            <span aria-hidden="true">＋</span><strong>这里还没有${isTemplate ? "模板" : "作品"}</strong>
            <small>点击这里创建第一份${isTemplate ? "可复用资料" : "创作内容"}。</small>
          </button>
        `}
      </div>
    </div>
  `;
  bindHubHomePageInteractions();
}

function renderHubDetailPage() {
  const space = state.hubSpace;
  const item = hubActiveItem(space);
  if (!item) {
    state.workspaceMode = "home";
    state.section = "home";
    renderHubHomePage();
    return;
  }
  const isTemplate = space === "templates";
  const stats = isTemplate
    ? [{ value: item.preset ? "内置" : "自定义", label: "模板类型" }, { value: item.content?.trim() ? "已填写" : "待完善", label: "资料内容" }]
    : space === "game"
      ? [
          { value: item.game?.world?.maps?.length || 0, label: "地图" },
          { value: item.characters?.length || 0, label: "人物" },
          { value: item.storyBlocks?.length || 0, label: "剧情条目" }
        ]
      : [
          { value: item.canvases?.length || 0, label: "画布" },
          { value: item.storyBlocks?.length || 0, label: "剧情块" },
          { value: item.characters?.length || 0, label: "角色" }
        ];
  const intro = isTemplate
    ? item.summary || "这是一份待完善的可复用资料模板。"
    : item.logline || "还没有一句话简介；进入工作台后可随时补充。";
  els.stage.innerHTML = `
    <div class="section-page hub-detail-page">
      <button class="hub-back-link" data-hub-action="back-home">
        <svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>返回${escapeHtml(hubSpaceLabel(space))}
      </button>
      <article class="hub-detail-hero">
        <span class="eyebrow">${isTemplate ? "TEMPLATE OVERVIEW" : space === "game" ? "GAME PROJECT" : "STORY PROJECT"}</span>
        <h1>${escapeHtml(item.name || "未命名")}</h1>
        <p class="hub-detail-intro">${escapeHtml(isTemplate ? item.content || "模板内容尚未填写。" : intro)}</p>
        <div class="hub-detail-stats">
          ${stats.map((stat) => `<div><strong>${escapeHtml(String(stat.value))}</strong><span>${escapeHtml(stat.label)}</span></div>`).join("")}
        </div>
        <div class="hub-detail-actions">
          <button class="primary-button" data-hub-action="enter-workbench">
            进入工作台 <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
          </button>
          ${isTemplate ? `<button class="secondary-button" data-template-action="apply-current">应用到游戏文案</button>` : ""}
          ${isTemplate ? "" : `<button class="danger-button hub-delete-button" data-hub-action="delete-project">删除${space === "game" ? "游戏文案" : "作品"}</button>`}
        </div>
      </article>
    </div>
  `;
  bindHubPageInteractions();
}

function renderTemplateWorkspacePage() {
  const template = currentTemplate();
  if (!template) {
    state.workspaceMode = "home";
    state.section = "home";
    state.hubSpace = "templates";
    renderHubHomePage();
    return;
  }
  if (isTextSectionDocumentMode()) {
    els.stage.innerHTML = `<div class="section-page template-workspace-page section-doc-placeholder"></div>`;
    bindTemplateWorkspaceInteractions();
    return;
  }
  const contentSection = state.templateSection === "content";
  els.stage.innerHTML = `
    <div class="section-page template-workspace-page">
      <header class="section-page-header">
        <div>
          <span class="eyebrow">TEMPLATE WORKBENCH</span>
          <h1>${escapeHtml(template.name || "未命名模板")}</h1>
          <p>${escapeHtml(template.summary || "在这里沉淀可复用资料，并随时更新模板说明。")}</p>
        </div>
        <button class="secondary-button" data-template-action="apply-current">应用到游戏文案</button>
      </header>
      <section class="game-panel template-editor-panel">
        <header><div><span class="eyebrow">${contentSection ? "CONTENT" : "OVERVIEW"}</span><h2>${contentSection ? "模板内容" : "模板信息"}</h2></div></header>
        ${contentSection ? `
          <label class="game-field"><span>可复用资料</span><textarea data-template-field="content" rows="15" placeholder="写下世界观、规则、提示词或创作流程。">${escapeHtml(template.content || "")}</textarea></label>
        ` : `
          <div class="game-form-grid two">
            <label class="game-field"><span>模板名称</span><input data-template-field="name" value="${escapeHtml(template.name || "")}" /></label>
            <label class="game-field"><span>一句话说明</span><input data-template-field="summary" value="${escapeHtml(template.summary || "")}" /></label>
          </div>
          <p class="template-editor-note">模板会保存于当前浏览器；“应用到游戏文案”会将资料写入当前游戏项目的世界观概述。</p>
        `}
      </section>
    </div>
  `;
  bindTemplateWorkspaceInteractions();
}

function renderGameProjectBaseSection(project) {
  return `
    <section class="game-panel game-foundation-panel">
      <header>
        <div>
          <span class="eyebrow">PROJECT FOUNDATION</span>
          <h2>项目与世界观</h2>
        </div>
      </header>
      <div class="game-foundation-grid">
        <section class="game-subpanel">
          <div class="game-subpanel-heading">
            <span class="eyebrow">PROJECT</span>
            <h3>项目基底</h3>
          </div>
          <div class="game-form-grid two">
            <label class="game-field">
              <span>名称</span>
              <input data-game-field="project-name" value="${escapeHtml(project.name || "")}" />
            </label>
            <label class="game-field">
              <span>一句话概念</span>
              <input data-game-field="project-logline" value="${escapeHtml(project.logline || "")}" />
            </label>
          </div>
        </section>
        <section class="game-subpanel game-world-subpanel">
          <div class="game-subpanel-heading">
            <span class="eyebrow">WORLD</span>
            <h3>世界观</h3>
          </div>
          <div class="game-form-grid two">
            <label class="game-field">
              <span>世界观概述</span>
              <textarea data-game-field="world-overview" rows="9">${escapeHtml(project.game.world.overview || "")}</textarea>
            </label>
            <label class="game-field">
              <span>世界历史概述</span>
              <textarea data-game-field="history-summary" rows="9">${escapeHtml(project.game.world.history.summary || "")}</textarea>
            </label>
          </div>
        </section>
      </div>
    </section>
  `;
}

function renderGameMapSection(project, activeMap) {
  const selectedPoint = activeGameMapPoint(activeMap);
  return `
    <section class="game-panel game-map-panel">
      <header>
        <div>
          <span class="eyebrow">MAP</span>
          <h2>地图</h2>
        </div>
        <div class="game-panel-actions">
          <button class="secondary-button" data-game-action="add-time-map">
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            新建时间切片
          </button>
          <button class="secondary-button" data-game-action="add-child-map" ${activeMap?.level === "local" ? "disabled" : ""}>
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            新建下钻地图
          </button>
        </div>
      </header>
      <div class="game-map-layout">
        <div class="game-map-editor">
          <div class="game-form-grid two">
            <label class="game-field">
              <span>当前地图</span>
              <select data-game-field="active-map">
                ${project.game.world.maps
                  .map(
                    (map) =>
                      `<option value="${escapeHtml(map.id)}" ${map.id === activeMap?.id ? "selected" : ""}>${escapeHtml(map.timeSlice || gameMapLevelLabel(map.level))} · ${escapeHtml(map.name || "未命名地图")}</option>`
                  )
                  .join("")}
              </select>
            </label>
            <label class="game-field">
              <span>地图名称</span>
              <input data-game-field="map-name" value="${escapeHtml(activeMap?.name || "")}" />
            </label>
            <label class="game-field">
              <span>时间切片</span>
              <input data-game-field="map-time-slice" value="${escapeHtml(activeMap?.timeSlice || "")}" placeholder="例如：约公元前4000-前1000" />
            </label>
          </div>
          <label class="game-field">
            <span>地图说明</span>
            <textarea data-game-field="map-description" rows="4">${escapeHtml(activeMap?.description || "")}</textarea>
          </label>
          <div class="game-map-tree">
            ${project.game.world.maps
              .map(
                (map) => `
                  <button class="${map.id === activeMap?.id ? "active" : ""}" data-game-map-select="${escapeHtml(map.id)}">
                    <span>${escapeHtml(map.timeSlice || gameMapLevelLabel(map.level))}</span>
                    <strong>${escapeHtml(map.name || "未命名地图")}</strong>
                  </button>
                `
              )
              .join("")}
          </div>
        </div>
        <div class="game-map-preview-column">
          ${renderGameMapPreview(activeMap, selectedPoint)}
          ${renderGameSelectedMapPoint(project, activeMap, selectedPoint)}
        </div>
      </div>
      ${renderGameMapPointForm(project, activeMap)}
      ${renderGameMapPointList(project, activeMap, selectedPoint)}
    </section>
  `;
}

function renderGameCharactersSection(project) {
  return `
    <section class="game-panel">
      <header>
        <div>
          <span class="eyebrow">CHARACTERS</span>
          <h2>人物</h2>
        </div>
      </header>
      ${renderGameCharacterForm()}
      ${renderGameCharacterList(project)}
    </section>
  `;
}

function renderGameStorySection(project, activeCanvas, orderedBlocks) {
  return `
    <section class="game-panel">
      <header>
        <div>
          <span class="eyebrow">STORYBOARDS</span>
          <h2>剧情</h2>
        </div>
      </header>
      <div class="game-form-grid two">
        <label class="game-field">
          <span>当前剧情画板</span>
          <select data-game-field="active-storyboard">
            ${project.canvases
              .map(
                (canvas) =>
                  `<option value="${escapeHtml(canvas.id)}" ${canvas.id === activeCanvas?.id ? "selected" : ""}>${escapeHtml(canvas.name || "未命名画板")}</option>`
              )
              .join("")}
          </select>
        </label>
        <div class="game-inline-create">
          <input data-game-input="storyboard-name" placeholder="新剧情画板名称" />
          <button class="secondary-button" data-game-action="add-storyboard">新建画板</button>
        </div>
      </div>
      ${renderGameStoryBlockForm(project, activeCanvas)}
      <div class="game-list story-list">
        ${
          orderedBlocks.length
            ? orderedBlocks.map((block, index) => renderGameStoryBlock(project, block, index)).join("")
            : '<div class="game-empty-list">当前剧情画板还没有条目。</div>'
        }
      </div>
    </section>
  `;
}

function renderGameMapPreview(map, selectedPoint = activeGameMapPoint(map)) {
  if (!map) return '<div class="game-map-preview"><span>暂无地图</span></div>';
  return `
    <div class="game-map-preview" aria-label="${escapeHtml(map.name || "地图预览")}">
      <div class="game-map-grid"></div>
      ${renderGameVectorDrawing(map.vectorDrawing)}
      <div class="game-map-title">
        <strong>${escapeHtml(map.name || "未命名地图")}</strong>
        <span>${escapeHtml(map.timeSlice || gameMapLevelLabel(map.level))}</span>
      </div>
      ${
        map.points.length
          ? map.points
              .map(
                (point, index) => `
                  <button
                    type="button"
                    class="game-map-marker ${escapeHtml(point.kind)} ${point.id === selectedPoint?.id ? "selected" : ""}"
                    data-game-point-select="${escapeHtml(point.id)}"
                    style="left:${Math.max(0, Math.min(1, Number(point.x) || 0)) * 100}%;top:${Math.max(0, Math.min(1, Number(point.y) || 0)) * 100}%"
                    title="${escapeHtml(point.name)}"
                    aria-label="选择地图点 ${escapeHtml(point.name || `点 ${index + 1}`)}"
                  ><span>${index + 1}</span></button>
                `
              )
              .join("")
          : '<span class="game-map-empty-hint">添加地图点后会显示坐标位置</span>'
      }
    </div>
  `;
}

function renderGameSelectedMapPoint(project, map, point) {
  if (!map) return "";
  if (!point) {
    return `
      <div class="game-selected-point empty">
        <span>当前点位</span>
        <strong>暂无地图点</strong>
        <p>暂无点位描述。</p>
      </div>
    `;
  }
  const pointIndex = Math.max(0, map.points.findIndex((item) => item.id === point.id));
  const characters = point.relatedCharacterIds
    .map((id) => project.characters.find((character) => character.id === id)?.name)
    .filter(Boolean);
  const blocks = point.relatedStoryBlockIds
    .map((id) => project.storyBlocks.find((block) => block.id === id)?.title)
    .filter(Boolean);
  return `
    <div class="game-selected-point">
      <span>点 ${String(pointIndex + 1).padStart(2, "0")} · ${gamePointKindLabel(point.kind)} · ${Math.round(point.x * 100)}%, ${Math.round(point.y * 100)}%</span>
      <strong>${escapeHtml(point.name || "未命名地图点")}</strong>
      <p>${escapeHtml(point.description || "暂无说明")}</p>
      <small>${escapeHtml([...characters, ...blocks].join(" / ") || "暂无关联")}</small>
    </div>
  `;
}

function renderGameVectorDrawing(drawing) {
  if (!drawing || !Array.isArray(drawing.shapes) || !drawing.shapes.length) return "";
  const width = Math.max(1, Number(drawing.width) || 100);
  const height = Math.max(1, Number(drawing.height) || 100);
  const shapes = drawing.shapes
    .map((shape) => renderGameVectorShape(shape))
    .filter(Boolean)
    .join("");
  if (!shapes) return "";
  return `
    <svg class="game-map-vector-layer" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
      ${shapes}
    </svg>
  `;
}

function renderGameVectorShape(shape) {
  if (!shape || typeof shape !== "object") return "";
  const color = safeSvgColor(shape.color);
  if (shape.kind === "path") {
    const points = Array.isArray(shape.points) ? shape.points.map(renderGameVectorPoint).filter(Boolean) : [];
    if (points.length < 2) return "";
    return `<polyline points="${points.map((point) => `${point.x},${point.y}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 3" />`;
  }
  if (shape.kind === "polygon") {
    const points = Array.isArray(shape.points) ? shape.points.map(renderGameVectorPoint).filter(Boolean) : [];
    if (points.length < 3) return "";
    const fill = safeSvgColor(shape.fill, color);
    return `<polygon points="${points.map((point) => `${point.x},${point.y}`).join(" ")}" fill="${fill}" fill-opacity="0.32" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" />`;
  }
  if (shape.kind === "marker") {
    const point = renderGameVectorPoint(shape);
    if (!point) return "";
    return `<circle cx="${point.x}" cy="${point.y}" r="2.7" fill="${color}" stroke="#fffefa" stroke-width="1.2" />`;
  }
  if (shape.kind === "label") {
    const point = renderGameVectorPoint(shape);
    if (!point) return "";
    return `<text x="${point.x}" y="${point.y}" fill="${color}" font-size="4.2" font-weight="700" text-anchor="middle">${escapeHtml(shape.text || shape.label || "")}</text>`;
  }
  return "";
}

function renderGameMapPointForm(project, map) {
  const characterOptions = project.characters
    .map((character) => `<option value="${escapeHtml(character.id)}">${escapeHtml(character.name)}</option>`)
    .join("");
  const blockOptions = project.storyBlocks
    .map((block) => `<option value="${escapeHtml(block.id)}">${escapeHtml(block.title)}</option>`)
    .join("");
  return `
    <div class="game-subpanel">
      <h3>新增地图点</h3>
      <div class="game-form-grid point">
        <input data-game-input="point-name" placeholder="地点 / 势力 / 事件名称" ${map ? "" : "disabled"} />
        <select data-game-input="point-kind" ${map ? "" : "disabled"}>
          <option value="location">地点</option>
          <option value="region">区域</option>
          <option value="landmark">地标</option>
          <option value="faction">势力</option>
          <option value="event">事件</option>
        </select>
        <input data-game-input="point-x" type="number" min="0" max="100" value="50" ${map ? "" : "disabled"} />
        <input data-game-input="point-y" type="number" min="0" max="100" value="50" ${map ? "" : "disabled"} />
        <select data-game-input="point-character" ${map ? "" : "disabled"}>
          <option value="">不关联人物</option>
          ${characterOptions}
        </select>
        <select data-game-input="point-block" ${map ? "" : "disabled"}>
          <option value="">不关联剧情</option>
          ${blockOptions}
        </select>
      </div>
      <textarea data-game-input="point-description" rows="3" placeholder="写下这个点的叙事功能、可探索信息或任务钩子" ${map ? "" : "disabled"}></textarea>
      <button class="primary-button" data-game-action="add-point" ${map ? "" : "disabled"}>添加地图点</button>
    </div>
  `;
}

function renderGameMapPointList(project, map, selectedPoint = activeGameMapPoint(map)) {
  if (!map) return "";
  if (!map.points.length) return '<div class="game-empty-list">当前地图还没有地图点。</div>';
  return `
    <div class="game-list map-point-list">
      ${map.points
        .map((point, index) => {
          const characters = point.relatedCharacterIds
            .map((id) => project.characters.find((character) => character.id === id)?.name)
            .filter(Boolean);
          const blocks = point.relatedStoryBlockIds
            .map((id) => project.storyBlocks.find((block) => block.id === id)?.title)
            .filter(Boolean);
          return `
            <article class="${point.id === selectedPoint?.id ? "selected" : ""}">
              <button type="button" class="map-point-select" data-game-point-select="${escapeHtml(point.id)}">
                <span>点 ${String(index + 1).padStart(2, "0")} · ${gamePointKindLabel(point.kind)} · ${Math.round(point.x * 100)}%, ${Math.round(point.y * 100)}%</span>
                <strong>${escapeHtml(point.name || "未命名地图点")}</strong>
                <p>${escapeHtml(point.description || "暂无说明")}</p>
                <small>${escapeHtml([...characters, ...blocks].join(" / ") || "暂无关联")}</small>
              </button>
              <button class="danger-button" data-delete-game-point="${escapeHtml(point.id)}">删除</button>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderGameCharacterForm() {
  return `
    <div class="game-subpanel">
      <h3>新增人物</h3>
      <div class="game-form-grid character">
        <input data-game-input="character-name" placeholder="人物名称" />
        <input data-game-input="character-role" placeholder="定位 / 阵营 / 职责" />
        <input data-game-input="character-goal" placeholder="外在目标" />
        <input data-game-input="character-conflict" placeholder="内在冲突" />
      </div>
      <textarea data-game-input="character-arc" rows="3" placeholder="人物弧光或关键变化"></textarea>
      <button class="primary-button" data-game-action="add-character">添加人物</button>
    </div>
  `;
}

function renderGameCharacterList(project) {
  if (!project.characters.length) return '<div class="game-empty-list">还没有人物。</div>';
  return `
    <div class="game-list character-list">
      ${project.characters
        .map(
          (character) => `
            <article>
              <span class="game-character-avatar" style="--char-color:${safeSvgColor(character.color)}">${safeCharacterShort(character)}</span>
              <div>
                <strong>${escapeHtml(character.name || "未命名人物")}</strong>
                <p>${escapeHtml(character.role || "暂无定位")}</p>
                <small>${escapeHtml(character.goal || "暂无目标")} · ${escapeHtml(character.conflict || "暂无冲突")}</small>
              </div>
              <button class="danger-button" data-delete-game-character="${escapeHtml(character.id)}">删除</button>
            </article>
          `
        )
        .join("")}
    </div>
  `;
}

function renderGameStoryBlockForm(project, canvas) {
  const characterOptions = project.characters
    .map((character) => `<option value="${escapeHtml(character.id)}">${escapeHtml(character.name)}</option>`)
    .join("");
  return `
    <div class="game-subpanel">
      <h3>新增剧情条目</h3>
      <div class="game-form-grid story">
        <input data-game-input="story-title" placeholder="剧情条目标题" />
        <select data-game-input="story-character">
          <option value="">不关联人物</option>
          ${characterOptions}
        </select>
        <select data-game-input="story-canvas">
          ${project.canvases
            .map(
              (item) =>
                `<option value="${escapeHtml(item.id)}" ${item.id === canvas?.id ? "selected" : ""}>${escapeHtml(item.name || "未命名画板")}</option>`
            )
            .join("")}
        </select>
      </div>
      <textarea data-game-input="story-summary" rows="4" placeholder="写下任务目标、玩家行动、冲突或叙事功能"></textarea>
      <button class="primary-button" data-game-action="add-story-block">添加到剧情画板</button>
    </div>
  `;
}

function renderGameStoryBlock(project, block, index) {
  const characterNames = block.characters
    .map((id) => project.characters.find((character) => character.id === id)?.name)
    .filter(Boolean);
  return `
    <article>
      <div>
        <span>剧情 ${String(index + 1).padStart(2, "0")} · ${escapeHtml(block.theory || "未标记")}</span>
        <strong>${escapeHtml(block.title || "未命名剧情")}</strong>
        <p>${escapeHtml(block.summary || "暂无梗概")}</p>
        <small>${escapeHtml(characterNames.join(" / ") || "暂无人物")} · 情绪 ${escapeHtml(emotionText(block))}</small>
      </div>
      <button class="danger-button" data-delete-game-story-block="${escapeHtml(block.id)}">删除</button>
    </article>
  `;
}

function bindGamePageInteractions() {
  els.stage.querySelectorAll("[data-game-action='create-project']").forEach((button) => {
    button.addEventListener("click", createGameProjectAndOpen);
  });
  els.stage.querySelectorAll("[data-game-action='export-json']").forEach((button) => {
    button.addEventListener("click", exportGameJson);
  });
  els.stage.querySelectorAll("[data-game-action='export-md']").forEach((button) => {
    button.addEventListener("click", exportGameMarkdown);
  });
  els.stage
    .querySelector("[data-game-action='apply-western-history-reference']")
    ?.addEventListener("click", applyWesternHistoryReference);
  els.stage.querySelectorAll("[data-game-field]").forEach((field) => {
    field.addEventListener("input", updateGameField);
    field.addEventListener("change", updateGameField);
  });
  els.stage.querySelectorAll("[data-game-map-select]").forEach((button) => {
    button.addEventListener("click", () => {
      const project = currentGameProject();
      if (!project) return;
      project.game.activeMapId = button.dataset.gameMapSelect;
      state.activeGameMapPointId = null;
      touchGameProject(project);
      render();
    });
  });
  els.stage.querySelectorAll("[data-game-point-select]").forEach((button) => {
    button.addEventListener("click", () => selectGameMapPoint(button.dataset.gamePointSelect));
  });
  els.stage.querySelector("[data-game-action='add-time-map']")?.addEventListener("click", addGameTimeSliceMap);
  els.stage.querySelector("[data-game-action='add-child-map']")?.addEventListener("click", addChildGameMap);
  els.stage.querySelector("[data-game-action='add-point']")?.addEventListener("click", addGameMapPoint);
  els.stage.querySelectorAll("[data-delete-game-point]").forEach((button) => {
    button.addEventListener("click", () => deleteGameMapPoint(button.dataset.deleteGamePoint));
  });
  els.stage.querySelector("[data-game-action='add-character']")?.addEventListener("click", addGameCharacter);
  els.stage.querySelectorAll("[data-delete-game-character]").forEach((button) => {
    button.addEventListener("click", () => deleteGameCharacter(button.dataset.deleteGameCharacter));
  });
  els.stage.querySelector("[data-game-action='add-storyboard']")?.addEventListener("click", addGameStoryboard);
  els.stage.querySelector("[data-game-action='add-story-block']")?.addEventListener("click", addGameStoryBlock);
  els.stage.querySelectorAll("[data-delete-game-story-block]").forEach((button) => {
    button.addEventListener("click", () => deleteGameStoryBlock(button.dataset.deleteGameStoryBlock));
  });
}

function updateGameField(event) {
  const project = currentGameProject();
  if (!project) return;
  const field = event.currentTarget;
  const value = field.value;
  if (field.dataset.gameField === "active-project") {
    state.activeGameProjectId = value;
    render();
    return;
  }
  if (field.dataset.gameField === "active-map") {
    project.game.activeMapId = value;
    state.activeGameMapPointId = null;
    touchGameProject(project);
    render();
    return;
  }
  if (field.dataset.gameField === "active-storyboard") {
    switchGameStoryboard(value);
    return;
  }
  const map = currentGameMap(project);
  if (field.dataset.gameField === "project-name") project.name = value.trim() || "未命名游戏文案";
  if (field.dataset.gameField === "project-logline") project.logline = value.trim();
  if (field.dataset.gameField === "world-overview") project.game.world.overview = value.trim();
  if (field.dataset.gameField === "history-summary") project.game.world.history.summary = value.trim();
  if (field.dataset.gameField === "map-name" && map) map.name = value.trim() || "未命名地图";
  if (field.dataset.gameField === "map-time-slice" && map) map.timeSlice = value.trim();
  if (field.dataset.gameField === "map-description" && map) map.description = value.trim();
  touchGameProject(project);
  persistState();
}

function gameInput(name) {
  return els.stage.querySelector(`[data-game-input='${name}']`);
}

function selectGameMapPoint(pointId) {
  const map = currentGameMap();
  if (!map || !map.points.some((point) => point.id === pointId)) return;
  state.activeGameMapPointId = pointId;
  render();
}

function addChildGameMap() {
  const project = currentGameProject();
  const parent = currentGameMap(project);
  if (!project || !parent || parent.level === "local") return;
  pushHistory();
  const level = parent.level === "world" ? "region" : "local";
  const map = {
    id: createId(`game-map-${level}`),
    parentId: parent.id,
    level,
    timeSlice: parent.timeSlice || "",
    name: level === "region" ? "新大区域" : "新小区域",
    description: "",
    points: []
  };
  project.game.world.maps.push(map);
  project.game.activeMapId = map.id;
  state.activeGameMapPointId = null;
  touchGameProject(project);
  persistState();
  render();
  showToast(`已创建${gameMapLevelLabel(level)}地图`);
}

function addGameTimeSliceMap() {
  const project = currentGameProject();
  if (!project) return;
  pushHistory();
  const map = {
    id: createId("game-map-time"),
    parentId: null,
    level: "world",
    timeSlice: "新时间切片",
    name: "新历史地图",
    description: "",
    points: []
  };
  project.game.world.maps.push(map);
  project.game.activeMapId = map.id;
  state.activeGameMapPointId = null;
  touchGameProject(project);
  persistState();
  render();
  showToast("已创建时间切片地图");
}

function addGameMapPoint() {
  const project = currentGameProject();
  const map = currentGameMap(project);
  if (!project || !map) return;
  const name = gameInput("point-name")?.value.trim();
  if (!name) {
    showToast("请先填写地图点名称");
    return;
  }
  pushHistory();
  const characterId = gameInput("point-character")?.value || "";
  const blockId = gameInput("point-block")?.value || "";
  const point = {
    id: createId("game-point"),
    name,
    x: Math.max(0, Math.min(100, Number(gameInput("point-x")?.value) || 0)) / 100,
    y: Math.max(0, Math.min(100, Number(gameInput("point-y")?.value) || 0)) / 100,
    kind: gameInput("point-kind")?.value || "location",
    description: gameInput("point-description")?.value.trim() || "",
    relatedCharacterIds: characterId ? [characterId] : [],
    relatedStoryBlockIds: blockId ? [blockId] : []
  };
  map.points.push(point);
  state.activeGameMapPointId = point.id;
  touchGameProject(project);
  persistState();
  render();
  showToast("地图点已添加");
}

function deleteGameMapPoint(pointId) {
  const project = currentGameProject();
  const map = currentGameMap(project);
  if (!project || !map || !pointId) return;
  const point = map.points.find((item) => item.id === pointId);
  if (!window.confirm(`确认删除地图点《${point?.name || "未命名地图点"}》？删除后可用撤销 (Ctrl+Z) 恢复。`)) return;
  pushHistory();
  map.points = map.points.filter((point) => point.id !== pointId);
  if (state.activeGameMapPointId === pointId) {
    state.activeGameMapPointId = map.points[0]?.id || null;
  }
  touchGameProject(project);
  persistState();
  render();
  showToast("地图点已删除");
}

function addGameCharacter() {
  const project = currentGameProject();
  if (!project) return;
  const name = gameInput("character-name")?.value.trim();
  if (!name) {
    showToast("请先填写人物名称");
    return;
  }
  const colors = ["#4e83c7", "#e56f56", "#7458d8", "#769616", "#c39a38", "#3f8f78"];
  pushHistory();
  project.characters.push({
    id: createId("game-character"),
    name,
    short: name.charAt(0),
    color: colors[project.characters.length % colors.length],
    role: gameInput("character-role")?.value.trim() || "",
    goal: gameInput("character-goal")?.value.trim() || "",
    conflict: gameInput("character-conflict")?.value.trim() || "",
    arc: gameInput("character-arc")?.value.trim() || ""
  });
  touchGameProject(project);
  persistState();
  render();
  showToast("人物已添加");
}

function deleteGameCharacter(characterId) {
  const project = currentGameProject();
  if (!project || !characterId) return;
  const character = project.characters.find((item) => item.id === characterId);
  if (!window.confirm(`确认删除人物《${character?.name || "未命名人物"}》？相关剧情与地图点的关联会一并移除，可用撤销 (Ctrl+Z) 恢复。`)) return;
  pushHistory();
  project.characters = project.characters.filter((character) => character.id !== characterId);
  project.storyBlocks.forEach((block) => {
    block.characters = block.characters.filter((id) => id !== characterId);
  });
  project.game.world.maps.forEach((map) => {
    map.points.forEach((point) => {
      point.relatedCharacterIds = point.relatedCharacterIds.filter((id) => id !== characterId);
    });
  });
  touchGameProject(project);
  persistState();
  render();
  showToast("人物已删除");
}

// 与戏剧侧 switchCanvas 行为对齐：切换前先持久化、清空选中、关闭抽屉并提示。
function switchGameStoryboard(canvasId) {
  const project = currentGameProject();
  if (!project) return;
  if (canvasId === project.activeCanvasId) return;
  const canvas = project.canvases.find((item) => item.id === canvasId);
  if (!canvas) return;
  const proceed = () => {
    persistState();
    project.activeCanvasId = canvas.id;
    state.activeGameMapPointId = null;
    closeDrawer();
    touchGameProject(project);
    render();
    showToast(`已切换到剧情画板《${canvas.name || "未命名画板"}》`);
  };
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function addGameStoryboard() {
  const project = currentGameProject();
  if (!project) return;
  const name = gameInput("storyboard-name")?.value.trim() || "新剧情画板";
  pushHistory();
  const canvas = createLinearCanvas(name, createDefaultActs(4, 10));
  project.canvases.push(canvas);
  project.activeCanvasId = canvas.id;
  touchGameProject(project);
  persistState();
  render();
  showToast("剧情画板已创建");
}

function addGameStoryBlock() {
  const project = currentGameProject();
  if (!project) return;
  const title = gameInput("story-title")?.value.trim();
  if (!title) {
    showToast("请先填写剧情条目标题");
    return;
  }
  const canvasId = gameInput("story-canvas")?.value || project.activeCanvasId;
  const canvas = project.canvases.find((item) => item.id === canvasId) || activeGameCanvas(project);
  if (!canvas || canvas.type !== "linear") {
    showToast("当前版本先支持线性游戏剧情画板");
    return;
  }
  pushHistory();
  const characterId = gameInput("story-character")?.value || "";
  const block = {
    id: createId("game-block"),
    title,
    summary: gameInput("story-summary")?.value.trim() || "",
    characters: characterId ? [characterId] : [],
    emotion: 0,
    theory: "未标记",
    notes: ""
  };
  project.storyBlocks.push(block);
  canvas.placements.push({
    id: createId("game-placement"),
    blockId: block.id,
    act: 0,
    order: canvas.placements.length
  });
  project.activeCanvasId = canvas.id;
  touchGameProject(project);
  persistState();
  render();
  showToast("剧情条目已添加");
}

function deleteGameStoryBlock(blockId) {
  const project = currentGameProject();
  if (!project || !blockId) return;
  const block = project.storyBlocks.find((item) => item.id === blockId);
  if (!window.confirm(`确认删除剧情条目《${block?.title || "未命名剧情"}》？删除后可用撤销 (Ctrl+Z) 恢复。`)) return;
  pushHistory();
  project.storyBlocks = project.storyBlocks.filter((block) => block.id !== blockId);
  project.canvases.forEach((canvas) => {
    if (canvas.type === "linear") {
      canvas.placements = canvas.placements
        .filter((placement) => placement.blockId !== blockId)
        .map((placement, order) => ({ ...placement, order }));
    } else {
      const removedNodeIds = new Set(canvas.nodes.filter((node) => node.blockId === blockId).map((node) => node.id));
      canvas.nodes = canvas.nodes.filter((node) => node.blockId !== blockId);
      canvas.edges = canvas.edges.filter(
        (edge) => !removedNodeIds.has(edge.from) && !removedNodeIds.has(edge.to)
      );
      canvas.routeSelections = Object.fromEntries(
        Object.entries(canvas.routeSelections || {}).filter(([, edgeId]) =>
          canvas.edges.some((edge) => edge.id === edgeId)
        )
      );
    }
  });
  project.game.world.maps.forEach((map) => {
    map.points.forEach((point) => {
      point.relatedStoryBlockIds = point.relatedStoryBlockIds.filter((id) => id !== blockId);
    });
  });
  touchGameProject(project);
  persistState();
  render();
  showToast("剧情条目已删除");
}

function exportGameJson() {
  const project = currentGameProject();
  if (!project) {
    showToast("请先创建游戏文案");
    return;
  }
  ensureGameProjectScaffold(project);
  if (!persistState()) {
    showToast("当前数据校验失败，无法导出游戏 JSON");
    return;
  }
  const exportData = window.actCanvasRuntime.generateGameContentExport(project, state.schemaVersion);
  downloadBlob(
    new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json;charset=utf-8" }),
    `${safeFilenamePart(project.name)}-游戏文案.json`
  );
  els.workspaceMenu.hidden = true;
  showToast("游戏 JSON 已导出");
}

function exportGameMarkdown() {
  const project = currentGameProject();
  if (!project) {
    showToast("请先创建游戏文案");
    return;
  }
  ensureGameProjectScaffold(project);
  if (!persistState()) {
    showToast("当前数据校验失败，无法导出游戏评审稿");
    return;
  }
  const exportData = window.actCanvasRuntime.generateGameContentExport(project, state.schemaVersion);
  const markdown = window.actCanvasRuntime.generateGameContentMarkdown(exportData);
  downloadTextFile(markdown, `${safeFilenamePart(project.name)}-游戏文案评审稿.md`, "text/markdown;charset=utf-8");
  els.workspaceMenu.hidden = true;
  showToast("游戏评审稿已导出");
}

function canvasBlockUsage(canvas, blockId) {
  if (!canvas) return 0;
  if (canvas.type === "branch") {
    return (canvas.nodes || []).filter((node) => node.blockId === blockId).length;
  }
  return (canvas.placements || []).filter((placement) => placement.blockId === blockId).length;
}

function blockUsages(blockId) {
  return (currentProject()?.canvases || [])
    .map((canvas) => ({
      canvas,
      count: canvasBlockUsage(canvas, blockId)
    }))
    .filter((usage) => usage.count > 0);
}

function renderBlocksPage() {
  const project = currentProject();
  const blocks = project?.storyBlocks || [];
  const referencedCount = blocks.filter((block) => blockUsages(block.id).length > 0).length;
  els.stage.innerHTML = `
    <div class="section-page block-library-page ${state.bulkSelectionSection === "blocks" ? "batch-selection-mode" : ""}">
      <header class="section-page-header">
        <div>
          <span class="eyebrow">STORY BLOCK LIBRARY</span>
          <h1>一份内容，多种叙事结构</h1>
          <p>剧情块属于作品。画布只引用剧情块；移除引用不会删除内容，彻底删除会清除所有画布中的对应节点。</p>
        </div>
        <div class="section-stats">
          <div><strong>${blocks.length}</strong><span>剧情块</span></div>
          <div><strong>${referencedCount}</strong><span>已使用</span></div>
          <div><strong>${blocks.length - referencedCount}</strong><span>未使用</span></div>
        </div>
      </header>
      ${renderBulkSelectionBar("blocks", blocks.length)}
      ${
        blocks.length
          ? `<div class="block-library-grid">${blocks.map(renderBlockLibraryCard).join("")}</div>`
          : renderEmptyState("还没有剧情块", "在作品库中创建内容，再决定把它放进哪一张画布。", "新建剧情块", "block")
      }
    </div>
  `;
  bindBlockLibraryInteractions();
}

function aiGeneratedBadge(entity) {
  return entity?.aiOptimization
    ? '<span class="ai-generated-badge" title="由 AI 优化任务生成">AI生成</span>'
    : "";
}

function renderBlockLibraryCard(block) {
  const usages = blockUsages(block.id);
  const activeCanvas = currentCanvas();
  const usedHere = activeCanvas ? canvasBlockUsage(activeCanvas, block.id) > 0 : false;
  const selectionMode = state.bulkSelectionSection === "blocks";
  const selected = state.selectedBlockIds.includes(block.id);
  return `
    <article class="block-library-card ${block.aiOptimization ? "ai-generated-card" : ""} ${selected ? "batch-selected" : ""}" data-library-block="${safeAttr(block.id)}">
      <header>
        <div>
          <div class="block-library-labels">
            <span class="block-library-theory">${escapeHtml(block.theory || "未标记")}</span>
            ${aiGeneratedBadge(block)}
          </div>
          <h2>${escapeHtml(block.title || "未命名剧情块")}</h2>
        </div>
        <div class="card-header-actions">
          ${
            selectionMode
              ? renderBatchSelectionToggle("block", block.id, selected, block.title || "未命名剧情块")
              : ""
          }
          <span class="block-library-emotion ${Number(block.emotion || 0) < 0 ? "negative" : "positive"}">
            ${escapeHtml(emotionText(block))}
          </span>
        </div>
      </header>
      <p>${escapeHtml(block.summary || "尚未填写一句话梗概。")}</p>
      <div class="block-usage-list">
        <strong>画布引用</strong>
        ${
          usages.length
            ? usages
                .map(
                  ({ canvas }) => `
                    <div class="block-usage-row">
                      <span><b>${escapeHtml(canvas.name)}</b><small>${canvas.type === "branch" ? "分支画布" : "线性画布"}</small></span>
                      <button data-remove-block-use="${safeAttr(block.id)}" data-remove-from-canvas="${safeAttr(canvas.id)}">移除</button>
                    </div>
                  `
                )
                .join("")
            : '<div class="block-unused-state">未加入任何画布</div>'
        }
      </div>
      <footer>
        <button class="secondary-button" data-edit-library-block="${safeAttr(block.id)}">编辑内容</button>
        <button
          class="secondary-button"
          data-add-library-block="${safeAttr(block.id)}"
          ${!activeCanvas || usedHere ? "disabled" : ""}
        >${usedHere ? "当前画布已使用" : "加入当前画布"}</button>
        <button class="danger-button" data-delete-library-block="${safeAttr(block.id)}">彻底删除</button>
      </footer>
    </article>
  `;
}

function bindBlockLibraryInteractions() {
  bindBulkSelectionInteractions("blocks");
  els.stage.querySelectorAll("[data-edit-library-block]").forEach((button) => {
    button.addEventListener("click", () => openDrawer(button.dataset.editLibraryBlock));
  });
  els.stage.querySelectorAll("[data-add-library-block]").forEach((button) => {
    button.addEventListener("click", () => addLibraryBlockToCurrentCanvas(button.dataset.addLibraryBlock));
  });
  els.stage.querySelectorAll("[data-remove-block-use]").forEach((button) => {
    button.addEventListener("click", () =>
      removeBlockFromCanvas(button.dataset.removeBlockUse, button.dataset.removeFromCanvas)
    );
  });
  els.stage.querySelectorAll("[data-delete-library-block]").forEach((button) => {
    button.addEventListener("click", () => openDeleteBlockModal(button.dataset.deleteLibraryBlock));
  });
  els.stage.querySelector("[data-empty-action='block']")?.addEventListener("click", createLibraryBlock);
}

function createLibraryBlock() {
  const project = currentProject();
  if (!project) return;
  pushHistory();
  const id = `block-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  project.storyBlocks.push({
    id,
    title: "未命名剧情块",
    summary: "",
    characters: [],
    emotion: 0,
    theory: "未标记",
    notes: ""
  });
  persistState();
  render();
  openDrawer(id);
}

function addLibraryBlockToCurrentCanvas(blockId) {
  if (blockAiTaskSourceCanvasAction()) return;
  const canvas = currentCanvas();
  const block = storyBlockById(blockId);
  if (!canvas || !block) {
    showToast("请先创建一张画布");
    return;
  }
  if (canvasBlockUsage(canvas, blockId)) {
    showToast("同一张画布最多使用同一剧情块一次");
    return;
  }
  if (canvas.type === "branch") {
    openBranchNodeModal("reuse", state.selectedBranchNodeId);
    els.branchStoryBlockInput.value = blockId;
    return;
  }
  pushHistory();
  persistState();
  canvas.placements.push({
    id: `placement-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    blockId,
    act: Math.min(state.focusedAct, Math.max(0, canvas.acts.length - 1)),
    order: canvas.placements.length
  });
  loadActiveCanvas();
  persistState();
  render();
  showToast(`已加入《${canvas.name}》`);
}

function renderCharactersPage() {
  const libraryBlocks = currentProject()?.storyBlocks || [];
  const totalAppearances = state.characters.reduce(
    (sum, character) => sum + libraryBlocks.filter((block) => block.characters.includes(character.id)).length,
    0
  );
  els.stage.innerHTML = `
    <div class="section-page ${state.bulkSelectionSection === "characters" ? "batch-selection-mode" : ""}">
      <header class="section-page-header">
        <div>
          <span class="eyebrow">CHARACTER ARCHIVE</span>
          <h1>角色不是标签，而是持续变化的选择</h1>
          <p>角色档案与剧情块实时关联。出场次数、首次出现和情绪跨度都会随画布更新。</p>
        </div>
        <div class="section-stats">
          <div><strong>${state.characters.length}</strong><span>角色</span></div>
          <div><strong>${totalAppearances}</strong><span>累计出场</span></div>
        </div>
      </header>
      ${renderBulkSelectionBar("characters", state.characters.length)}
      ${
        state.characters.length
          ? `<div class="character-grid">
              ${state.characters.map((character) => renderCharacterCard(character)).join("")}
            </div>`
          : renderEmptyState("暂无角色", "先创建故事中的第一个行动者，再把他放进剧情块。", "新建角色", "character")
      }
    </div>
  `;
  bindBulkSelectionInteractions("characters");
  els.stage.querySelectorAll("[data-edit-character]").forEach((button) => {
    button.addEventListener("click", () => openCharacterModal(button.dataset.editCharacter));
  });
  els.stage.querySelectorAll("[data-character-lane]").forEach((button) => {
    button.addEventListener("click", () => {
      enterWorkbench("story", "canvas", { skipRender: true });
      state.activeLayer = "character";
      setCharacterFilter(button.dataset.characterLane);
    });
  });
  els.stage.querySelector("[data-empty-action='character']")?.addEventListener("click", () => openCharacterModal());
}

function renderCharacterCard(character) {
  const libraryBlocks = currentProject()?.storyBlocks || [];
  const appearances = libraryBlocks.filter((block) => block.characters.includes(character.id));
  const firstBlock = appearances[0];
  const emotions = appearances.map((block) => block.emotion);
  const emotionSpan = emotions.length ? Math.max(...emotions) - Math.min(...emotions) : 0;
  const selectionMode = state.bulkSelectionSection === "characters";
  const selected = state.selectedCharacterIds.includes(character.id);
  return `
    <article
      class="character-card ${character.aiOptimization ? "ai-generated-card ai-generated-character" : ""} ${selected ? "batch-selected" : ""}"
      data-character-id="${escapeHtml(character.id)}"
      style="--character-color:${safeSvgColor(character.color)}"
    >
      <header>
        <span class="character-portrait">${escapeHtml(character.short || character.name.charAt(0))}</span>
        <div>
          ${aiGeneratedBadge(character)}
          <h2>${escapeHtml(character.name)}</h2>
          <p>${escapeHtml(character.role || "尚未定义角色定位")}</p>
        </div>
        ${
          selectionMode
            ? renderBatchSelectionToggle("character", character.id, selected, character.name)
            : `
              <button class="icon-button" data-edit-character="${safeAttr(character.id)}" aria-label="编辑${escapeHtml(character.name)}">
                <svg viewBox="0 0 24 24"><path d="m4 20 4-1 11-11-3-3L5 16zM14 7l3 3"/></svg>
              </button>
            `
        }
      </header>
      <div class="character-metrics">
        <span><strong>${appearances.length}</strong>次出场</span>
        <span><strong>${emotionSpan}</strong>情绪跨度</span>
        <span><strong>${firstBlock ? String(libraryBlocks.findIndex((block) => block.id === firstBlock.id) + 1).padStart(2, "0") : "—"}</strong>首次记录</span>
      </div>
      <div class="character-field"><span>外在目标</span><p>${escapeHtml(character.goal || "尚未填写")}</p></div>
      <div class="character-field"><span>内在冲突</span><p>${escapeHtml(character.conflict || "尚未填写")}</p></div>
      <div class="character-arc">
        <span>人物弧光</span>
        <p>${escapeHtml(character.arc || "为角色写下起点、变化与终点。")}</p>
      </div>
      <footer>
        <div class="appearance-dots">
          ${libraryBlocks
            .map((block) => `<i class="${block.characters.includes(character.id) ? "active" : ""}" title="${escapeHtml(block.title)}"></i>`)
            .join("")}
        </div>
        <button data-character-lane="${safeAttr(character.id)}">在画布中查看动线</button>
      </footer>
    </article>
  `;
}

function selectedIdsForSection(section) {
  return section === "blocks" ? state.selectedBlockIds : state.selectedCharacterIds;
}

function setSelectedIdsForSection(section, ids) {
  if (section === "blocks") state.selectedBlockIds = ids;
  if (section === "characters") state.selectedCharacterIds = ids;
}

function itemIdsForSection(section) {
  return section === "blocks"
    ? (currentProject()?.storyBlocks || []).map((block) => block.id)
    : state.characters.map((character) => character.id);
}

function renderBatchSelectionToggle(type, id, selected, label) {
  return `
    <button
      class="batch-select-toggle ${selected ? "selected" : ""}"
      data-batch-select-${type}="${id}"
      aria-pressed="${selected}"
      aria-label="${selected ? "取消选择" : "选择"}${escapeHtml(label)}"
    >
      <svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>
    </button>
  `;
}

function renderBulkSelectionBar(section, totalCount) {
  if (state.bulkSelectionSection !== section) return "";
  const selectedCount = selectedIdsForSection(section).length;
  const allSelected = totalCount > 0 && selectedCount === totalCount;
  return `
    <div class="batch-selection-bar" data-batch-section="${section}">
      <div>
        <strong>已选择 ${selectedCount} 项</strong>
        <span>${section === "blocks" ? "删除剧情块会清理所有画布引用" : "删除角色会清理所有剧情块中的出场引用"}</span>
      </div>
      <button class="secondary-button" data-batch-select-all>${allSelected ? "取消全选" : "全选"}</button>
      <button class="danger-button" data-open-bulk-delete ${selectedCount ? "" : "disabled"}>
        删除选中${selectedCount ? `（${selectedCount}）` : ""}
      </button>
      <button class="secondary-button" data-exit-bulk-selection>完成</button>
    </div>
  `;
}

function toggleBulkSelectionMode(section = state.section) {
  if (!["blocks", "characters"].includes(section)) return;
  if (blockAiTaskAction()) return;
  if (state.bulkSelectionSection === section) {
    state.bulkSelectionSection = null;
    setSelectedIdsForSection(section, []);
  } else {
    state.bulkSelectionSection = section;
    state.selectedBlockIds = [];
    state.selectedCharacterIds = [];
  }
  render();
}

function toggleBulkSelection(section, id) {
  const selectedIds = selectedIdsForSection(section);
  setSelectedIdsForSection(
    section,
    selectedIds.includes(id)
      ? selectedIds.filter((selectedId) => selectedId !== id)
      : [...selectedIds, id]
  );
  render();
}

function bindBulkSelectionInteractions(section) {
  const type = section === "blocks" ? "block" : "character";
  els.stage.querySelectorAll(`[data-batch-select-${type}]`).forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.batchSelectBlock || button.dataset.batchSelectCharacter;
      if (id) toggleBulkSelection(section, id);
    });
  });
  els.stage.querySelector("[data-batch-select-all]")?.addEventListener("click", () => {
    const allIds = itemIdsForSection(section);
    const selectedIds = selectedIdsForSection(section);
    setSelectedIdsForSection(section, selectedIds.length === allIds.length ? [] : allIds);
    render();
  });
  els.stage
    .querySelector("[data-open-bulk-delete]")
    ?.addEventListener("click", openBulkDeleteModal);
  els.stage
    .querySelector("[data-exit-bulk-selection]")
    ?.addEventListener("click", () => toggleBulkSelectionMode(section));
}

function openBulkDeleteModal() {
  if (blockAiTaskAction()) return;
  const section = state.bulkSelectionSection;
  const selectedIds = selectedIdsForSection(section);
  if (!section || !selectedIds.length) return;
  const deletingBlocks = section === "blocks";
  const affectedCanvasCount = deletingBlocks
    ? new Set(selectedIds.flatMap((blockId) => blockUsages(blockId).map(({ canvas }) => canvas.id))).size
    : 0;
  const affectedBlockCount = deletingBlocks
    ? 0
    : (currentProject()?.storyBlocks || []).filter((block) =>
        block.characters.some((characterId) => selectedIds.includes(characterId))
      ).length;
  els.bulkDeleteTitle.textContent = deletingBlocks ? "批量删除剧情块" : "批量删除角色";
  els.bulkDeleteDescription.textContent = deletingBlocks
    ? "所选剧情块将从作品库和所有引用它们的画布中消失。"
    : "所选角色将从角色档案和所有剧情块的出场信息中消失。";
  els.bulkDeleteAvatar.textContent = deletingBlocks ? "块" : "角";
  els.bulkDeleteSummary.textContent = `已选择 ${selectedIds.length} 个${deletingBlocks ? "剧情块" : "角色"}`;
  els.bulkDeleteUsage.textContent = deletingBlocks
    ? `涉及 ${affectedCanvasCount} 张画布`
    : `涉及 ${affectedBlockCount} 个剧情块`;
  els.bulkDeleteImpact.textContent = deletingBlocks
    ? "分支节点、相关连线和线性画布引用会一并清理。删除前会创建本地恢复快照。"
    : "剧情块本身不会删除，只会清除所选角色的出场引用。删除前会创建本地恢复快照。";
  els.bulkDeleteModal.hidden = false;
}

function closeBulkDeleteModal() {
  els.bulkDeleteModal.hidden = true;
}

async function deleteSelectedItems() {
  if (blockAiTaskAction()) return;
  const section = state.bulkSelectionSection;
  const selectedIds = [...selectedIdsForSection(section)];
  const project = currentProject();
  if (!project || !section || !selectedIds.length) return;
  const deletingBlocks = section === "blocks";
  if (!(await createRecoverySnapshot(deletingBlocks ? "delete-story-blocks" : "delete-characters"))) {
    return;
  }
  pushHistory();
  executeWorkspaceCommand({
    type: deletingBlocks ? "delete-story-blocks" : "delete-characters",
    projectId: project.id,
    [deletingBlocks ? "blockIds" : "characterIds"]: selectedIds
  });
  closeDrawer();
  closeBulkDeleteModal();
  state.bulkSelectionSection = null;
  state.selectedBlockIds = [];
  state.selectedCharacterIds = [];
  render();
  showToast(`已批量删除 ${selectedIds.length} 个${deletingBlocks ? "剧情块" : "角色"}`);
}

function renderNotesPage() {
  const categories = ["全部", ...new Set(state.notes.map((note) => note.category))];
  const orderedNotes = [...state.notes].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt)
  );
  els.stage.innerHTML = `
    <div class="section-page notes-page">
      <header class="section-page-header">
        <div>
          <span class="eyebrow">WRITING NOTEBOOK</span>
          <h1>把灵感放在它不会丢失的地方</h1>
          <p>这里适合记录未成熟的念头、结构问题、人物研究，以及稍后再处理的创作债务。</p>
        </div>
        <div class="section-stats">
          <div><strong>${state.notes.length}</strong><span>笔记</span></div>
          <div><strong>${state.notes.filter((note) => note.pinned).length}</strong><span>已置顶</span></div>
        </div>
      </header>
      <div class="notes-layout">
        <aside class="notes-categories">
          <h3>分类</h3>
          ${categories.map((category, index) => `<button class="${index === 0 ? "active" : ""}" data-note-filter="${escapeHtml(category)}"><span>${escapeHtml(category)}</span><strong>${category === "全部" ? state.notes.length : state.notes.filter((note) => note.category === category).length}</strong></button>`).join("")}
        </aside>
        <section class="notes-board">
          ${
            orderedNotes.length
              ? orderedNotes.map((note) => renderNoteCard(note)).join("")
              : renderEmptyState("还没有创作笔记", "记录第一个灵感、待解决问题或研究线索。", "新建笔记", "note")
          }
        </section>
      </div>
    </div>
  `;
  bindNotePageInteractions();
}

function aiConfigDraft() {
  if (!state.aiConfigDraft) {
    state.aiConfigDraft = window.actCanvasRuntime.loadAiConfig();
  }
  return state.aiConfigDraft;
}

function selectedAiSourceCanvas() {
  const project = currentProject();
  if (!project) return null;
  return (
    project.canvases.find((canvas) => canvas.id === state.aiSourceCanvasId) ||
    project.canvases.find((canvas) => canvas.id === project.activeCanvasId) ||
    project.canvases[0] ||
    null
  );
}

function aiSourcePreview(project, canvas, scope) {
  if (!project || !canvas) return null;
  try {
    return window.actCanvasRuntime.createAiInput(project, canvas, scope);
  } catch {
    return null;
  }
}

function isAiTaskRunning() {
  return state.aiStatus === "running";
}

function blockAiTaskAction() {
  if (!isAiTaskRunning()) return false;
  showToast(AI_TASK_LOCK_MESSAGE);
  return true;
}

function aiTaskLocksCanvas(canvasId = currentCanvas()?.id) {
  return (
    isAiTaskRunning() &&
    Boolean(canvasId) &&
    state.aiTaskSourceCanvasId === canvasId
  );
}

function blockAiTaskSourceCanvasAction(canvasId = currentCanvas()?.id) {
  if (!aiTaskLocksCanvas(canvasId)) return false;
  showToast(AI_TASK_LOCK_MESSAGE);
  return true;
}

function renderAiPage() {
  const project = currentProject();
  const config = aiConfigDraft();
  const sourceCanvas = selectedAiSourceCanvas();
  const effectiveScope =
    sourceCanvas?.type === "branch" ? state.aiScope : "linear";
  const preview = aiSourcePreview(project, sourceCanvas, effectiveScope);
  const testingConnection = state.aiStatus === "testing";
  const taskRunning = isAiTaskRunning();
  const statusLabel = {
    idle: "配置仅保存在当前浏览器",
    testing: "正在验证 API 配置…",
    running: "AI 正在分析剧情并拆分节拍，请勿关闭页面…",
    success: state.aiStatusMessage || "AI 优化已完成",
    error: state.aiStatusMessage || "AI 请求失败"
  }[state.aiStatus];

  els.stage.innerHTML = `
    <div class="section-page ai-page">
      <header class="section-page-header ai-page-header">
        <div>
          <span class="eyebrow">AI STORY REFINEMENT</span>
          <h1>保留原稿，生成一份节奏更清晰的剧本</h1>
          <p>AI 只创建新的剧情块、角色副本和画布。原画布、原剧情块及原角色不会被替换或改写。</p>
        </div>
        <div class="ai-page-badge"><span>独立模块</span><strong>硅基流动</strong></div>
      </header>

      <div class="ai-layout">
        <section class="ai-card ai-source-card">
          <header>
            <span class="ai-step">01</span>
            <div><strong>选择优化来源</strong><small>可以选择作品中的任意线性、路径或分支画布</small></div>
          </header>
          ${
            sourceCanvas
              ? `
                <label class="ai-field">
                  <span>来源画布</span>
                  <select id="aiSourceCanvas" ${taskRunning ? 'data-ai-task-locked aria-disabled="true"' : ""}>
                    ${project.canvases
                      .map(
                        (canvas) => `
                          <option value="${canvas.id}" ${canvas.id === sourceCanvas.id ? "selected" : ""}>
                            ${escapeHtml(canvas.name)} · ${canvas.type === "branch" ? "分支画布" : "线性画布"}
                          </option>
                        `
                      )
                      .join("")}
                  </select>
                </label>
                <label class="ai-field" id="aiScopeField" ${sourceCanvas.type !== "branch" ? "hidden" : ""}>
                  <span>分支优化范围</span>
                  <select id="aiScope" ${taskRunning ? 'data-ai-task-locked aria-disabled="true"' : ""}>
                    <option value="branch-full" ${state.aiScope === "branch-full" ? "selected" : ""}>优化完整分支结构</option>
                    <option value="branch-path" ${state.aiScope === "branch-path" ? "selected" : ""}>仅优化当前选中的体验路径</option>
                  </select>
                </label>
                <div class="ai-source-summary">
                  <div><strong>${preview?.items.length || 0}</strong><span>${sourceCanvas.type === "branch" && effectiveScope === "branch-full" ? "来源节点" : "来源剧情块"}</span></div>
                  <div><strong>${preview?.acts.length || sourceCanvas.acts.length}</strong><span>幕结构</span></div>
                  <div><strong>${preview?.outputCanvasType === "branch" ? "分支" : "线性"}</strong><span>输出类型</span></div>
                </div>
                <p class="ai-source-note">${
                  sourceCanvas.type === "branch" && effectiveScope === "branch-full"
                    ? "节点会在原位置拆成节拍链，原选择、汇合、路线标签和结局连线由应用自动恢复。"
                    : sourceCanvas.type === "branch"
                      ? "将读取该分支画布当前高亮的体验路径，并生成独立的 AI 优化线性画布。"
                      : "将按当前线性顺序和幕结构重新拆分剧情块。"
                }</p>
              `
              : '<div class="ai-empty-source">当前作品没有可供优化的画布。</div>'
          }
        </section>

        <section class="ai-card ai-config-card">
          <header>
            <span class="ai-step">02</span>
            <div><strong>配置模型服务</strong><small>配置与作品数据完全分离</small></div>
          </header>
          <div class="ai-form-grid">
            <label class="ai-field ai-field-wide">
              <span>API 地址</span>
              <input id="aiEndpoint" value="${escapeHtml(config.endpoint)}" placeholder="https://api.siliconflow.cn/v1" ${
                taskRunning ? 'data-ai-task-locked readonly aria-disabled="true"' : ""
              } />
              <small>可填写硅基流动官方地址，或兼容 OpenAI Chat Completions 的中转地址。</small>
            </label>
            <label class="ai-field">
              <span>API Key</span>
              <input id="aiApiKey" type="password" value="${escapeHtml(config.apiKey)}" autocomplete="off" placeholder="sk-..." ${
                taskRunning ? 'data-ai-task-locked readonly aria-disabled="true"' : ""
              } />
            </label>
            <label class="ai-field">
              <span>模型名称</span>
              <input id="aiModel" value="${escapeHtml(config.model)}" placeholder="Qwen/Qwen3-32B" ${
                taskRunning ? 'data-ai-task-locked readonly aria-disabled="true"' : ""
              } />
            </label>
          </div>
          <div class="ai-config-actions">
            <button class="secondary-button" id="saveAiConfigButton" ${
              testingConnection ? "disabled" : taskRunning ? 'data-ai-task-locked aria-disabled="true"' : ""
            }>保存本地配置</button>
            <button class="secondary-button" id="testAiConnectionButton" ${
              testingConnection ? "disabled" : taskRunning ? 'data-ai-task-locked aria-disabled="true"' : ""
            }>测试连接</button>
          </div>
          <p class="ai-security-note">API Key 只保存在当前浏览器的本地配置中，不进入作品、快照或 JSON 备份。请求时由本机代理转发到所配置的模型服务。</p>
        </section>

        <section class="ai-card ai-prompt-card">
          <header>
            <span class="ai-step">03</span>
            <div><strong>优化 Prompt</strong><small>可以调整规则，但建议保留 JSON 输出和来源完整性约束</small></div>
          </header>
          <textarea id="aiPrompt" spellcheck="false" ${
            taskRunning ? 'data-ai-task-locked readonly aria-disabled="true"' : ""
          }>${escapeHtml(config.prompt)}</textarea>
          <footer>
            <div class="ai-run-status ${state.aiStatus}">
              <i></i><span>${escapeHtml(statusLabel)}</span>
            </div>
            <button class="primary-button ai-run-button" id="runAiOptimizationButton" ${
              testingConnection || !sourceCanvas
                ? "disabled"
                : taskRunning
                  ? 'data-ai-task-locked aria-disabled="true"'
                  : ""
            }>
              ${state.aiStatus === "running" ? "正在生成…" : "生成 AI 优化剧本"}
            </button>
          </footer>
        </section>
      </div>
    </div>
  `;
  bindAiPageInteractions();
}

function readAiConfigForm() {
  return {
    provider: "siliconflow",
    endpoint: document.querySelector("#aiEndpoint")?.value.trim() || "",
    apiKey: document.querySelector("#aiApiKey")?.value.trim() || "",
    model: document.querySelector("#aiModel")?.value.trim() || "",
    prompt: document.querySelector("#aiPrompt")?.value || ""
  };
}

function validateAiConfig(config) {
  if (!config.endpoint) throw new Error("请填写 API 地址");
  if (!config.apiKey) throw new Error("请填写 API Key");
  if (!config.model) throw new Error("请填写模型名称");
  if (!config.prompt.trim()) throw new Error("优化 Prompt 不能为空");
}

function bindAiPageInteractions() {
  document.querySelectorAll("[data-ai-task-locked]").forEach((element) => {
    element.addEventListener("pointerdown", (event) => {
      if (!isAiTaskRunning()) return;
      event.preventDefault();
      blockAiTaskAction();
    });
  });
  const sourceInput = document.querySelector("#aiSourceCanvas");
  sourceInput?.addEventListener("change", () => {
    if (blockAiTaskAction()) {
      renderAiPage();
      return;
    }
    state.aiConfigDraft = readAiConfigForm();
    state.aiSourceCanvasId = sourceInput.value;
    state.aiStatus = "idle";
    state.aiStatusMessage = "";
    renderAiPage();
  });
  document.querySelector("#aiScope")?.addEventListener("change", (event) => {
    if (blockAiTaskAction()) {
      renderAiPage();
      return;
    }
    state.aiConfigDraft = readAiConfigForm();
    state.aiScope = event.target.value;
    state.aiStatus = "idle";
    state.aiStatusMessage = "";
    renderAiPage();
  });
  document
    .querySelectorAll("#aiEndpoint, #aiApiKey, #aiModel, #aiPrompt")
    .forEach((input) =>
      input.addEventListener("input", () => {
        state.aiConfigDraft = readAiConfigForm();
      })
    );
  document.querySelector("#saveAiConfigButton")?.addEventListener("click", () => {
    if (blockAiTaskAction()) return;
    const config = readAiConfigForm();
    try {
      validateAiConfig(config);
      state.aiConfigDraft = config;
      window.actCanvasRuntime.saveAiConfig(config);
      state.aiStatus = "success";
      state.aiStatusMessage = "配置已保存在当前浏览器";
      renderAiPage();
    } catch (error) {
      showToast(error?.message || "配置保存失败");
    }
  });
  document.querySelector("#testAiConnectionButton")?.addEventListener("click", testAiConnection);
  document.querySelector("#runAiOptimizationButton")?.addEventListener("click", runAiOptimization);
}

async function testAiConnection() {
  if (blockAiTaskAction()) return;
  const config = readAiConfigForm();
  openAiConnectionModal(config);
  try {
    validateAiConfig(config);
    state.aiConfigDraft = config;
    window.actCanvasRuntime.saveAiConfig(config);
    state.aiStatus = "testing";
    state.aiStatusMessage = "";
    renderAiPage();
    const result = await window.actCanvasRuntime.testAiConnection(config);
    state.aiStatus = "success";
    state.aiStatusMessage = "连接成功，API Key 与地址可用";
    showAiConnectionSuccess(result);
  } catch (error) {
    state.aiStatus = "error";
    state.aiStatusMessage = error?.message || "连接失败";
    showAiConnectionError(error);
  }
  renderAiPage();
}

function openAiConnectionModal(config) {
  els.aiConnectionModalTitle.textContent = "正在测试模型连接";
  els.aiConnectionModalDescription.textContent = "正在向配置的模型服务发送验证请求。";
  els.aiConnectionIndicator.className = "ai-connection-indicator testing";
  els.aiConnectionStatusTitle.textContent = "正在连接硅基流动";
  els.aiConnectionStatusMessage.textContent = "正在验证 API 地址和 API Key，请稍候。";
  els.aiConnectionEndpoint.textContent = config.endpoint || "尚未填写";
  els.aiConnectionModel.textContent = config.model || "尚未填写";
  els.aiConnectionReply.textContent = "等待中";
  els.aiConnectionElapsed.textContent = "—";
  els.aiConnectionModelCountRow.hidden = true;
  els.aiConnectionTraceRow.hidden = true;
  els.closeAiConnectionModalIcon.disabled = true;
  els.closeAiConnectionModalButton.disabled = true;
  els.closeAiConnectionModalButton.textContent = "测试中…";
  els.aiConnectionModal.hidden = false;
}

function showAiConnectionSuccess(result) {
  els.aiConnectionModalTitle.textContent = "模型连接成功";
  els.aiConnectionModalDescription.textContent = "服务已正常回复，可以开始生成 AI 优化剧本。";
  els.aiConnectionIndicator.className = "ai-connection-indicator success";
  els.aiConnectionStatusTitle.textContent = "已收到模型服务回复";
  els.aiConnectionStatusMessage.textContent = "API 地址和 API Key 验证通过。";
  els.aiConnectionReply.textContent = result.replied ? "已收到" : "未确认";
  els.aiConnectionElapsed.textContent = `${result.elapsedMs} ms`;
  if (Number.isInteger(result.modelCount)) {
    els.aiConnectionModelCount.textContent = String(result.modelCount);
    els.aiConnectionModelCountRow.hidden = false;
  }
  if (result.traceId) {
    els.aiConnectionTrace.textContent = result.traceId;
    els.aiConnectionTraceRow.hidden = false;
  }
  els.closeAiConnectionModalIcon.disabled = false;
  els.closeAiConnectionModalButton.disabled = false;
  els.closeAiConnectionModalButton.textContent = "完成";
}

function showAiConnectionError(error) {
  els.aiConnectionModalTitle.textContent = "模型连接失败";
  els.aiConnectionModalDescription.textContent = "没有得到可用的模型服务回复。";
  els.aiConnectionIndicator.className = "ai-connection-indicator error";
  els.aiConnectionStatusTitle.textContent = "连接未通过";
  els.aiConnectionStatusMessage.textContent = error?.message || "请检查 API 地址、API Key 和网络连接。";
  els.aiConnectionReply.textContent = "未收到有效回复";
  els.aiConnectionElapsed.textContent = "—";
  els.closeAiConnectionModalIcon.disabled = false;
  els.closeAiConnectionModalButton.disabled = false;
  els.closeAiConnectionModalButton.textContent = "关闭";
}

function closeAiConnectionModal() {
  if (els.closeAiConnectionModalButton.disabled) return;
  els.aiConnectionModal.hidden = true;
}

function aiTaskScopeLabel(scope) {
  if (scope === "branch-full") return "完整分支结构";
  if (scope === "branch-path") return "当前体验路径";
  return "线性画布";
}

function updateAiTaskElapsed() {
  if (!state.aiTaskStartedAt) return;
  const seconds = Math.max(0, Math.floor((Date.now() - state.aiTaskStartedAt) / 1000));
  els.aiTaskElapsed.textContent = `${seconds} 秒`;
  els.aiTaskDockTime.textContent = `${seconds}s`;
}

function setAiTaskPhase(phase, title, message, progress) {
  const order = ["prepare", "request", "write"];
  const currentIndex = order.indexOf(phase);
  els.aiTaskStatusTitle.textContent = title;
  els.aiTaskStatusMessage.textContent = message;
  els.aiTaskProgressBar.style.width = `${progress}%`;
  els.aiTaskSteps.querySelectorAll("[data-ai-task-step]").forEach((item) => {
    const index = order.indexOf(item.dataset.aiTaskStep);
    item.classList.toggle("done", index < currentIndex);
    item.classList.toggle("active", index === currentIndex);
  });
  els.aiTaskDockMessage.textContent = title;
}

function startAiTask(input, config) {
  state.aiTaskMinimized = false;
  state.aiTaskStartedAt = Date.now();
  state.aiTaskSourceProjectId = input.projectId;
  state.aiTaskSourceCanvasId = input.sourceCanvasId;
  state.aiTaskResultProjectId = null;
  state.aiTaskResultCanvasId = null;
  els.aiTaskModalTitle.textContent = "AI 正在优化剧本";
  els.aiTaskModalDescription.textContent =
    "大型剧本可能需要较长时间，最长等待 15 分钟，请不要关闭 ActCanvas 窗口。";
  els.aiTaskOrbit.className = "ai-task-orbit running";
  els.aiTaskSourceCanvas.textContent = input.sourceCanvasName;
  els.aiTaskScope.textContent = aiTaskScopeLabel(input.scope);
  els.aiTaskDock.className = "ai-task-dock running";
  els.aiTaskDockTitle.textContent = `AI 正在优化《${input.sourceCanvasName}》`;
  els.aiTaskDockMessage.textContent = `模型：${config.model}`;
  els.minimizeAiTaskButton.hidden = false;
  els.minimizeAiTaskFooterButton.hidden = false;
  els.closeAiTaskButton.hidden = true;
  els.viewAiTaskResultButton.hidden = true;
  els.aiTaskDock.hidden = true;
  els.aiTaskModal.hidden = false;
  setAiTaskPhase("prepare", "正在准备剧本快照", "正在整理剧情块、角色与幕结构。", 12);
  updateAiTaskElapsed();
  window.clearInterval(aiTaskTicker);
  aiTaskTicker = window.setInterval(updateAiTaskElapsed, 1000);
}

function minimizeAiTask() {
  state.aiTaskMinimized = true;
  els.aiTaskModal.hidden = true;
  els.aiTaskDock.hidden = false;
  updateAiTaskElapsed();
}

function restoreAiTask() {
  state.aiTaskMinimized = false;
  els.aiTaskDock.hidden = true;
  els.aiTaskModal.hidden = false;
}

function finishAiTaskCommon() {
  window.clearInterval(aiTaskTicker);
  aiTaskTicker = null;
  updateAiTaskElapsed();
  els.minimizeAiTaskButton.hidden = true;
  els.minimizeAiTaskFooterButton.hidden = true;
  els.closeAiTaskButton.hidden = false;
  if (state.aiTaskMinimized) {
    els.aiTaskModal.hidden = true;
    els.aiTaskDock.hidden = false;
  } else {
    els.aiTaskModal.hidden = false;
    els.aiTaskDock.hidden = true;
  }
}

function completeAiTaskSuccess(message, projectId, canvasId) {
  state.aiTaskResultProjectId = projectId;
  state.aiTaskResultCanvasId = canvasId;
  els.aiTaskModalTitle.textContent = "AI 优化已完成";
  els.aiTaskModalDescription.textContent = "新画布已经创建，来源剧本保持不变。";
  els.aiTaskOrbit.className = "ai-task-orbit success";
  els.aiTaskStatusTitle.textContent = "已生成独立的 AI 优化画布";
  els.aiTaskStatusMessage.textContent = message;
  els.aiTaskProgressBar.style.width = "100%";
  els.aiTaskSteps.querySelectorAll("[data-ai-task-step]").forEach((item) => {
    item.classList.remove("active");
    item.classList.add("done");
  });
  els.aiTaskDock.className = "ai-task-dock success";
  els.aiTaskDockTitle.textContent = "AI 优化已完成";
  els.aiTaskDockMessage.textContent = "点击查看任务结果";
  els.closeAiTaskButton.textContent = "关闭";
  els.viewAiTaskResultButton.hidden = false;
  finishAiTaskCommon();
}

function completeAiTaskError(message) {
  els.aiTaskModalTitle.textContent = "AI 优化未完成";
  els.aiTaskModalDescription.textContent = "没有写入新的剧情块或画布。";
  els.aiTaskOrbit.className = "ai-task-orbit error";
  els.aiTaskStatusTitle.textContent = "任务执行失败";
  els.aiTaskStatusMessage.textContent = message;
  els.aiTaskProgressBar.style.width = "100%";
  els.aiTaskDock.className = "ai-task-dock error";
  els.aiTaskDockTitle.textContent = "AI 优化失败";
  els.aiTaskDockMessage.textContent = message;
  els.closeAiTaskButton.textContent = "关闭";
  els.viewAiTaskResultButton.hidden = true;
  finishAiTaskCommon();
}

function closeAiTask() {
  if (isAiTaskRunning()) {
    minimizeAiTask();
    return;
  }
  els.aiTaskModal.hidden = true;
  els.aiTaskDock.hidden = true;
  state.aiTaskMinimized = false;
}

function viewAiTaskResult() {
  const project = state.projects.find((item) => item.id === state.aiTaskResultProjectId);
  const canvas = project?.canvases.find((item) => item.id === state.aiTaskResultCanvasId);
  if (!project || !canvas) {
    showToast("AI 优化画布已不存在");
    closeAiTask();
    return;
  }
  state.activeProjectId = project.id;
  project.activeCanvasId = canvas.id;
  loadActiveProject();
  closeDrawer();
  closeAiTask();
  enterWorkbench("story", "canvas");
}

async function runAiOptimization() {
  if (blockAiTaskAction()) return;
  const config = readAiConfigForm();
  let taskStarted = false;
  try {
    validateAiConfig(config);
    state.aiConfigDraft = config;
    window.actCanvasRuntime.saveAiConfig(config);
    const document = workspaceDocumentForRead();
    const project = document.projects.find((item) => item.id === state.activeProjectId);
    const sourceCanvas = project?.canvases.find((canvas) => canvas.id === state.aiSourceCanvasId);
    if (!project || !sourceCanvas) throw new Error("请选择需要优化的来源画布");
    const scope = sourceCanvas.type === "branch" ? state.aiScope : "linear";
    const input = window.actCanvasRuntime.createAiInput(project, sourceCanvas, scope);

    state.aiStatus = "running";
    state.aiStatusMessage = "";
    startAiTask(input, config);
    taskStarted = true;
    renderAiPage();
    setAiTaskPhase(
      "request",
      "模型正在重整剧情节拍",
      "大型剧本可能需要较长时间，最长等待 15 分钟；可以最小化窗口继续编辑。",
      42
    );
    const response = await window.actCanvasRuntime.requestAiOptimization(config, input);
    setAiTaskPhase("write", "正在校验并创建新画布", "正在检查来源完整性、角色引用和分支连线。", 78);
    if (!(await createRecoverySnapshot("ai-optimization"))) {
      throw new Error("无法创建 AI 优化前的恢复快照");
    }
    const returnContext = {
      activeProjectId: state.activeProjectId,
      activeCanvasId: state.activeCanvasId,
      section: state.section,
      view: state.view,
      focusedAct: state.focusedAct
    };
    const keepEditingContext = state.aiTaskMinimized;
    const sourceProjectBefore = workspaceDocumentForRead().projects.find(
      (item) => item.id === input.projectId
    );
    const existingCanvasIds = new Set(
      sourceProjectBefore?.canvases.map((canvas) => canvas.id) || []
    );
    const historySnapshot = createHistorySnapshot();
    const nextDocument = window.actCanvasRuntime.applyAiOptimization(
      workspaceDocumentForRead(),
      input,
      response.optimization,
      config.model
    );
    state.history.push(historySnapshot);
    if (state.history.length > 50) state.history.shift();
    state.redoHistory = [];
    applyWorkspaceDocument(nextDocument);
    persistState();
    const resultProject = state.projects.find((item) => item.id === input.projectId);
    const resultCanvas = resultProject?.canvases.find(
      (canvas) => !existingCanvasIds.has(canvas.id)
    );
    if (keepEditingContext) {
      const returnProject = state.projects.find(
        (item) => item.id === returnContext.activeProjectId
      );
      if (returnProject) {
        state.activeProjectId = returnProject.id;
        if (returnProject.canvases.some((canvas) => canvas.id === returnContext.activeCanvasId)) {
          returnProject.activeCanvasId = returnContext.activeCanvasId;
        }
        loadActiveProject();
        state.section = returnContext.section;
        state.view = returnContext.view;
        state.focusedAct = returnContext.focusedAct;
      }
    }
    state.aiStatus = "success";
    state.aiStatusMessage = response.usage?.totalTokens
      ? `优化完成，本次使用 ${response.usage.totalTokens} tokens`
      : "优化完成";
    completeAiTaskSuccess(
      state.aiStatusMessage,
      input.projectId,
      resultCanvas?.id || resultProject?.activeCanvasId || ""
    );
    if (!keepEditingContext) {
      if (resultProject) {
        state.activeProjectId = resultProject.id;
        if (resultCanvas) resultProject.activeCanvasId = resultCanvas.id;
        loadActiveProject();
      }
      closeDrawer();
      enterWorkbench("story", "canvas");
    } else {
      render();
      showToast("AI 优化已完成，可从右下角任务条查看");
    }
  } catch (error) {
    state.aiStatus = "error";
    state.aiStatusMessage = error?.message || "AI 优化失败";
    if (taskStarted) completeAiTaskError(state.aiStatusMessage);
    else showToast(state.aiStatusMessage);
    render();
  }
}

function renderNoteCard(note) {
  const date = new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" }).format(new Date(note.updatedAt));
  return `
    <article class="note-card" data-note-card="${safeAttr(note.id)}" data-note-category="${escapeHtml(note.category)}">
      <header>
        <span class="note-category">${escapeHtml(note.category)}</span>
        ${note.pinned ? '<svg class="pin-icon" viewBox="0 0 24 24"><path d="m9 4 6 6M7 12l5 5M14 3l7 7-4 1-6 6-1 4-7-7 4-1 6-6z"/></svg>' : ""}
      </header>
      <h2>${escapeHtml(note.title)}</h2>
      <p>${escapeHtml(note.content)}</p>
      <footer><span>更新于 ${date}</span><button data-edit-note="${safeAttr(note.id)}">打开笔记</button></footer>
    </article>
  `;
}

function renderEmptyState(title, description, actionText, action) {
  return `
    <div class="section-empty">
      <span>＋</span>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(description)}</p>
      <button class="primary-button" data-empty-action="${action}">${escapeHtml(actionText)}</button>
    </div>
  `;
}

function bindNotePageInteractions() {
  els.stage.querySelectorAll("[data-edit-note]").forEach((button) => {
    button.addEventListener("click", () => openNoteModal(button.dataset.editNote));
  });
  els.stage.querySelectorAll("[data-note-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      els.stage.querySelectorAll("[data-note-filter]").forEach((item) => item.classList.toggle("active", item === button));
      const category = button.dataset.noteFilter;
      els.stage.querySelectorAll("[data-note-card]").forEach((card) => {
        card.hidden = category !== "全部" && card.dataset.noteCategory !== category;
      });
    });
  });
  els.stage.querySelector("[data-empty-action='note']")?.addEventListener("click", () => openNoteModal());
}

function branchNodeBlock(node) {
  return storyBlockById(node.blockId);
}

function selectedBranchPath() {
  if (!state.branchNodes.length) return { nodes: [], edges: [] };
  const incoming = new Set(state.branchEdges.map((edge) => edge.to));
  let current =
    [...state.branchNodes]
      .filter((node) => !incoming.has(node.id))
      .sort((a, b) => a.step - b.step || a.lane - b.lane)[0] || state.branchNodes[0];
  const nodes = [];
  const edges = [];
  const visited = new Set();
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    nodes.push(current);
    const outgoing = state.branchEdges
      .filter((edge) => edge.from === current.id)
      .sort((a, b) => {
        const nodeA = state.branchNodes.find((node) => node.id === a.to);
        const nodeB = state.branchNodes.find((node) => node.id === b.to);
        return (nodeA?.lane || 0) - (nodeB?.lane || 0);
      });
    if (!outgoing.length) break;
    const selectedId = state.branchRouteSelections[current.id];
    const edge = outgoing.find((item) => item.id === selectedId) || outgoing[0];
    edges.push(edge);
    current = state.branchNodes.find((node) => node.id === edge.to);
  }
  return { nodes, edges };
}

const BRANCH_STEP_WIDTH = 310;
const BRANCH_NODE_LEFT = 20;
const BRANCH_NODE_WIDTH = 222;
const BRANCH_ACT_HEADER_HEIGHT = 154;

function branchBoundaryX(step) {
  if (step <= 0) return 8;
  return BRANCH_NODE_LEFT + step * BRANCH_STEP_WIDTH - (BRANCH_STEP_WIDTH - BRANCH_NODE_WIDTH) / 2;
}

function branchActRangeText(actIndex, maxStep) {
  const start = actIndex === 0 ? 0 : state.branchActBreaks[actIndex - 1] || 0;
  const end =
    actIndex < state.branchActBreaks.length
      ? Math.max(start, state.branchActBreaks[actIndex] - 1)
      : maxStep;
  return end >= start ? `节点列 ${start + 1}-${end + 1}` : "暂未划入节点";
}

function renderBranchCanvas() {
  const canvas = currentCanvas();
  const selected = selectedBranchPath();
  const selectedNodeIds = new Set(selected.nodes.map((node) => node.id));
  const selectedEdgeIds = new Set(selected.edges.map((edge) => edge.id));
  const renderBudget = window.actCanvasRuntime.branchCanvasRenderBudget(
    state.branchNodes.length,
    state.branchEdges.length
  );
  const branchNodesForRender = state.branchNodes.slice(0, renderBudget.nodeLimit);
  const renderedNodeIds = new Set(branchNodesForRender.map((node) => node.id));
  const nodeById = new Map(branchNodesForRender.map((node) => [node.id, node]));
  const branchEdgesForRender = state.branchEdges
    .filter((edge) => renderedNodeIds.has(edge.from) && renderedNodeIds.has(edge.to))
    .slice(0, renderBudget.edgeLimit);
  const maxLane = Math.max(0, ...branchNodesForRender.map((node) => node.lane || 0));
  const maxStep = Math.max(0, ...branchNodesForRender.map((node) => node.step || 0));
  const maxBoundary = Math.max(0, ...state.branchActBreaks);
  const layoutMaxStep = Math.max(maxStep, maxBoundary);
  const graphWidth = Math.max(1040, 220 + (layoutMaxStep + 1) * BRANCH_STEP_WIDTH);
  const graphHeight = Math.max(500, BRANCH_ACT_HEADER_HEIGHT + 78 + (maxLane + 1) * 190);
  const laneNames = Array.from({ length: maxLane + 1 }, (_, lane) =>
    lane === 0 ? "主线路" : `分支 ${String.fromCharCode(64 + lane)}`
  );

  els.stage.innerHTML = `
    <header class="branch-story-header">
      <div>
        <span class="eyebrow">BRANCH NARRATIVE · ${state.acts.length}-ACT STRUCTURE</span>
        <div class="story-title-row">
          <h1>${escapeHtml(canvas.name)}</h1>
          <button class="story-info-edit" data-edit-project-info>
            <svg viewBox="0 0 24 24"><path d="m4 20 4-1 11-11-3-3L5 16zM14 7l3 3"/></svg>
            编辑作品信息
          </button>
        </div>
        <p>${escapeHtml(currentProject().logline || "尚未填写剧本总简介，点击“编辑作品信息”补充。")}</p>
      </div>
      <div class="branch-header-stats">
        <div><strong>${state.branchNodes.length}</strong><span>节点</span></div>
        <div><strong>${state.branchEdges.length}</strong><span>连线</span></div>
        <div><strong>${laneNames.length}</strong><span>线路</span></div>
        <div><strong>${selected.nodes.length}</strong><span>当前路径</span></div>
      </div>
    </header>
    ${
      state.branchNodes.length
        ? `
          <div class="branch-path-summary">
            <span>当前体验路径</span>
            <div>
              ${selected.nodes
                .slice(0, renderBudget.pathButtonLimit)
                .map((node, index) => {
                  const block = branchNodeBlock(node);
                  return `<button data-focus-branch-node="${safeAttr(node.id)}">${index + 1}. ${escapeHtml(block?.title || "未命名节点")}</button>`;
                })
                .join("<i>→</i>")}
            </div>
          </div>
          <div class="branch-graph" style="width:${graphWidth}px;height:${graphHeight}px">
            <div class="branch-act-regions">
              ${state.acts
                .map((act, actIndex) => {
                  const startStep = actIndex === 0 ? 0 : state.branchActBreaks[actIndex - 1] || 0;
                  const endStep =
                    actIndex < state.branchActBreaks.length
                      ? state.branchActBreaks[actIndex]
                      : layoutMaxStep + 1;
                  const left = actIndex === 0 ? 0 : branchBoundaryX(startStep);
                  const right =
                    actIndex === state.acts.length - 1 ? graphWidth : branchBoundaryX(endStep);
                  return `<div class="branch-act-region" style="left:${left}px;width:${Math.max(0, right - left)}px;--act-color:${act.color}"></div>`;
                })
                .join("")}
            </div>
            <div class="branch-act-dividers">
              ${state.acts
                .map((act, actIndex) => {
                  const step = actIndex === 0 ? 0 : state.branchActBreaks[actIndex - 1] || 0;
                  return `
                    <div
                      class="branch-act-divider ${actIndex === 0 ? "fixed" : ""}"
                      data-branch-act-divider="${actIndex}"
                      data-break-step="${step}"
                      style="left:${branchBoundaryX(step)}px;--act-color:${act.color}"
                    >
                      <button class="branch-act-card" data-edit-act="${actIndex}" title="编辑${escapeHtml(actLabel(actIndex))}">
                        <span>${escapeHtml(actLabel(actIndex))} · ${escapeHtml(branchActRangeText(actIndex, maxStep))}</span>
                        <strong>${escapeHtml(act.title)}</strong>
                        <small>${escapeHtml(act.subtitle || "暂无阶段副标题")}</small>
                        <p><b>这一幕的职责</b>${escapeHtml(act.description || "点击编辑并补充这一幕在故事中的职责。")}</p>
                      </button>
                      ${
                        actIndex === 0
                          ? '<span class="branch-act-fixed-mark">起点</span>'
                          : '<button class="branch-act-drag-handle" data-drag-act-divider title="拖动重新划分幕范围" aria-label="拖动幕分割线"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14M5 8l3-3 3 3M13 16l3 3 3-3"/></svg></button>'
                      }
                      <i class="branch-act-divider-line"></i>
                    </div>
                  `;
                })
                .join("")}
            </div>
            <div class="branch-lanes">
              ${laneNames
                .map(
                  (name, lane) => `
                    <div class="branch-lane" style="top:${BRANCH_ACT_HEADER_HEIGHT + 18 + lane * 190}px">
                      <span>${escapeHtml(name)}</span>
                    </div>
                  `
                )
                .join("")}
            </div>
            <div class="branch-node-drop-slots">
              ${Array.from({ length: maxStep + 2 }, (_, targetStep) => `
                <div
                  class="branch-node-drop-slot"
                  data-branch-drop-step="${targetStep}"
                  style="left:${Math.max(0, branchBoundaryX(targetStep) - 32)}px;top:${BRANCH_ACT_HEADER_HEIGHT + 12}px;height:${graphHeight - BRANCH_ACT_HEADER_HEIGHT - 20}px"
                ><span>插入第 ${targetStep + 1} 列</span></div>
              `).join("")}
            </div>
            <svg class="branch-edges" viewBox="0 0 ${graphWidth} ${graphHeight}" preserveAspectRatio="none">
              <defs>
                <marker id="branchArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z"></path>
                </marker>
              </defs>
              ${branchEdgesForRender
                .map((edge) => {
                  const from = nodeById.get(edge.from);
                  const to = nodeById.get(edge.to);
                  if (!from || !to) return "";
                  const x1 = BRANCH_NODE_LEFT + BRANCH_NODE_WIDTH + from.step * BRANCH_STEP_WIDTH;
                  const y1 = BRANCH_ACT_HEADER_HEIGHT + 70 + from.lane * 190;
                  const x2 = BRANCH_NODE_LEFT + to.step * BRANCH_STEP_WIDTH;
                  const y2 = BRANCH_ACT_HEADER_HEIGHT + 70 + to.lane * 190;
                  const curve = Math.max(60, (x2 - x1) * 0.45);
                  const active = selectedEdgeIds.has(edge.id);
                  return `
                    <path
                      class="branch-edge ${active ? "active" : ""}"
                      data-edge-path="${safeAttr(edge.id)}"
                      data-edge-from="${edge.from}"
                      data-edge-to="${edge.to}"
                      d="M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}"
                      marker-end="url(#branchArrow)"
                    ></path>
                    ${
                      edge.label
                        ? `<text class="branch-edge-label" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 8}" text-anchor="middle">${escapeHtml(edge.label)}</text>`
                        : ""
                    }
                  `;
                })
                .join("")}
            </svg>
            ${branchNodesForRender
              .map((node) =>
                renderBranchNodeCard(node, selectedNodeIds.has(node.id), {
                  left: BRANCH_NODE_LEFT + node.step * BRANCH_STEP_WIDTH,
                  top: BRANCH_ACT_HEADER_HEIGHT + 26 + node.lane * 190
                })
              )
              .join("")}
            ${
              renderBudget.truncated
                ? `<div class="branch-render-limit" data-branch-render-limit>仅渲染前 ${renderBudget.renderedNodeCount} / ${renderBudget.totalNodeCount} 个节点以保持性能</div>`
                : ""
            }
          </div>
        `
        : `
          <div class="branch-empty">
            <span class="branch-empty-icon">
              <svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="m8 11 8-4M8 13l8 4"/></svg>
            </span>
            <h2>从第一个节点开始</h2>
            <p>创建新的剧情节点，或从作品剧情块库中引用已有内容。</p>
            <div><button class="primary-button" data-empty-branch="new">新建节点</button><button class="secondary-button" data-empty-branch="reuse">引用剧情块</button></div>
          </div>
        `
    }
  `;
  bindProjectInfoButtons();
  bindBranchInteractions();
  bindActEditButtons();
}

function renderBranchNodeCard(node, isSelected, position) {
  const block = branchNodeBlock(node);
  const outgoing = state.branchEdges.filter((edge) => edge.from === node.id);
  const kindLabels = { story: "剧情", choice: "选择", merge: "汇合", ending: "结局" };
  const kindIcons = {
    story: '<path d="M5 4h14v16H5zM8 8h8M8 12h6"/>',
    choice: '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="m8 11 8-4M8 13l8 4"/>',
    merge: '<circle cx="18" cy="12" r="2"/><path d="M4 6c6 0 7 6 12 6M4 18c6 0 7-6 12-6"/>',
    ending: '<path d="M5 5h14v14H5zM9 9h6v6H9z"/>'
  };
  return `
    <article
      class="branch-node ${node.kind || "story"} ${block?.aiOptimization ? "ai-generated-card" : ""} ${isSelected ? "on-path" : "off-path"} ${state.selectedBranchNodeId === node.id ? "selected" : ""}"
      data-branch-node="${safeAttr(node.id)}"
      data-node-step="${node.step}"
      draggable="true"
      style="left:${position.left}px;top:${position.top}px"
    >
      <header>
        <span class="branch-node-kind"><svg viewBox="0 0 24 24">${kindIcons[node.kind || "story"]}</svg>${kindLabels[node.kind || "story"]}</span>
        <span class="branch-node-header-meta">${aiGeneratedBadge(block)}<span class="branch-node-act">${escapeHtml(actLabel(node.act || 0))} · 拖动排序</span></span>
      </header>
      <h3>${escapeHtml(block?.title || "未命名剧情块")}</h3>
      <p>${escapeHtml(block?.summary || "为这个节点补充一句话梗概。")}</p>
      ${
        outgoing.length > 1
          ? `<div class="branch-route-options">
              ${outgoing
                .map(
                  (edge) => `
                    <button class="${(state.branchRouteSelections[node.id] || outgoing[0].id) === edge.id ? "active" : ""}" data-route-edge="${safeAttr(edge.id)}">
                      ${escapeHtml(edge.label || "选择此路线")}
                    </button>
                  `
                )
                .join("")}
            </div>`
          : ""
      }
      <footer>
        <button data-edit-branch-block="${safeAttr(node.id)}">编辑</button>
        <button data-add-after="${safeAttr(node.id)}">＋ 后续</button>
        <button data-create-choice="${safeAttr(node.id)}">分支</button>
      </footer>
    </article>
  `;
}

function runBranchCanvasCommand(command, successMessage) {
  if (blockAiTaskSourceCanvasAction(command.canvasId)) return;
  const historyLength = state.history.length;
  pushHistory();
  try {
    executeWorkspaceCommand(command);
    render();
    if (successMessage) showToast(successMessage);
  } catch (error) {
    state.history.splice(historyLength);
    state.redoHistory = [];
    showToast(error?.message || "无法完成这次调整");
  }
}

function bindBranchInteractions() {
  const graph = els.stage.querySelector(".branch-graph");
  const canMoveBranchNodeToStep = (nodeId, targetStep) => {
    const project = currentProject();
    const canvas = currentCanvas();
    if (!project || !canvas || canvas.type !== "branch" || !nodeId) return false;
    try {
      const beforeSteps = new Map(state.branchNodes.map((node) => [node.id, node.step]));
      const nextDocument = window.actCanvasRuntime.execute(workspaceDocumentForRead(), {
        type: "move-branch-node",
        projectId: project.id,
        canvasId: canvas.id,
        nodeId,
        targetStep
      });
      const nextProject = nextDocument.projects.find((candidate) => candidate.id === project.id);
      const nextCanvas = nextProject?.canvases.find((candidate) => candidate.id === canvas.id);
      return Boolean(
        nextCanvas?.type === "branch" &&
          nextCanvas.nodes.some((node) => beforeSteps.get(node.id) !== node.step)
      );
    } catch {
      return false;
    }
  };
  const clearBranchDropSlots = () => {
    els.stage
      .querySelectorAll(".branch-node-drop-slot.active")
      .forEach((slot) => slot.classList.remove("active"));
  };

  els.stage.querySelectorAll("[data-branch-node]").forEach((card) => {
    card.addEventListener("click", () => {
      if (state.draggingBranchNodeId) return;
      state.selectedBranchNodeId = card.dataset.branchNode;
      render();
    });
    card.addEventListener("dragstart", (event) => {
      state.draggingBranchNodeId = card.dataset.branchNode;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", card.dataset.branchNode);
      card.classList.add("dragging");
      graph?.classList.add("is-node-dragging");
    });
    card.addEventListener("dragend", () => {
      state.draggingBranchNodeId = null;
      card.classList.remove("dragging");
      graph?.classList.remove("is-node-dragging");
      clearBranchDropSlots();
    });
  });
  els.stage.querySelectorAll("[data-branch-drop-step]").forEach((slot) => {
    slot.addEventListener("dragover", (event) => {
      const nodeId = state.draggingBranchNodeId || event.dataTransfer.getData("text/plain");
      const targetStep = Number(slot.dataset.branchDropStep);
      clearBranchDropSlots();
      if (!canMoveBranchNodeToStep(nodeId, targetStep)) {
        event.dataTransfer.dropEffect = "none";
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      slot.classList.add("active");
    });
    slot.addEventListener("dragleave", () => slot.classList.remove("active"));
    slot.addEventListener("drop", (event) => {
      event.preventDefault();
      const nodeId = state.draggingBranchNodeId || event.dataTransfer.getData("text/plain");
      state.draggingBranchNodeId = null;
      const targetStep = Number(slot.dataset.branchDropStep);
      clearBranchDropSlots();
      if (!canMoveBranchNodeToStep(nodeId, targetStep)) return;
      runBranchCanvasCommand(
        {
          type: "move-branch-node",
          projectId: currentProject().id,
          canvasId: currentCanvas().id,
          nodeId,
          targetStep
        },
        "剧情节点已移动，后续节点已顺延"
      );
    });
  });
  els.stage.querySelectorAll("[data-drag-act-divider]").forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const divider = handle.closest("[data-branch-act-divider]");
      const actIndex = Number(divider?.dataset.branchActDivider);
      const graphElement = divider?.closest(".branch-graph");
      if (!divider || !graphElement || !actIndex) return;
      let previewStep = Number(divider.dataset.breakStep);
      divider.classList.add("dragging");
      handle.setPointerCapture?.(event.pointerId);

      const updatePreview = (clientX) => {
        const rect = graphElement.getBoundingClientRect();
        const scale = rect.width / graphElement.offsetWidth || state.zoom || 1;
        const localX = (clientX - rect.left) / scale;
        const rawStep =
          (localX - BRANCH_NODE_LEFT + (BRANCH_STEP_WIDTH - BRANCH_NODE_WIDTH) / 2) /
          BRANCH_STEP_WIDTH;
        previewStep = Math.max(
          0,
          Math.min(
            Math.max(0, ...state.branchNodes.map((node) => node.step || 0)) + 1,
            Math.round(rawStep)
          )
        );
        divider.style.left = `${branchBoundaryX(previewStep)}px`;
      };
      const onPointerMove = (moveEvent) => updatePreview(moveEvent.clientX);
      const onPointerUp = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        divider.classList.remove("dragging");
        runBranchCanvasCommand(
          {
            type: "set-branch-act-break",
            projectId: currentProject().id,
            canvasId: currentCanvas().id,
            actIndex,
            step: previewStep
          },
          `${actLabel(actIndex)}范围已更新`
        );
      };
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp, { once: true });
    });
  });
  els.stage.querySelectorAll("[data-edit-branch-block]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const node = state.branchNodes.find((item) => item.id === button.dataset.editBranchBlock);
      if (node?.blockId) openDrawer(node.blockId, node.id);
    });
  });
  els.stage.querySelectorAll("[data-add-after]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openBranchNodeModal("new", button.dataset.addAfter);
    });
  });
  els.stage.querySelectorAll("[data-create-choice]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openChoiceModal(button.dataset.createChoice);
    });
  });
  els.stage.querySelectorAll("[data-route-edge]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const edge = state.branchEdges.find((item) => item.id === button.dataset.routeEdge);
      if (!edge) return;
      pushHistory();
      state.branchRouteSelections[edge.from] = edge.id;
      persistState();
      render();
    });
  });
  els.stage.querySelectorAll("[data-focus-branch-node]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedBranchNodeId = button.dataset.focusBranchNode;
      render();
    });
  });
  els.stage.querySelector("[data-empty-branch='new']")?.addEventListener("click", () => openBranchNodeModal("new"));
  els.stage.querySelector("[data-empty-branch='reuse']")?.addEventListener("click", () => openBranchNodeModal("reuse"));
}

function renderMacro() {
  els.stage.innerHTML = `
    ${renderStoryHeader()}
    <div class="macro-grid" style="grid-template-columns: repeat(${state.acts.length}, 260px)">
      ${state.acts
        .map((act, actIndex) => {
          const blocks = blocksForAct(actIndex);
          const percent = Math.min(100, Math.round((blocks.length / act.capacity) * 100));
          const bars = Array.from({ length: act.capacity }, (_, index) => {
            const block = blocks[index];
            const height = block ? 28 + Math.abs(block.emotion) * 6 : 10;
            return `<i style="height:${height}px;opacity:${block ? 1 : 0.22}"></i>`;
          }).join("");
          return `
            <article class="macro-act" data-focus-act="${actIndex}" style="--act-color:${safeSvgColor(act.color)}">
              <button class="macro-edit-button" data-edit-act="${actIndex}" title="编辑${escapeHtml(actLabel(actIndex))}">
                <svg viewBox="0 0 24 24"><path d="m4 20 4-1 11-11-3-3L5 16zM14 7l3 3"/></svg>
              </button>
              <span class="macro-number">ACT ${String(actIndex + 1).padStart(2, "0")}</span>
              <h2>${escapeHtml(actLabel(actIndex))} · ${escapeHtml(act.title)}</h2>
              <p>${escapeHtml(act.description)}</p>
              <div class="macro-progress-copy"><span>${blocks.length} / ${act.capacity} 个节拍</span><strong>${percent}%</strong></div>
              <div class="macro-progress"><span style="width:${percent}%"></span></div>
              <div class="macro-beats">${bars}</div>
              <span class="macro-arrow"><svg viewBox="0 0 24 24"><path d="M5 12h14M14 7l5 5-5 5"/></svg></span>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
  bindProjectInfoButtons();
  els.stage.querySelectorAll("[data-focus-act]").forEach((card) => {
    card.addEventListener("click", () => {
      state.focusedAct = Number(card.dataset.focusAct);
      state.view = "micro";
      render();
    });
  });
  bindActEditButtons();
}

function renderMid() {
  els.stage.innerHTML = `
    ${renderStoryHeader()}
    <div class="acts-grid">
      ${state.acts.map((act, actIndex) => renderActColumn(act, actIndex)).join("")}
    </div>
  `;
  bindProjectInfoButtons();
  bindMidInteractions();
}

function renderActColumn(act, actIndex) {
  const blocks = blocksForAct(actIndex);
  const emptyCount = Math.max(0, act.capacity - blocks.length);
  const visibleEmptyCount = Math.min(emptyCount, 2);
  return `
    <section class="act-column" data-act="${actIndex}" style="--act-color:${safeSvgColor(act.color)}">
      <header class="act-header">
        <div class="act-kicker"><span>ACT ${String(actIndex + 1).padStart(2, "0")}</span><strong>${blocks.length}/${act.capacity}</strong></div>
        <div class="act-title-row">
          <h2>${escapeHtml(actLabel(actIndex))} · ${escapeHtml(act.title)}</h2>
          <div class="act-header-actions">
            <button data-edit-act="${actIndex}" title="编辑幕信息">
              <svg viewBox="0 0 24 24"><path d="m4 20 4-1 11-11-3-3L5 16zM14 7l3 3"/></svg>
            </button>
            <button data-focus="${actIndex}" title="聚焦此幕">
              <svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>
            </button>
          </div>
        </div>
        <p class="act-description">${escapeHtml(act.description)}</p>
      </header>
      <div class="act-cards" data-drop-act="${actIndex}">
        ${blocks.map((block) => renderPlotCard(block, act)).join("")}
        ${Array.from({ length: visibleEmptyCount }, (_, index) => `
          <button class="plot-card empty" data-add-act="${actIndex}">
            <span class="empty-plus">+</span>
            <span>节拍 ${String(blocks.length + index + 1).padStart(2, "0")}</span>
          </button>
        `).join("")}
      </div>
      ${emptyCount > visibleEmptyCount ? `<button class="act-add" data-add-act="${actIndex}">＋ 还有 ${emptyCount - visibleEmptyCount} 个空插槽</button>` : ""}
    </section>
  `;
}

function renderPlotCard(block, act) {
  const sequence = globalSequence(block.id);
  const emotionClass = block.emotion > 0 ? "positive" : block.emotion < 0 ? "negative" : "neutral";
  const blockEmotionText = emotionText(block);
  const isDimmed = state.characterFilter && !block.characters.includes(state.characterFilter);
  const isHighlighted = state.characterFilter && block.characters.includes(state.characterFilter);
  const isTheoryHighlighted = state.activeLayer === "theory" && block.theory !== "未标记";
  const charDots = block.characters
    .slice(0, 4)
    .map((id) => {
      const character = characterById(id);
      if (!character) return "";
      return `<span class="character-dot" title="${escapeHtml(character.name)}" style="--char-color:${safeSvgColor(character.color)}">${safeCharacterShort(character)}</span>`;
    })
    .join("");

  return `
    <article
      class="plot-card ${block.aiOptimization ? "ai-generated-card" : ""} ${isDimmed ? "dimmed" : ""} ${isHighlighted ? "highlighted" : ""} ${isTheoryHighlighted ? "theory-highlighted" : ""}"
      draggable="true"
      data-block-id="${safeAttr(block.id)}"
      style="--act-color:${safeSvgColor(act.color)}"
    >
      <div class="card-topline">
        <span class="sequence">SCENE ${String(sequence).padStart(2, "0")}</span>
        <span class="card-status-group">${aiGeneratedBadge(block)}<span class="emotion-badge ${emotionClass}">${escapeHtml(blockEmotionText)}</span></span>
      </div>
      <h3>${escapeHtml(block.title)}</h3>
      <p>${escapeHtml(block.summary)}</p>
      <footer class="card-footer">
        <div class="character-stack">${charDots}</div>
        ${block.theory !== "未标记" ? `<span class="theory-tag">${escapeHtml(block.theory)}</span>` : ""}
      </footer>
    </article>
  `;
}

function plotCardDropPosition(event, card) {
  const rect = card.getBoundingClientRect();
  return event.clientY > rect.top + rect.height / 2 ? "after" : "before";
}

function clearPlotDropTargets() {
  document
    .querySelectorAll(".plot-card.drop-target, .act-cards.drop-target")
    .forEach((item) => {
      item.classList.remove("drop-target", "drop-before", "drop-after");
      delete item.dataset.dropPosition;
    });
}

function wouldMoveBlockChangeOrder(sourceId, targetId, position = "before") {
  if (!sourceId || !targetId || sourceId === targetId) return false;
  const source = state.blocks.find((block) => block.id === sourceId);
  const target = state.blocks.find((block) => block.id === targetId);
  if (!source || !target) return false;
  if (source.act !== target.act) return true;

  const currentIds = blocksForAct(source.act).map((block) => block.id);
  const nextIds = currentIds.filter((id) => id !== sourceId);
  const targetIndex = nextIds.indexOf(targetId);
  if (targetIndex < 0) return false;
  nextIds.splice(targetIndex + (position === "after" ? 1 : 0), 0, sourceId);
  return nextIds.join("\u0000") !== currentIds.join("\u0000");
}

function wouldMoveBlockToActChangeOrder(sourceId, targetAct) {
  if (!sourceId || !Number.isInteger(targetAct)) return false;
  const source = state.blocks.find((block) => block.id === sourceId);
  if (!source) return false;
  if (source.act !== targetAct) return true;
  const actBlocks = blocksForAct(targetAct);
  return actBlocks[actBlocks.length - 1]?.id !== sourceId;
}

function bindMidInteractions() {
  els.stage.querySelectorAll("[data-block-id]").forEach((card) => {
    card.addEventListener("dblclick", () => openDrawer(card.dataset.blockId));
    card.addEventListener("click", () => {
      if (state.activeLayer === "character") {
        const block = state.blocks.find((item) => item.id === card.dataset.blockId);
        if (block?.characters.length) setCharacterFilter(block.characters[0]);
      }
    });
    card.addEventListener("dragstart", (event) => {
      state.draggingId = card.dataset.blockId;
      card.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", state.draggingId);
    });
    card.addEventListener("dragend", () => {
      state.draggingId = null;
      clearPlotDropTargets();
      document.querySelectorAll(".dragging").forEach((item) => item.classList.remove("dragging"));
    });
    card.addEventListener("dragover", (event) => {
      if (!state.draggingId) return;
      event.preventDefault();
      const position = plotCardDropPosition(event, card);
      const canDrop = wouldMoveBlockChangeOrder(state.draggingId, card.dataset.blockId, position);
      event.dataTransfer.dropEffect = canDrop ? "move" : "none";
      clearPlotDropTargets();
      if (!canDrop) return;
      card.dataset.dropPosition = position;
      card.classList.add("drop-target", `drop-${position}`);
    });
    card.addEventListener("dragleave", () => {
      card.classList.remove("drop-target", "drop-before", "drop-after");
      delete card.dataset.dropPosition;
    });
    card.addEventListener("drop", (event) => {
      event.preventDefault();
      const sourceId = state.draggingId || event.dataTransfer.getData("text/plain");
      const position = card.dataset.dropPosition || plotCardDropPosition(event, card);
      clearPlotDropTargets();
      if (!wouldMoveBlockChangeOrder(sourceId, card.dataset.blockId, position)) return;
      moveBlock(sourceId, card.dataset.blockId, position);
    });
  });

  els.stage.querySelectorAll("[data-drop-act]").forEach((container) => {
    container.addEventListener("dragover", (event) => {
      if (!state.draggingId || event.target.closest("[data-block-id]")) return;
      const targetAct = Number(container.dataset.dropAct);
      const canDrop = wouldMoveBlockToActChangeOrder(state.draggingId, targetAct);
      if (!canDrop) {
        container.classList.remove("drop-target");
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      clearPlotDropTargets();
      container.classList.add("drop-target");
    });
    container.addEventListener("dragleave", (event) => {
      if (!container.contains(event.relatedTarget)) container.classList.remove("drop-target");
    });
    container.addEventListener("drop", (event) => {
      if (event.target.closest("[data-block-id]")) return;
      event.preventDefault();
      const sourceId = state.draggingId || event.dataTransfer.getData("text/plain");
      const targetAct = Number(container.dataset.dropAct);
      clearPlotDropTargets();
      if (!wouldMoveBlockToActChangeOrder(sourceId, targetAct)) return;
      moveBlockToAct(sourceId, targetAct);
    });
  });

  els.stage.querySelectorAll("[data-add-act]").forEach((button) => {
    button.addEventListener("click", () => createBlock(Number(button.dataset.addAct)));
  });

  els.stage.querySelectorAll("[data-focus]").forEach((button) => {
    button.addEventListener("click", () => {
      state.focusedAct = Number(button.dataset.focus);
      state.view = "micro";
      render();
    });
  });
  bindActEditButtons();
}

function renderMicro() {
  const act = state.acts[state.focusedAct];
  const blocks = blocksForAct(state.focusedAct);
  els.stage.innerHTML = `
    ${renderStoryHeader()}
    <div class="micro-shell" style="--act-color:${safeSvgColor(act.color)}">
      <nav class="act-index">
        <h3>故事结构</h3>
        ${state.acts.map((item, index) => `
          <button class="${index === state.focusedAct ? "active" : ""}" data-micro-act="${index}" style="--act-color:${safeSvgColor(item.color)}">
            <strong>${escapeHtml(actLabel(index))} · ${escapeHtml(item.title)}</strong>
            <span>${blocksForAct(index).length} 个已写节拍</span>
          </button>
        `).join("")}
      </nav>
      <section class="micro-content">
        <header>
          <div>
            <span class="eyebrow">ACT ${String(state.focusedAct + 1).padStart(2, "0")} · FOCUS VIEW</span>
            <h2>${escapeHtml(actLabel(state.focusedAct))} · ${escapeHtml(act.title)}</h2>
            <p>${escapeHtml(act.description)}</p>
          </div>
          <div class="micro-header-actions">
            <strong>${blocks.length}/${act.capacity}</strong>
            <button class="secondary-button" data-edit-act="${state.focusedAct}">编辑此幕</button>
          </div>
        </header>
        <div class="micro-list">
          ${blocks.map((block, index) => renderMicroCard(block, index)).join("")}
          <button class="micro-card empty" data-add-act="${state.focusedAct}">＋ 在此幕添加剧情块</button>
        </div>
      </section>
    </div>
  `;
  bindProjectInfoButtons();

  els.stage.querySelectorAll("[data-micro-act]").forEach((button) => {
    button.addEventListener("click", () => {
      state.focusedAct = Number(button.dataset.microAct);
      render();
    });
  });
  els.stage.querySelectorAll("[data-micro-block]").forEach((card) => {
    card.addEventListener("click", () => openDrawer(card.dataset.microBlock));
  });
  els.stage.querySelector("[data-add-act]")?.addEventListener("click", () => createBlock(state.focusedAct));
  bindActEditButtons();
}

function renderMicroCard(block, index) {
  const chars = block.characters
    .map((id) => {
      const character = characterById(id);
      if (!character) return "";
      return `<span class="character-option selected" style="pointer-events:none"><i style="--char-color:${safeSvgColor(character.color)}">${safeCharacterShort(character)}</i>${escapeHtml(character.name)}</span>`;
    })
    .join("");
  return `
    <article class="micro-card ${block.aiOptimization ? "ai-generated-card" : ""}" data-micro-block="${safeAttr(block.id)}">
      <div class="micro-sequence">${String(index + 1).padStart(2, "0")}</div>
      <div class="micro-main">
        <div class="micro-title-row"><h3>${escapeHtml(block.title)}</h3>${aiGeneratedBadge(block)}</div>
        <p>${escapeHtml(block.summary)}</p>
        <div class="character-picker">${chars}</div>
      </div>
      <div class="micro-notes">
        <strong>${escapeHtml(block.theory)} · 情绪 ${escapeHtml(emotionText(block))}</strong>
        ${escapeHtml(block.notes || "暂未添加创作批注。")}
      </div>
    </article>
  `;
}

function isStoryCanvasWorkbench() {
  return (
    state.workspaceMode === "workbench" && state.hubSpace === "story" && Boolean(currentCanvas())
  );
}

function renderMinimap() {
  // 迷你结构基于 story 画布的 state.acts；非 story 画布工作台时清空，避免渲染上一画布的残留结构。
  if (!(isStoryCanvasWorkbench() && state.section === "canvas")) {
    els.minimapContent.innerHTML = "";
    return;
  }
  els.minimapContent.innerHTML = state.acts
    .map((act, index) => {
      const count = Math.max(2, Math.min(act.capacity, 10));
      return `<div class="mini-act" style="--act-color:${safeSvgColor(act.color)}">${Array.from({ length: count }, () => "<i></i>").join("")}</div>`;
    })
    .join("");
}

function renderCompletion() {
  if (isGameWorkspaceActive()) {
    const canvas = activeGameCanvas();
    const capacity = (canvas?.acts || []).reduce((sum, act) => sum + act.capacity, 0);
    const itemCount = gameCanvasBlockIds(canvas).length;
    const percent = capacity ? Math.min(100, Math.round((itemCount / capacity) * 100)) : 0;
    els.completionText.textContent = `${percent}%`;
    els.completionBar.style.width = `${percent}%`;
    return;
  }
  // 故事完成度只对 story 画布工作台有意义；主页/详情/模板态归零，避免显示上一画布的陈旧进度。
  if (!isStoryCanvasWorkbench()) {
    els.completionText.textContent = "0%";
    els.completionBar.style.width = "0%";
    return;
  }
  const capacity = state.acts.reduce((sum, act) => sum + act.capacity, 0);
  const itemCount = currentCanvas()?.type === "branch" ? state.branchNodes.length : state.blocks.length;
  const percent = capacity ? Math.min(100, Math.round((itemCount / capacity) * 100)) : 0;
  els.completionText.textContent = `${percent}%`;
  els.completionBar.style.width = `${percent}%`;
}

function openProjectModal(mode = "create") {
  state.projectModalMode = mode;
  const editing = mode === "edit";
  const project = currentProject();
  if (editing && !project) return;
  els.projectModalTitle.textContent = editing ? "编辑作品信息" : "新建作品";
  els.projectModalDescription.textContent = editing
    ? "在这里修改作品名称和剧本总简介。"
    : "为新故事选择一个清晰的起点。";
  els.projectNameInput.value = editing ? project.name : "";
  els.projectLoglineInput.value = editing ? project.logline || "" : "";
  els.newProjectStructureFields.hidden = editing;
  els.saveProjectButton.textContent = editing ? "保存作品信息" : "创建作品";
  els.projectMenu.hidden = true;
  els.workspaceMenu.hidden = true;
  els.projectModal.hidden = false;
  window.setTimeout(() => els.projectNameInput.focus(), 0);
}

function closeProjectModal() {
  els.projectModal.hidden = true;
}

function setCanvasDraftType(type) {
  state.canvasDraftType = type;
  document.querySelectorAll("[data-canvas-type]").forEach((button) => {
    button.classList.toggle("selected", button.dataset.canvasType === type);
  });
  els.canvasStructureFields.hidden = false;
}

function openCanvasModal() {
  if (!currentProject()) return;
  setCanvasDraftType("linear");
  els.canvasNameInput.value = "";
  els.canvasSourceInput.value = currentCanvas() ? "current" : "blank";
  els.canvasSourceInput.querySelector("[value='current']").disabled = !currentCanvas();
  els.canvasActCountInput.value = String(currentCanvas()?.acts?.length || 4);
  els.canvasBeatCountInput.value = String(currentCanvas()?.acts?.[0]?.capacity || 10);
  els.canvasMenu.hidden = true;
  els.canvasModal.hidden = false;
  window.setTimeout(() => els.canvasNameInput.focus(), 0);
}

function closeCanvasModal() {
  els.canvasModal.hidden = true;
}

function sourceCanvasBlockRefs() {
  const canvas = currentCanvas();
  if (!canvas) return [];
  const seen = new Set();
  if (canvas.type === "linear") {
    return state.blocks
      .map((block) => ({
        blockId: block.blockId || block.id,
        act: block.act
      }))
      .filter((ref) => {
        if (seen.has(ref.blockId)) return false;
        seen.add(ref.blockId);
        return true;
      });
  }
  return selectedBranchPath()
    .nodes.map((node) => ({
      blockId: node.blockId,
      act: node.act || 0
    }))
    .filter((ref) => {
      if (seen.has(ref.blockId)) return false;
      seen.add(ref.blockId);
      return true;
    });
}

function saveCanvas() {
  const project = currentProject();
  if (!project) return;
  const name = els.canvasNameInput.value.trim();
  if (!name) {
    showToast("请先填写画布名称");
    return;
  }
  pushHistory();
  persistState();
  const sourceRefs = els.canvasSourceInput.value === "current" ? sourceCanvasBlockRefs() : [];
  const actCount = Math.max(1, Math.min(8, Number(els.canvasActCountInput.value) || 4));
  const beatCount = Math.max(1, Math.min(20, Number(els.canvasBeatCountInput.value) || 10));
  const acts =
    els.canvasSourceInput.value === "current" && currentCanvas()?.acts?.length
      ? clone(currentCanvas().acts)
      : createDefaultActs(actCount, beatCount);
  let canvas;
  if (state.canvasDraftType === "branch") {
    const nodes = sourceRefs.map((ref, index) => ({
      id: `node-${Date.now()}-${index}`,
      blockId: ref.blockId,
      kind: index === sourceRefs.length - 1 ? "ending" : "story",
      lane: 0,
      step: index,
      act: ref.act
    }));
    const edges = nodes.slice(1).map((node, index) => ({
      id: `edge-${Date.now()}-${index}`,
      from: nodes[index].id,
      to: node.id,
      label: ""
    }));
    canvas = createBranchCanvas(name, acts, nodes, edges);
  } else {
    canvas = createLinearCanvas(name, acts);
    canvas.placements = sourceRefs.map((ref, index) => ({
      id: `placement-${Date.now()}-${index}`,
      blockId: ref.blockId,
      act: ref.act,
      order: index
    }));
  }
  project.canvases.push(canvas);
  project.activeCanvasId = canvas.id;
  state.activeCanvasId = canvas.id;
  loadActiveCanvas();
  closeCanvasModal();
  closeDrawer();
  state.section = "canvas";
  state.view = "mid";
  persistState();
  render();
  showToast(`已创建${canvas.type === "branch" ? "分支" : "线性"}画布《${name}》`);
}

function switchCanvas(canvasId) {
  if (canvasId === state.activeCanvasId) {
    els.canvasMenu.hidden = true;
    return;
  }
  persistState();
  const project = currentProject();
  const canvas = project?.canvases.find((item) => item.id === canvasId);
  if (!canvas) return;
  state.activeCanvasId = canvas.id;
  project.activeCanvasId = canvas.id;
  state.activeLayer = null;
  state.characterFilter = null;
  state.selectedBranchNodeId = null;
  loadActiveCanvas();
  state.section = "canvas";
  state.view = "mid";
  els.canvasMenu.hidden = true;
  closeDrawer();
  render();
  showToast(`已切换到《${canvas.name}》`);
}

function openDeleteCanvasModal(canvasId) {
  if (blockAiTaskAction()) return;
  const canvas = currentProject()?.canvases.find((item) => item.id === canvasId);
  if (!canvas) return;
  state.deletingCanvasId = canvasId;
  const count = canvas.type === "branch" ? canvas.nodes?.length || 0 : canvas.placements?.length || 0;
  els.deleteCanvasAvatar.textContent = canvas.type === "branch" ? "支" : "线";
  els.deleteCanvasName.textContent = canvas.name;
  els.deleteCanvasStats.textContent = `${canvas.type === "branch" ? "分支" : "线性"}画布 · ${count} 个节点`;
  els.canvasMenu.hidden = true;
  els.deleteCanvasModal.hidden = false;
}

function closeDeleteCanvasModal() {
  els.deleteCanvasModal.hidden = true;
  state.deletingCanvasId = null;
}

async function deleteCanvas() {
  if (blockAiTaskAction()) return;
  const project = currentProject();
  if (!project) return;
  const deleted = project.canvases.find((canvas) => canvas.id === state.deletingCanvasId);
  if (!deleted) return;
  if (!(await createRecoverySnapshot("delete-canvas"))) return;
  pushHistory();
  executeWorkspaceCommand({
    type: "delete-canvas",
    projectId: project.id,
    canvasId: deleted.id
  });
  const remainingCanvasCount = currentProject()?.canvases.length || 0;
  closeDeleteCanvasModal();
  closeDrawer();
  render();
  showToast(
    remainingCanvasCount
      ? `已删除画布《${deleted.name}》`
      : `已删除《${deleted.name}》，作品现在有 0 张画布`
  );
}

function branchLaneOptions() {
  const maxLane = Math.max(0, ...state.branchNodes.map((node) => node.lane || 0));
  return [
    ...Array.from({ length: maxLane + 1 }, (_, lane) => ({
      value: String(lane),
      label: lane === 0 ? "主线路" : `分支 ${String.fromCharCode(64 + lane)}`
    })),
    { value: "new", label: "＋ 新建分支线路" }
  ];
}

function openBranchSlot(lane, step) {
  state.branchNodes
    .filter((node) => node.lane === lane && node.step >= step)
    .sort((a, b) => b.step - a.step)
    .forEach((node) => {
      node.step += 1;
  });
}

function branchConnectionCandidates(predecessorId) {
  const predecessor = state.branchNodes.find((node) => node.id === predecessorId);
  if (!predecessor) return [];
  return state.branchNodes
    .filter(
      (candidate) =>
        candidate.id !== predecessor.id &&
        candidate.step > predecessor.step &&
        !graphHasPath(state.branchEdges, candidate.id, predecessor.id)
    )
    .sort((a, b) => a.step - b.step || a.lane - b.lane);
}

function refreshExistingNodeOptions() {
  const predecessorId = els.branchPredecessorInput.value;
  const predecessor = state.branchNodes.find((node) => node.id === predecessorId);
  const outgoing = predecessor
    ? state.branchEdges.filter((edge) => edge.from === predecessor.id)
    : [];
  const candidates = branchConnectionCandidates(predecessorId);
  els.branchExistingNodeInput.innerHTML = candidates.length
    ? candidates
        .map(
          (node) =>
            `<option value="${node.id}">${node.lane === 0 ? "主线路" : `分支 ${String.fromCharCode(64 + node.lane)}`} · ${escapeHtml(branchNodeBlock(node)?.title || "未命名节点")} · 第 ${node.step + 1} 列</option>`
        )
        .join("")
    : '<option value="">没有可连接的后续节点</option>';
  if (outgoing.length === 1 && candidates.some((node) => node.id === outgoing[0].to)) {
    els.branchExistingNodeInput.value = outgoing[0].to;
  }
  els.branchExistingNodeInput.disabled = !predecessor || outgoing.length > 1 || !candidates.length;
}

function unusedBranchStoryBlocks() {
  const usedBlockIds = new Set(state.branchNodes.map((node) => node.blockId));
  return (currentProject()?.storyBlocks || []).filter((block) => !usedBlockIds.has(block.id));
}

function refreshBranchNodeSourceAvailability() {
  const reusableBlocks = unusedBranchStoryBlocks();
  const predecessorId = els.branchPredecessorInput.value;
  const predecessor = state.branchNodes.find((node) => node.id === predecessorId);
  const outgoingCount = predecessor
    ? state.branchEdges.filter((edge) => edge.from === predecessor.id).length
    : 0;
  const connectCandidates = branchConnectionCandidates(predecessorId);
  const reuseButton = document.querySelector('[data-node-source="reuse"]');
  const connectButton = document.querySelector('[data-node-source="connect"]');
  reuseButton.disabled = !reusableBlocks.length;
  reuseButton.title = reusableBlocks.length
    ? `可引用 ${reusableBlocks.length} 个未上画布的剧情块`
    : "没有尚未放入当前画布的剧情块";
  connectButton.disabled = !predecessor || outgoingCount > 1 || !connectCandidates.length;
  connectButton.title =
    outgoingCount > 1
      ? "该节点已有多条分支线路，请在线路选择中管理"
      : connectCandidates.length
        ? `可连接 ${connectCandidates.length} 个后续画布节点`
        : "当前节点之后没有可连接的画布节点";
}

function setBranchNodeSource(source) {
  const sourceButton = document.querySelector(`[data-node-source="${source}"]`);
  if (sourceButton?.disabled) {
    showToast(sourceButton.title || "当前没有可用内容");
    return;
  }
  state.branchNodeSource = source;
  document.querySelectorAll("[data-node-source]").forEach((button) => {
    button.classList.toggle("active", button.dataset.nodeSource === source);
  });
  els.newNodeFields.hidden = source !== "new";
  els.reuseNodeFields.hidden = source !== "reuse";
  els.connectNodeFields.hidden = source !== "connect";
  els.branchNodeCreationOptions.hidden = source === "connect";
  els.branchNodeModalTitle.textContent = source === "connect" ? "连回画布节点" : "新增分支节点";
  document.querySelector("#saveBranchNodeButton").textContent =
    source === "connect" ? "建立连线" : "添加节点";
  if (source === "connect") refreshExistingNodeOptions();
}

function openBranchNodeModal(source = "new", predecessorId = null) {
  if (blockAiTaskSourceCanvasAction()) return;
  if (currentCanvas()?.type !== "branch") return;
  state.selectedBranchNodeId = predecessorId || state.selectedBranchNodeId;
  els.branchNodeTitleInput.value = "";
  els.branchNodeSummaryInput.value = "";
  const reusableBlocks = unusedBranchStoryBlocks();
  els.branchStoryBlockInput.innerHTML = reusableBlocks.length
    ? reusableBlocks
        .map((block) => `<option value="${block.id}">${escapeHtml(block.title)}</option>`)
        .join("")
    : '<option value="">当前画布已使用全部剧情块</option>';
  els.branchPredecessorInput.innerHTML = `
    <option value="">不连接，作为独立起点</option>
    ${[...state.branchNodes]
      .sort((a, b) => a.step - b.step || a.lane - b.lane)
      .map((node) => `<option value="${node.id}">${escapeHtml(branchNodeBlock(node)?.title || "未命名节点")}</option>`)
      .join("")}
  `;
  els.branchPredecessorInput.value = predecessorId || state.selectedBranchNodeId || "";
  els.branchLaneInput.innerHTML = branchLaneOptions()
    .map((item) => `<option value="${item.value}">${item.label}</option>`)
    .join("");
  const predecessor = state.branchNodes.find((node) => node.id === els.branchPredecessorInput.value);
  els.branchLaneInput.value = predecessor ? String(predecessor.lane) : "0";
  els.branchNodeKindInput.value = "story";
  els.branchEdgeLabelInput.value = "";
  refreshExistingNodeOptions();
  refreshBranchNodeSourceAvailability();
  const requestedSourceButton = document.querySelector(`[data-node-source="${source}"]`);
  if (requestedSourceButton?.disabled) {
    showToast(requestedSourceButton.title || "当前没有可用内容");
    source = "new";
  }
  setBranchNodeSource(source);
  els.branchNodeModal.hidden = false;
}

function closeBranchNodeModal() {
  els.branchNodeModal.hidden = true;
}

function saveBranchNode() {
  if (blockAiTaskSourceCanvasAction()) return;
  const project = currentProject();
  if (!project || currentCanvas()?.type !== "branch") return;
  if (state.branchNodeSource === "connect") {
    const predecessorId = els.branchPredecessorInput.value;
    const successorNodeId = els.branchExistingNodeInput.value;
    if (!predecessorId) {
      showToast("请先选择从哪个节点开始连线");
      return;
    }
    if (!successorNodeId) {
      showToast("没有可连接的后续节点");
      return;
    }
    pushHistory();
    try {
      executeWorkspaceCommand({
        type: "set-branch-successor",
        projectId: project.id,
        canvasId: currentCanvas().id,
        nodeId: predecessorId,
        successorNodeId,
        edgeLabel: els.branchEdgeLabelInput.value
      });
    } catch (error) {
      state.history.pop();
      showToast(`连线失败：${error.message || "连接无效"}`);
      return;
    }
    state.selectedBranchNodeId = successorNodeId;
    closeBranchNodeModal();
    render();
    showToast("已有节点已连接");
    return;
  }
  let blockId;
  if (state.branchNodeSource === "reuse") {
    blockId = els.branchStoryBlockInput.value;
    if (!blockId) {
      showToast("当前画布没有可继续引用的剧情块");
      return;
    }
    const existingNode = state.branchNodes.find((node) => node.blockId === blockId);
    if (existingNode) {
      showToast("该剧情块已在画布上，请使用“连回画布节点”建立连线");
      return;
    }
  } else {
    const title = els.branchNodeTitleInput.value.trim();
    if (!title) {
      showToast("请先填写节点标题");
      return;
    }
    blockId = `block-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  }
  pushHistory();
  if (state.branchNodeSource !== "reuse") {
    const title = els.branchNodeTitleInput.value.trim();
    project.storyBlocks.push({
      id: blockId,
      title,
      summary: els.branchNodeSummaryInput.value.trim(),
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    });
  }
  const predecessor = state.branchNodes.find((node) => node.id === els.branchPredecessorInput.value);
  const maxLane = Math.max(0, ...state.branchNodes.map((node) => node.lane || 0));
  const lane = els.branchLaneInput.value === "new" ? maxLane + 1 : Number(els.branchLaneInput.value);
  const step = predecessor ? predecessor.step + 1 : state.branchNodes.length ? Math.max(...state.branchNodes.map((item) => item.step)) + 1 : 0;
  openBranchSlot(lane, step);
  const node = {
    id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    blockId,
    kind: els.branchNodeKindInput.value,
    lane,
    step,
    act: predecessor?.act || 0
  };
  state.branchNodes.push(node);
  if (predecessor) {
    state.branchEdges.push({
      id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      from: predecessor.id,
      to: node.id,
      label: els.branchEdgeLabelInput.value.trim()
    });
  }
  executeWorkspaceCommand({
    type: "normalize-branch-layout",
    projectId: project.id,
    canvasId: currentCanvas().id
  });
  state.selectedBranchNodeId = node.id;
  closeBranchNodeModal();
  loadActiveBranchBlocks();
  render();
  showToast(state.branchNodeSource === "reuse" ? "已引用剧情块" : "分支节点已创建");
}

function loadActiveBranchBlocks() {
  const referencedIds = [...new Set(state.branchNodes.map((node) => node.blockId).filter(Boolean))];
  state.blocks = referencedIds.map((blockId) => clone(storyBlockById(blockId))).filter(Boolean);
}

function openChoiceModal(nodeId) {
  if (blockAiTaskSourceCanvasAction()) return;
  const node = state.branchNodes.find((item) => item.id === nodeId);
  if (!node) return;
  state.choiceSourceNodeId = nodeId;
  els.choiceALabelInput.value = "选择路线 A";
  els.choiceATitleInput.value = "路线 A 的后果";
  els.choiceBLabelInput.value = "选择路线 B";
  els.choiceBTitleInput.value = "路线 B 的后果";
  els.choiceModal.hidden = false;
}

function closeChoiceModal() {
  els.choiceModal.hidden = true;
  state.choiceSourceNodeId = null;
}

function saveChoiceBranches() {
  if (blockAiTaskSourceCanvasAction()) return;
  const project = currentProject();
  const source = state.branchNodes.find((node) => node.id === state.choiceSourceNodeId);
  if (!project || !source) return;
  pushHistory();
  const specs = [
    { label: els.choiceALabelInput.value.trim() || "路线 A", title: els.choiceATitleInput.value.trim() || "路线 A 的后果", lane: source.lane },
    {
      label: els.choiceBLabelInput.value.trim() || "路线 B",
      title: els.choiceBTitleInput.value.trim() || "路线 B 的后果",
      lane: Math.max(0, ...state.branchNodes.map((node) => node.lane || 0)) + 1
    }
  ];
  source.kind = "choice";
  specs.forEach((spec) => openBranchSlot(spec.lane, source.step + 1));
  const createdEdges = [];
  specs.forEach((spec, index) => {
    const blockId = `block-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`;
    project.storyBlocks.push({
      id: blockId,
      title: spec.title,
      summary: `由“${spec.label}”进入的剧情线路。`,
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    });
    const node = {
      id: `node-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
      blockId,
      kind: "story",
      lane: spec.lane,
      step: source.step + 1,
      act: source.act
    };
    state.branchNodes.push(node);
    const edge = {
      id: `edge-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
      from: source.id,
      to: node.id,
      label: spec.label
    };
    state.branchEdges.push(edge);
    createdEdges.push(edge);
  });
  state.branchRouteSelections[source.id] = createdEdges[0].id;
  executeWorkspaceCommand({
    type: "normalize-branch-layout",
    projectId: project.id,
    canvasId: currentCanvas().id
  });
  closeChoiceModal();
  loadActiveBranchBlocks();
  render();
  showToast("两条选择线路已创建");
}

function extractSelectedPath() {
  const project = currentProject();
  const sourceCanvas = currentCanvas();
  if (!project || sourceCanvas?.type !== "branch") return;
  const path = selectedBranchPath();
  if (!path.nodes.length) {
    showToast("当前分支画布还没有可提取的路径");
    return;
  }
  pushHistory();
  persistState();
  const canvas = createLinearCanvas(`${sourceCanvas.name} · 路径稿`, sourceCanvas.acts);
  canvas.placements = path.nodes.map((node, index) => ({
    id: `placement-${Date.now()}-${index}`,
    blockId: node.blockId,
    act: node.act || 0,
    order: index
  }));
  project.canvases.push(canvas);
  project.activeCanvasId = canvas.id;
  state.activeCanvasId = canvas.id;
  loadActiveCanvas();
  closeDrawer();
  state.view = "mid";
  persistState();
  render();
  showToast(`已提取为线性画布《${canvas.name}》`);
}

async function requestDeleteProject(projectId, kind = "story") {
  if (blockAiTaskAction()) return;
  await confirmDocumentDirtyBeforeSwitch(() => openDeleteProjectModal(projectId, kind));
}

function openDeleteProjectModal(projectId, kind = "story") {
  if (blockAiTaskAction()) return;
  const isGameProject = kind === "game";
  const project = isGameProject
    ? state.gameProjects.find((item) => item.id === projectId)
    : state.projects.find((item) => item.id === projectId);
  if (!project) return;
  state.deletingProjectId = projectId;
  state.deletingProjectKind = isGameProject ? "game" : "story";
  els.deleteProjectAvatar.textContent = project.name.trim().charAt(0) || (isGameProject ? "游" : "画");
  els.deleteProjectName.textContent = project.name;
  els.deleteProjectStats.textContent = isGameProject
    ? `${project.canvases?.length || 0} 个剧情画板 · ${project.storyBlocks?.length || 0} 条剧情 · ${project.characters?.length || 0} 个角色 · ${project.game?.world?.maps?.length || 0} 张地图`
    : `${project.canvases?.length || 0} 张画布 · ${project.storyBlocks?.length || 0} 个剧情块 · ${project.characters?.length || 0} 个角色`;
  els.projectMenu.hidden = true;
  els.workspaceMenu.hidden = true;
  els.deleteProjectModal.hidden = false;
}

function closeDeleteProjectModal() {
  els.deleteProjectModal.hidden = true;
  state.deletingProjectId = null;
  state.deletingProjectKind = "story";
}

async function deleteProject() {
  if (blockAiTaskAction()) return;
  const isGameProject = state.deletingProjectKind === "game";
  const projectList = isGameProject ? state.gameProjects : state.projects;
  const projectIndex = projectList.findIndex((item) => item.id === state.deletingProjectId);
  if (projectIndex < 0) return;
  const deletedProject = projectList[projectIndex];
  if (!(await createRecoverySnapshot(isGameProject ? "delete-game-project" : "delete-project"))) return;
  pushHistory();
  executeWorkspaceCommand({
    type: isGameProject ? "delete-game-project" : "delete-project",
    projectId: deletedProject.id
  });
  closeDeleteProjectModal();
  // 删除后回到对应空间的创作主页，保证 workspaceMode/section/hubSpace 三态一致，
  // 避免从详情页删除后停留在已失效项目的详情/工作台导致界面错乱。
  openHubHome(isGameProject ? "game" : "story", { skipDirtyGuard: true });
  if (isGameProject) {
    showToast(
      state.gameProjects.length
        ? `已删除游戏文案《${deletedProject.name}》`
        : `已删除游戏文案《${deletedProject.name}》，当前没有游戏文案`
    );
    return;
  }
  showToast(
    state.projects.length
      ? `已删除《${deletedProject.name}》`
      : `已删除《${deletedProject.name}》，工作区现在有 0 个画布`
  );
}

function saveProject() {
  const name = els.projectNameInput.value.trim();
  if (!name) {
    showToast("请先填写作品名称");
    return;
  }
  if (state.projectModalMode === "edit") {
    const project = currentProject();
    if (!project) return;
    pushHistory();
    project.name = name;
    project.logline = els.projectLoglineInput.value.trim();
    closeProjectModal();
    persistState();
    render();
    showToast("作品设置已保存");
    return;
  }

  const actCount = Number(els.projectStructureInput.value);
  const capacity = Math.max(3, Math.min(20, Number(els.projectBeatInput.value) || 10));
  pushHistory();
  const firstCanvas = createLinearCanvas("正式线性稿", createDefaultActs(actCount, capacity));
  const project = {
    id: `project-${Date.now()}`,
    name,
    logline: els.projectLoglineInput.value.trim(),
    storyBlocks: [],
    canvases: [firstCanvas],
    activeCanvasId: firstCanvas.id,
    characters: [],
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  state.projects.push(project);
  state.activeProjectId = project.id;
  loadActiveProject();
  state.hubSpace = "story";
  state.workspaceMode = "detail";
  state.section = "detail";
  closeProjectModal();
  persistState();
  render();
  showToast(`已创建《${name}》`);
}

function switchProject(projectId) {
  if (projectId === state.activeProjectId) {
    els.projectMenu.hidden = true;
    return;
  }
  const proceed = () => {
    persistState();
    state.activeProjectId = projectId;
    loadActiveProject();
    state.hubSpace = "story";
    state.workspaceMode = "detail";
    state.section = "detail";
    state.activeLayer = null;
    state.characterFilter = null;
    els.projectMenu.hidden = true;
    els.activeFilter.hidden = true;
    closeDrawer();
    render();
    showToast(`已切换到《${currentProject().name}》`);
  };
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function switchGameProject(projectId) {
  if (projectId === state.activeGameProjectId) {
    els.projectMenu.hidden = true;
    return;
  }
  const proceed = () => {
    persistState();
    state.activeGameProjectId = projectId;
    state.hubSpace = "game";
    state.workspaceMode = "detail";
    state.section = "detail";
    state.activeLayer = null;
    state.characterFilter = null;
    state.activeGameMapPointId = null;
    els.projectMenu.hidden = true;
    els.activeFilter.hidden = true;
    closeDrawer();
    render();
    showToast(`已切换到《${currentGameProject()?.name || "未命名游戏文案"}》`);
  };
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function safeFilenamePart(value) {
  return String(value || "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/[. ]+$/g, "")
    .trim()
    .slice(0, 60) || "未命名";
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function downloadTextFile(content, filename, type) {
  downloadBlob(new Blob(["\uFEFF", content], { type }), filename);
}

function exportStoryManuscript() {
  const project = currentProject();
  const canvas = currentCanvas();
  if (!project || !canvas) {
    showToast("请先创建作品和画布");
    return;
  }
  commitStoryCanvasEdits();
  const manuscript = window.actCanvasRuntime.generateManuscript(project, canvas);
  const filename = `${safeFilenamePart(project.name)}-${safeFilenamePart(canvas.name)}-故事文稿.md`;
  downloadTextFile(manuscript, filename, "text/markdown;charset=utf-8");
  els.workspaceMenu.hidden = true;
  showToast(canvas.type === "branch" ? "当前体验路径文稿已导出" : "故事文稿已导出");
}

function exportWorkspace() {
  if (!persistState()) {
    els.workspaceMenu.hidden = true;
    showToast("当前数据校验失败，无法导出备份");
    return;
  }
  const workspaceDocument = currentWorkspaceDocument();
  const blob = new Blob(
    [
      JSON.stringify(
        {
          format: "actcanvas-workspace",
          appVersion: "0.2.0",
          schemaVersion: workspaceDocument.schemaVersion,
          exportedAt: new Date().toISOString(),
          workspace: workspaceDocument
        },
        null,
        2
      )
    ],
    { type: "application/json;charset=utf-8" }
  );
  downloadBlob(blob, `ActCanvas-作品备份-${new Date().toISOString().slice(0, 10)}.json`);
  els.workspaceMenu.hidden = true;
  showToast("作品备份已导出");
}

async function importWorkspaceBackup(file) {
  if (blockAiTaskAction()) return;
  if (!file) return;
  let imported;
  try {
    const parsed = JSON.parse(await file.text());
    const source = parsed?.format === "actcanvas-workspace" ? parsed.workspace : parsed;
    if (!source || !Array.isArray(source.projects)) {
      throw new Error("备份文件缺少 projects 数组");
    }
    imported = window.actCanvasRuntime.migrate(source);
    imported.revision = state.revision;
    const validation = window.actCanvasRuntime.validate(imported);
    if (!validation.valid) {
      throw new Error(validation.issues.slice(0, 3).map((issue) => issue.message).join("；"));
    }
  } catch (error) {
    showToast(`导入失败：${error?.message || "文件格式无效"}`);
    return;
  }

  const importPlan = window.actCanvasRuntime.mergeIncrementally(
    currentWorkspaceDocument(),
    imported
  );
  const storyProjectCount = importPlan.added.storyProjects;
  const gameProjectCount = importPlan.added.gameProjects;
  const templateCount = importPlan.added.templates;
  const skippedCount =
    importPlan.skipped.storyProjects + importPlan.skipped.gameProjects + importPlan.skipped.templates;
  const projectCount = storyProjectCount + gameProjectCount;
  if (projectCount + templateCount === 0) {
    showToast("没有可新增的数据；同 ID 的项目和模板已保留原样");
    return;
  }
  const importBreakdown = [
    `${storyProjectCount} 个戏剧作品`,
    `${gameProjectCount} 个游戏文案`,
    `${templateCount} 个模板`
  ].join(" · ");
  const skippedHint = skippedCount ? `；另有 ${skippedCount} 项同 ID 数据将跳过，不会覆盖现有内容` : "";
  const confirmed = window.confirm(
    `确认新增 ${projectCount} 个项目（${importBreakdown}）？当前工作区会先创建恢复快照${skippedHint}。`
  );
  if (!confirmed) return;
  if (!(await createRecoverySnapshot("import-workspace"))) return;
  pushHistory();
  applyWorkspaceDocument(importPlan.document);
  state.activeLayer = null;
  state.characterFilter = null;
  state.workspaceMode = "home";
  state.hubSpace = gameProjectCount ? "game" : storyProjectCount ? "story" : "templates";
  state.section = "home";
  state.view = "mid";
  persistState();
  render();
  showToast(`已新增 ${projectCount} 个项目${templateCount ? `和 ${templateCount} 个模板` : ""}`);
}

function bindActEditButtons() {
  els.stage.querySelectorAll("[data-edit-act]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openActModal(Number(button.dataset.editAct));
    });
  });
}

function actUsageCount(actIndex) {
  const canvas = currentCanvas();
  if (!canvas) return 0;
  return canvas.type === "branch"
    ? state.branchNodes.filter((node) => node.act === actIndex).length
    : blocksForAct(actIndex).length;
}

function openActModal(actIndex) {
  const act = state.acts[actIndex];
  if (!act) return;
  state.editingActIndex = actIndex;
  els.actModalTitle.textContent = `编辑${actLabel(actIndex)}`;
  els.actTitleInput.value = act.title;
  els.actSubtitleInput.value = act.subtitle || "";
  els.actDescriptionInput.value = act.description || "";
  els.actCapacityInput.value = String(act.capacity);
  els.actColorInput.value = act.color;
  els.deleteActButton.disabled = state.acts.length <= 1;
  els.deleteActButton.title = state.acts.length <= 1 ? "画布至少需要保留一幕" : "";
  els.addActAfterButton.disabled = state.acts.length >= MAX_ACT_COUNT;
  els.addActAfterButton.title =
    state.acts.length >= MAX_ACT_COUNT ? `当前最多支持 ${MAX_ACT_COUNT} 幕` : "";
  els.actModal.hidden = false;
}

function closeActModal() {
  els.actModal.hidden = true;
  state.editingActIndex = null;
}

function saveAct() {
  if (blockAiTaskSourceCanvasAction()) return;
  const index = state.editingActIndex;
  const act = state.acts[index];
  if (!act) return;
  const title = els.actTitleInput.value.trim();
  if (!title) {
    showToast("幕名称不能为空");
    return;
  }
  const project = currentProject();
  const canvas = currentCanvas();
  if (!project || !canvas) return;
  pushHistory();
  executeWorkspaceCommand({
    type: "update-act",
    projectId: project.id,
    canvasId: canvas.id,
    actIndex: index,
    act: {
      title,
      subtitle: els.actSubtitleInput.value.trim(),
      description: els.actDescriptionInput.value.trim(),
      capacity: Math.max(
        actUsageCount(index),
        Math.min(30, Number(els.actCapacityInput.value) || 1)
      ),
      color: els.actColorInput.value
    }
  });
  closeActModal();
  render();
  showToast(`${actLabel(index)}已更新`);
}

function insertActAt(actIndex, openEditor = false) {
  if (blockAiTaskSourceCanvasAction()) return;
  const project = currentProject();
  const canvas = currentCanvas();
  if (!project || !canvas) return;
  if (state.acts.length >= MAX_ACT_COUNT) {
    showToast(`当前最多支持 ${MAX_ACT_COUNT} 幕`);
    return;
  }
  const insertIndex = Math.max(0, Math.min(state.acts.length, actIndex));
  const capacity =
    state.acts[Math.max(0, insertIndex - 1)]?.capacity || state.acts[0]?.capacity || 10;
  pushHistory();
  executeWorkspaceCommand({
    type: "insert-act",
    projectId: project.id,
    canvasId: canvas.id,
    actIndex: insertIndex,
    act: createCustomAct(insertIndex, capacity)
  });
  state.focusedAct = insertIndex;
  render();
  if (!els.structureModal.hidden) syncStructureModal();
  showToast(`已新增${actLabel(insertIndex)}`);
  if (openEditor) openActModal(insertIndex);
}

function deleteActAt(actIndex) {
  if (blockAiTaskSourceCanvasAction()) return;
  const project = currentProject();
  const canvas = currentCanvas();
  const act = state.acts[actIndex];
  if (!project || !canvas || !act) return;
  if (state.acts.length <= 1) {
    showToast("画布至少需要保留一幕");
    return;
  }
  const usageCount = actUsageCount(actIndex);
  const targetLabel = actIndex > 0 ? actLabel(actIndex - 1) : actLabel(0);
  const usageHint = usageCount
    ? `其中 ${usageCount} 个${canvas.type === "branch" ? "节点" : "剧情块"}会并入${targetLabel}。`
    : "这一幕当前没有内容。";
  if (!window.confirm(`确认删除${actLabel(actIndex)}“${act.title}”？${usageHint}`)) return;
  pushHistory();
  executeWorkspaceCommand({
    type: "delete-act",
    projectId: project.id,
    canvasId: canvas.id,
    actIndex
  });
  state.focusedAct = Math.max(0, Math.min(actIndex - 1, state.acts.length - 1));
  closeActModal();
  render();
  if (!els.structureModal.hidden) syncStructureModal();
  showToast(`已删除“${act.title}”，内容已保留`);
}

function openCharacterModal(characterId = null) {
  const character = state.characters.find((item) => item.id === characterId);
  state.editingCharacterId = character?.id || null;
  els.characterModalTitle.textContent = character ? `编辑${character.name}` : "新建角色";
  els.characterNameInput.value = character?.name || "";
  els.characterRoleInput.value = character?.role || "";
  els.characterGoalInput.value = character?.goal || "";
  els.characterConflictInput.value = character?.conflict || "";
  els.characterArcInput.value = character?.arc || "";
  els.characterColorInput.value = character?.color || "#6e89ae";
  els.deleteCharacterButton.hidden = !character;
  els.characterModal.hidden = false;
  window.setTimeout(() => els.characterNameInput.focus(), 0);
}

function closeCharacterModal() {
  els.characterModal.hidden = true;
  state.editingCharacterId = null;
}

function saveCharacter() {
  const name = els.characterNameInput.value.trim();
  if (!name) {
    showToast("请先填写角色名");
    return;
  }
  pushHistory();
  const existing = state.characters.find((item) => item.id === state.editingCharacterId);
  const values = {
    name,
    short: name.charAt(0),
    role: els.characterRoleInput.value.trim(),
    goal: els.characterGoalInput.value.trim(),
    conflict: els.characterConflictInput.value.trim(),
    arc: els.characterArcInput.value.trim(),
    color: els.characterColorInput.value
  };
  if (existing) {
    Object.assign(existing, values);
  } else {
    state.characters.push({ id: `character-${Date.now()}`, ...values });
  }
  closeCharacterModal();
  persistState();
  render();
  showToast(existing ? "角色档案已更新" : "角色已创建");
}

function deleteCharacter() {
  if (blockAiTaskAction()) return;
  const character = state.characters.find((item) => item.id === state.editingCharacterId);
  if (!character) return;
  pushHistory();
  executeWorkspaceCommand({
    type: "delete-character",
    projectId: currentProject().id,
    characterId: character.id
  });
  closeCharacterModal();
  render();
  showToast(`${character.name}已从角色档案移除`);
}

function openNoteModal(noteId = null) {
  const note = state.notes.find((item) => item.id === noteId);
  state.editingNoteId = note?.id || null;
  els.noteModalTitle.textContent = note ? "编辑笔记" : "新建笔记";
  els.noteTitleInput.value = note?.title || "";
  els.noteCategoryInput.value = note?.category || "灵感";
  els.noteContentInput.value = note?.content || "";
  els.notePinnedInput.checked = Boolean(note?.pinned);
  els.deleteNoteButton.hidden = !note;
  els.noteModal.hidden = false;
  window.setTimeout(() => els.noteTitleInput.focus(), 0);
}

function closeNoteModal() {
  els.noteModal.hidden = true;
  state.editingNoteId = null;
}

function saveNote() {
  const title = els.noteTitleInput.value.trim();
  if (!title) {
    showToast("请先填写笔记标题");
    return;
  }
  pushHistory();
  const existing = state.notes.find((item) => item.id === state.editingNoteId);
  const values = {
    title,
    category: els.noteCategoryInput.value,
    content: els.noteContentInput.value.trim(),
    pinned: els.notePinnedInput.checked,
    updatedAt: new Date().toISOString()
  };
  if (existing) {
    Object.assign(existing, values);
  } else {
    state.notes.push({ id: `note-${Date.now()}`, ...values });
  }
  closeNoteModal();
  persistState();
  render();
  showToast(existing ? "笔记已更新" : "笔记已创建");
}

function deleteNote() {
  const note = state.notes.find((item) => item.id === state.editingNoteId);
  if (!note) return;
  pushHistory();
  state.notes = state.notes.filter((item) => item.id !== note.id);
  closeNoteModal();
  persistState();
  render();
  showToast("笔记已删除");
}

function createBlock(actIndex) {
  if (blockAiTaskSourceCanvasAction()) return;
  const id = `b${Date.now()}`;
  pushHistory();
  const actBlockCount = blocksForAct(actIndex).length;
  if (actBlockCount >= state.acts[actIndex].capacity) {
    state.acts[actIndex].capacity = actBlockCount + 1;
  }
  state.blocks.push({
    id,
    act: actIndex,
    title: "未命名剧情",
    summary: "写下一句能够改变故事方向的事件。",
    characters: [],
    emotion: 0,
    theory: "未标记",
    notes: ""
  });
  persistState();
  render();
  openDrawer(id);
}

function openDrawer(blockId, branchNodeId = null) {
  if (state.editingId && state.editingId !== blockId) {
    showToast("请先保存或关闭当前剧情块");
    return;
  }
  const block = state.blocks.find((item) => item.id === blockId) || clone(storyBlockById(blockId));
  if (!block) return;
  state.editingId = blockId;
  state.editingBranchNodeId = branchNodeId;
  const sequence = currentCanvas()?.type === "linear" ? globalSequence(blockId) : null;
  els.drawerSequence.textContent = sequence ? `剧情块 ${String(sequence).padStart(2, "0")}` : "可复用剧情块";
  els.blockTitle.value = block.title;
  els.blockSummary.value = block.summary;
  els.blockNotes.value = block.notes || "";
  els.blockActField.hidden = currentCanvas()?.type === "branch";
  const branchNode = state.branchNodes.find((node) => node.id === branchNodeId);
  els.branchSuccessorField.hidden = !branchNode;
  if (branchNode) {
    const outgoing = state.branchEdges.filter((edge) => edge.from === branchNode.id);
    const currentSuccessorId = outgoing.length === 1 ? outgoing[0].to : "";
    const candidates = state.branchNodes
      .filter(
        (candidate) =>
          candidate.id !== branchNode.id &&
          !graphHasPath(state.branchEdges, candidate.id, branchNode.id)
      )
      .sort((a, b) => a.step - b.step || a.lane - b.lane);
    els.branchSuccessor.innerHTML =
      outgoing.length > 1
        ? '<option value="">该节点已有多条分支线路</option>'
        : `
            <option value="">不连接后续剧情块</option>
            ${candidates
              .map(
                (candidate) =>
                  `<option value="${candidate.id}">${escapeHtml(branchNodeBlock(candidate)?.title || "未命名节点")}</option>`
              )
              .join("")}
          `;
    els.branchSuccessor.value = currentSuccessorId;
    els.branchSuccessor.disabled = outgoing.length > 1;
    els.branchSuccessorHint.textContent =
      outgoing.length > 1
        ? "该节点已有多条分支线路，请使用画布上的路线选项管理。"
        : "可断开当前连线，或连接到当前节点之后的已有剧情块。";
  } else {
    els.branchSuccessor.disabled = false;
    els.branchSuccessor.innerHTML = "";
  }
  if (currentCanvas()?.type === "linear") {
    els.blockAct.innerHTML = state.acts
      .map((act, index) => `<option value="${index}">${actLabel(index)} · ${escapeHtml(act.title)}</option>`)
      .join("");
    els.blockAct.value = String(block.act);
  }
  els.blockTheory.innerHTML = theoryOptions.map((theory) => `<option>${escapeHtml(theory)}</option>`).join("");
  els.blockTheory.value = block.theory;
  els.emotionRange.value = String(block.emotion);
  updateEmotionValue(block.emotion);
  els.removeBlockButton.hidden = !currentCanvas() || canvasBlockUsage(currentCanvas(), blockId) === 0;
  els.characterPicker.innerHTML = state.characters
    .map((character) => `
      <button
        type="button"
        class="character-option ${block.characters.includes(character.id) ? "selected" : ""}"
        data-character-option="${escapeHtml(character.id)}"
      >
        <i style="--char-color:${safeSvgColor(character.color)}">${safeCharacterShort(character)}</i>${escapeHtml(character.name)}
      </button>
    `)
    .join("");
  els.detailDrawer.classList.add("open");
  els.detailDrawer.setAttribute("aria-hidden", "false");
  els.drawerGuard.hidden = false;
  window.actCanvasRuntime.setRegionInert(els.detailDrawer, false);
}

function closeDrawer() {
  els.detailDrawer.classList.remove("open");
  els.detailDrawer.setAttribute("aria-hidden", "true");
  els.drawerGuard.hidden = true;
  window.actCanvasRuntime.setRegionInert(els.detailDrawer, true);
  state.editingId = null;
  state.editingBranchNodeId = null;
}

function saveDrawer() {
  let block = state.blocks.find((item) => item.id === state.editingId) || clone(storyBlockById(state.editingId));
  if (!block) return;
  if (!els.blockTitle.value.trim()) {
    showToast("请先写一个剧情标题");
    return;
  }
  pushHistory();
  if (state.editingBranchNodeId && !els.branchSuccessor.disabled) {
    try {
      executeWorkspaceCommand({
        type: "set-branch-successor",
        projectId: currentProject().id,
        canvasId: currentCanvas().id,
        nodeId: state.editingBranchNodeId,
        successorNodeId: els.branchSuccessor.value || null
      });
      block =
        state.blocks.find((item) => item.id === state.editingId) ||
        clone(storyBlockById(state.editingId));
    } catch (error) {
      state.history.pop();
      showToast(`无法更新连线：${error.message || "连接无效"}`);
      return;
    }
  }
  block.title = els.blockTitle.value.trim();
  block.summary = els.blockSummary.value.trim();
  if (currentCanvas()?.type === "linear") block.act = Number(els.blockAct.value);
  block.theory = els.blockTheory.value;
  block.emotion = Number(els.emotionRange.value);
  block.notes = els.blockNotes.value.trim();
  block.characters = [...els.characterPicker.querySelectorAll(".character-option.selected")].map(
    (button) => button.dataset.characterOption
  );
  upsertStoryBlock(block);
  const stateBlock = state.blocks.find((item) => item.id === block.id);
  if (stateBlock && stateBlock !== block) Object.assign(stateBlock, block);
  closeDrawer();
  persistState();
  render();
  showToast("剧情块已保存");
}

function moveBlock(sourceId, targetId, position = "before") {
  if (blockAiTaskSourceCanvasAction()) return;
  if (!sourceId || sourceId === targetId) return;
  if (!wouldMoveBlockChangeOrder(sourceId, targetId, position)) return;
  const source = state.blocks.find((block) => block.id === sourceId);
  const target = state.blocks.find((block) => block.id === targetId);
  if (!source || !target) return;

  pushHistory();
  const sourceAct = source.act;
  const targetAct = target.act;
  const sourceActBlocks = blocksForAct(sourceAct).filter((block) => block.id !== sourceId);
  const targetActBlocks = sourceAct === targetAct ? sourceActBlocks : blocksForAct(targetAct);
  const targetIndex = targetActBlocks.findIndex((block) => block.id === targetId);

  source.act = targetAct;
  targetActBlocks.splice(targetIndex + (position === "after" ? 1 : 0), 0, source);
  if (targetActBlocks.length > state.acts[targetAct].capacity) {
    state.acts[targetAct].capacity = targetActBlocks.length;
  }
  rebuildBlockOrder(sourceAct, targetAct, sourceActBlocks, targetActBlocks);
  persistState();
  render();
  showToast("剧情顺序已调整");
}

function moveBlockToAct(sourceId, targetAct) {
  if (blockAiTaskSourceCanvasAction()) return;
  if (!wouldMoveBlockToActChangeOrder(sourceId, targetAct)) return;
  const source = state.blocks.find((block) => block.id === sourceId);
  if (!source) return;
  pushHistory();
  const oldAct = source.act;
  const oldBlocks = blocksForAct(oldAct).filter((block) => block.id !== sourceId);
  const newBlocks = oldAct === targetAct ? oldBlocks : blocksForAct(targetAct);
  source.act = targetAct;
  newBlocks.push(source);
  if (newBlocks.length > state.acts[targetAct].capacity) {
    state.acts[targetAct].capacity = newBlocks.length;
  }
  rebuildBlockOrder(oldAct, targetAct, oldBlocks, newBlocks);
  persistState();
  render();
  showToast(`已移动到${actLabel(targetAct)}`);
}

function rebuildBlockOrder(oldAct, newAct, oldBlocks, newBlocks) {
  const otherBlocks = state.blocks.filter((block) => block.act !== oldAct && block.act !== newAct);
  if (oldAct === newAct) {
    state.blocks = [...otherBlocks, ...newBlocks];
  } else {
    state.blocks = [...otherBlocks, ...oldBlocks, ...newBlocks];
  }
  state.blocks.sort((a, b) => a.act - b.act);
}

function removeBlockFromCanvas(blockId, canvasId) {
  if (blockAiTaskSourceCanvasAction(canvasId)) return;
  const project = currentProject();
  const canvas = project?.canvases.find((item) => item.id === canvasId);
  if (!project || !canvas || !canvasBlockUsage(canvas, blockId)) return;
  const isActiveCanvas = canvas.id === state.activeCanvasId;
  pushHistory();
  executeWorkspaceCommand({
    type: "remove-story-block-reference",
    projectId: project.id,
    canvasId,
    blockId
  });
  if (isActiveCanvas) state.selectedBranchNodeId = null;
  closeDrawer();
  render();
  showToast(`已从《${canvas.name}》移除，剧情块仍保留在作品库`);
}

function removeCurrentBlock() {
  if (!state.editingId || !currentCanvas()) return;
  removeBlockFromCanvas(state.editingId, currentCanvas().id);
}

function openDeleteBlockModal(blockId) {
  if (blockAiTaskAction()) return;
  const block = storyBlockById(blockId);
  if (!block) return;
  const usages = blockUsages(blockId);
  state.deletingBlockId = blockId;
  els.deleteBlockName.textContent = block.title || "未命名剧情块";
  els.deleteBlockUsage.textContent = usages.length
    ? `正在被 ${usages.length} 张画布使用：${usages.map(({ canvas }) => canvas.name).join("、")}`
    : "尚未被任何画布使用";
  els.deleteBlockModal.hidden = false;
}

function closeDeleteBlockModal() {
  els.deleteBlockModal.hidden = true;
  state.deletingBlockId = null;
}

async function deleteStoryBlockEverywhere() {
  if (blockAiTaskAction()) return;
  const project = currentProject();
  const block = storyBlockById(state.deletingBlockId);
  if (!project || !block) return;
  if (!(await createRecoverySnapshot("delete-story-block"))) return;
  pushHistory();
  executeWorkspaceCommand({
    type: "delete-story-block",
    projectId: project.id,
    blockId: block.id
  });
  closeDrawer();
  closeDeleteBlockModal();
  render();
  showToast(`已彻底删除《${block.title || "未命名剧情块"}》`);
}

function setCharacterFilter(characterId) {
  state.characterFilter = characterId;
  const character = characterById(characterId);
  if (!character) return;
  els.activeFilter.hidden = false;
  els.activeFilter.querySelector("strong").textContent = `${character.name}动线`;
  render();
}

function syncLayerUI() {
  document.querySelectorAll(".layer-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.layer === state.activeLayer);
  });
  els.analysisPanel.hidden = state.section !== "canvas" || state.activeLayer !== "emotion";
  if (state.section === "canvas" && state.activeLayer === "emotion") renderEmotionChart();
}

function renderEmotionChart() {
  const blocks = state.acts.flatMap((_, actIndex) => blocksForAct(actIndex));
  if (!blocks.length) return;
  const width = 1200;
  const top = 16;
  const bottom = 145;
  const center = (top + bottom) / 2;
  const amplitude = (bottom - top) / 2;
  const step = width / Math.max(1, blocks.length - 1);
  const points = blocks.map((block, index) => ({
    x: index * step,
    y: center - (block.emotion / 5) * amplitude,
    block
  }));
  const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const areaPath = `${path} L ${width} ${center} L 0 ${center} Z`;
  const verticals = state.acts
    .slice(1)
    .map((_, index) => {
      const priorCount = state.acts.slice(0, index + 1).reduce((sum, act, actIndex) => sum + blocksForAct(actIndex).length, 0);
      const x = Math.max(0, (priorCount - 0.5) * step);
      return `<line class="chart-grid" x1="${x}" y1="${top}" x2="${x}" y2="${bottom}"></line>`;
    })
    .join("");

  els.emotionChart.innerHTML = `
    <defs>
      <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#b9d16e" stop-opacity=".25"/>
        <stop offset="52%" stop-color="#f4f1e8" stop-opacity=".08"/>
        <stop offset="100%" stop-color="#e98a73" stop-opacity=".17"/>
      </linearGradient>
    </defs>
    <line class="chart-grid" x1="0" y1="${top}" x2="${width}" y2="${top}"></line>
    <line class="chart-grid chart-zero" x1="0" y1="${center}" x2="${width}" y2="${center}"></line>
    <line class="chart-grid" x1="0" y1="${bottom}" x2="${width}" y2="${bottom}"></line>
    ${verticals}
    <path class="chart-area" d="${areaPath}"></path>
    <path class="chart-line" d="${path}"></path>
    ${points.map((point, index) => `
      <circle class="chart-point" cx="${point.x}" cy="${point.y}" r="4" stroke="${point.block.emotion < 0 ? "#e56f56" : "#829c37"}"></circle>
      ${index % Math.max(1, Math.ceil(points.length / 10)) === 0 ? `<text class="chart-label" x="${point.x}" y="164" text-anchor="${index === 0 ? "start" : "middle"}">${String(index + 1).padStart(2, "0")}</text>` : ""}
    `).join("")}
  `;
}

function updateEmotionValue(value) {
  const number = Number(value);
  els.emotionValue.textContent = number > 0 ? `+${number}` : String(number);
  els.emotionValue.style.color = number > 0 ? "#718d2d" : number < 0 ? "#c15f4b" : "#77746b";
}

function openStructureModal() {
  if (blockAiTaskSourceCanvasAction()) return;
  if (!currentCanvas()) return;
  syncStructureModal();
  els.structureModal.hidden = false;
}

function syncStructureModal() {
  els.actCount.value = String(state.acts.length);
  els.beatCount.value = String(state.acts[0]?.capacity || 10);
  updateMatrixResult();
  renderStructureActList();
  els.appendActButton.disabled = state.acts.length >= MAX_ACT_COUNT;
}

function renderStructureActList() {
  els.structureActList.innerHTML = state.acts
    .map(
      (act, index) => `
        <div class="structure-act-row" style="--act-color:${safeSvgColor(act.color)}">
          <div class="structure-act-row-copy">
            <strong>${escapeHtml(actLabel(index))} · ${escapeHtml(act.title)}</strong>
            <span>${actUsageCount(index)} 个${currentCanvas()?.type === "branch" ? "节点" : "剧情块"} · 容量 ${act.capacity}</span>
          </div>
          <div class="structure-act-row-actions">
            <button data-edit-structure-act="${index}">编辑</button>
            <button data-insert-structure-act="${index}" ${
              state.acts.length >= MAX_ACT_COUNT ? "disabled" : ""
            }>后增</button>
            <button data-delete-structure-act="${index}" ${
              state.acts.length <= 1 ? "disabled" : ""
            }>删除</button>
          </div>
        </div>
      `
    )
    .join("");
}

function closeStructureModal() {
  els.structureModal.hidden = true;
}

function updateMatrixResult() {
  els.matrixResult.textContent = String(Number(els.actCount.value) * Number(els.beatCount.value));
}

function applyStructure() {
  if (blockAiTaskSourceCanvasAction()) return;
  const project = currentProject();
  const canvas = currentCanvas();
  if (!project || !canvas) return;
  const actCount = Math.max(1, Math.min(MAX_ACT_COUNT, Number(els.actCount.value)));
  const beatCount = Math.max(1, Math.min(20, Number(els.beatCount.value)));
  pushHistory();
  const newActs = Array.from({ length: actCount }, (_, index) => ({
    ...(state.acts[index] || createCustomAct(index, beatCount)),
    capacity: beatCount
  }));
  executeWorkspaceCommand({
    type: "replace-acts",
    projectId: project.id,
    canvasId: canvas.id,
    acts: newActs
  });
  state.focusedAct = Math.min(state.focusedAct, actCount - 1);
  closeStructureModal();
  render();
  showToast(`已生成 ${actCount} × ${beatCount} 故事矩阵`);
}

function undo() {
  if (blockAiTaskAction()) return;
  const snapshot = state.history.pop();
  if (!snapshot) {
    showToast("没有可以撤销的操作");
    return;
  }
  state.redoHistory.push(createHistorySnapshot());
  restoreHistorySnapshot(snapshot);
  closeDrawer();
  persistState();
  render();
  showToast("已撤销上一步");
}

function redo() {
  if (blockAiTaskAction()) return;
  const snapshot = state.redoHistory.pop();
  if (!snapshot) {
    showToast("没有可以重做的操作");
    return;
  }
  state.history.push(createHistorySnapshot());
  restoreHistorySnapshot(snapshot);
  closeDrawer();
  persistState();
  render();
  showToast("已重做上一步");
}

// 统一的工作台入口：同步 workspaceMode / hubSpace / section（三态一致），
// 避免散落各处只设 section 导致侧栏整段消失或进不去画布。
function enterWorkbench(space, target, options = {}) {
  const proceed = () => {
    state.workspaceMode = "workbench";
    state.hubSpace = space === "game" || space === "templates" ? space : "story";
    if (space === "game") {
      state.section = "game";
      state.gameSection = target || normalizeGameSection();
    } else if (space === "templates") {
      state.section = "templates";
      state.templateSection = target || "overview";
    } else {
      state.section = target || "canvas";
      if (state.section === "canvas") state.view = options.view || "mid";
    }
    if (!options.keepLayer) {
      state.activeLayer = null;
      state.characterFilter = null;
    }
    if (!options.skipRender) render();
  };
  if (options.skipDirtyGuard) {
    proceed();
    return;
  }
  confirmDocumentDirtyBeforeSwitch(proceed);
}

function openNavigationTarget(section, gameSection = null, options = {}) {
  const proceed = () => {
    if (state.bulkSelectionSection !== section) {
      state.bulkSelectionSection = null;
      state.selectedBlockIds = [];
      state.selectedCharacterIds = [];
    }
    els.activeFilter.hidden = true;
    els.projectMenu.hidden = true;
    els.workspaceMenu.hidden = true;
    els.viewport.scrollTo({ left: 0, top: 0 });
    if (section === "game") enterWorkbench("game", gameSection, { skipDirtyGuard: true });
    else if (section === "templates") enterWorkbench("templates", state.templateSection, { skipDirtyGuard: true });
    else enterWorkbench("story", section, { skipDirtyGuard: true });
  };
  if (options.skipDirtyGuard) {
    proceed();
    return;
  }
  confirmDocumentDirtyBeforeSwitch(proceed);
}

document.querySelector(".main-nav").addEventListener("click", (event) => {
  // 功能区叶子：进入对应作品的工作台功能区，切换右侧内容并高亮（唯一改右侧内容的入口）。
  const subEntryButton = event.target.closest("[data-nav-target]");
  if (subEntryButton) {
    // 拆成独立 data-* 属性，避免项目 ID 含 ":" 时 split 错位。
    enterWorkbenchSection(
      subEntryButton.dataset.navSpace,
      subEntryButton.dataset.navItem,
      subEntryButton.dataset.navTarget
    );
    return;
  }
  // 作品节点：仅展开/折叠其功能区子项，不改右侧内容。
  const toggleButton = event.target.closest("[data-nav-toggle]");
  if (toggleButton) {
    toggleNavExpand(toggleButton.dataset.navToggle);
    return;
  }
  const createButton = event.target.closest("[data-hub-create]");
  if (createButton) {
    const space = createButton.dataset.hubCreate;
    if (space === "game") createGameProjectAndOpen();
    if (space === "story") openProjectModal("create");
    if (space === "templates") createWorkspaceTemplate();
    return;
  }
  // 「作品总览 / 主页」入口：回到该空间的主页卡片网格（再点卡片可进作品详情）。
  const homeButton = event.target.closest("[data-hub-home]");
  if (homeButton) {
    openHubHome(homeButton.dataset.hubHome);
    return;
  }
  // 一级空间按钮：只切换该空间在左栏的折叠/展开，绝不改右侧内容。
  // 用 .main-nav 内的 button 收窄，避免与 body[data-hub-space] 歧义。
  const spaceButton = event.target.closest("button[data-hub-space]");
  if (spaceButton) {
    toggleSpaceCollapse(spaceButton.dataset.hubSpace);
  }
});

document.querySelector("#projectSwitcher").addEventListener("click", (event) => {
  event.stopPropagation();
  els.projectMenu.hidden = !els.projectMenu.hidden;
  els.canvasMenu.hidden = true;
  els.workspaceMenu.hidden = true;
});
els.projectInfoButton.addEventListener("click", () => {
  if (isGameWorkspaceActive()) {
    if (!currentGameProject()) return;
    els.projectMenu.hidden = true;
    enterWorkbench("game", "base");
    return;
  }
  openProjectModal("edit");
});

els.newProjectButton.addEventListener("click", () => {
  if (isGameWorkspaceActive()) {
    createGameProjectAndOpen();
    return;
  }
  openProjectModal("create");
});
els.canvasSwitcher.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!currentProject()) return;
  els.canvasMenu.hidden = !els.canvasMenu.hidden;
  els.projectMenu.hidden = true;
  els.workspaceMenu.hidden = true;
});
document.querySelector("#newCanvasButton").addEventListener("click", openCanvasModal);

document.querySelector("#workspaceButton").addEventListener("click", (event) => {
  event.stopPropagation();
  els.workspaceMenu.hidden = !els.workspaceMenu.hidden;
  els.projectMenu.hidden = true;
  els.canvasMenu.hidden = true;
});

document.querySelectorAll("[data-workspace-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.workspaceAction;
    if (action === "project-settings") {
      if (isGameWorkspaceActive()) {
        els.workspaceMenu.hidden = true;
        enterWorkbench("game", "base");
      } else {
        openProjectModal("edit");
      }
    }
    if (action === "new-project") openProjectModal("create");
    if (action === "new-game-project") createGameProjectAndOpen();
    if (action === "delete-project") {
      if (isGameWorkspaceActive() && currentGameProject()) void requestDeleteProject(currentGameProject().id, "game");
      else if (currentProject()) void requestDeleteProject(currentProject().id);
    }
    if (action === "export-manuscript") exportStoryManuscript();
    if (action === "export") exportWorkspace();
    if (action === "export-game-json") exportGameJson();
    if (action === "export-game-markdown") exportGameMarkdown();
    if (action === "snapshots") void openSnapshotModal();
    if (action === "import") {
      if (blockAiTaskAction()) return;
      els.workspaceMenu.hidden = true;
      els.workspaceImportInput.click();
    }
    if (action === "export-vault") void exportWorkspaceVault();
    if (action === "open-vault") void openVaultDirectory();
    if (action === "switch-vault-mode") void activateVaultAuthority();
    if (action === "switch-legacy-mode") void switchToLegacyMode();
  });
});

els.workspaceImportInput.addEventListener("change", async () => {
  const [file] = els.workspaceImportInput.files;
  await importWorkspaceBackup(file);
  els.workspaceImportInput.value = "";
});

els.snapshotList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-restore-snapshot]");
  if (button) void restoreWorkspaceSnapshot(button.dataset.restoreSnapshot);
});
document.querySelector("#closeSnapshotModal").addEventListener("click", closeSnapshotModal);
document.querySelector("#cancelSnapshotModal").addEventListener("click", closeSnapshotModal);

document.addEventListener("click", (event) => {
  if (!event.target.closest("#projectMenu, #projectSwitcher")) els.projectMenu.hidden = true;
  if (!event.target.closest("#canvasMenu, #canvasSwitcher")) els.canvasMenu.hidden = true;
  if (!event.target.closest("#workspaceMenu, #workspaceButton")) els.workspaceMenu.hidden = true;
});

els.sectionAddButton.addEventListener("click", () => {
  if (state.section === "blocks") createLibraryBlock();
  if (state.section === "characters") openCharacterModal();
  if (state.section === "notes") openNoteModal();
});
els.sectionBulkButton.addEventListener("click", () => toggleBulkSelectionMode());

document.querySelectorAll("[data-close-project-modal]").forEach((button) => button.addEventListener("click", closeProjectModal));
document.querySelectorAll("[data-close-canvas-modal]").forEach((button) => button.addEventListener("click", closeCanvasModal));
document.querySelectorAll("[data-close-branch-node-modal]").forEach((button) =>
  button.addEventListener("click", closeBranchNodeModal)
);
document.querySelectorAll("[data-close-choice-modal]").forEach((button) => button.addEventListener("click", closeChoiceModal));
document.querySelectorAll("[data-close-delete-canvas-modal]").forEach((button) =>
  button.addEventListener("click", closeDeleteCanvasModal)
);
document.querySelectorAll("[data-close-delete-block-modal]").forEach((button) =>
  button.addEventListener("click", closeDeleteBlockModal)
);
document.querySelectorAll("[data-close-bulk-delete-modal]").forEach((button) =>
  button.addEventListener("click", closeBulkDeleteModal)
);
document.querySelectorAll("[data-close-delete-project-modal]").forEach((button) =>
  button.addEventListener("click", closeDeleteProjectModal)
);
document.querySelectorAll("[data-close-act-modal]").forEach((button) => button.addEventListener("click", closeActModal));
document.querySelectorAll("[data-close-character-modal]").forEach((button) => button.addEventListener("click", closeCharacterModal));
document.querySelectorAll("[data-close-note-modal]").forEach((button) => button.addEventListener("click", closeNoteModal));
document.querySelectorAll("[data-close-ai-connection-modal]").forEach((button) =>
  button.addEventListener("click", closeAiConnectionModal)
);
els.minimizeAiTaskButton.addEventListener("click", minimizeAiTask);
els.minimizeAiTaskFooterButton.addEventListener("click", minimizeAiTask);
els.aiTaskDock.addEventListener("click", restoreAiTask);
els.closeAiTaskButton.addEventListener("click", closeAiTask);
els.viewAiTaskResultButton.addEventListener("click", viewAiTaskResult);

els.saveProjectButton.addEventListener("click", saveProject);
els.saveCanvasButton.addEventListener("click", saveCanvas);
document.querySelector("#saveBranchNodeButton").addEventListener("click", saveBranchNode);
document.querySelector("#saveChoiceButton").addEventListener("click", saveChoiceBranches);
els.confirmDeleteCanvasButton.addEventListener("click", deleteCanvas);
els.confirmDeleteBlockButton.addEventListener("click", deleteStoryBlockEverywhere);
els.confirmBulkDeleteButton.addEventListener("click", deleteSelectedItems);
els.confirmDeleteProjectButton.addEventListener("click", deleteProject);
document.querySelector("#saveActButton").addEventListener("click", saveAct);
els.addActAfterButton.addEventListener("click", () => {
  if (!Number.isInteger(state.editingActIndex)) return;
  insertActAt(state.editingActIndex + 1, true);
});
els.deleteActButton.addEventListener("click", () => {
  if (!Number.isInteger(state.editingActIndex)) return;
  deleteActAt(state.editingActIndex);
});
document.querySelector("#saveCharacterButton").addEventListener("click", saveCharacter);
els.deleteCharacterButton.addEventListener("click", deleteCharacter);
document.querySelector("#saveNoteButton").addEventListener("click", saveNote);
els.deleteNoteButton.addEventListener("click", deleteNote);
els.exportRecoveryDataButton.addEventListener("click", exportRecoveryData);
els.resetCorruptWorkspaceButton.addEventListener("click", resetCorruptWorkspace);
els.saveState.addEventListener("click", () => {
  if (els.saveState.dataset.status === "error") void window.actCanvasRuntime.flush();
});

document.querySelectorAll("[data-canvas-type]").forEach((button) => {
  button.addEventListener("click", () => setCanvasDraftType(button.dataset.canvasType));
});

document.querySelectorAll("[data-node-source]").forEach((button) => {
  button.addEventListener("click", () => {
    setBranchNodeSource(button.dataset.nodeSource);
  });
});

els.branchPredecessorInput.addEventListener("change", () => {
  const predecessor = state.branchNodes.find((node) => node.id === els.branchPredecessorInput.value);
  if (predecessor) els.branchLaneInput.value = String(predecessor.lane);
  refreshExistingNodeOptions();
  refreshBranchNodeSourceAvailability();
  if (
    state.branchNodeSource === "connect" &&
    document.querySelector('[data-node-source="connect"]').disabled
  ) {
    setBranchNodeSource("new");
  }
});

document.querySelector("#addBranchNodeButton").addEventListener("click", () =>
  openBranchNodeModal("new", state.selectedBranchNodeId)
);
document.querySelector("#reuseStoryBlockButton").addEventListener("click", () =>
  openBranchNodeModal("reuse", state.selectedBranchNodeId)
);
document.querySelector("#extractPathButton").addEventListener("click", extractSelectedPath);

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.dataset.view;
    if (state.view !== "mid" && state.activeLayer === "character") {
      state.activeLayer = null;
      state.characterFilter = null;
      els.activeFilter.hidden = true;
    }
    render();
  });
});

document.querySelectorAll("[data-canvas-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    const nextMode = button.dataset.canvasMode;
    if (nextMode !== "visual" && nextMode !== "document") return;
    const proceed = () => {
      state.canvasMode = nextMode;
      state.docDirty = false;
      render();
    };
    if (nextMode === state.canvasMode) return;
    confirmDocumentDirtyBeforeSwitch(proceed);
  });
});

document.querySelectorAll("[data-section-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    const nextMode = button.dataset.sectionMode;
    if (nextMode !== "visual" && nextMode !== "document") return;
    const sectionKey = getTextDocumentSectionKey();
    if (!sectionKey || getSectionDocMode(sectionKey) === nextMode) return;
    const proceed = () => {
      setSectionDocMode(sectionKey, nextMode);
      state.docDirty = false;
      render();
    };
    confirmDocumentDirtyBeforeSwitch(proceed);
  });
});

document.querySelectorAll(".layer-item").forEach((item) => {
  item.addEventListener("click", () => {
    const layer = item.dataset.layer;
    if (state.activeLayer === layer) {
      state.activeLayer = null;
      state.characterFilter = null;
      els.activeFilter.hidden = true;
    } else {
      state.activeLayer = layer;
      if (layer === "character") {
        if (!state.characters.length) {
          state.activeLayer = null;
          enterWorkbench("story", "characters");
          showToast("请先创建角色，再查看角色动线");
          return;
        }
        enterWorkbench("story", "canvas", { skipRender: true });
        state.activeLayer = "character";
        setCharacterFilter(state.characters[0].id);
        return;
      }
      state.characterFilter = null;
      els.activeFilter.hidden = true;
    }
    render();
  });
});

document.querySelector("#closeAnalysis").addEventListener("click", () => {
  state.activeLayer = null;
  render();
});

els.activeFilter.querySelector("button").addEventListener("click", () => {
  state.characterFilter = null;
  state.activeLayer = null;
  els.activeFilter.hidden = true;
  render();
});

document.querySelector("#addBlockButton").addEventListener("click", () => createBlock(state.focusedAct));
document.querySelector("#structureButton").addEventListener("click", openStructureModal);
document.querySelector("#closeDrawer").addEventListener("click", closeDrawer);
els.drawerGuard.addEventListener("click", () => showToast("请先保存或关闭当前剧情块"));
document.querySelector("#saveBlock").addEventListener("click", saveDrawer);
els.removeBlockButton.addEventListener("click", removeCurrentBlock);
els.deleteBlockButton.addEventListener("click", () => openDeleteBlockModal(state.editingId));
document.querySelector("#undoButton").addEventListener("click", undo);
document.querySelector("#redoButton").addEventListener("click", redo);

els.characterPicker.addEventListener("click", (event) => {
  const option = event.target.closest("[data-character-option]");
  if (option) option.classList.toggle("selected");
});

els.emotionRange.addEventListener("input", () => updateEmotionValue(els.emotionRange.value));

async function applyCanvasDocumentFromEditor() {
  const project = currentProject();
  const canvas = currentCanvas();
  if (!els.docEditor || !project || !canvas || state.section !== "canvas") {
    return false;
  }
  if (canvas.type !== "linear" && canvas.type !== "branch") return false;
  if (state.canvasMode !== "document") return false;

  const targetKind = getCanvasDocumentTargetKind(canvas);
  if (!targetKind) return false;

  const md = els.docEditor.value;
  const context = { projectId: project.id, canvasId: canvas.id, projectKind: "story" };
  const { doc, issues } = window.actCanvasRuntime.parseDocument(targetKind, md, context);
  if (issues && issues.length) {
    showToast(`文档解析失败（第 ${issues[0].line} 行）：${issues[0].message}`);
    focusTextareaErrorLine(els.docEditor, issues[0].line);
    return false;
  }

  if (targetKind === "branch-canvas") {
    let deletionPreview;
    try {
      deletionPreview = window.actCanvasRuntime.previewDocumentDeletions(
        targetKind,
        workspaceDocumentForRead(),
        context,
        doc
      );
    } catch (error) {
      showToast(`无法预估删除影响：${error.message || "数据异常"}`);
      return false;
    }
    if (deletionPreview.totalCount > 0) {
      const message = `应用将从当前画布移除 ${deletionPreview.nodeIds.length} 个节点与 ${deletionPreview.edgeIds.length} 条连线，不会删除共享剧情块。是否继续？`;
      if (!window.confirm(message)) return false;
      const snapshotCreated = await createRecoverySnapshot("分支文档模式删除前");
      if (!snapshotCreated) return false;
    }
  }

  pushHistory();
  try {
    executeWorkspaceCommand({
      type: "apply-document",
      target: targetKind,
      projectId: project.id,
      canvasId: canvas.id,
      projectKind: "story",
      doc
    });
  } catch (error) {
    state.history.pop();
    showToast(`应用失败：${error.message || "数据无效"}`);
    return false;
  }
  loadActiveCanvas();
  state.docDirty = false;
  render();
  showToast("已应用到画布");
  return true;
}

function applyLinearDocumentFromEditor() {
  return applyCanvasDocumentFromEditor();
}

els.docEditor?.addEventListener("input", () => {
  state.docDirty = true;
});

els.sectionDocEditor?.addEventListener("input", () => {
  state.docDirty = true;
  scheduleSectionDocPreviewUpdate();
});

els.docRegenButton?.addEventListener("click", () => {
  if (
    state.docDirty &&
    !window.confirm("当前文档有未应用的修改，重新生成会覆盖这些内容。确定继续吗？")
  ) {
    return;
  }
  state.docDirty = false;
  render();
});

els.sectionDocRegenButton?.addEventListener("click", () => {
  if (
    state.docDirty &&
    !window.confirm("当前文档有未应用的修改，重新生成会覆盖这些内容。确定继续吗？")
  ) {
    return;
  }
  state.docDirty = false;
  render();
});

els.docApplyButton?.addEventListener("click", applyLinearDocumentFromEditor);

els.sectionDocApplyButton?.addEventListener("click", () => {
  applySectionDocumentFromEditor();
});

els.docEditor?.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    applyLinearDocumentFromEditor();
  }
});

els.sectionDocEditor?.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    applySectionDocumentFromEditor();
  }
});

els.canvasFloatToggle?.addEventListener("click", (event) => {
  event.preventDefault();
  state.canvasFloatCollapsed = true;
  render();
});

els.canvasFloatLauncher?.addEventListener("click", (event) => {
  event.preventDefault();
  state.canvasFloatCollapsed = false;
  render();
});

els.canvasFloatOpenButton?.addEventListener("click", (event) => {
  event.preventDefault();
  state.canvasFloatCollapsed = false;
  render();
});

let canvasFloatDrag = null;
els.canvasFloatBar?.addEventListener("pointerdown", (event) => {
  if (!isLinearDocumentCanvasMode() || event.button !== 0) return;
  if (event.target.closest("#canvasFloatToggle")) return;
  if (!els.canvasFloatWindow || els.canvasFloatWindow.hidden) return;
  syncCanvasFloatWindowMetrics();
  if (!state.canvasFloatPosition) return;
  canvasFloatDrag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: state.canvasFloatPosition.x,
    originY: state.canvasFloatPosition.y
  };
  els.canvasFloatBar.setPointerCapture(event.pointerId);
  event.preventDefault();
  event.stopPropagation();
});

els.canvasFloatBar?.addEventListener("pointermove", (event) => {
  if (!canvasFloatDrag || event.pointerId !== canvasFloatDrag.pointerId) return;
  const nextPosition = {
    x: canvasFloatDrag.originX + (event.clientX - canvasFloatDrag.startX),
    y: canvasFloatDrag.originY + (event.clientY - canvasFloatDrag.startY)
  };
  state.canvasFloatPosition = clampCanvasFloatPosition(nextPosition, state.canvasFloatSize);
  applyCanvasFloatWindowState(true);
});

function stopCanvasFloatDrag(event) {
  if (!canvasFloatDrag || event.pointerId !== canvasFloatDrag.pointerId) return;
  if (els.canvasFloatBar?.hasPointerCapture(canvasFloatDrag.pointerId)) {
    els.canvasFloatBar.releasePointerCapture(canvasFloatDrag.pointerId);
  }
  canvasFloatDrag = null;
  syncCanvasFloatWindowMetrics();
}

els.canvasFloatBar?.addEventListener("pointerup", stopCanvasFloatDrag);
els.canvasFloatBar?.addEventListener("pointercancel", stopCanvasFloatDrag);

document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", closeStructureModal);
});

els.actCount.addEventListener("input", updateMatrixResult);
els.beatCount.addEventListener("input", updateMatrixResult);
document.querySelector("#applyStructure").addEventListener("click", applyStructure);
els.appendActButton.addEventListener("click", () => insertActAt(state.acts.length));
els.structureActList.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit-structure-act]");
  if (editButton) {
    closeStructureModal();
    openActModal(Number(editButton.dataset.editStructureAct));
    return;
  }
  const insertButton = event.target.closest("[data-insert-structure-act]");
  if (insertButton) {
    insertActAt(Number(insertButton.dataset.insertStructureAct) + 1);
    return;
  }
  const deleteButton = event.target.closest("[data-delete-structure-act]");
  if (deleteButton) deleteActAt(Number(deleteButton.dataset.deleteStructureAct));
});

document.querySelectorAll(".template-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".template-card").forEach((item) => item.classList.remove("selected"));
    card.classList.add("selected");
    const presets = {
      four: [4, 10],
      three: [3, 10],
      savecat: [3, 5]
    };
    const [acts, beats] = presets[card.dataset.template];
    els.actCount.value = String(acts);
    els.beatCount.value = String(beats);
    updateMatrixResult();
  });
});

function setZoom(nextZoom) {
  state.zoom = Math.max(0.65, Math.min(1.35, nextZoom));
  els.stage.style.transform = `scale(${state.zoom})`;
  els.zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
}

document.querySelector("#zoomOut").addEventListener("click", () => setZoom(state.zoom - 0.1));
document.querySelector("#zoomIn").addEventListener("click", () => setZoom(state.zoom + 0.1));
document.querySelector("#fitButton").addEventListener("click", () => {
  const expectedWidth =
    currentCanvas()?.type === "branch"
      ? Math.max(1100, (Math.max(0, ...state.branchNodes.map((node) => node.step || 0)) + 1) * 310 + 220)
      : state.view === "mid"
        ? state.acts.length * 260 + 120
        : 1100;
  const availableWidth = els.viewport.clientWidth;
  setZoom(Math.min(1, (availableWidth - 40) / expectedWidth));
  els.viewport.scrollTo({ left: 0, top: 0, behavior: "smooth" });
});

els.viewport.addEventListener(
  "wheel",
  (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    setZoom(state.zoom + (event.deltaY < 0 ? 0.08 : -0.08));
  },
  { passive: false }
);

let panStart = null;
els.viewport.addEventListener("mousedown", (event) => {
  if (
    isLinearDocumentCanvasMode() ||
    event.button !== 0 ||
    event.target.closest("button, .plot-card, .macro-act, .micro-card, .branch-node, .branch-act-divider")
  ) {
    return;
  }
  panStart = {
    x: event.clientX,
    y: event.clientY,
    left: els.viewport.scrollLeft,
    top: els.viewport.scrollTop
  };
  els.viewport.classList.add("is-panning");
});

window.addEventListener("mousemove", (event) => {
  if (!panStart) return;
  els.viewport.scrollLeft = panStart.left - (event.clientX - panStart.x);
  els.viewport.scrollTop = panStart.top - (event.clientY - panStart.y);
});

window.addEventListener("mouseup", () => {
  panStart = null;
  els.viewport.classList.remove("is-panning");
});

window.addEventListener("pointerup", () => {
  if (isLinearDocumentCanvasMode() && !state.canvasFloatCollapsed) syncCanvasFloatWindowMetrics();
});

window.addEventListener("resize", () => {
  if (!isLinearDocumentCanvasMode() || state.canvasFloatCollapsed) return;
  applyCanvasFloatWindowState(true);
  syncCanvasFloatWindowMetrics();
});

window.addEventListener("keydown", (event) => {
  const isFormEditing = event.target.matches(
    "input, textarea, select, [contenteditable='true']"
  );
  if (event.key === "Escape") {
    // 优先级链：模态 → 抽屉 → 菜单。
    // 按 docs/architecture.md「编辑区域关闭规则」，模态与详情抽屉是受保护编辑区，
    // 不能被 Escape 关闭；此时拦截 Escape，不再继续关闭背后的菜单。
    const modalOpen = Boolean(document.querySelector(".modal-backdrop:not([hidden])"));
    const drawerOpen = els.detailDrawer.classList.contains("open");
    if (modalOpen || drawerOpen) return;
    els.projectMenu.hidden = true;
    els.canvasMenu.hidden = true;
    els.workspaceMenu.hidden = true;
  }
  if (
    !isFormEditing &&
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "z" &&
    !event.shiftKey
  ) {
    event.preventDefault();
    undo();
  }
  if (
    !isFormEditing &&
    (event.ctrlKey || event.metaKey) &&
    (event.key.toLowerCase() === "y" || (event.shiftKey && event.key.toLowerCase() === "z"))
  ) {
    event.preventDefault();
    redo();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") void window.actCanvasRuntime.flush();
});

if (els.vaultReconnectButton) {
  els.vaultReconnectButton.addEventListener("click", () => {
    void reconnectVaultAuthority();
  });
}

if (els.vaultSwitchLegacyButton) {
  els.vaultSwitchLegacyButton.addEventListener("click", () => {
    void switchToLegacyMode();
  });
}

if (els.vaultConflictBanner) {
  els.vaultConflictBanner.addEventListener("click", () => {
    const conflict = window.actCanvasRuntime.vault.getState().sync?.conflict;
    if (conflict?.conflicts?.length) openVaultConflictModal(conflict);
  });
}

document.querySelectorAll("[data-vault-conflict-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.vaultConflictAction;
    if (action) void resolveVaultConflict(action);
  });
});

document.querySelectorAll("[data-vault-export-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.vaultExportAction;
    closeVaultExportWarningModal();
    if (action === "confirm") void exportWorkspaceVault(true);
  });
});

window.addEventListener("actcanvas-vault-state", (event) => {
  if (event.detail) applyVaultRuntimeState(event.detail);
  else updateVaultUiState();
});

if (typeof window.actCanvasRuntime.onVaultDocumentRefresh === "function") {
  window.actCanvasRuntime.onVaultDocumentRefresh((document) => {
    applyVaultDocumentRefresh(document);
  });
}

if (els.detailDrawer) {
  window.actCanvasRuntime.setRegionInert(els.detailDrawer, true);
}

window.addEventListener("beforeunload", (event) => {
  if (!window.actCanvasRuntime.hasPendingChanges()) return;
  event.preventDefault();
  event.returnValue = "";
});

render();
updateVaultUiState();
if (state.recoveryRequired) {
  openRecoveryModal();
} else {
  if (persistState()) void window.actCanvasRuntime.flush();
  if (pendingJadeUpgradeSnapshot) {
    const snapshotDocument = pendingJadeUpgradeSnapshot;
    pendingJadeUpgradeSnapshot = null;
    void (async () => {
      try {
        await window.actCanvasRuntime.createSnapshot(snapshotDocument, "玉佩副本剧情更新前");
      } catch (error) {
        lastSaveError = error;
        showToast("玉佩副本已更新，但更新前快照创建失败");
      }
      const historyAdded = addJadeHistoryCanvasFromWorkspace(snapshotDocument);
      if (historyAdded) {
        loadActiveProject();
        render();
        showToast("已保留更新前的“玉门余烬 · 历史画布”");
      }
      if (persistState()) await window.actCanvasRuntime.flush();
    })();
  } else {
    void ensureJadeHistoryCanvas().catch((error) => {
      lastSaveError = error;
      showToast("历史画布自动恢复失败，请从历史快照恢复");
    });
  }
}
