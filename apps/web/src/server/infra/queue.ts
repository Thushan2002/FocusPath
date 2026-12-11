import "server-only";
import { Queue } from "bullmq";
import { QUEUES, type RoadmapJob } from "@focuspath/shared";
import { queueLogger } from "@/server/logging";
import { redis } from "./redis";

const g = globalThis as unknown as { __fpRoadmapQueue?: Queue<RoadmapJob> };

function roadmapQueue() {
  if (!g.__fpRoadmapQueue) {
    g.__fpRoadmapQueue = new Queue<RoadmapJob>(QUEUES.roadmap, { connection: redis() });
    g.__fpRoadmapQueue.on("error", (err) =>
      queueLogger.error({ err, queue: QUEUES.roadmap }, "queue error"),
    );
  }
  return g.__fpRoadmapQueue;
}

export async function enqueueRoadmapGeneration(roadmapId: string) {
  const job = await roadmapQueue().add(
    "generate",
    { roadmapId },
    {
      jobId: roadmapId,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  );
  queueLogger.info(
    { queue: QUEUES.roadmap, jobId: job.id, roadmapId },
    "roadmap generation enqueued",
  );
}
