import { Module } from "@nestjs/common";
import { ProjectsModule } from "../projects/projects.module";
import { EditorRepository } from "./editor.repository";
import { EditorService } from "./editor.service";

@Module({
  imports: [ProjectsModule], // for ProjectsService (ownership checks); StorageService is global
  providers: [EditorService, EditorRepository],
  exports: [EditorService],
})
export class EditorModule {}
