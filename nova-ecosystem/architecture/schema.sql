-- NOVA + ADITI · PostgreSQL 15+ reference migration
-- Run once against a fresh database. Use versioned migrations in production.
-- Money is stored as integer minor units (INR paise), never floating-point values.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_user') THEN EXECUTE 'CREATE ROLE app_user NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_owner') THEN EXECUTE 'CREATE ROLE app_owner NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_ai') THEN EXECUTE 'CREATE ROLE app_ai NOLOGIN'; END IF;
END $$;

CREATE TYPE user_journey AS ENUM ('salary', 'flexible');
CREATE TYPE user_role AS ENUM ('user', 'owner');
CREATE TYPE user_status AS ENUM ('active', 'suspended', 'banned');
CREATE TYPE account_type AS ENUM ('bank', 'card', 'cash', 'investment', 'wallet');
CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'savings', 'transfer');
CREATE TYPE category_kind AS ENUM ('income', 'expense', 'savings', 'transfer');
CREATE TYPE ticket_status AS ENUM ('open', 'pending', 'resolved');
CREATE TYPE ticket_priority AS ENUM ('normal', 'high', 'urgent');
CREATE TYPE ticket_category AS ENUM ('tax', 'transaction', 'security', 'savings', 'budget', 'gig', 'general');
CREATE TYPE draft_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE message_sender AS ENUM ('user', 'nova', 'aditi', 'owner');
CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'critical');

BEGIN;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email citext NOT NULL UNIQUE,
  password_hash text,
  name text NOT NULL,
  journey user_journey NOT NULL DEFAULT 'salary',
  role user_role NOT NULL DEFAULT 'user',
  status user_status NOT NULL DEFAULT 'active',
  voice_id text NOT NULL DEFAULT 'nova-f1' CHECK (voice_id IN ('nova-f1', 'nova-f2', 'nova-m1', 'nova-m2')),
  theme text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  biometric_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

CREATE TABLE owner_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  voice_id text NOT NULL DEFAULT 'aditi-f1' CHECK (voice_id = 'aditi-f1'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash text NOT NULL UNIQUE,
  device_id text,
  ip_address inet,
  user_agent text,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  email citext,
  ip_address inet,
  user_agent text,
  success boolean NOT NULL,
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE password_resets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type account_type NOT NULL,
  institution text,
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  kind category_kind NOT NULL,
  icon text,
  color text,
  is_system boolean NOT NULL DEFAULT true
);

CREATE TABLE transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  category text NOT NULL,
  type transaction_type NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  description text NOT NULL,
  account text,
  occurred_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE expense_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  participant_name text NOT NULL,
  participant_email citext,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'settled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  target_minor bigint NOT NULL CHECK (target_minor > 0),
  saved_minor bigint NOT NULL DEFAULT 0 CHECK (saved_minor >= 0),
  target_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE goal_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  limit_minor bigint NOT NULL CHECK (limit_minor > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category_id, period_start)
);

CREATE TABLE tax_estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  financial_year text NOT NULL,
  regime text NOT NULL,
  estimated_tax_minor bigint NOT NULL DEFAULT 0 CHECK (estimated_tax_minor >= 0),
  deductions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  kind text NOT NULL DEFAULT 'info',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  category ticket_category NOT NULL DEFAULT 'general',
  message text NOT NULL,
  status ticket_status NOT NULL DEFAULT 'open',
  priority ticket_priority NOT NULL DEFAULT 'normal',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_type message_sender NOT NULL,
  body text NOT NULL,
  approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  body text NOT NULL,
  model_version text NOT NULL,
  status draft_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  rejected_at timestamptz
);
CREATE UNIQUE INDEX one_pending_aditi_draft ON ai_drafts(ticket_id) WHERE status = 'pending';

CREATE TABLE api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  prefix text NOT NULL,
  scopes text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

