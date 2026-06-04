import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module";
import { HealthController } from "./health/health.controller";
import { EditorModule } from "./modules/editor/editor.module";
import { GuestsModule } from "./modules/guests/guests.module";
import { ProjectsModule } from "./modules/projects/projects.module";
import { StorageModule } from "./modules/storage/storage.module";

/**
 * Root module. Feature modules register here as they land; the tRPC root router is
 * assembled from their services in main.ts (docs/engineering/04).
 */
@Module({
  imports: [DatabaseModule, StorageModule, ProjectsModule, EditorModule, GuestsModule],
  controllers: [HealthController],
})
export class AppModule {}
