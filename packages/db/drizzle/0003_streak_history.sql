CREATE TABLE "activity_days" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "streak_reminders" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "streaks" ADD COLUMN "nudged_on" date;--> statement-breakpoint
ALTER TABLE "activity_days" ADD CONSTRAINT "activity_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "activity_days_user_id_day_index" ON "activity_days" USING btree ("user_id","day");--> statement-breakpoint
-- Backfill streak history from existing evidence, in each learner's local day.
INSERT INTO "activity_days" ("user_id", "day")
SELECT e.user_id, (e.at AT TIME ZONE COALESCE(tz.name, 'UTC'))::date
FROM (
	SELECT "user_id", "created_at" AS at FROM "xp_events"
	UNION ALL
	SELECT "user_id", "submitted_at" AS at FROM "assessment_attempts"
) e
LEFT JOIN "learner_profiles" lp ON lp."user_id" = e.user_id
LEFT JOIN pg_timezone_names tz ON tz.name = lp."timezone"
ON CONFLICT DO NOTHING;
