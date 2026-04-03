# PostgreSQL Database

This folder contains a ready schema for:
- users and authentication sessions
- direct/group conversations
- conversation members
- messages and read markers

## Files
- `migrations/001_init.sql` - base schema, constraints, triggers, indexes
- `seed.sql` - demo data (2 users and one direct chat)

## Quick Start (Docker)

```bash
docker run --name pulse-postgres ^
  -e POSTGRES_USER=postgres ^
  -e POSTGRES_PASSWORD=postgres ^
  -e POSTGRES_DB=pulse_chat ^
  -p 5432:5432 ^
  -d postgres:16
```

Apply schema:

```bash
psql "postgresql://postgres:postgres@localhost:5432/pulse_chat" -f db/migrations/001_init.sql
```

Load demo data:

```bash
psql "postgresql://postgres:postgres@localhost:5432/pulse_chat" -f db/seed.sql
```

## Core Relationships

- `users (1) -> (many) conversation_members`
- `conversations (1) -> (many) conversation_members`
- `conversations (1) -> (many) messages`
- `messages (many) -> (1) users` via `sender_user_id`
- `direct_conversation_pairs` enforces one direct chat for one user pair

## Important Notes

- Password is stored as `password_hash`, not plaintext.
- `messages` insert is protected by trigger: sender must be an active member.
- Conversation `updated_at` is auto-updated when a new message is inserted.
