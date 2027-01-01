import mammoth from "mammoth";
import { marked } from "marked";
import { AppError } from "./errors";
import { MAX_IMPORT_BYTES } from "./limits";
import { sanitizeContent } from "./sanitize";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new AppError(422, "This file isn't UTF-8 text. Re-save it as UTF-8 and try again.");
  }
}

/** Blank lines separate paragraphs; single line breaks are kept. */
function textToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .filter((block) => block.trim())
    .map((block) => `<p>${escapeHtml(block.replace(/^\n+|\n+$/g, "")).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

async function docxToHtml(bytes: Uint8Array): Promise<string> {
  try {
    const result = await mammoth.convertToHtml(
      { buffer: Buffer.from(bytes) },
      { styleMap: ["u => u"] }, // mammoth drops underline unless asked
    );
    return result.value;
  } catch {
    throw new AppError(422, "This .docx file couldn't be read. It may be damaged or password-protected.");
  }
}

export async function importFile(
  fileName: string,
  bytes: Uint8Array,
): Promise<{ title: string; content: string }> {
  if (bytes.byteLength === 0) throw new AppError(422, "This file is empty.");
  if (bytes.byteLength > MAX_IMPORT_BYTES) throw new AppError(413, "Files can be up to 2 MB.");

  const extension = fileName.split(".").pop()?.toLowerCase();
  let html: string;
  if (extension === "txt") html = textToHtml(decodeText(bytes));
  else if (extension === "md") html = await marked.parse(decodeText(bytes));
  else if (extension === "docx") html = await docxToHtml(bytes);
  else throw new AppError(415, "Only .txt, .md and .docx files are supported.");

  return { title: fileName.replace(/\.[^.]+$/, ""), content: sanitizeContent(html) };
}
