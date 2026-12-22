ALTER TABLE octifex.calls
 ADD COLUMN accepted_at timestamptz,
 ADD COLUMN caller_joined_at timestamptz,
 ADD COLUMN callee_joined_at timestamptz,
 ADD COLUMN end_reason text CHECK(end_reason IN ('ended','declined','cancelled','missed'));
CREATE INDEX calls_open_participants ON octifex.calls(tenant_id,caller_id,callee_id) WHERE ended_at IS NULL;
