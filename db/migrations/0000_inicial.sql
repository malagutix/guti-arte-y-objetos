CREATE TABLE `consultas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`contacto` text NOT NULL,
	`mensaje` text NOT NULL,
	`leida` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_consultas_creado` ON `consultas` (`creado_en`);--> statement-breakpoint
CREATE TABLE `intentos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`accion` text NOT NULL,
	`ip` text NOT NULL,
	`creado_en` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_intentos_buscar` ON `intentos` (`accion`,`ip`,`creado_en`);--> statement-breakpoint
CREATE INDEX `idx_intentos_creado` ON `intentos` (`creado_en`);--> statement-breakpoint
CREATE TABLE `obra_medios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`obra_id` integer NOT NULL,
	`r2_key` text NOT NULL,
	`r2_key_mini` text,
	`tipo` text NOT NULL,
	`alt` text,
	`ancho` integer,
	`alto` integer,
	`orden` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`obra_id`) REFERENCES `obras`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "obra_medios_tipo_check" CHECK("obra_medios"."tipo" IN ('imagen','video'))
);
--> statement-breakpoint
CREATE INDEX `idx_medios_obra` ON `obra_medios` (`obra_id`);--> statement-breakpoint
CREATE TABLE `obras` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text,
	`materiales` text,
	`medidas` text,
	`anio` integer,
	`categoria` text,
	`precio` integer,
	`estado` text DEFAULT 'disponible' NOT NULL,
	`destacada` integer DEFAULT false NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` text DEFAULT (datetime('now')) NOT NULL,
	`actualizado_en` text DEFAULT (datetime('now')) NOT NULL,
	CONSTRAINT "obras_estado_check" CHECK("obras"."estado" IN ('disponible','reservada','vendida','oculta'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `obras_slug_unique` ON `obras` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_obras_estado` ON `obras` (`estado`);--> statement-breakpoint
CREATE INDEX `idx_obras_destacada` ON `obras` (`destacada`);--> statement-breakpoint
CREATE TABLE `pedido_items` (
	`pedido_id` integer NOT NULL,
	`obra_id` integer NOT NULL,
	`titulo` text NOT NULL,
	`precio` integer,
	PRIMARY KEY(`pedido_id`, `obra_id`),
	FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`obra_id`) REFERENCES `obras`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_pedido_items_obra` ON `pedido_items` (`obra_id`);--> statement-breakpoint
CREATE TABLE `pedidos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`telefono` text NOT NULL,
	`email` text,
	`mensaje` text,
	`total` integer,
	`estado` text DEFAULT 'nuevo' NOT NULL,
	`creado_en` text DEFAULT (datetime('now')) NOT NULL,
	CONSTRAINT "pedidos_estado_check" CHECK("pedidos"."estado" IN ('nuevo','contactado','concretado','cancelado'))
);
--> statement-breakpoint
CREATE INDEX `idx_pedidos_estado` ON `pedidos` (`estado`);--> statement-breakpoint
CREATE INDEX `idx_pedidos_creado` ON `pedidos` (`creado_en`);