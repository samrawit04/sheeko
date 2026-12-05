import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { StaffUser } from './caseworker.js';

const SELECT = `
  SELECT w.id, w.username, w.role, w.organization_id AS "organizationId", o.name AS "organizationName", w.password_hash
  FROM caseworkers w JOIN organizations o ON o.id = w.organization_id`;

type Row = StaffUser & { password_hash: string };

@Injectable()
export class CaseworkersRepository {
  constructor(private readonly db: DataSource) {}

  /** Active caseworker by id, or null (a deactivated account stops working at once). */
  async findById(id: string): Promise<StaffUser | null> {
    const rows: Row[] = await this.db.query(`${SELECT} WHERE w.id = $1 AND w.active`, [id]);
    if (!rows[0]) return null;
    const { password_hash: _, ...user } = rows[0];
    return user;
  }

  /** The only place the password hash leaves the database. */
  async findCredentials(username: string): Promise<{ user: StaffUser; passwordHash: string } | null> {
    const rows: Row[] = await this.db.query(`${SELECT} WHERE w.username = $1 AND w.active`, [username.trim().toLowerCase()]);
    if (!rows[0]) return null;
    const { password_hash, ...user } = rows[0];
    return { user, passwordHash: password_hash };
  }
}
