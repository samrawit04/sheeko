import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('counsellors')
@Check(`length(trim(name)) > 0`)
@Check(`type IN ('lawyer', 'psychologist', 'social_worker', 'health_worker')`)
export class Counsellor {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text' })
  type!: 'lawyer' | 'psychologist' | 'social_worker' | 'health_worker';

  // Added by migration ChatCounsellors1765000000000 (shown on her "talk to someone" screen).
  @Column({ type: 'text', default: '' })
  specialty!: string;

  @Column({ type: 'text', default: '' })
  org!: string;

  @Column({ type: 'text', array: true, default: '{}' })
  languages!: string[];

  @Column({ type: 'boolean', default: false })
  online!: boolean;

  @Column({ type: 'integer', default: 0 })
  sort!: number;
}
