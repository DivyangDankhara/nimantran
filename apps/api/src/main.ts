import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { json } from "express";
import { AppModule } from "./app.module";
import { auth } from "./auth/auth";
import { loadEnv } from "./config/env";
import { BatchesService } from "./modules/batches/batches.service";
import { EphemeralService } from "./modules/batches/ephemeral.service";
import { EditorService } from "./modules/editor/editor.service";
import { GuestsService } from "./modules/guests/guests.service";
import { ProjectsService } from "./modules/projects/projects.service";
import { createAppRouter } from "./trpc/app-router";
import type { Context, SessionUser } from "./trpc/context";

/** Reduce the Better Auth session to the plain identity our procedures gate on. */
async function createContext({ req }: CreateExpressContextOptions): Promise<Context> {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  const u = session?.user ?? null;
  const user: SessionUser | null = u
    ? { id: u.id, email: u.email ?? null, isAnonymous: u.isAnonymous ?? false }
    : null;
  return { userId: user?.id ?? null, isAnonymous: user?.isAnonymous ?? false, user };
}

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  // Body parser is disabled so the Better Auth handler can read the raw request body;
  // we re-enable JSON parsing for everything mounted after it.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.enableCors({ origin: env.WEB_URL, credentials: true });

  const expressApp = app.getHttpAdapter().getInstance();

  // 1) Better Auth — MUST be mounted before any body parser (regex route works on Express 4/5).
  expressApp.all(/^\/api\/auth\//, toNodeHandler(auth));
  // 2) JSON body parsing for the rest (tRPC mutations, controllers).
  expressApp.use(json());
  // 3) tRPC — assembled from Nest-resolved services.
  const appRouter = createAppRouter({
    projects: app.get(ProjectsService),
    editor: app.get(EditorService),
    guests: app.get(GuestsService),
    batches: app.get(BatchesService),
    ephemeral: app.get(EphemeralService),
  });
  expressApp.use("/trpc", createExpressMiddleware({ router: appRouter, createContext }));

  await app.listen(env.API_PORT);
}

void bootstrap();
