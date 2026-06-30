import { describe, expect, test } from "vitest";
import {
  parseTemplateDocument,
  serializeTemplateContent,
  serializeTemplatesDocument,
  templateTarget
} from "../../src/application/document/targets/template";
import type { WorkspaceDocument, WorkspaceTemplate } from "../../src/domain/types";

function templateFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: null,
    projects: [],
    activeGameProjectId: null,
    gameProjects: [],
    templates: [
      {
        id: "template-western-history",
        name: "欧美历史参考",
        summary: "以欧洲与美洲真实历史切片，建立世界观、时代与地图资料的起点。",
        content:
          "将真实历史中的迁徙、联盟、城市化、帝国公民权、宗教共同体、海上扩张、殖民制度、疫病生态、强制劳役、边疆混合社会与身份分层，抽象为世界观机制。\n\n适用于：世界观底座、历史时代条目、时间切片地图与评审资料。",
        preset: "western-history",
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      },
      {
        id: "template-custom-1",
        name: "自定义模板",
        summary: "用户自建模板摘要。",
        content: "第一段正文。\n第二段正文。",
        createdAt: "2026-06-11T00:00:00.000Z",
        updatedAt: "2026-06-11T00:00:00.000Z"
      }
    ],
    activeTemplateId: "template-western-history"
  };
}

function templateById(templates: WorkspaceTemplate[], id: string): WorkspaceTemplate | undefined {
  return templates.find((template) => template.id === id);
}

describe("template document target", () => {
  test("R2 serialize then parse keeps single template content verbatim", () => {
    const document = templateFixture();
    const source = document.templates![0];
    const markdown = serializeTemplateContent(source);
    const { doc, issues } = parseTemplateDocument(markdown, { templateId: source.id });

    expect(issues).toEqual([]);
    expect(doc.templates).toHaveLength(1);
    expect(doc.templates[0].content).toBe(source.content);

    const applied = templateTarget.apply(structuredClone(document), { templateId: source.id }, doc);
    expect(templateById(applied.templates!, source.id)?.content).toBe(source.content);
    expect(templateById(applied.templates!, source.id)?.summary).toBe(source.summary);
    expect(templateById(applied.templates!, source.id)?.preset).toBe(source.preset);
  });

  test("R2 single template content starting with markdown headings round-trips verbatim", () => {
    const document = templateFixture();
    const source = document.templates![1];
    const contentWithHeadings = `# 章节标题

## 小节一

正文段落。

## 小节二

更多内容。`;
    source.content = contentWithHeadings;
    const markdown = serializeTemplateContent(source);
    const { doc, issues } = parseTemplateDocument(markdown, { templateId: source.id });

    expect(issues).toEqual([]);
    expect(doc.templates).toHaveLength(1);
    expect(doc.templates[0].content).toBe(contentWithHeadings);

    const applied = templateTarget.apply(structuredClone(document), { templateId: source.id }, doc);
    expect(templateById(applied.templates!, source.id)?.content).toBe(contentWithHeadings);

    const reSerialized = serializeTemplateContent(templateById(applied.templates!, source.id)!);
    expect(reSerialized).toBe(markdown);
  });

  test("R2 serialize then parse keeps multi-template content verbatim", () => {
    const document = templateFixture();
    const templates = document.templates!;
    const markdown = serializeTemplatesDocument(templates);
    const { doc, issues } = parseTemplateDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.templates).toHaveLength(templates.length);
    doc.templates.forEach((entry, index) => {
      const source = templates[index];
      expect(entry.id).toBe(source.id);
      expect(entry.name).toBe(source.name);
      expect(entry.content).toBe(source.content);
    });

    expect(markdown).not.toContain("summary");
    expect(markdown).not.toContain("preset");
  });

  test("R5 apply reconciles deletions and additions from multi-template markdown", () => {
    const document = templateFixture();
    const context = {};

    const markdown = `# 模板

## 新增模板

这是新建模板的正文。

## 自定义模板 <!--template:template-custom-1-->

第一段正文。
第二段正文。
`;

    const { doc, issues } = parseTemplateDocument(markdown);
    expect(issues).toEqual([]);

    templateTarget.apply(document, context, doc);

    const templates = document.templates!;
    expect(templates).toHaveLength(2);
    expect(templateById(templates, "template-western-history")).toBeUndefined();
    expect(templateById(templates, "template-custom-1")?.name).toBe("自定义模板");
    expect(templateById(templates, "template-custom-1")?.content).toBe("第一段正文。\n第二段正文。");

    const created = templates.find((template) => template.name === "新增模板");
    expect(created).toBeDefined();
    expect(created?.content).toBe("这是新建模板的正文。");
    expect(created?.summary).toBe("");
  });

  test("R10 parse returns line-numbered issues for invalid multi-template documents without throwing", () => {
    const invalid = `# 错误标题

## 无标记模板

正文

## 有标记模板 <!--template:template-x-->

直接写正文
`;

    expect(() => parseTemplateDocument(invalid)).not.toThrow();

    const { doc, issues } = parseTemplateDocument(invalid);

    expect(doc.templates.length).toBeGreaterThan(0);
    expect(issues.length).toBeGreaterThan(0);
    issues.forEach((issue) => {
      expect(typeof issue.line).toBe("number");
      expect(issue.line).toBeGreaterThan(0);
      expect(typeof issue.message).toBe("string");
      expect(issue.message.length).toBeGreaterThan(0);
    });

    expect(issues.some((issue) => issue.line === 1 && issue.message.includes("模板"))).toBe(true);
  });
});
