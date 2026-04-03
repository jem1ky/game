BEGIN;

-- Password for demo users: Passw0rd!
-- bcrypt hash generated outside this project.
INSERT INTO users (email, password_hash, full_name, nickname)
VALUES
  (
    'alice@example.com',
    '$2b$12$xDSe6TVv9w6fTlTHZx1MTeEimjS6qN6A6SMn4nQjDo7R4NJfQYx6a',
    'Alice Brown',
    'alice'
  ),
  (
    'bob@example.com',
    '$2b$12$xDSe6TVv9w6fTlTHZx1MTeEimjS6qN6A6SMn4nQjDo7R4NJfQYx6a',
    'Bob Stone',
    'bob'
  )
ON CONFLICT (email)
DO UPDATE SET
  full_name = EXCLUDED.full_name,
  nickname = EXCLUDED.nickname;

DO $$
DECLARE
  alice_id UUID;
  bob_id UUID;
  direct_id UUID;
BEGIN
  SELECT user_id INTO alice_id FROM users WHERE email = 'alice@example.com';
  SELECT user_id INTO bob_id FROM users WHERE email = 'bob@example.com';

  IF alice_id IS NULL OR bob_id IS NULL THEN
    RAISE EXCEPTION 'Demo users not found after upsert';
  END IF;

  SELECT dcp.conversation_id
  INTO direct_id
  FROM direct_conversation_pairs dcp
  WHERE dcp.user_1_id = LEAST(alice_id, bob_id)
    AND dcp.user_2_id = GREATEST(alice_id, bob_id);

  IF direct_id IS NULL THEN
    INSERT INTO conversations (kind, title, created_by)
    VALUES ('direct', NULL, alice_id)
    RETURNING conversation_id INTO direct_id;

    INSERT INTO direct_conversation_pairs (user_1_id, user_2_id, conversation_id)
    VALUES (LEAST(alice_id, bob_id), GREATEST(alice_id, bob_id), direct_id);
  END IF;

  INSERT INTO conversation_members (conversation_id, user_id, role)
  VALUES
    (direct_id, alice_id, 'member'),
    (direct_id, bob_id, 'member')
  ON CONFLICT (conversation_id, user_id) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1
    FROM messages m
    WHERE m.conversation_id = direct_id
      AND m.sender_user_id = alice_id
      AND m.body = 'Hey Bob, PostgreSQL schema is ready.'
  ) THEN
    INSERT INTO messages (conversation_id, sender_user_id, body)
    VALUES (direct_id, alice_id, 'Hey Bob, PostgreSQL schema is ready.');
  END IF;
END
$$;

COMMIT;
