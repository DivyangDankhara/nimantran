import { pgEnum } from "drizzle-orm/pg-core";

/** Per-guest content language (mirrors @nimantran/manifest languageSchema). */
export const languageEnum = pgEnum("language", ["gu", "hi", "en"]);

export const batchStatusEnum = pgEnum("batch_status", [
  "pending",
  "running",
  "completed",
  "failed",
]);

export const renderStatusEnum = pgEnum("render_status", ["pending", "rendered", "failed"]);

export const generatedFileKindEnum = pgEnum("generated_file_kind", ["pdf", "zip"]);
