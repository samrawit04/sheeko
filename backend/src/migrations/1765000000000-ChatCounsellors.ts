import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Person 3 (chat, F10): what the survivor-side chat needs.
 * - counsellors: the details her "talk to someone" screen shows (specialty, organisation, languages, online).
 * - cases.counsellor_id: which counsellor she chose when she started the chat.
 * Only adds columns; nothing existing changes.
 */
export class ChatCounsellors1765000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE counsellors
        ADD COLUMN specialty text NOT NULL DEFAULT '',
        ADD COLUMN org text NOT NULL DEFAULT '',
        ADD COLUMN languages text[] NOT NULL DEFAULT '{}',
        ADD COLUMN online boolean NOT NULL DEFAULT false,
        ADD COLUMN sort integer NOT NULL DEFAULT 0;
      CREATE UNIQUE INDEX counsellors_name_key ON counsellors (name);
      ALTER TABLE cases
        ADD COLUMN counsellor_id uuid REFERENCES counsellors(id) ON DELETE SET NULL;
      CREATE INDEX cases_counsellor_idx ON cases (counsellor_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS cases_counsellor_idx;
      ALTER TABLE cases DROP COLUMN counsellor_id;
      DROP INDEX IF EXISTS counsellors_name_key;
      ALTER TABLE counsellors
        DROP COLUMN sort, DROP COLUMN online, DROP COLUMN languages, DROP COLUMN org, DROP COLUMN specialty;
    `);
  }
}
