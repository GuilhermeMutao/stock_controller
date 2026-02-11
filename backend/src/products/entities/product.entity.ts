import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Upload } from './upload.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 500 })
  name: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price: number;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency: string;

  @Column({ type: 'date' })
  expiration: Date;

  @Column({ type: 'jsonb', nullable: true })
  exchangeRates: Record<string, number>;

  @Column({ type: 'jsonb', nullable: true })
  pricesInCurrencies: Record<string, number>;

  @ManyToOne(() => Upload, (upload) => upload.products, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'upload_id' })
  upload: Upload;

  @Column({ name: 'upload_id', type: 'uuid' })
  uploadId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
