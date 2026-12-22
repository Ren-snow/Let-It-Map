ALTER TABLE "trip" ADD COLUMN "published_at" timestamp;--> statement-breakpoint
ALTER TABLE "trip" ADD COLUMN "forked_from_id" uuid;--> statement-breakpoint
ALTER TABLE "trip" ADD CONSTRAINT "trip_forked_from_id_trip_id_fk" FOREIGN KEY ("forked_from_id") REFERENCES "public"."trip"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_stop" DROP COLUMN "stay_minutes";