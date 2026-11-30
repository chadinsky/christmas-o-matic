CREATE TABLE IF NOT EXISTS draws (
 id TEXT PRIMARY KEY, year INTEGER NOT NULL, admin_hash TEXT NOT NULL UNIQUE,
 snapshot TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS participants (
 draw_id TEXT NOT NULL REFERENCES draws(id), id TEXT NOT NULL, name TEXT NOT NULL,
 recipient_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
 wishlist TEXT NOT NULL DEFAULT '{}', updated_at TEXT,
 PRIMARY KEY(draw_id,id), UNIQUE(draw_id,recipient_id)
);
