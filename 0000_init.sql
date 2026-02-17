-- Migration initiale générée par drizzle-kit
-- Fichier : drizzle/0000_init.sql

CREATE TABLE IF NOT EXISTS `users` (
  `id`            INTEGER PRIMARY KEY AUTOINCREMENT,
  `email`         TEXT NOT NULL UNIQUE,
  `password_hash` TEXT NOT NULL,
  `created_at`    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS `posts` (
  `id`           INTEGER PRIMARY KEY AUTOINCREMENT,
  `title`        TEXT NOT NULL,
  `content`      TEXT NOT NULL,
  `slug`         TEXT NOT NULL UNIQUE,
  `user_id`      INTEGER NOT NULL REFERENCES `users`(`id`) ON DELETE CASCADE,
  `published_at` INTEGER,
  `created_at`   INTEGER NOT NULL
);

-- Index utiles pour les performances
CREATE INDEX IF NOT EXISTS `posts_user_id_idx` ON `posts` (`user_id`);
CREATE INDEX IF NOT EXISTS `posts_published_at_idx` ON `posts` (`published_at`);
CREATE INDEX IF NOT EXISTS `posts_slug_idx` ON `posts` (`slug`);
