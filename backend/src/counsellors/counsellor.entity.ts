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
}
