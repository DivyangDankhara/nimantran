import { QUEUE } from "@nimantran/contracts";
import { Queue } from "bullmq";
import { redisConnection } from "./clients";

/** Producer for the ZIP packaging queue (enqueued by render-guest once a batch finishes). */
export const zipQueue = new Queue(QUEUE.packageZip, { connection: redisConnection() });
