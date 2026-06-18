import type {
  GameContentExport,
  GameContentExportMap,
  GameContentExportStoryBlock,
  GameProject,
  NarrativeCanvas,
  StoryBlock,
  WorkspaceSchemaVersion
} from "../domain/types";

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function markdownText(value: string | undefined): string {
  return String(value || "")
    .replaceAll("\\", "\\\\")
    .replaceAll(/([*_`[\]<>])/g, "\\$1")
    .trim();
}

function lineText(value: string | undefined, fallback = "未填写"): string {
  return markdownText(value) || fallback;
}

function storyBlockById(project: GameProject, blockId: string): StoryBlock | undefined {
  return project.storyBlocks.find((block) => block.id === blockId);
}

function listOrFallback(values: string[], fallback = "无"): string {
  return values.length ? values.map((value) => markdownText(value)).join("、") : fallback;
}

function orderedBlockIds(canvas: NarrativeCanvas): string[] {
  if (canvas.type === "linear") {
    return [...canvas.placements]
      .sort((left, right) => left.order - right.order)
      .map((placement) => placement.blockId);
  }
  return [...canvas.nodes]
    .sort((left, right) => left.step - right.step || left.lane - right.lane)
    .map((node) => node.blockId);
}

function exportMaps(project: GameProject): GameContentExportMap[] {
  return project.game.world.maps.map((map) => ({
    id: map.id,
    parentId: map.parentId,
    level: map.level,
    timeSlice: map.timeSlice,
    name: map.name,
    description: map.description,
    points: map.points.map((point) => ({
      id: point.id,
      name: point.name,
      kind: point.kind,
      description: point.description,
      coordinates: { x: point.x, y: point.y },
      linkedMapId: point.linkedMapId,
      relatedCharacterIds: [...point.relatedCharacterIds],
      relatedStoryBlockIds: [...point.relatedStoryBlockIds]
    }))
  }));
}

function exportStoryBlock(block: StoryBlock): GameContentExportStoryBlock {
  return {
    id: block.id,
    title: block.title,
    summary: block.summary,
    characterIds: [...block.characters],
    emotion: Number(block.emotion || 0),
    emotionLabel: block.emotionLabel,
    theory: block.theory,
    notes: block.notes
  };
}

export function generateGameContentExport(
  project: GameProject,
  workspaceSchemaVersion: WorkspaceSchemaVersion,
  exportedAt = new Date().toISOString()
): GameContentExport {
  const storyBlockIds = new Set(project.storyBlocks.map((block) => block.id));
  return {
    format: "actcanvas-game-content",
    version: 1,
    target: "ai-markdown-review",
    exportedAt,
    source: {
      workspaceSchemaVersion,
      gameProjectId: project.id
    },
    project: {
      id: project.id,
      name: project.name,
      logline: project.logline
    },
    world: {
      overview: project.game.world.overview,
      history: cloneJson(project.game.world.history),
      maps: exportMaps(project)
    },
    characters: project.characters.map((character) => ({
      id: character.id,
      name: character.name,
      short: character.short,
      role: character.role,
      goal: character.goal,
      conflict: character.conflict,
      arc: character.arc
    })),
    storyBlocks: project.storyBlocks.map(exportStoryBlock),
    storyboards: project.canvases.map((canvas) => ({
      id: canvas.id,
      name: canvas.name,
      type: canvas.type,
      blockIds: orderedBlockIds(canvas).filter((blockId) => storyBlockIds.has(blockId))
    }))
  };
}

export function generateGameContentMarkdown(exportData: GameContentExport): string {
  const mapById = new Map(exportData.world.maps.map((map) => [map.id, map]));
  const blockById = new Map(exportData.storyBlocks.map((block) => [block.id, block]));
  const characterById = new Map(exportData.characters.map((character) => [character.id, character]));
  const lines = [
    `# ${markdownText(exportData.project.name)}`,
    "",
    exportData.project.logline ? `> ${markdownText(exportData.project.logline)}` : "> 暂无一句话概念。",
    "",
    `- 导出目标：${exportData.target}`,
    `- 导出时间：${markdownText(exportData.exportedAt)}`,
    `- 工作区 Schema：${exportData.source.workspaceSchemaVersion}`,
    "",
    "## 世界观",
    "",
    lineText(exportData.world.overview, "暂无世界观概述。"),
    "",
    "### 世界历史",
    "",
    lineText(exportData.world.history.summary, "暂无历史概述。"),
    ""
  ];

  if (exportData.world.history.eras.length) {
    exportData.world.history.eras.forEach((era) => {
      lines.push(`#### ${lineText(era.title, "未命名时代")}`, "");
      lines.push(`- 时期：${lineText(era.period)}`);
      lines.push(`- 摘要：${lineText(era.summary)}`);
      if (era.events.length) {
        era.events.forEach((event) => {
          lines.push(`- 事件：${lineText(event.time)}｜${lineText(event.title)}｜${lineText(event.description)}`);
        });
      }
      lines.push("");
    });
  }

  lines.push("## 世界地图", "");
  if (!exportData.world.maps.length) {
    lines.push("_暂无地图。_", "");
  } else {
    exportData.world.maps.forEach((map) => {
      const parentName = map.parentId ? mapById.get(map.parentId)?.name || map.parentId : "无";
      lines.push(`### ${lineText(map.name, "未命名地图")}`, "");
      lines.push(`- 层级：${map.level}`);
      if (map.timeSlice) lines.push(`- 时间切片：${lineText(map.timeSlice)}`);
      lines.push(`- 父地图：${markdownText(parentName)}`);
      lines.push(`- 说明：${lineText(map.description)}`, "");
      if (!map.points.length) {
        lines.push("_暂无地图点。_", "");
        return;
      }
      map.points.forEach((point) => {
        const relatedCharacters = point.relatedCharacterIds.map((id) => characterById.get(id)?.name || id);
        const relatedBlocks = point.relatedStoryBlockIds.map((id) => blockById.get(id)?.title || id);
        lines.push(`#### ${lineText(point.name, "未命名地点")}`, "");
        lines.push(`- 类型：${point.kind}`);
        lines.push(
          `- 坐标：${Math.round(point.coordinates.x * 100)}%, ${Math.round(point.coordinates.y * 100)}%`
        );
        if (point.linkedMapId) {
          lines.push(`- 下钻地图：${lineText(mapById.get(point.linkedMapId)?.name || point.linkedMapId)}`);
        }
        lines.push(`- 关联人物：${listOrFallback(relatedCharacters)}`);
        lines.push(`- 关联剧情：${listOrFallback(relatedBlocks)}`);
        lines.push(lineText(point.description, "暂无说明。"), "");
      });
    });
  }

  lines.push("## 人物", "");
  if (!exportData.characters.length) {
    lines.push("_暂无人物。_", "");
  } else {
    exportData.characters.forEach((character) => {
      lines.push(`### ${lineText(character.name, "未命名人物")}`, "");
      lines.push(`- 定位：${lineText(character.role)}`);
      lines.push(`- 外在目标：${lineText(character.goal)}`);
      lines.push(`- 内在冲突：${lineText(character.conflict)}`);
      lines.push(`- 人物弧光：${lineText(character.arc)}`, "");
    });
  }

  lines.push("## 剧情画板", "");
  if (!exportData.storyboards.length) {
    lines.push("_暂无剧情画板。_", "");
  } else {
    exportData.storyboards.forEach((storyboard) => {
      lines.push(`### ${lineText(storyboard.name, "未命名画板")}`, "");
      lines.push(`- 类型：${storyboard.type === "branch" ? "分支画板" : "线性画板"}`, "");
      if (!storyboard.blockIds.length) {
        lines.push("_暂无剧情条目。_", "");
        return;
      }
      storyboard.blockIds.forEach((blockId, index) => {
        const block = blockById.get(blockId);
        if (!block) return;
        const characterNames = block.characterIds.map((id) => characterNameFromExport(characterById, id));
        lines.push(`#### ${index + 1}. ${lineText(block.title, "未命名剧情")}`, "");
        lines.push(lineText(block.summary, "暂无剧情梗概。"), "");
        lines.push(`- 出场人物：${listOrFallback(characterNames)}`);
        lines.push(
          `- 情绪：${
            block.emotionLabel ? lineText(block.emotionLabel) : `${block.emotion > 0 ? "+" : ""}${block.emotion}`
          }`
        );
        lines.push(`- 结构标签：${lineText(block.theory)}`);
        if (block.notes) lines.push(`- 创作备注：${lineText(block.notes)}`);
        lines.push("");
      });
    });
  }

  return `${lines.join("\n").trim()}\n`;
}

function characterNameFromExport(
  characters: Map<string, { id: string; name: string }>,
  characterId: string
): string {
  return characters.get(characterId)?.name || characterId;
}
