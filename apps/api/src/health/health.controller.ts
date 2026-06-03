import { Controller, Get } from "@nestjs/common";

/** Non-tRPC controller (allowed for health checks — see docs/engineering/04). */
@Controller("health")
export class HealthController {
  @Get()
  check(): { status: "ok" } {
    return { status: "ok" };
  }
}
