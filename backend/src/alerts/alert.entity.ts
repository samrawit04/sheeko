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
}
