CREATE TABLE terms (
    id SERIAL PRIMARY KEY,
    term TEXT UNIQUE NOT NULL,
    document_frequency INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE postings (
    term_id INTEGER REFERENCES terms(id) ON DELETE CASCADE,
    document_id BIGINT REFERENCES documents(id) ON DELETE CASCADE,
    term_frequency INTEGER NOT NULL,
    positions INTEGER[],
    PRIMARY KEY (term_id, document_id)
);

CREATE INDEX idx_postings_document_id
ON postings(document_id);