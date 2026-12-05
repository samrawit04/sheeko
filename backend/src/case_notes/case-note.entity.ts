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
import { Caseworker } from '../caseworkers/caseworker.entity.js';
import { Service } from '../services/service.entity.js';

@Entity('case_notes')
@Index('case_notes_case_id_idx', ['caseId'])
@Check(`octet_length(content_ciphertext) >= 29`)
export class CaseNote {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'case_id', type: 'uuid' })
  caseId!: string;

  @ManyToOne(() => Case, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case!: Relation<Case>;

  @Column({ name: 'caseworker_id', type: 'uuid', nullable: true })
  caseworkerId!: string | null;

  @ManyToOne(() => Caseworker, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'caseworker_id' })
  caseworker!: Relation<Caseworker> | null;

  @Column({ name: 'service_id', type: 'uuid', nullable: true })
  serviceId!: string | null;

  @ManyToOne(() => Service, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'service_id' })
  service!: Relation<Service> | null;

  @Column({ name: 'content_ciphertext', type: 'bytea' })
  contentCiphertext!: Buffer;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;
}
