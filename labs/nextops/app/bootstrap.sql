\set ON_ERROR_STOP on
-- Run in postgres as the designated lab Entra administrator.
SELECT * FROM pg_catalog.pgaadauth_create_principal_with_oid(
    :'reader', :'reader_oid', 'service', false, false)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'reader');
CREATE SCHEMA IF NOT EXISTS telemetry;
CREATE TABLE IF NOT EXISTS telemetry.readings (
    event_id text PRIMARY KEY,
    rpm integer NOT NULL CHECK (rpm >= 0),
    sampled_at timestamptz NOT NULL
);
INSERT INTO telemetry.readings VALUES ('fixture-1', 1800, now())
ON CONFLICT (event_id) DO NOTHING;
GRANT USAGE ON SCHEMA telemetry TO :"reader";
GRANT SELECT ON telemetry.readings TO :"reader";
SELECT * FROM telemetry.readings;
