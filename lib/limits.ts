// Shared by client and server. Kept under Vercel's 4.5 MB request body limit.
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_CONTENT_CHARS = 1_000_000;
export const MAX_TITLE_CHARS = 200;
export const IMPORT_ACCEPT = ".txt,.md,.docx";
