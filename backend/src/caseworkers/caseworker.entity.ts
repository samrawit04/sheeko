import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Organization } from '../organizations/organization.entity.js';

@Entity('caseworkers')
@Check(`length(trim(username)) > 0`)
@Check(`length(password_hash) > 0`)
@Check(`role IN ('caseworker', 'admin')`)
export class Caseworker {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId!: string;

  @ManyToOne(() => Organization, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'organization_id' })
  organization!: Relation<Organization>;

  @Column({ type: 'text', unique: true })
  username!: string;

  @Column({ name: 'password_hash', type: 'text' })
  passwordHash!: string;

  @Column({ type: 'text', default: 'caseworker' })
  role!: 'caseworker' | 'admin';

  @Column({ type: 'boolean', default: true })
  active!: boolean;
}
