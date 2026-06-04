import { Module } from "@nestjs/common";
import { GuestsModule } from "../guests/guests.module";
import { ProjectsModule } from "../projects/projects.module";
import { BatchesRepository } from "./batches.repository";
import { BatchesService } from "./batches.service";

@Module({
  imports: [ProjectsModule, GuestsModule], // QueueModule + StorageModule are global
  providers: [BatchesService, BatchesRepository],
  exports: [BatchesService],
})
export class BatchesModule {}
