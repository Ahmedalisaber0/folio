import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { importFile } from "@/lib/import";
import { MAX_IMPORT_BYTES } from "@/lib/limits";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("importFile", () => {
  it("keeps paragraphs and line breaks from .txt, and escapes markup", async () => {
    const result = await importFile("My notes.v2.txt", bytes("One\r\ntwo\r\n\r\n<b>three</b>"));
    expect(result).toEqual({
      title: "My notes.v2",
      content: "<p>One<br />two</p><p>&lt;b&gt;three&lt;/b&gt;</p>",
    });
  });

  it("converts Markdown structure and drops embedded scripts", async () => {
    const { content } = await importFile("a.MD", bytes("# Title\n\n- **bold**\n\n<script>alert(1)</script>"));
    expect(content).toContain("<h1>Title</h1>");
    expect(content).toContain("<strong>bold</strong>");
    expect(content).not.toContain("script");
  });

  it("keeps headings, inline formatting and lists from a real .docx", async () => {
    const { content } = await importFile(
      "sample.docx",
      readFileSync(path.join(__dirname, "fixtures/sample.docx")),
    );
    for (const html of [
      "<h1>Launch plan</h1>", "<strong>bold</strong>", "<em>italic</em>", "<u>underlined</u>",
      "<ul><li>First point</li><li>Second point</li></ul>", "<ol><li>Step one</li></ol>",
    ]) {
      expect(content).toContain(html);
    }
  });

  it.each([
    ["unsupported type", "a.pdf", bytes("x"), 415],
    ["empty file", "a.txt", bytes(""), 422],
    ["damaged .docx", "a.docx", bytes("not a zip"), 422],
    ["non-UTF-8 text", "a.txt", new Uint8Array([0xff, 0xfe, 0x41]), 422],
    ["oversized file", "a.txt", new Uint8Array(MAX_IMPORT_BYTES + 1), 413],
  ])("rejects: %s", async (_name, fileName, data, status) => {
    await expect(importFile(fileName, data)).rejects.toMatchObject({ status });
  });
});
