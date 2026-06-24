import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const sourceDirectory = "E:\\游戏设定\\三个方向设计";
const outputDirectory = path.resolve("comparison");
const vaultDirectory = path.join(outputDirectory, "CC-Obsidian-Vault");
const actCanvasExportPath = path.join(outputDirectory, "CC-ActCanvas-三个方向初稿.json");

const sourceFiles = {
  road: "《CC》公路喜剧.md",
  knight: "《CC》骑士童话_世界背景与剧情设定.md",
  power: "《CC》权谋与代价_世界背景与剧情设定.md"
};

const colors = ["#4e83c7", "#e56f56", "#7458d8", "#769616", "#c39a38", "#3f8f78"];

const projects = [
  {
    id: "cc-road-comedy",
    slug: "01-奇变佣兵团",
    name: "《CC》奇变佣兵团",
    logline: "经营一支多种族奇变治理佣兵团，驾驶移动营地穿行长路时代，用自己的方法完成正规军不愿处理的特殊委托。",
    tone: "明亮、热闹的公路喜剧；政治与危险作为任务条件和笑料，而非沉重结局。",
    theme: "从无人信任的小队成长为大陆最可靠的奇变治理组织；用调查、队伍配置与旅行建立信誉。",
    sourceKey: "road",
    overview: "长路时代的贸易道路把原本分散的王国、城邦和氏族连接起来，也让魔力高度介入日常生活。强烈愿望与魔法道具误用会产生“奇变”；正规军处理成本过高，普通人又无力应对，因此奇变治理佣兵团成为必要的低成本服务。\n\n玩家带领缺钱的流动佣兵团，从新乡的低评价合同出发，逐步前往高枝诸城与风铃草原。世界的核心不是末日，而是“每个地区都有能被处理的麻烦”。",
    history: "长路时代由商会修建贸易道路而来。魔力大发展使空气中的魔力强度上升，奇变发生概率也随之提高；大陆合同公会、运输联合会、魔法协会与正规军共同塑造佣兵团的生存空间。",
    map: {
      name: "长路时代路线图",
      description: "这是用于梳理旅行顺序、奇变类型与合同来源的语义地图，不是最终美术地图。",
      points: [
        ["新乡地区", "起点与新交易中心；玩家接触各地来客、低评价合同和最初成员。", 0.22, 0.62, "region"],
        ["高枝诸城", "巨树、岩壁与索道组成的垂直城市；高度差会生成荒唐礼仪与奇变。", 0.52, 0.34, "location"],
        ["风铃草原", "游牧民族、移动聚落与季节商路构成的广阔草原。", 0.78, 0.58, "region"],
        ["大陆合同公会", "登记佣兵团、发布合同、处理赔偿与评级的官僚组织。", 0.33, 0.48, "faction"],
        ["运输联合会", "佣兵团最大客户、道路休息地提供者，也是大量事故制造者。", 0.43, 0.66, "faction"],
        ["魔法协会", "掌握魔法原理与传承；收费高，成员也常隐入日常生活。", 0.59, 0.22, "faction"],
        ["正规军与巡路队", "负责边界、道路与大型城市秩序；与佣兵团竞争也合作。", 0.7, 0.42, "faction"]
      ]
    },
    characters: [
      ["玩家／团长", "玩家角色", "欠着维修费的佣兵团负责人；需要把低评价合同转化为信誉、成员与旅行资格。"],
      ["人类", "种族定位", "体质平均，可学习各种类型的魔法。"],
      ["亚龙人", "种族定位", "强壮、抗性高，但现有佣兵团缺少适配的魔法体系。"],
      ["精灵", "种族定位", "魔法亲和较高，专长偏向元素系。"],
      ["猪人", "种族定位", "不易引动魔力，常协助制作魔法装备。"],
      ["影裔", "种族定位", "天生拥有只作用于自身的短距离空间移动能力。"]
    ],
    stages: [
      ["开局：缺钱的流浪佣兵团", "移动营地濒临报废，玩家接取变异老鼠等低危却麻烦的合同，开始招募成员。"],
      ["建立信誉：成为麻烦专家", "通过调查奇变的地区、类型与特性，形成针对性战斗与治理方法。"],
      ["离开新乡：踏上长路", "佣兵团获得前往其他地区接取合同的资格，旅行结构正式打开。"],
      ["地区循环：不同生活方式，不同奇变", "高枝诸城、风铃草原等地区以各自生活方式产生新的异变、委托与成员来源。"]
    ],
    atomicNotes: {
      places: ["新乡地区", "高枝诸城", "风铃草原"],
      organizations: ["大陆合同公会", "运输联合会", "魔法协会", "正规军与巡路队"],
      concepts: ["奇变", "长路时代", "移动营地"]
    }
  },
  {
    id: "cc-knight-fable",
    slug: "02-骑士童话",
    name: "《CC》骑士童话",
    logline: "在规则腐烂、人人狡诈的世界里，强行建立一支原本不存在的骑士信条所驱动的骑士团。",
    tone: "黑暗寓言、荒诞骑士与反讽喜剧；前期的安全感逐渐被战争和制度代价击穿。",
    theme: "虚构的信条能否因有人愿意承担代价，而成为真实制度；从贵族的玩具王国到真正属于骑士的土地。",
    sourceKey: "knight",
    overview: "世界由被设计出的故事维持：贵族的血统、商人的契约、魔法家族的天赋都服务于秩序与垄断。玩家与同伴／旧友从残缺历史、英雄故事与贵族礼仪中拼出“骑士信条”，最初把它当成对抗邪恶的叙事，之后必须把它变为税收、军纪、俘虏制度、土地分配和成员权利。\n\n开局的“最好的王国”是贵族提供的长期娱乐。贵族停止资助并以正规军摧毁这场游戏后，玩家才真正开始建立骑士团。",
    history: "贵族游戏把边缘领地、虚假称号和有限资源交给同伴／旧友；所谓邪恶法师入侵实为正规军回收玩具。魔法优势并非单纯来自血统，而来自训练、媒介、工具、记忆与知识垄断。",
    map: {
      name: "骑士童话的文化圈与回归路线",
      description: "当前地图用于记录玩家从玩具王国出发、寻找骑士正统、最终回归建国的地缘与文化关系。",
      points: [
        ["虚假王国／起始领地", "贵族游戏的舞台；玩家最初相信自己在治理最好的王国。", 0.42, 0.55, "location"],
        ["自由联邦", "需要继续从原始设定拆出的地区与制度资料。", 0.22, 0.33, "region"],
        ["猪人帝国", "需要继续从原始设定拆出的地区与制度资料。", 0.72, 0.3, "region"],
        ["贵族共和国", "血统、礼仪与政治游戏的重要文化圈。", 0.63, 0.65, "region"],
        ["富庶官僚王国", "规则、文书与资源秩序的重要文化圈。", 0.31, 0.72, "region"],
        ["中央诸国", "寻找骑士正统与重逢旧友的路径节点。", 0.52, 0.43, "region"]
      ]
    },
    characters: [
      ["玩家／地区治理官", "玩家角色", "不是骑士理想的发明者，而是把荒诞理想落实为税收、治安、粮食和驻军日常的人。"],
      ["同伴／旧友", "关键角色", "从贵族文化与英雄故事中拼出骑士理想；后期成为骑士童话失败形态的证明。"],
      ["贵族", "势力角色", "把虚假领地和称号当作长期娱乐，也最终用正规军击穿游戏。"],
      ["平民", "社会角色", "会模仿贵族仪式与语言，也会检验骑士规则是否真的保护普通人。"],
      ["俘虏与弱者", "制度试金石", "善待俘虏、不抛弃弱者的成本与风险会不断迫使骑士团回答信条是否真实。"]
    ],
    stages: [
      ["前文：同伴获得领地", "贵族把边缘领地、虚假称号和有限资源交给同伴／旧友，把骑士理想当作娱乐。"],
      ["第一阶段：最好的王国", "玩家在相对安全、荒诞的治理任务中，相信骑士生活可以维持。"],
      ["第二阶段：游戏加码与失去兴趣", "资助开始变化，贵族的任务与奖赏暴露出游戏性。"],
      ["第三阶段：邪恶法师入侵", "正规军以邪恶法师的伪装摧毁领地，童话被战争击穿。"],
      ["第四阶段：寻找不存在的骑士正统", "骑士团迁徙、生存、招募援军，并逐渐发现正统本不存在。"],
      ["第五阶段：重逢同伴／旧友", "同伴失去最初荣光，成为理想失败的镜像。"],
      ["第六阶段：回归与建国", "夺回故土只是表面结局；真正目标是获得能实践骑士制度的土地。"]
    ],
    atomicNotes: {
      places: ["虚假王国／起始领地", "自由联邦", "猪人帝国", "贵族共和国", "富庶官僚王国", "中央诸国"],
      organizations: ["贵族游戏", "骑士团", "魔法家系"],
      concepts: ["骑士信条", "贵族游戏", "虚构成为制度"]
    }
  },
  {
    id: "cc-power-and-cost",
    slug: "03-权谋与代价",
    name: "《CC》权谋与代价",
    logline: "底层骗子虚构帝国继承者身份召集战团，本想借遗产敛财，却真的找到了足以改变大陆格局的帝国遗产。",
    tone: "沉重真实、欺骗与谎言、道德消耗；每个选择都应让具体角色承担后果。",
    theme: "正统由故事、遗物、制度、军队、道路、资源与追随者共同制造；谎言吸引真实的人之后，也制造真实责任。",
    sourceKey: "power",
    overview: "三百年前，至高索兰帝国以魔法、律令与交通网络统一索拉里斯大陆；大崩塌毁掉中央，却留下道路、法典、军团、学院、资源与政治语言。六股势力分别继承、利用、否定或取代帝国残片。\n\n玩家从底层骗子开始，虚构帝国身份以召集战团、获取合同、补给和声望。真正遗产出现后，主角获得正当性，却失去承认自己只是骗子并抽身的自由。",
    history: "至高索兰帝国因末代皇帝染指星核、引发星核共鸣而大崩塌。帝城化为深坑，裂隙之门失去索兰之眼而停摆，行省独立并进入断层时代。帝国大道仍是商队、军队、关税与消息的命脉。",
    map: {
      name: "索拉里斯大陆的正统争夺",
      description: "地图重点是六股势力、帝国大道与主角战团的斡旋路径；坐标仅用于比较工作流。",
      points: [
        ["自由城邦联盟", "道路、贸易和财富应由活着的人使用；大陆中心的交通与外交缓冲区。", 0.5, 0.52, "faction"],
        ["铁纪帝国", "以法典、军队与秩序延续帝国；全面禁绝魔法。", 0.78, 0.34, "faction"],
        ["秘法之眼", "把帝国最有价值的部分视为知识与技术，主张拆解、研究和重建。", 0.61, 0.18, "faction"],
        ["龙血僭主", "旧帝国失败后，掌握力量者有资格取代它。", 0.83, 0.72, "faction"],
        ["绿壤教会", "把帝国视为灾难源头，主张诅咒、限制或摧毁遗产。", 0.26, 0.74, "faction"],
        ["北境大公盟", "土地、血缘与地方誓约比中央正统更可靠。", 0.2, 0.25, "faction"],
        ["帝国大道", "控制道路等于控制关税、补给、消息与军事调动。", 0.49, 0.42, "landmark"],
        ["帝城深坑", "大崩塌后的帝城遗址；索兰之眼与影界秘密的关键象征。", 0.54, 0.32, "landmark"]
      ]
    },
    characters: [
      ["玩家／虚假继承者", "玩家角色", "底层小人物；优势不是力量，而是敢于虚构身份、理解欲望并组织承诺。"],
      ["真正相信帝国传说的人", "战团成员原型", "相信主角的叙事，最容易把谎言转化为真实期待。"],
      ["财富追逐者", "战团成员原型", "不信主角，但相信遗迹和合同里有真实利益。"],
      ["逃亡者", "战团成员原型", "借战团身份逃离债务、追捕或旧生活。"],
      ["政治投机者", "战团成员原型", "希望借主角旗号获得政治地位。"],
      ["清醒的利用者", "战团成员原型", "明知主角是骗子，却认为骗局能保护弱者或创造秩序。"]
    ],
    stages: [
      ["序章：一个足够好用的谎言", "主角虚构帝国身份，第一批追随者因财富、逃亡、信仰或个人目的加入。"],
      ["第一阶段：借遗产之名建立战团", "以遗产为表面目标接受现实委托，积累金钱、装备、声望与成员。"],
      ["第二阶段：骗局产生真实后果", "成员开始围绕承诺规划人生；主角必须处理分配、伤亡、怀疑与背叛。"],
      ["第三阶段：真正的遗产出现", "原本用于维持骗局的探索触及真实帝国遗产，所有势力开始认真对待战团。"],
      ["第四阶段：获得正当性，拒绝正当性", "主角继续以独立战团名义斡旋，却害怕被帝国身份彻底绑定。"],
      ["第五阶段：索兰之眼与影界", "索兰之眼激活、影界入口开启，旧帝国高速通道的秘密改变政治格局。"],
      ["第七阶段：建立新正统", "玩家选择建立新的正统，或继续以佣兵与独立势力身份活跃。"]
    ],
    atomicNotes: {
      places: ["自由城邦联盟", "铁纪帝国", "秘法之眼", "龙血僭主", "绿壤教会", "北境大公盟", "帝国大道", "帝城深坑"],
      organizations: ["至高索兰帝国", "主角战团", "六种继承势力"],
      concepts: ["新正统", "大崩塌", "索兰之眼", "影界"]
    }
  }
];

