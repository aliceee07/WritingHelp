import type {
  BranchCanvas,
  BranchEdge,
  BranchNode,
  NarrativeCanvas,
  Project,
  StoryBlock
} from "../domain/types";

interface ManuscriptEntry {
  block: StoryBlock;
  act: number;
  incomingLabel?: string;
}

const ACT_LABELS = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕", "第八幕"];

function actLabel(index: number): string {
  return ACT_LABELS[index] || `第 ${index + 1} 幕`;
}

function markdownText(value: string | undefined): string {
  return String(value || "")
    .replaceAll("\\", "\\\\")
    .replaceAll(/([*_`[\]<>])/g, "\\$1")
    .trim();
}

function blockById(project: Project, blockId: string): StoryBlock | undefined {
  return project.storyBlocks.find((block) => block.id === blockId);
}

function sortedOutgoingEdges(canvas: BranchCanvas, sourceId: string): BranchEdge[] {
  return canvas.edges
    .filter((edge) => edge.from === sourceId)
    .sort((a, b) => {
      const nodeA = canvas.nodes.find((node) => node.id === a.to);
      const nodeB = canvas.nodes.find((node) => node.id === b.to);
      return (nodeA?.lane || 0) - (nodeB?.lane || 0) || (nodeA?.step || 0) - (nodeB?.step || 0);
    });
}

function branchPathEntries(project: Project, canvas: BranchCanvas): ManuscriptEntry[] {
  if (!canvas.nodes.length) return [];
  const incomingNodeIds = new Set(canvas.edges.map((edge) => edge.to));
  let current: BranchNode | undefined =
    [...canvas.nodes]
      .filter((node) => !incomingNodeIds.has(node.id))
      .sort((a, b) => a.step - b.step || a.lane - b.lane)[0] || canvas.nodes[0];
  const entries: ManuscriptEntry[] = [];
  const visited = new Set<string>();
  let incomingLabel = "";

  while (current && !visited.has(current.id)) {
    const currentId: string = current.id;
    visited.add(currentId);
    const block = blockById(project, current.blockId);
    if (block) entries.push({ block, act: current.act, incomingLabel });
    const outgoing = sortedOutgoingEdges(canvas, currentId);
    if (!outgoing.length) break;
    const selectedEdge: BranchEdge =
      outgoing.find((edge) => edge.id === canvas.routeSelections[currentId]) || outgoing[0];
    incomingLabel = selectedEdge.label;
    current = canvas.nodes.find((node) => node.id === selectedEdge.to);
  }

  return entries;
}

function canvasEntries(project: Project, canvas: NarrativeCanvas): ManuscriptEntry[] {
  if (canvas.type === "branch") return branchPathEntries(project, canvas);
  return [...canvas.placements]
    .sort((a, b) => a.order - b.order)
    .flatMap((placement) => {
      const block = blockById(project, placement.blockId);
      return block ? [{ block, act: placement.act }] : [];
    });
}

function characterNames(project: Project, characterIds: string[]): string {
  const names = characterIds
    .map((characterId) => project.characters.find((character) => character.id === characterId)?.name)
    .filter(Boolean);
  return names.length ? names.join("、") : "无";
}

export function generateStoryManuscript(project: Project, canvas: NarrativeCanvas): string {
  const entries = canvasEntries(project, canvas);
  const lines = [
    `# ${markdownText(project.name)}`,
    "",
    project.logline ? `> ${markdownText(project.logline)}` : "> 暂无一句话故事。",
    "",
    `- 当前画布：${markdownText(canvas.name)}`,
    `- 画布类型：${canvas.type === "branch" ? "分支画布" : "线性画布"}`,
    `- 导出范围：${canvas.type === "branch" ? "当前体验路径" : "当前画布全部剧情块"}`,
    "",
    "## 角色介绍",
    ""
  ];

  if (!project.characters.length) {
    lines.push("_暂无角色资料。_", "");
  } else {
    project.characters.forEach((character) => {
      lines.push(
        `### ${markdownText(character.name)}`,
        "",
        `- 定位：${markdownText(character.role) || "未填写"}`,
        `- 外在目标：${markdownText(character.goal) || "未填写"}`,
        `- 内在冲突：${markdownText(character.conflict) || "未填写"}`,
        `- 人物弧光：${markdownText(character.arc) || "未填写"}`,
        ""
      );
    });
  }

  canvas.acts.forEach((act, actIndex) => {
    const actEntries = entries.filter((entry) => entry.act === actIndex);
    lines.push(`## ${actLabel(actIndex)} · ${markdownText(act.title)}`, "");
    if (act.subtitle) lines.push(`**${markdownText(act.subtitle)}**`, "");
    if (act.description) lines.push(markdownText(act.description), "");
    if (!actEntries.length) {
      lines.push("_本幕暂无剧情块。_", "");
      return;
    }

    actEntries.forEach((entry, index) => {
      const block = entry.block;
      lines.push(
        `### ${index + 1}. ${markdownText(block.title)}`,
        "",
        markdownText(block.summary) || "暂无剧情梗概。",
        ""
      );
      if (entry.incomingLabel) {
        lines.push(`- 前置选择：${markdownText(entry.incomingLabel)}`);
      }
      lines.push(
        `- 结构节拍：${markdownText(block.theory) || "未标记"}`,
        `- 出场角色：${markdownText(block.characterDisplay || characterNames(project, block.characters))}`,
        `- 情绪落点：${markdownText(block.emotionLabel) || `${block.emotion > 0 ? "+" : ""}${block.emotion}`}`,
        ""
      );
      if (block.notes) {
        lines.push("**创作批注**", "", markdownText(block.notes), "");
      }
    });
  });

  return `${lines.join("\n").trim()}\n`;
}
