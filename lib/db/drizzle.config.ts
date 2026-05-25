import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/**/*.ts",
  out: "./drizzle",

  dbCredentials: {
    url: "postgresql://neondb_owner:npg_VDR1ATmGXf9d@ep-crimson-truth-aok0woa7.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
  },
});