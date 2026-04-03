BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

DO $$
BEGIN
  CREATE TYPE conversation_kind AS ENUM ('direct', 'group');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  CREATE TYPE conversation_member_role AS ENUM ('owner', 'admin', 'member');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email CITEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  nickname CITEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ,
  CONSTRAINT chk_users_full_name_len CHECK (char_length(btrim(full_name)) >= 2),
  CONSTRAINT chk_users_nickname_len CHECK (char_length(nickname::TEXT) BETWEEN 3 AND 32),
  CONSTRAINT chk_users_password_hash_len CHECK (char_length(password_hash) >= 20)
);

CREATE TABLE IF NOT EXISTS conversations (
  conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind conversation_kind NOT NULL,
  title VARCHAR(120),
  created_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_group_title
    CHECK (
      (kind = 'group' AND title IS NOT NULL AND btrim(title) <> '')
      OR kind = 'direct'
    )
);

CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  role conversation_member_role NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  left_at TIMESTAMPTZ,
  is_muted BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (conversation_id, user_id),
  CONSTRAINT chk_member_dates CHECK (left_at IS NULL OR left_at >= joined_at)
);

CREATE TABLE IF NOT EXISTS direct_conversation_pairs (
  user_1_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  user_2_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL UNIQUE REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_1_id, user_2_id),
  CONSTRAINT chk_direct_pair_diff_users CHECK (user_1_id <> user_2_id),
  CONSTRAINT chk_direct_pair_order CHECK (user_1_id < user_2_id)
);

CREATE TABLE IF NOT EXISTS messages (
  message_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  sender_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  reply_to_message_id BIGINT REFERENCES messages(message_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  edited_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  CONSTRAINT chk_message_body_non_empty CHECK (char_length(btrim(body)) > 0),
  CONSTRAINT chk_edited_at_after_create CHECK (edited_at IS NULL OR edited_at >= created_at),
  CONSTRAINT chk_deleted_at_after_create CHECK (deleted_at IS NULL OR deleted_at >= created_at)
);

CREATE TABLE IF NOT EXISTS message_reads (
  message_id BIGINT NOT NULL REFERENCES messages(message_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (message_id, user_id)
);

CREATE TABLE IF NOT EXISTS conversation_reads (
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  last_read_message_id BIGINT REFERENCES messages(message_id) ON DELETE SET NULL,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  CONSTRAINT chk_session_expiry CHECK (expires_at > created_at)
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION touch_conversation_on_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET updated_at = NOW()
  WHERE conversation_id = NEW.conversation_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_message_sender_is_member()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM conversation_members cm
    WHERE cm.conversation_id = NEW.conversation_id
      AND cm.user_id = NEW.sender_user_id
      AND cm.left_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Sender % is not an active member of conversation %',
      NEW.sender_user_id, NEW.conversation_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_direct_pair_conversation_kind()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM conversations c
    WHERE c.conversation_id = NEW.conversation_id
      AND c.kind = 'direct'
  ) THEN
    RAISE EXCEPTION 'Conversation % must have kind=direct', NEW.conversation_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_conversation_read_member()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM conversation_members cm
    WHERE cm.conversation_id = NEW.conversation_id
      AND cm.user_id = NEW.user_id
      AND cm.left_at IS NULL
  ) THEN
    RAISE EXCEPTION 'User % is not an active member of conversation %',
      NEW.user_id, NEW.conversation_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_set_updated_at ON users;
CREATE TRIGGER trg_users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_conversations_set_updated_at ON conversations;
CREATE TRIGGER trg_conversations_set_updated_at
BEFORE UPDATE ON conversations
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_touch_conversation_on_message ON messages;
CREATE TRIGGER trg_touch_conversation_on_message
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION touch_conversation_on_message();

DROP TRIGGER IF EXISTS trg_ensure_message_sender_is_member ON messages;
CREATE TRIGGER trg_ensure_message_sender_is_member
BEFORE INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION ensure_message_sender_is_member();

DROP TRIGGER IF EXISTS trg_ensure_direct_pair_conversation_kind ON direct_conversation_pairs;
CREATE TRIGGER trg_ensure_direct_pair_conversation_kind
BEFORE INSERT OR UPDATE ON direct_conversation_pairs
FOR EACH ROW
EXECUTE FUNCTION ensure_direct_pair_conversation_kind();

DROP TRIGGER IF EXISTS trg_ensure_conversation_read_member ON conversation_reads;
CREATE TRIGGER trg_ensure_conversation_read_member
BEFORE INSERT OR UPDATE ON conversation_reads
FOR EACH ROW
EXECUTE FUNCTION ensure_conversation_read_member();

CREATE INDEX IF NOT EXISTS idx_conversation_members_user_active
  ON conversation_members (user_id)
  WHERE left_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_conversations_updated_at
  ON conversations (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
  ON messages (conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_sender_created
  ON messages (sender_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_body_tsv
  ON messages USING GIN (to_tsvector('simple', body));

CREATE INDEX IF NOT EXISTS idx_message_reads_user
  ON message_reads (user_id, read_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversation_reads_user
  ON conversation_reads (user_id, last_read_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_active
  ON user_sessions (user_id, expires_at DESC)
  WHERE revoked_at IS NULL;

COMMIT;
