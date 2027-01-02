CREATE TABLE `feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`player_id` text NOT NULL,
	`category` text NOT NULL,
	`rating` integer,
	`preset` text,
	`sealed` text,
	`screen` text NOT NULL,
	`device` text NOT NULL,
	`app_version` text NOT NULL,
	`age_band` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `feedback_player` ON `feedback` (`player_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `feedback_status` ON `feedback` (`status`);