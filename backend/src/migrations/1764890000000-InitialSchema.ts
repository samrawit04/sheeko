import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1764890000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE organizations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL UNIQUE CHECK (length(trim(name)) > 0)
      );

      CREATE TABLE services (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL CHECK (length(trim(name)) > 0),
        phone text NOT NULL CHECK (length(trim(phone)) > 0),
        verification_status text NOT NULL DEFAULT 'to_be_verified'
          CHECK (verification_status IN ('verified', 'to_be_verified'))
      );

      CREATE TABLE caseworkers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
        username text NOT NULL UNIQUE CHECK (length(trim(username)) > 0),
        password_hash text NOT NULL CHECK (length(password_hash) > 0),
        role text NOT NULL DEFAULT 'caseworker' CHECK (role IN ('caseworker', 'admin')),
        active boolean NOT NULL DEFAULT true
      );

      CREATE TABLE counsellors (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL CHECK (length(trim(name)) > 0),
        type text NOT NULL CHECK (type IN ('lawyer', 'psychologist', 'social_worker', 'health_worker'))
      );

      CREATE TABLE cases (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code_hmac bytea NOT NULL UNIQUE CHECK (octet_length(code_hmac) = 32),
        organization_id uuid REFERENCES organizations(id) ON DELETE RESTRICT,
        status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'referred', 'closed')),
        risk text NOT NULL DEFAULT 'unknown' CHECK (risk IN ('unknown', 'low', 'medium', 'high')),
        summary_consent boolean NOT NULL DEFAULT false,
        summary_ciphertext bytea CHECK (summary_ciphertext IS NULL OR octet_length(summary_ciphertext) >= 29),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        last_activity_at timestamptz NOT NULL DEFAULT now(),
        CHECK (summary_consent OR summary_ciphertext IS NULL)
      );

      CREATE INDEX cases_dashboard_idx ON cases (
        organization_id,
        (CASE risk WHEN 'high' THEN 0 WHEN 'medium' THEN 1 WHEN 'low' THEN 2 ELSE 3 END),
        created_at DESC
      );
      CREATE INDEX cases_last_activity_idx ON cases (last_activity_at);

      CREATE TABLE reports (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        content_ciphertext bytea NOT NULL CHECK (octet_length(content_ciphertext) >= 29),
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX reports_case_id_idx ON reports (case_id);

      CREATE TABLE messages (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        sender text NOT NULL CHECK (sender IN ('her', 'counsellor')),
        content_ciphertext bytea NOT NULL CHECK (octet_length(content_ciphertext) >= 29),
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX messages_case_time_idx ON messages (case_id, created_at, id);

      CREATE TABLE case_notes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        caseworker_id uuid REFERENCES caseworkers(id) ON DELETE SET NULL,
        service_id uuid REFERENCES services(id) ON DELETE SET NULL,
        content_ciphertext bytea NOT NULL CHECK (octet_length(content_ciphertext) >= 29),
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX case_notes_case_id_idx ON case_notes (case_id);

      CREATE TABLE alerts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        delivery_status text NOT NULL DEFAULT 'queued'
          CHECK (delivery_status IN ('queued', 'mock_sent', 'failed')),
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX alerts_case_id_idx ON alerts (case_id);

      CREATE TABLE evidence (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        storage_key text NOT NULL UNIQUE CHECK (length(trim(storage_key)) > 0),
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX evidence_case_id_idx ON evidence (case_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE evidence, alerts, case_notes, messages, reports, cases,
        counsellors, caseworkers, services, organizations;
    `);
  }
}
