import { Entity, Column, PrimaryColumn, BeforeInsert } from 'typeorm';
import { v4 } from 'uuid';

@Entity({ name: 'example_table' })
export class ExampleTable {
  @PrimaryColumn({ type: 'string', length: 36 })
  id: string;
  // Spanner does not support auto generation of ids so we have to do it manually either in business logic or model itself
  @BeforeInsert()
  setId() {
    if (!this.id) this.id = v4();
  }

  @Column({
    type: 'string',
    length: 40,
    comment: 'Example Column',
    nullable: true,
  })
  some_column?: string | null;

  @Column({
    type: 'string',
    comment: 'Example Column',
    nullable: true,
  })
  some_column2?: string | null;
}
