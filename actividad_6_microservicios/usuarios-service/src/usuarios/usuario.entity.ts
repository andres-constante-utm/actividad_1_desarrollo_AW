import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad que representa la tabla usuarios.usuarios (esquema "usuarios").
// Los nombres de las propiedades coinciden con las columnas (creado_en) para que
// el JSON de la API sea el mismo de siempre.
@Entity({ schema: 'usuarios', name: 'usuarios' })
export class Usuario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  correo: string;

  @CreateDateColumn({ type: 'timestamptz' })
  creado_en: Date;
}
