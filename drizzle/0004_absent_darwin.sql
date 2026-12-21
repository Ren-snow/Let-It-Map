CREATE TABLE "location_visit" (
	"user_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"visited_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "location_visit_user_id_location_id_pk" PRIMARY KEY("user_id","location_id")
);
--> statement-breakpoint
ALTER TABLE "location_visit" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "location_visit" ADD CONSTRAINT "location_visit_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_visit" ADD CONSTRAINT "location_visit_location_id_location_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."location"("id") ON DELETE cascade ON UPDATE no action;