CREATE TABLE admin_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  severity alert_severity NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  source text NOT NULL,
  acknowledged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE personal_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES owner_profile(id) ON DELETE CASCADE,
  category text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  expense_date date NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE system_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service text NOT NULL,
  metric_name text NOT NULL,
  value numeric NOT NULL,
  unit text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  ip_address inet,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX sessions_user_idx ON sessions(user_id, expires_at);
CREATE INDEX login_events_user_idx ON login_events(user_id, created_at DESC);
CREATE INDEX password_resets_user_idx ON password_resets(user_id, expires_at);
CREATE INDEX accounts_user_idx ON accounts(user_id);
CREATE INDEX transactions_user_date_idx ON transactions(user_id, occurred_on DESC, created_at DESC);
CREATE INDEX transactions_account_idx ON transactions(account_id);
CREATE INDEX splits_transaction_idx ON expense_splits(transaction_id);
CREATE INDEX goals_user_idx ON savings_goals(user_id);
CREATE INDEX contributions_goal_idx ON goal_contributions(goal_id, created_at);
CREATE INDEX budgets_user_period_idx ON budgets(user_id, period_start, period_end);
CREATE INDEX tax_estimates_user_idx ON tax_estimates(user_id, financial_year);
CREATE INDEX notifications_user_idx ON notifications(user_id, created_at DESC);
CREATE INDEX tickets_user_idx ON support_tickets(user_id, created_at DESC);
CREATE INDEX tickets_queue_idx ON support_tickets(status, priority, created_at);
CREATE INDEX messages_ticket_idx ON support_messages(ticket_id, created_at);
CREATE INDEX drafts_ticket_idx ON ai_drafts(ticket_id, created_at DESC);
CREATE INDEX alerts_created_idx ON admin_alerts(created_at DESC);
CREATE INDEX personal_owner_date_idx ON personal_expenses(owner_id, expense_date DESC);
CREATE INDEX metrics_service_time_idx ON system_metrics(service, recorded_at DESC);
CREATE INDEX audit_actor_time_idx ON audit_log(actor_user_id, created_at DESC);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE owner_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_self_read ON users FOR SELECT TO app_user
  USING (id = current_setting('app.user_id', true)::uuid);
