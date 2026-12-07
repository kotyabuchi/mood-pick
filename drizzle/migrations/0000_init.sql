CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_user_id_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`action_type` text NOT NULL,
	`rating` integer,
	`review` text,
	`message` text,
	`recipient_id` text,
	`title` text NOT NULL,
	`poster_url` text NOT NULL,
	`content_type` text NOT NULL,
	`genre` text DEFAULT '' NOT NULL,
	`runtime` integer DEFAULT 0 NOT NULL,
	`year` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "activity_log_action_type_check" CHECK("activity_log"."action_type" in ('watched', 'watching', 'want', 'recommend')),
	CONSTRAINT "activity_log_rating_check" CHECK("activity_log"."rating" is null or ("activity_log"."rating" >= 1 and "activity_log"."rating" <= 5))
);
--> statement-breakpoint
CREATE INDEX `activity_log_feed_idx` ON `activity_log` ("created_at" desc,"id" desc);--> statement-breakpoint
CREATE INDEX `activity_log_user_id_idx` ON `activity_log` (`user_id`);--> statement-breakpoint
CREATE TABLE `follows` (
	`follower_id` text NOT NULL,
	`following_id` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`follower_id`, `following_id`),
	FOREIGN KEY (`follower_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`following_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "no_self_follow" CHECK("follows"."follower_id" != "follows"."following_id")
);
--> statement-breakpoint
CREATE INDEX `follows_following_id_idx` ON `follows` (`following_id`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`target_id` text NOT NULL,
	`service_name` text,
	`is_read` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "notifications_type_check" CHECK("notifications"."type" in ('follow', 'expiring', 'recommendation'))
);
--> statement-breakpoint
CREATE INDEX `notifications_user_created_idx` ON `notifications` (`user_id`,"created_at" desc,"id" desc);--> statement-breakpoint
CREATE INDEX `notifications_user_unread_idx` ON `notifications` (`user_id`) WHERE "notifications"."is_read" = 0;--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`handle` text,
	`avatar_url` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_handle_unique` ON `profiles` (`handle`);--> statement-breakpoint
CREATE TABLE `recommendations` (
	`id` text PRIMARY KEY NOT NULL,
	`from_user_id` text NOT NULL,
	`to_user_id` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`content_type` text NOT NULL,
	`title` text NOT NULL,
	`poster_url` text NOT NULL,
	`year` integer DEFAULT 0 NOT NULL,
	`genre` text DEFAULT '' NOT NULL,
	`runtime` integer DEFAULT 0 NOT NULL,
	`message` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`from_user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "recommendations_content_type_check" CHECK("recommendations"."content_type" in ('movie', 'tv')),
	CONSTRAINT "no_self_recommend" CHECK("recommendations"."from_user_id" != "recommendations"."to_user_id")
);
--> statement-breakpoint
CREATE INDEX `recommendations_to_user_idx` ON `recommendations` (`to_user_id`,"created_at" desc,"id" desc);--> statement-breakpoint
CREATE INDEX `recommendations_from_user_idx` ON `recommendations` (`from_user_id`,"created_at" desc,"id" desc);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_user_id_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `watchlist_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`title` text NOT NULL,
	`type` text NOT NULL,
	`poster_url` text DEFAULT '' NOT NULL,
	`year` integer DEFAULT 0 NOT NULL,
	`genre` text DEFAULT '' NOT NULL,
	`runtime` integer DEFAULT 0 NOT NULL,
	`synopsis` text DEFAULT '' NOT NULL,
	`mood_tags` text NOT NULL,
	`attention_level` text DEFAULT 'casual' NOT NULL,
	`status` text DEFAULT 'want' NOT NULL,
	`memo` text,
	`rating` integer,
	`review` text,
	`watched_at` text,
	`dropped_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "watchlist_items_type_check" CHECK("watchlist_items"."type" in ('movie', 'tv', 'anime')),
	CONSTRAINT "watchlist_items_attention_level_check" CHECK("watchlist_items"."attention_level" in ('focused', 'casual')),
	CONSTRAINT "watchlist_items_status_check" CHECK("watchlist_items"."status" in ('want', 'watching', 'watched', 'dropped')),
	CONSTRAINT "watchlist_items_rating_check" CHECK("watchlist_items"."rating" is null or ("watchlist_items"."rating" >= 1 and "watchlist_items"."rating" <= 5))
);
--> statement-breakpoint
CREATE INDEX `watchlist_items_user_status_idx` ON `watchlist_items` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `watchlist_items_tmdb_id_idx` ON `watchlist_items` (`tmdb_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `watchlist_items_user_tmdb_unique` ON `watchlist_items` (`user_id`,`tmdb_id`);