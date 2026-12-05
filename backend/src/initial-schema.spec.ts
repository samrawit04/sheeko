import { randomBytes, randomUUID } from 'node:crypto';
import { DataSource, type QueryRunner } from 'typeorm';
import { Alert } from './alerts/alert.entity.js';
import { CaseNote } from './case_notes/case-note.entity.js';
import { Case } from './cases/case.entity.js';
import { Caseworker } from './caseworkers/caseworker.entity.js';
import { Counsellor } from './counsellors/counsellor.entity.js';
import { entities } from './entities.js';
import { Evidence } from './evidence/evidence.entity.js';
import { Message } from './messages/message.entity.js';
import { InitialSchema1764890000000 } from './migrations/1764890000000-InitialSchema.js';
import { AlertDetails1764950000000 } from './migrations/1764950000000-AlertDetails.js';
import { ChatCounsellors1765000000000 } from './migrations/1765000000000-ChatCounsellors.js';
import { Organization } from './organizations/organization.entity.js';
import { Report } from './reports/report.entity.js';
import { Service } from './services/service.entity.js';

const databaseUrl = process.env.DATABASE_TEST_URL;

describe.skipIf(!databaseUrl)('initial PostgreSQL schema', () => {
  const schema = `test_${randomUUID().replaceAll('-', '')}`;
  const migration = new InitialSchema1764890000000();
  // Later migrations add columns the entities map, so apply them too.
  const later = [new AlertDetails1764950000000(), new ChatCounsellors1765000000000()];
  let dataSource: DataSource;
  let runner: QueryRunner;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      url: databaseUrl,
      entities,
      installExtensions: false,
      uuidExtension: 'pgcrypto',
    });
    await dataSource.initialize();
    runner = dataSource.createQueryRunner();
    await runner.connect();
    await runner.query(`CREATE SCHEMA "${schema}"`);
    await runner.query(`SET search_path TO "${schema}", pg_catalog`);
    await migration.up(runner);
    for (const m of later) await m.up(runner);
  });

  afterAll(async () => {
    if (runner && !runner.isReleased) {
      try {
        await runner.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      } finally {
        await runner.release();
      }
    }
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  it('enforces consent, case-code uniqueness, and cascading case deletion', async () => {
    const hmac = randomBytes(32);
    const envelope = randomBytes(30);
    const [{ id: caseId }] = await runner.query(
      'INSERT INTO cases (code_hmac) VALUES ($1) RETURNING id',
      [hmac],
    );

    await expect(
      runner.query('INSERT INTO cases (code_hmac) VALUES ($1)', [hmac]),
    ).rejects.toThrow();
    await expect(
      runner.query('UPDATE cases SET summary_ciphertext = $1 WHERE id = $2', [
        envelope,
        caseId,
      ]),
    ).rejects.toThrow();
    await runner.query(
      'UPDATE cases SET summary_consent = true, summary_ciphertext = $1 WHERE id = $2',
      [envelope, caseId],
    );
    await expect(
      runner.query('UPDATE cases SET summary_consent = false WHERE id = $1', [
        caseId,
      ]),
    ).rejects.toThrow();
    await runner.query(
      'UPDATE cases SET summary_consent = false, summary_ciphertext = NULL WHERE id = $1',
      [caseId],
    );

    await runner.query(
      'INSERT INTO reports (case_id, content_ciphertext) VALUES ($1, $2)',
      [caseId, envelope],
    );
    await runner.query(
      "INSERT INTO messages (case_id, sender, content_ciphertext) VALUES ($1, 'her', $2)",
      [caseId, envelope],
    );
    await runner.query(
      'INSERT INTO case_notes (case_id, content_ciphertext) VALUES ($1, $2)',
      [caseId, envelope],
    );
    await runner.query('INSERT INTO alerts (case_id) VALUES ($1)', [caseId]);
    await runner.query(
      "INSERT INTO evidence (case_id, storage_key) VALUES ($1, 'fictional-key')",
      [caseId],
    );
    await runner.query('DELETE FROM cases WHERE id = $1', [caseId]);

    for (const table of [
      'reports',
      'messages',
      'case_notes',
      'alerts',
      'evidence',
    ]) {
      const [{ count }] = await runner.query(
        `SELECT count(*)::integer AS count FROM ${table} WHERE case_id = $1`,
        [caseId],
      );
      expect(count).toBe(0);
    }
  });

  it('defaults services to unverified and rejects malformed protected data', async () => {
    const [{ verification_status: status }] = await runner.query(
      "INSERT INTO services (name, phone) VALUES ('Fictional', '000') RETURNING verification_status",
    );
    expect(status).toBe('to_be_verified');
    await expect(
      runner.query('INSERT INTO cases (code_hmac) VALUES ($1)', [
        randomBytes(31),
      ]),
    ).rejects.toThrow();
    const [{ id }] = await runner.query(
      'INSERT INTO cases (code_hmac) VALUES ($1) RETURNING id',
      [randomBytes(32)],
    );
    await expect(
      runner.query(
        'INSERT INTO messages (case_id, sender, content_ciphertext) VALUES ($1, $2, $3)',
        [id, 'her', randomBytes(28)],
      ),
    ).rejects.toThrow();
  });

  it('persists and loads entity classes and their relations', async () => {
    const manager = runner.manager;
    const organization = await manager.save(Organization, {
      name: 'Fictional organization',
    });
    const service = await manager.save(Service, {
      name: 'Fictional service',
      phone: '000',
    });
    const worker = await manager.save(Caseworker, {
      organizationId: organization.id,
      username: 'fictional-worker',
      passwordHash: 'fictional-hash',
    });
    const counsellor = await manager.save(Counsellor, {
      name: 'Fictional counsellor',
      type: 'lawyer',
    });
    const caseRecord = await manager.save(Case, {
      codeHmac: randomBytes(32),
      organizationId: organization.id,
    });
    const contentCiphertext = randomBytes(30);
    await manager.save(Report, { caseId: caseRecord.id, contentCiphertext });
    const message = await manager.save(Message, {
      caseId: caseRecord.id,
      sender: 'her',
      contentCiphertext,
    });
    await manager.save(CaseNote, {
      caseId: caseRecord.id,
      caseworkerId: worker.id,
      serviceId: service.id,
      contentCiphertext,
    });
    await manager.save(Alert, { caseId: caseRecord.id });
    await manager.save(Evidence, {
      caseId: caseRecord.id,
      storageKey: 'fictional-object',
    });

    const loaded = await manager.findOneOrFail(Message, {
      where: { id: message.id },
      relations: { case: { organization: true } },
    });
    expect(loaded.contentCiphertext).toEqual(contentCiphertext);
    expect(loaded.case.organization?.name).toBe(organization.name);
    expect(counsellor.type).toBe('lawyer');
    expect(service.verificationStatus).toBe('to_be_verified');
    await manager.delete(Case, caseRecord.id);
    expect(
      await manager.count(Message, { where: { caseId: caseRecord.id } }),
    ).toBe(0);
    expect(
      await manager.count(CaseNote, { where: { caseId: caseRecord.id } }),
    ).toBe(0);
  });

  it('can reverse the migration', async () => {
    await migration.down(runner);
    const [{ table_name: tableName }] = await runner.query(
      "SELECT to_regclass('cases') AS table_name",
    );
    expect(tableName).toBeNull();
  });
});
