import { getTestDatasource } from '../resources-setup';

export const cleanUpDatabase = async (): Promise<void> => {
  const datasource = getTestDatasource();
  const queryRunner = datasource.createQueryRunner();

  await queryRunner.connect();
  await queryRunner.startTransaction();
  try {
    // Loop over each registered entity and truncate the corresponding table.
    for (const entity of datasource.entityMetadatas) {
      // We dont want to delete view type because they won't be in public schema and also they are not tables
      if (entity.tableType !== 'view') {
        const tableName = entity.tableName;
        // TRUNCATE the table, restarting identities and cascading deletes.
        await queryRunner.query(`TRUNCATE TABLE "${tableName}" RESTART IDENTITY CASCADE`);
      }
    }
    await queryRunner.commitTransaction();
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
};
