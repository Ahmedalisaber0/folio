/**
 * Idempotent schema plus demo users, run when a process first connects.
 * The advisory lock keeps parallel serverless cold starts from racing.
 */
export const SCHEMA_AND_SEED = `
BEGIN;
SELECT pg_advisory_xact_lock(727001);

CREATE TABLE IF NOT EXISTS users (
  id    text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name  text NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   text NOT NULL REFERENCES users(id),
  title      text NOT NULL,
  content    text NOT NULL DEFAULT '',
  version    integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documents_owner_idx ON documents(owner_id);

CREATE TABLE IF NOT EXISTS document_shares (
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        text NOT NULL CHECK (role IN ('viewer', 'editor')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (document_id, user_id)
);
CREATE INDEX IF NOT EXISTS document_shares_user_idx ON document_shares(user_id);

INSERT INTO users (id, email, name) VALUES
  ('user-alice', 'alice@folio.test', 'Alice Morgan'),
  ('user-bob',   'bob@folio.test',   'Bob Chen'),
  ('user-carol', 'carol@folio.test', 'Carol Diaz')
ON CONFLICT (id) DO NOTHING;
COMMIT;
`;
