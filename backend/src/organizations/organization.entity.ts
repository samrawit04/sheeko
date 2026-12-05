import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('organizations')
@Check(`length(trim(name)) > 0`)
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text', unique: true })
  name!: string;
}