function id(value) {
  return value
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "item";
}

function markdownYaml(values) {
  return `---\n${Object.entries(values)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join("\n")}\n---`;
}

function mapPoint(projectId, index, [name, description, x, y, kind]) {
  return {
    id: `${projectId}-map-point-${index + 1}`,
    name,
    x,
    y,
    kind,
    description,
    relatedCharacterIds: [],
    relatedStoryBlockIds: []
  };
}

function gameProject(project, sourceText) {
  const now = "2026-06-24T00:00:00.000Z";
  const storyBlocks = project.stages.map(([title, summary], index) => ({
    id: `${project.id}-story-${index + 1}`,
    title,
    summary,
    characters: [],
    emotion: 0,
    theory: project.theme,
    notes: `来源：${project.name} 原始设定。\n\n本阶段对应的体验：${project.tone}`
  }));
  const acts = [
    ["第一幕", "建立承诺", "让玩家理解初始叙事、团队与生存压力。", "#769616"],
    ["第二幕", "承诺受压", "让任务、世界规则与成员关系累积代价。", "#4e83c7"],
    ["第三幕", "认知翻转", "让表面叙事与真实冲突直接相撞。", "#7458d8"],
    ["第四幕", "选择制度", "把玩家的选择落到长期秩序、关系与结局。", "#e56f56"]
  ].map(([title, subtitle, description, color]) => ({ title, subtitle, description, color, capacity: 8 }));
  const canvas = {
    id: `${project.id}-main-storyboard`,
    name: "主线认知变化",
    type: "linear",
    acts,
    placements: storyBlocks.map((block, index) => ({
      id: `${project.id}-placement-${index + 1}`,
      blockId: block.id,
      act: Math.min(3, Math.floor((index * 4) / Math.max(1, storyBlocks.length))),
      order: index
    })),
    createdAt: now,
    updatedAt: now
  };
  return {
    id: project.id,
    name: project.name,
    logline: project.logline,
    storyBlocks,
    canvases: [canvas],
    activeCanvasId: canvas.id,
    characters: project.characters.map(([name, role, description], index) => ({
      id: `${project.id}-character-${index + 1}`,
      name,
      short: name.slice(0, 2),
      color: colors[index % colors.length],
      role,
      goal: project.theme,
      conflict: project.tone,
      arc: description
    })),
    notes: [
      {
        id: `${project.id}-raw-source`,
        title: "原始设定全文",
        category: "研究资料",
        content: sourceText,
        pinned: true,
        updatedAt: now
      },
      {
        id: `${project.id}-conversion-note`,
        title: "ActCanvas 映射说明",
        category: "待解决",
        content: "本项目故意只把能用于游戏工作台决策的内容拆进世界观、地图、角色和主线画板。原始全文被保留在笔记中，避免结构化时丢失语气、细节与尚未决定的内容。",
        pinned: true,
        updatedAt: now
      }
    ],
    game: {
      activeMapId: `${project.id}-world-map`,
      world: {
        overview: `${project.theme}\n\n${project.overview}`,
        history: {
          summary: project.history,
          eras: project.stages.map(([title, summary], index) => ({
            id: `${project.id}-era-${index + 1}`,
            title,
            period: `主线阶段 ${index + 1}`,
            summary,
            events: []
          }))
        },
        maps: [
          {
            id: `${project.id}-world-map`,
            parentId: null,
            level: "world",
            timeSlice: "方向初稿",
            name: project.map.name,
            description: project.map.description,
            points: project.map.points.map((point, index) => mapPoint(project.id, index, point))
          }
        ]
      }
    },
    createdAt: now,
    updatedAt: now
  };
}

