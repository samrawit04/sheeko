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
import { Case } from '../cases/case.entity.js';

@Entity('alerts')
@Index('alerts_case_id_idx', ['caseId'])
@Check(`delivery_status IN ('queued', 'mock_sent', 'failed')`)
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'case_id', type: 'uuid' })
  caseId!: string;

  @ManyToOne(() => Case, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case!: Relation<Case>;

  @Column({ name: 'delivery_status', type: 'text', default: 'queued' })
  deliveryStatus!: 'queued' | 'mock_sent' | 'failed';

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;

  // Added by migration AlertDetails1764950000000 (Person 4).
  @Column({ type: 'text', default: 'silent_alert' })
  source!: 'silent_alert' | 'emergency_pin';

  /** encrypt("lat,lng") — only when she triggered the alert. */
  @Column({ name: 'location_ciphertext', type: 'bytea', nullable: true })
  locationCiphertext!: Buffer | null;

  @Column({ name: 'contacts_count', type: 'integer', default: 0 })
  contactsCount!: number;

  @Column({ name: 'acknowledged_at', type: 'timestamptz', nullable: true })
  acknowledgedAt!: Date | null;

  @Column({ name: 'acknowledged_by', type: 'uuid', nullable: true })
  acknowledgedBy!: string | null;
}
