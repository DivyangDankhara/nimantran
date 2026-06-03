import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type {
  batches,
  cards,
  generatedFiles,
  guests,
  projects,
  renderJobs,
  templates,
  users,
} from "./schema";

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type Project = InferSelectModel<typeof projects>;
export type NewProject = InferInsertModel<typeof projects>;
export type Template = InferSelectModel<typeof templates>;
export type NewTemplate = InferInsertModel<typeof templates>;
export type Card = InferSelectModel<typeof cards>;
export type NewCard = InferInsertModel<typeof cards>;
export type Guest = InferSelectModel<typeof guests>;
export type NewGuest = InferInsertModel<typeof guests>;
export type Batch = InferSelectModel<typeof batches>;
export type NewBatch = InferInsertModel<typeof batches>;
export type RenderJob = InferSelectModel<typeof renderJobs>;
export type NewRenderJob = InferInsertModel<typeof renderJobs>;
export type GeneratedFile = InferSelectModel<typeof generatedFiles>;
export type NewGeneratedFile = InferInsertModel<typeof generatedFiles>;