async function write(relativePath, content) {
  const targetPath = path.join(vaultDirectory, relativePath);
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, `${content.trim()}\n`, "utf8");
}

function projectHome(project) {
  const placeLinks = project.atomicNotes.places.map((name) => `[[地图与势力/${name}]]`).join(" · ");
  const organizationLinks = project.atomicNotes.organizations.map((name) => `[[地图与势力/${name}]]`).join(" · ");
  const conceptLinks = project.atomicNotes.concepts.map((name) => `[[概念/${name}]]`).join(" · ");
  return `${markdownYaml({ type: "game-project", project: project.name, status: "方向初稿", source: "原始设定全文" })}

# ${project.name}

> ${project.logline}

## 这份首页在 Obsidian 中做什么

它不是“项目数据表”，而是进入项目的上下文门：先看主题、调性和当前问题，再顺着链接进入具体资料。你可以在任何一篇笔记里通过反向链接回到这里。

## 主题与调性

- **主题**：${project.theme}
- **调性**：${project.tone}

## 工作入口

- [[世界观]]
- [[剧情阶段]]
- [[角色与关系]]
- [[地图与势力]]
- [[原始设定全文]]
- [[待验证的问题]]

## 当前可追问的问题

1. 这个方向最不可替代的玩家体验是什么？
2. 哪一条世界规则会直接改变任务、选择或成长？
3. 哪些角色、势力、地点仍只是概念，还没有进入具体剧情？

## 快速关系

- 地点／势力：${placeLinks}
- 组织：${organizationLinks}
- 核心概念：${conceptLinks}`;
}

