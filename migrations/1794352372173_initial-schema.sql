
-- Up Migration

CREATE TABLE pe (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title TEXT NOT NULL,
    capacity INTEGER NOT NULL
        CONSTRAINT positive_capacity CHECK (capacity > 0),
    status TEXT NOT NULL DEFAULT 'Draft',
    starts_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE pr (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES pe(id),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (event_id, email)
);
