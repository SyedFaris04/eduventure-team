CREATE TABLE `class_members` (
	`class_id` text NOT NULL,
	`student_id` text NOT NULL,
	`joined_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`week` text,
	`days` integer DEFAULT 0 NOT NULL,
	`questions` integer DEFAULT 0 NOT NULL,
	`correct` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`class_id`, `student_id`),
	FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `class_members_student` ON `class_members` (`student_id`);--> statement-breakpoint
CREATE TABLE `class_quests` (
	`id` text PRIMARY KEY NOT NULL,
	`class_id` text NOT NULL,
	`subject` text NOT NULL,
	`topic` text NOT NULL,
	`tp` integer,
	`target` integer NOT NULL,
	`due_on` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `class_quests_class` ON `class_quests` (`class_id`,`due_on`);--> statement-breakpoint
CREATE TABLE `classes` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`name` text NOT NULL,
	`school` text,
	`code` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`archived_at` integer,
	FOREIGN KEY (`teacher_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classes_code_unique` ON `classes` (`code`);--> statement-breakpoint
CREATE INDEX `classes_teacher` ON `classes` (`teacher_id`);--> statement-breakpoint
CREATE TABLE `quest_progress` (
	`quest_id` text NOT NULL,
	`class_id` text NOT NULL,
	`student_id` text NOT NULL,
	`progress` integer NOT NULL,
	PRIMARY KEY(`quest_id`, `student_id`),
	FOREIGN KEY (`quest_id`) REFERENCES `class_quests`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`class_id`,`student_id`) REFERENCES `class_members`(`class_id`,`student_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `quest_progress_member` ON `quest_progress` (`class_id`,`student_id`);