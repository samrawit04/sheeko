import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('services')
@Check(`length(trim(name)) > 0`)
@Check(`length(trim(phone)) > 0`)
@Check(`verification_status IN ('verified', 'to_be_verified')`)
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text' })
  phone!: string;

  @Column({
    name: 'verification_status',
    type: 'text',
    default: 'to_be_verified',
  })
  verificationStatus!: 'verified' | 'to_be_verified';
}