CREATE POLICY users_self_update ON users FOR UPDATE TO app_user
  USING (id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (id = current_setting('app.user_id', true)::uuid);
CREATE POLICY users_owner_read ON users FOR SELECT TO app_owner USING (true);
CREATE POLICY users_owner_status_update ON users FOR UPDATE TO app_owner
  USING (true) WITH CHECK (true);
CREATE POLICY sessions_self_read ON sessions FOR SELECT TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY sessions_owner_read ON sessions FOR SELECT TO app_owner USING (true);
CREATE POLICY login_owner_read ON login_events FOR SELECT TO app_owner USING (true);
CREATE POLICY resets_owner_read ON password_resets FOR SELECT TO app_owner USING (true);
CREATE POLICY accounts_self_all ON accounts FOR ALL TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY transactions_self_all ON transactions FOR ALL TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY splits_self_all ON expense_splits FOR ALL TO app_user
  USING (EXISTS (SELECT 1 FROM transactions t WHERE t.id = transaction_id AND t.user_id = current_setting('app.user_id', true)::uuid))
  WITH CHECK (EXISTS (SELECT 1 FROM transactions t WHERE t.id = transaction_id AND t.user_id = current_setting('app.user_id', true)::uuid));
CREATE POLICY goals_self_all ON savings_goals FOR ALL TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY contributions_self_all ON goal_contributions FOR ALL TO app_user
  USING (EXISTS (SELECT 1 FROM savings_goals g WHERE g.id = goal_id AND g.user_id = current_setting('app.user_id', true)::uuid))
  WITH CHECK (EXISTS (SELECT 1 FROM savings_goals g WHERE g.id = goal_id AND g.user_id = current_setting('app.user_id', true)::uuid));
CREATE POLICY budgets_self_all ON budgets FOR ALL TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY tax_self_all ON tax_estimates FOR ALL TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY notifications_self_all ON notifications FOR ALL TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid)
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY tickets_self_read ON support_tickets FOR SELECT TO app_user
  USING (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY tickets_self_create ON support_tickets FOR INSERT TO app_user
  WITH CHECK (user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY tickets_owner_all ON support_tickets FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY messages_self_read ON support_messages FOR SELECT TO app_user
  USING (EXISTS (SELECT 1 FROM support_tickets t WHERE t.id = ticket_id AND t.user_id = current_setting('app.user_id', true)::uuid));
CREATE POLICY messages_self_create ON support_messages FOR INSERT TO app_user
  WITH CHECK (sender_type = 'user' AND EXISTS (SELECT 1 FROM support_tickets t WHERE t.id = ticket_id AND t.user_id = current_setting('app.user_id', true)::uuid));
CREATE POLICY messages_owner_all ON support_messages FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY drafts_owner_all ON ai_drafts FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY drafts_ai_read ON ai_drafts FOR SELECT TO app_ai USING (true);
CREATE POLICY drafts_ai_create ON ai_drafts FOR INSERT TO app_ai WITH CHECK (true);
CREATE POLICY keys_owner_all ON api_keys FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY alerts_owner_all ON admin_alerts FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY owner_profile_owner_all ON owner_profile FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY personal_owner_all ON personal_expenses FOR ALL TO app_owner USING (true) WITH CHECK (true);
CREATE POLICY metrics_owner_read ON system_metrics FOR SELECT TO app_owner USING (true);
CREATE POLICY audit_owner_read ON audit_log FOR SELECT TO app_owner USING (true);
CREATE POLICY audit_owner_create ON audit_log FOR INSERT TO app_owner
  WITH CHECK (actor_user_id = current_setting('app.user_id', true)::uuid);
CREATE POLICY audit_self_create ON audit_log FOR INSERT TO app_user
  WITH CHECK (actor_user_id = current_setting('app.user_id', true)::uuid);

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM app_user, app_owner, app_ai;
GRANT USAGE ON SCHEMA public TO app_user, app_owner, app_ai;
GRANT SELECT ON categories TO app_user, app_owner, app_ai;
GRANT SELECT ON users TO app_user, app_owner;
GRANT UPDATE (name, journey, voice_id, theme, biometric_enabled, updated_at) ON users TO app_user;
GRANT UPDATE (status, updated_at) ON users TO app_owner;
GRANT SELECT ON sessions TO app_user;
GRANT SELECT ON sessions, login_events, password_resets TO app_owner;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounts, transactions, expense_splits, savings_goals, goal_contributions, budgets, tax_estimates, notifications TO app_user;
GRANT INSERT, SELECT ON support_tickets TO app_user;
GRANT SELECT ON support_messages TO app_user;
GRANT INSERT ON support_messages TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON support_tickets, support_messages, ai_drafts TO app_owner;
GRANT SELECT ON support_tickets TO app_ai;
GRANT SELECT, INSERT ON ai_drafts TO app_ai;
GRANT SELECT, INSERT, UPDATE, DELETE ON api_keys, admin_alerts, owner_profile, personal_expenses TO app_owner;
GRANT SELECT ON system_metrics, audit_log TO app_owner;
GRANT INSERT ON audit_log TO app_owner, app_user;

COMMIT;

-- Production notes:
-- 1. Create a separate runtime login and grant it membership in app_user/app_owner/app_ai.
-- 2. Registration, password reset, and key creation should use narrowly scoped security-definer functions.
-- 3. Add triggers for updated_at and immutable audit/ledger records.
-- 4. Test RLS with two different user IDs and verify cross-tenant queries return zero rows.
-- 5. Owner analytics must use reviewed aggregate views/functions, not raw user-table access.
-- 6. The app_ai role is a reference starting point. Production workers should use narrowly scoped
--    security-definer functions and ticket-specific authorization rather than broad draft access.
