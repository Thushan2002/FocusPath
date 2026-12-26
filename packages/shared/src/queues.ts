export const QUEUES = {
  roadmap: "roadmap-generation",
  reminders: "revision-reminders",
  streakNudges: "streak-nudges",
} as const;

export interface RoadmapJob {
  roadmapId: string;
}
