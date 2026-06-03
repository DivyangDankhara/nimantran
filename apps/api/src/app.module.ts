import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module";
import { HealthController } from "./health/health.controller";
import { ProjectsModule } from "./modules/projects/projects.module";

/**
 * Root module. Feature modules register here as they land; the tRPC root router is
 * assembled from their services in main.ts (docs/engineering/04).
 */
@Module({
  imports: [DatabaseModule, ProjectsModule],
  controllers: [HealthController],
})
export class AppModule {}
