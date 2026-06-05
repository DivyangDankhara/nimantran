import { Module } from "@nestjs/common";
import { GuestsModule } from "../guests/guests.module";
import { ProjectsModule } from "../projects/projects.module";
import { BatchesRepository } from "./batches.repository";
import { BatchesService } from "./batches.service";
import { EphemeralService } from "./ephemeral.service";

@Module({
  imports: [ProjectsModule, GuestsModule], // QueueModule + StorageModule are global
  providers: [BatchesService, BatchesRepository, EphemeralService],
  exports: [BatchesService, EphemeralService],
})
export class BatchesModule {}
