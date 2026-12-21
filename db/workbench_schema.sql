-- BizAssist AI – Complete MySQL 8.0 Schema for MySQL Workbench
-- Matches Drizzle ORM schema (`backend/src/db/schema.ts` & `backend/src/db/migrations/0000_moaning_prodigy.sql`).

CREATE DATABASE IF NOT EXISTS bizassist_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS bizassist_ai_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bizassist_ai;

CREATE TABLE IF NOT EXISTS `users` (
	`id` char(36) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(191) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_uq` UNIQUE(`email`)
);

CREATE TABLE IF NOT EXISTS `businesses` (
	`id` char(36) NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`category` varchar(100) NOT NULL,
	`description` text,
	`address` text,
	`phone` varchar(40),
	`email` varchar(191),
	`opening_hours` text,
	`delivery_policy` text,
	`return_policy` text,
	`payment_methods` json NOT NULL,
	`supported_languages` json NOT NULL,
	`preferred_reply_tone` varchar(64) NOT NULL DEFAULT 'polite, concise, helpful',
	`whatsapp_number` varchar(40),
	`overdue_hours` int NOT NULL DEFAULT 4,
	`is_sample_data` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `businesses_id` PRIMARY KEY(`id`),
	CONSTRAINT `businesses_slug_uq` UNIQUE(`slug`)
);

CREATE TABLE IF NOT EXISTS `business_members` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`user_id` char(36) NOT NULL,
	`role` enum('owner','staff') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `business_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `business_members_biz_user_uq` UNIQUE(`business_id`,`user_id`),
	CONSTRAINT `business_members_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `business_members_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `products` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`name` varchar(180) NOT NULL,
	`category` varchar(100) NOT NULL,
	`description` text,
	`purchase_price` decimal(10,2),
	`selling_price` decimal(10,2) NOT NULL,
	`mrp` decimal(10,2),
	`stock_quantity` int NOT NULL DEFAULT 0,
	`is_available` boolean NOT NULL DEFAULT true,
	`image_url` varchar(500),
	`is_sample_data` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `enquiries` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`customer_name` varchar(120),
	`customer_contact` varchar(120),
	`message` text NOT NULL,
	`source` enum('manual','public_form','whatsapp_paste') NOT NULL DEFAULT 'manual',
	`category` enum('product_enquiry','price_enquiry','availability_enquiry','delivery_enquiry','order_issue','return_request','complaint','general_enquiry','unclassified') NOT NULL DEFAULT 'unclassified',
	`priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`language` enum('english','tamil','tanglish','other') NOT NULL DEFAULT 'english',
	`status` enum('new','pending','in_progress','resolved','rejected') NOT NULL DEFAULT 'new',
	`ai_summary` text,
	`assigned_to` char(36),
	`notes` text,
	`needs_human_review` boolean NOT NULL DEFAULT false,
	`possible_duplicate_of` char(36),
	`first_approved_at` timestamp,
	`is_sample_data` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `enquiries_id` PRIMARY KEY(`id`),
	CONSTRAINT `enquiries_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `enquiries_assigned_to_users_id_fk` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `enquiry_classifications` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`enquiry_id` char(36) NOT NULL,
	`category` varchar(64) NOT NULL,
	`intent` varchar(180) NOT NULL,
	`priority` enum('low','medium','high') NOT NULL,
	`language` enum('english','tamil','tanglish','other') NOT NULL,
	`product_name` varchar(180),
	`matched_product_id` char(36),
	`summary` text NOT NULL,
	`confidence` double NOT NULL,
	`needs_human_review` boolean NOT NULL DEFAULT false,
	`reason` varchar(300) NOT NULL,
	`status` enum('classified','unclassified','failed') NOT NULL,
	`model_used` varchar(80) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `enquiry_classifications_id` PRIMARY KEY(`id`),
	CONSTRAINT `enquiry_classifications_enquiry_uq` UNIQUE(`enquiry_id`),
	CONSTRAINT `enquiry_classifications_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `enquiry_classifications_enquiry_id_enquiries_id_fk` FOREIGN KEY (`enquiry_id`) REFERENCES `enquiries`(`id`) ON DELETE CASCADE,
	CONSTRAINT `enquiry_classifications_matched_product_id_products_id_fk` FOREIGN KEY (`matched_product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `generated_replies` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`enquiry_id` char(36) NOT NULL,
	`draft_text` text NOT NULL,
	`edited_text` text,
	`language` varchar(32) NOT NULL DEFAULT 'english',
	`tone` varchar(100),
	`status` enum('draft','approved','rejected') NOT NULL DEFAULT 'draft',
	`was_edited` boolean NOT NULL DEFAULT false,
	`missing_facts` json NOT NULL,
	`sources` json NOT NULL,
	`needs_human_followup` boolean NOT NULL DEFAULT false,
	`approved_by` char(36),
	`approved_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `generated_replies_id` PRIMARY KEY(`id`),
	CONSTRAINT `generated_replies_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `generated_replies_enquiry_id_enquiries_id_fk` FOREIGN KEY (`enquiry_id`) REFERENCES `enquiries`(`id`) ON DELETE CASCADE,
	CONSTRAINT `generated_replies_approved_by_users_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `business_documents` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`title` varchar(180) NOT NULL,
	`doc_type` enum('text','faq','policy','product_info','file_upload') NOT NULL DEFAULT 'text',
	`question` text,
	`content` longtext NOT NULL,
	`source_filename` varchar(255),
	`is_sample_data` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `business_documents_id` PRIMARY KEY(`id`),
	CONSTRAINT `business_documents_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `document_chunks` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`document_id` char(36) NOT NULL,
	`title` varchar(180) NOT NULL,
	`chunk_index` int NOT NULL,
	`chunk_text` text NOT NULL,
	`embedding` json NOT NULL,
	`embedding_dim` int NOT NULL DEFAULT 768,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `document_chunks_id` PRIMARY KEY(`id`),
	CONSTRAINT `document_chunks_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `document_chunks_document_id_business_documents_id_fk` FOREIGN KEY (`document_id`) REFERENCES `business_documents`(`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `feedback` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`customer_name` varchar(120),
	`message` text NOT NULL,
	`source` varchar(64) NOT NULL DEFAULT 'manual',
	`rating` int,
	`is_sample_data` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedback_id` PRIMARY KEY(`id`),
	CONSTRAINT `feedback_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `feedback_analysis` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`feedback_id` char(36) NOT NULL,
	`sentiment` enum('positive','neutral','negative') NOT NULL,
	`themes` json NOT NULL,
	`summary` text NOT NULL,
	`improvement_suggestion` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedback_analysis_id` PRIMARY KEY(`id`),
	CONSTRAINT `feedback_analysis_feedback_uq` UNIQUE(`feedback_id`),
	CONSTRAINT `feedback_analysis_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `feedback_analysis_feedback_id_feedback_id_fk` FOREIGN KEY (`feedback_id`) REFERENCES `feedback`(`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `promotional_drafts` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`product_id` char(36),
	`title` varchar(180) NOT NULL,
	`content_type` enum('whatsapp_promo','product_description','social_caption','festival_offer','customer_announcement') NOT NULL,
	`target_audience` varchar(160) NOT NULL,
	`language` varchar(32) NOT NULL DEFAULT 'english',
	`tone` varchar(64) NOT NULL DEFAULT 'warm and clear',
	`verified_discount` varchar(120),
	`draft_text` text NOT NULL,
	`created_by` char(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `promotional_drafts_id` PRIMARY KEY(`id`),
	CONSTRAINT `promotional_drafts_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `promotional_drafts_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL,
	CONSTRAINT `promotional_drafts_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `ai_usage_logs` (
	`id` char(36) NOT NULL,
	`business_id` char(36),
	`feature` varchar(64) NOT NULL,
	`model` varchar(80) NOT NULL,
	`input_tokens` int,
	`output_tokens` int,
	`latency_ms` int NOT NULL,
	`status` enum('success','error','fallback','rate_limited') NOT NULL,
	`error_code` varchar(80),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_usage_logs_id` PRIMARY KEY(`id`),
	CONSTRAINT `ai_usage_logs_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `audit_logs` (
	`id` char(36) NOT NULL,
	`business_id` char(36) NOT NULL,
	`user_id` char(36),
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(64) NOT NULL,
	`entity_id` varchar(64),
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`),
	CONSTRAINT `audit_logs_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
	CONSTRAINT `audit_logs_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `evaluation_runs` (
	`id` char(36) NOT NULL,
	`business_id` char(36),
	`model_used` varchar(80) NOT NULL,
	`sample_size` int NOT NULL,
	`category_accuracy` double NOT NULL,
	`language_accuracy` double NOT NULL,
	`priority_accuracy` double NOT NULL,
	`results` json NOT NULL,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `evaluation_runs_id` PRIMARY KEY(`id`),
	CONSTRAINT `evaluation_runs_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE SET NULL
);