function worldNote(project) {
  return `${markdownYaml({ type: "world", project: project.name, status: "方向初稿" })}

# 世界观

[[项目首页]] · [[原始设定全文]]

## 世界的工作性摘要

${project.overview}

## 历史与运行逻辑

${project.history}

## 关联资料

${project.atomicNotes.concepts.map((name) => `- [[概念/${name}]]`).join("\n")}
${project.atomicNotes.places.map((name) => `- [[地图与势力/${name}]]`).join("\n")}`;
}

function storyNote(project) {
  return `${markdownYaml({ type: "story-outline", project: project.name, status: "方向初稿" })}

# 剧情阶段

[[项目首页]] · [[世界观]] · [[角色与关系]]

> 这是 Obsidian 版本的纵向大纲。每个阶段都可以继续拆成独立场景、任务、选择或角色笔记；此刻保留原始方向所处的颗粒度。

${project.stages.map(([title, summary], index) => `## ${index + 1}. ${title}\n\n${summary}\n\n关联：[[项目首页]]`).join("\n\n")}`;
}

function characterNote(project) {
  return `${markdownYaml({ type: "character-index", project: project.name, status: "方向初稿" })}

# 角色与关系

[[项目首页]] · [[剧情阶段]]

${project.characters.map(([name, role, description]) => `## ${name}\n\n- **定位**：${role}\n- **当前作用**：${description}\n- **需要继续回答**：它在[[剧情阶段]]中会如何改变、失去或获得什么？`).join("\n\n")}`;
}

