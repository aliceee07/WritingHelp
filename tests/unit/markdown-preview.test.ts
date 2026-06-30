import { describe, expect, it } from "vitest";
import { renderMarkdownPreview } from "../../src/application/document/markdown-preview";

describe("renderMarkdownPreview R4", () => {
  it("R4 renders headings", () => {
    const html = renderMarkdownPreview("# 角色\n\n## 张三");
    expect(html).toContain("<h1>角色</h1>");
    expect(html).toContain("<h2>张三</h2>");
  });

  it("R4 renders unordered lists", () => {
    const html = renderMarkdownPreview("- 第一项\n- 第二项");
    expect(html).toBe("<ul><li>第一项</li><li>第二项</li></ul>");
  });

  it("R4 renders bold text", () => {
    const html = renderMarkdownPreview("这是 **加粗** 文本");
    expect(html).toBe("<p>这是 <strong>加粗</strong> 文本</p>");
  });

  it("R4 renders blockquotes", () => {
    const html = renderMarkdownPreview("> 引用一行\n> 引用二行");
    expect(html).toBe("<blockquote>引用一行\n引用二行</blockquote>");
  });

  it("R4 escapes HTML to prevent injection", () => {
    const html = renderMarkdownPreview('<script>alert("x")</script>');
    expect(html).toBe("<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>");
    expect(html).not.toContain("<script>");
  });
});
