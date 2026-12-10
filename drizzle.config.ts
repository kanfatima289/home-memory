import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";

// Next.js loads .env.local, but Drizzle Kit runs outside Next.js. Load the same
// file here with Node's built-in loader so DATABASE_URL does not need a library.
try {
  loadEnvFile(".env.local");
} catch {
  // .env.local is optional here; the shell may already provide the variables.
}

// Migrations prefer Neon's direct (unpooled) connection string when available.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "Set DATABASE_URL (and optionally DATABASE_URL_UNPOOLED) in .env.local before running Drizzle Kit.",
  );
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
});
