import { defineConfig } from "drizzle-kit";
import { loadLocalEnv } from "./lib/env";
loadLocalEnv();
export default defineConfig({
  schema: "./lib/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgresql://localhost:5432/grabandgo_dummy" },
});