function mapIndexNote(project) {
  return `${markdownYaml({ type: "map-index", project: project.name, status: "方向初稿" })}

# 地图与势力

[[项目首页]] · [[世界观]]

> Obsidian 的这一层不是绘制地图，而是把地点、组织和政治关系拆成可反链的节点；未来可附上图片、Canvas 或地图插件视图。

${project.map.points.map(([name, description, , , kind]) => `- [[地图与势力/${name}]] · ${kind} · ${description}`).join("\n")}`;
}

function entityNote(project, name, description, kind) {
  return `${markdownYaml({ type: kind, project: project.name, status: "方向初稿" })}

# ${name}

[[项目首页]] · [[世界观]] · [[地图与势力]]

${description}

## 继续拆解

- 它会影响哪些[[剧情阶段]]？
- 它与哪些角色互相需要、互相利用或互相冲突？
- 它是否已有空间位置、时间变化或任务入口？`;
}

async function buildVault(sourceTexts) {
  await rm(vaultDirectory, { recursive: true, force: true });
  await write(".obsidian/app.json", JSON.stringify({ showLineNumber: false, spellcheck: false }, null, 2));
  await write("README-对照实验.md", `# 《CC》三方向：Obsidian 对照 Vault

这不是为了证明 Obsidian 更好，而是为了让同一份内容经历另一种信息组织方式。

## 打开方式

在 Obsidian 中选择“打开本地仓库”，然后选择本文件夹。建议先从 [[00-三个方向总览]] 进入。

## 建议的比较动作

1. 从一个方向的 [[01-奇变佣兵团/项目首页|项目首页]] 开始，找出某个地点、组织或概念。
2. 点击链接、查看反向链接，感受“信息自己连起来”的体验。
3. 回到 ActCanvas 导入文件，比较“工作台分区”与“自由笔记网络”分别让什么变得容易。
4. 不要比较功能数量；只记录你在哪些时刻更愿意继续写。

## 这份 Vault 的刻意限制

- 未安装社区插件，保证可以直接打开。
- 没有假装把尚未决定的内容写死；原文保留在每个项目的 [[原始设定全文]]。
- 没有绘制真正地图；地图与势力先作为可链接节点，等待未来接入图片、Canvas 或插件。`);
  await write("00-三个方向总览.md", `# 《CC》三个方向总览

> 同一组创作母题的三种方向：它们共享“团体、旅行／迁徙、世界规则、玩家选择”这些骨架，但分别把体验放在喜剧治理、制度信条与政治代价上。

${projects.map((project) => `## [[${project.slug}/项目首页|${project.name}]]\n\n${project.logline}\n\n- 主题：${project.theme}\n- 调性：${project.tone}`).join("\n\n")}

## 对照实验记录

在每个项目的 [[待验证的问题]] 里记录：你是否更容易开始、是否更容易发现关系、是否更容易维持全局感。`);

  for (const project of projects) {
    const sourceText = sourceTexts[project.sourceKey];
    await write(`${project.slug}/项目首页.md`, projectHome(project));
    await write(`${project.slug}/世界观.md`, worldNote(project));
    await write(`${project.slug}/剧情阶段.md`, storyNote(project));
    await write(`${project.slug}/角色与关系.md`, characterNote(project));
    await write(`${project.slug}/地图与势力.md`, mapIndexNote(project));
    await write(`${project.slug}/原始设定全文.md`, sourceText);
    await write(`${project.slug}/待验证的问题.md`, `# 待验证的问题\n\n[[项目首页]]\n\n- [ ] 哪个任务循环最能表现主题？\n- [ ] 哪个地点或势力尚未进入具体剧情？\n- [ ] 哪个角色只是一句定位，还没有可见的欲望与代价？\n- [ ] 使用这套笔记时，我最想点击的下一步是什么？\n- [ ] 哪些信息我宁愿在 ActCanvas 的工作台中维护？`);
    for (const [name, description, , , kind] of project.map.points) {
      await write(`${project.slug}/地图与势力/${name}.md`, entityNote(project, name, description, kind));
    }
    for (const name of project.atomicNotes.concepts) {
      await write(`${project.slug}/概念/${name}.md`, entityNote(project, name, `这是“${project.name}”中需要持续回链、验证并落到任务与选择上的核心概念。`, "concept"));
    }
  }
}

async function main() {
  const sourceTexts = Object.fromEntries(
    await Promise.all(
      Object.entries(sourceFiles).map(async ([key, filename]) => [
        key,
        await readFile(path.join(sourceDirectory, filename), "utf8")
      ])
    )
  );
  await mkdir(outputDirectory, { recursive: true });
  const workspace = {
    schemaVersion: 8,
    revision: 0,
    activeProjectId: null,
    projects: [],
    activeGameProjectId: projects[0].id,
    gameProjects: projects.map((project) => gameProject(project, sourceTexts[project.sourceKey])),
    templates: [],
    activeTemplateId: null
  };
  await writeFile(actCanvasExportPath, `${JSON.stringify(workspace, null, 2)}\n`, "utf8");
  await buildVault(sourceTexts);
  console.log(`ActCanvas 导入文件：${actCanvasExportPath}`);
  console.log(`Obsidian Vault：${vaultDirectory}`);
}

await main();
