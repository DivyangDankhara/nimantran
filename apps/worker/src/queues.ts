/** Queue names — one per job type (docs/engineering/06). */
export const QUEUES = {
  renderGuest: "render-guest",
  packageZip: "package-zip",
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];
