CREATE TABLE `employees` (
	`id` text PRIMARY KEY NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`hourly_rate` real NOT NULL,
	`deactivated_at` integer
);
