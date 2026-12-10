CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    title VARCHAR(255) NOT NULL,

    current_version INTEGER NOT NULL DEFAULT 1,

    status VARCHAR(20) NOT NULL DEFAULT 'ready'
        CHECK (status IN ('ready', 'processing', 'failed')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS document_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    document_id UUID NOT NULL
        REFERENCES documents(id) ON DELETE CASCADE,

    version_number INTEGER NOT NULL,

    original_filename VARCHAR(255) NOT NULL,

    file_size BIGINT NOT NULL,

    file_data BYTEA NOT NULL,

    page_count INTEGER NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE(document_id, version_number)
);

CREATE TABLE IF NOT EXISTS document_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    version_id UUID NOT NULL
        REFERENCES document_versions(id) ON DELETE CASCADE,

    page_number INTEGER NOT NULL,

    content TEXT NOT NULL,

    UNIQUE(version_id, page_number)
);

CREATE INDEX IF NOT EXISTS idx_documents_user_id
ON documents(user_id);

CREATE INDEX IF NOT EXISTS idx_versions_document_id
ON document_versions(document_id);

CREATE INDEX IF NOT EXISTS idx_pages_version_id
ON document_pages(version_id);