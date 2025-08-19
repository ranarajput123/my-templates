import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class Migration1755110031463 implements MigrationInterface {
  name = 'Migration1755110031463';

  public async up(qr: QueryRunner): Promise<void> {
    await qr.addColumn(
      'example_table',
      new TableColumn({
        name: 'some_column2',
        type: 'string',
        isNullable: true,
      })
    );
  }

  public async down(qr: QueryRunner): Promise<void> {
    await qr.dropColumn('example_table', 'some_column2');
  }
}
