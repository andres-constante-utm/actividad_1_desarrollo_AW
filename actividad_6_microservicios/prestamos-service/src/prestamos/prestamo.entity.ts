import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad que representa la tabla prestamos.prestamos (esquema "prestamos").
// Se guarda también el nombre del usuario y el título del libro para mostrar el historial
// sin tener que consultar a los otros servicios cada vez.
@Entity({ schema: 'prestamos', name: 'prestamos' })
export class Prestamo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  usuario_id: number;

  @Column({ type: 'int' })
  libro_id: number;

  @Column({ type: 'varchar', length: 100 })
  usuario_nombre: string;

  @Column({ type: 'varchar', length: 200 })
  libro_titulo: string;

  // 'activo' mientras el libro está prestado y 'devuelto' cuando se regresa
  @Column({ type: 'varchar', length: 20, default: 'activo' })
  estado: string;

  @CreateDateColumn({ type: 'timestamptz' })
  fecha_prestamo: Date;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_devolucion: Date | null;
}
