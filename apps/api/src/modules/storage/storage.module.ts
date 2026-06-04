import { Global, Module } from "@nestjs/common";
import { StorageService } from "./storage.service";

/** Storage is app-wide infrastructure; expose it globally so features can inject it. */
@Global()
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
