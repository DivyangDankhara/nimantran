import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { AppModule } from "./app.module";
import { loadEnv } from "./config/env";
import { ProjectsService } from "./modules/projects/projects.service";
import { createAppRouter } from "./trpc/app-router";
import { createContext } from "./trpc/context";

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({ origin: env.WEB_URL, credentials: true });

  // Assemble the tRPC router from Nest-resolved services and mount it on Express.
  const appRouter = createAppRouter({ projects: app.get(ProjectsService) });
  app.use("/trpc", createExpressMiddleware({ router: appRouter, createContext }));

  await app.listen(env.API_PORT);
}

void bootstrap();
