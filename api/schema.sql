-- Run once in Hostinger's phpMyAdmin (Databases -> phpMyAdmin -> your database -> SQL tab).
CREATE TABLE IF NOT EXISTS scores (
  id           INT UNSIGNED      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  game         VARCHAR(32)       NOT NULL,             -- e.g. 'us-states'
  name         VARCHAR(24)       NOT NULL,
  first_try    SMALLINT UNSIGNED NOT NULL,             -- answered on the first try
  with_misses  SMALLINT UNSIGNED NOT NULL,             -- answered after 1-2 misses
  revealed     SMALLINT UNSIGNED NOT NULL,             -- revealed after 3 misses
  time_ms      INT UNSIGNED      NOT NULL,
  ip_hash      CHAR(64)          NOT NULL,             -- salted SHA-256 of the IP, only for rate limiting
  created_unix INT UNSIGNED      NOT NULL,
  KEY rank_idx (game, first_try, revealed, time_ms),
  KEY ip_idx (ip_hash, created_unix)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
