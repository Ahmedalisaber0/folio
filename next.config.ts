import type { NextConfig } from "next";

const config: NextConfig = {
  // These ship WASM or read files at runtime, so they must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "pg", "mammoth"],
};

export default config;
