import {
  actLabel,
  canvasManuscriptEntries,
  formatJoinedNames,
  resolveCharacterNames
} from "./document/narrative-helpers";
import { markdownText, trimExportMarkdown } from "./document/export-text";
import type { NarrativeCanvas, Project } from "../domain/types";

export function generateStoryManuscript(project: Project, canvas: NarrativeCanvas): string {
  const entries = canvasManuscriptEntries(project, canvas);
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
        `- 出场角色：${markdownText(block.characterDisplay || formatJoinedNames(resolveCharacterNames(project, block.characters)))}`,
        `- 情绪落点：${markdownText(block.emotionLabel) || `${block.emotion > 0 ? "+" : ""}${block.emotion}`}`,
        ""
      );
      if (block.notes) {
        lines.push("**创作批注**", "", markdownText(block.notes), "");
      }
    });
  });

  return trimExportMarkdown(lines);
}
