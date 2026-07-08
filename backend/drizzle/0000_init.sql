CREATE TYPE "public"."oauth_provider" AS ENUM('yandex', 'vk');
--> statement-breakpoint
CREATE TYPE "public"."warehouse_type" AS ENUM('shelves', 'boxes');
--> statement-breakpoint
CREATE TYPE "public"."container_type" AS ENUM('shelf', 'box');
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"provider" "oauth_provider" NOT NULL,
	"provider_user_id" text NOT NULL,
	"name" text NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"expires_at" bigint NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_pending" (
	"state" text PRIMARY KEY NOT NULL,
	"provider" "oauth_provider" NOT NULL,
	"code_verifier" text NOT NULL,
	"return_to" text NOT NULL,
	"device_id" text,
	"expires_at" bigint NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "warehouses" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"type" "warehouse_type" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "zones" (
	"id" text PRIMARY KEY NOT NULL,
	"warehouse_id" text NOT NULL,
	"name" text NOT NULL,
	"order" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shelves" (
	"id" text PRIMARY KEY NOT NULL,
	"zone_id" text NOT NULL,
	"name" text NOT NULL,
	"qr_code" text,
	"unassigned_label" text,
	"order" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "boxes" (
	"id" text PRIMARY KEY NOT NULL,
	"zone_id" text NOT NULL,
	"name" text NOT NULL,
	"qr_code" text,
	"label" text,
	"order" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cells" (
	"id" text PRIMARY KEY NOT NULL,
	"shelf_id" text NOT NULL,
	"name" text NOT NULL,
	"order" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" text PRIMARY KEY NOT NULL,
	"parent_id" text NOT NULL,
	"parent_type" "container_type" NOT NULL,
	"cell_id" text,
	"name" text NOT NULL,
	"article" text,
	"quantity" integer NOT NULL,
	"unit" text,
	"photo" text,
	"notes" text,
	"tags" jsonb,
	"low_stock_threshold" integer,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"s3_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "export_photo_tokens" (
	"token" text PRIMARY KEY NOT NULL,
	"photo_id" text,
	"session_id" text NOT NULL,
	"expires_at" bigint NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "zones" ADD CONSTRAINT "zones_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shelves" ADD CONSTRAINT "shelves_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "boxes" ADD CONSTRAINT "boxes_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "cells" ADD CONSTRAINT "cells_shelf_id_shelves_id_fk" FOREIGN KEY ("shelf_id") REFERENCES "public"."shelves"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_cell_id_cells_id_fk" FOREIGN KEY ("cell_id") REFERENCES "public"."cells"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "export_photo_tokens" ADD CONSTRAINT "export_photo_tokens_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "export_photo_tokens" ADD CONSTRAINT "export_photo_tokens_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "users_provider_uid_idx" ON "users" USING btree ("provider","provider_user_id");
--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "warehouses_user_id_idx" ON "warehouses" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "zones_warehouse_id_idx" ON "zones" USING btree ("warehouse_id");
--> statement-breakpoint
CREATE INDEX "shelves_zone_id_idx" ON "shelves" USING btree ("zone_id");
--> statement-breakpoint
CREATE INDEX "boxes_zone_id_idx" ON "boxes" USING btree ("zone_id");
--> statement-breakpoint
CREATE INDEX "cells_shelf_id_idx" ON "cells" USING btree ("shelf_id");
--> statement-breakpoint
CREATE INDEX "items_parent_id_idx" ON "items" USING btree ("parent_id");
--> statement-breakpoint
CREATE INDEX "items_cell_id_idx" ON "items" USING btree ("cell_id");
--> statement-breakpoint
CREATE INDEX "export_photo_tokens_session_id_idx" ON "export_photo_tokens" USING btree ("session_id");
