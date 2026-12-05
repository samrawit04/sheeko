import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Organization } from '../organizations/organization.entity.js';

@Entity('cases')
@Index('cases_last_activity_idx', ['lastActivityAt'])
@Check(`octet_length(code_hmac) = 32`)
@Check(`status IN ('open', 'in_progress', 'referred', 'closed')`)
@Check(`risk IN ('unknown', 'low', 'medium', 'high')`)
@Check(`summary_ciphertext IS NULL OR octet_length(summary_ciphertext) >= 29`)
@Check(`summary_consent OR summary_ciphertext IS NULL`)
export class Case {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'code_hmac', type: 'bytea', unique: true })
  codeHmac!: Buffer;

  @Column({ name: 'organization_id', type: 'uuid', nullable: true })
  organizationId!: string | null;

  @ManyToOne(() => Organization, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'organization_id' })
  organization!: Relation<Organization> | null;

  @Column({ type: 'text', default: 'open' })
  status!: 'open' | 'in_progress' | 'referred' | 'closed';

  @Column({ type: 'text', default: 'unknown' })
  risk!: 'unknown' | 'low' | 'medium' | 'high';

  /** The counsellor she chose when starting a chat (migration ChatCounsellors1765000000000). */
  @Column({ name: 'counsellor_id', type: 'uuid', nullable: true })
  counsellorId!: string | null;

  @Column({ name: 'summary_consent', type: 'boolean', default: false })
  summaryConsent!: boolean;

  @Column({ name: 'summary_ciphertext', type: 'bytea', nullable: true })
  summaryCiphertext!: Buffer | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'now()' })
  updatedAt!: Date;

  @Column({
    name: 'last_activity_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  lastActivityAt!: Date;
}
