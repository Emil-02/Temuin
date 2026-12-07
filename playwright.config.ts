import { defineConfig, devices } from "@playwright/test";

const appUrl = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  use: { baseURL: appUrl, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: appUrl,
    timeout: 30_000,
    env: { GEMINI_API_KEY: "", OLLAMA_BASE_URL: "" },
  },
});
