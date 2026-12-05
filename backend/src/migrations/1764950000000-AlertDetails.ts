import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Person 4: what the dashboard needs to handle silent alerts (F6) and the emergency PIN (F16).
 * Only adds columns to `alerts` (Person 4's table). Trusted contacts' numbers are never stored.
 */
export class AlertDetails1764950000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE alerts
        ADD COLUMN source text NOT NULL DEFAULT 'silent_alert'
          CHECK (source IN ('silent_alert', 'emergency_pin')),
        ADD COLUMN location_ciphertext bytea
          CHECK (location_ciphertext IS NULL OR octet_length(location_ciphertext) >= 29),
        ADD COLUMN contacts_count integer NOT NULL DEFAULT 0
          CHECK (contacts_count BETWEEN 0 AND 3),
        ADD COLUMN acknowledged_at timestamptz,
        ADD COLUMN acknowledged_by uuid REFERENCES caseworkers(id) ON DELETE SET NULL;
      CREATE INDEX alerts_open_idx ON alerts (created_at DESC) WHERE acknowledged_at IS NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS alerts_open_idx;
      ALTER TABLE alerts
        DROP COLUMN acknowledged_by,
        DROP COLUMN acknowledged_at,
        DROP COLUMN contacts_count,
        DROP COLUMN location_ciphertext,
        DROP COLUMN source;
    `);
  }
}
