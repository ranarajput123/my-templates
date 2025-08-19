import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class Migration1755097637363 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    return await queryRunner.createTable(
      new Table({
        name: 'example_table',
        columns: [
          { name: 'id', type: 'string', length: '36', isPrimary: true },
          { name: 'some_column', type: 'string', length: '40', isNullable: true },
        ],
      }),
      true,
      true
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    queryRunner.dropTable('example_table');
  }
}
