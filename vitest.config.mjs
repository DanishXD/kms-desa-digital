import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Batasi test runner ke test aplikasi. Tanpa ini Vitest juga memindai file
// .test.mjs di folder skill (.agents/.claude) yang bukan test suite dan
// membuat `npm test` gagal walaupun seluruh test aplikasi lulus.
export default defineConfig({
  resolve: {
    // Samakan alias `@/` dengan tsconfig agar modul server bisa diuji langsung.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".agents/**", ".claude/**"],
    // Test repository selalu memakai backend memori agar deterministik.
    env: { DATABASE_URL: "" },
  },
});
