import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad que representa la tabla libros.libros (esquema "libros").
@Entity({ schema: 'libros', name: 'libros' })
export class Libro {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 200 })
  titulo: string;

  @Column({ type: 'varchar', length: 150 })
  autor: string;

  // true = se puede prestar; false = ya está prestado
  @Column({ type: 'boolean', default: true })
  disponible: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  creado_en: Date;
}
