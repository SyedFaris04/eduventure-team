CREATE TABLE `chat_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`chat_id` integer NOT NULL,
	`sender_id` text NOT NULL,
	`phrase` text,
	`sealed` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`read_at` integer,
	`reported` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`chat_id`) REFERENCES `chats`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `chat_messages_chat` ON `chat_messages` (`chat_id`,`id`);--> statement-breakpoint
CREATE INDEX `chat_messages_sender` ON `chat_messages` (`sender_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `chat_messages_reported` ON `chat_messages` (`reported`);--> statement-breakpoint
CREATE INDEX `chat_messages_time` ON `chat_messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `chats` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_a` text NOT NULL,
	`member_b` text NOT NULL,
	`key_id` text NOT NULL,
	`wrapped_key` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chats_pair` ON `chats` (`member_a`,`member_b`,`key_id`);--> statement-breakpoint
CREATE INDEX `chats_member_b` ON `chats` (`member_b`);--> statement-breakpoint
ALTER TABLE `players` ADD `public_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `players_public_id_unique` ON `players` (`public_id`);