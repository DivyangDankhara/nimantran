import { Module } from "@nestjs/common";
import { ProjectsModule } from "../projects/projects.module";
import { GuestsRepository } from "./guests.repository";
import { GuestsService } from "./guests.service";

@Module({
  imports: [ProjectsModule], // for ProjectsService (ownership checks)
  providers: [GuestsService, GuestsRepository],
  exports: [GuestsService],
})
export class GuestsModule {}
