/**
 * Due to some limitations of Cloud Spanner, we have to patch the migrations table which typeorm relies on
 * *** Not To be Used Anywhere Else Except For app's Entry Point ***
 */
import { Spanner } from '@google-cloud/spanner';
import logger from './logger';

type Opts = {
  projectId: string;
  instanceId: string;
  databaseId: string;
  tableName?: string;
  sequenceName?: string;
};

export async function ensureTypeormMigrationsInfra(opts: Opts) {
  const tableName = opts.tableName ?? 'migrations';
  const sequenceName = opts.sequenceName ?? `${tableName}_seq`;
  const { projectId, instanceId, databaseId } = opts;

  const spanner = new Spanner({ projectId });
  const db = spanner.instance(instanceId).database(databaseId);

  const tryUpdate = async (ddls: string[]) => {
    try {
      await db.updateSchema(ddls);
    } catch (e: any) {
      const msg = String(e.message || e);
      if (!/Duplicate name in schema|already exists|ALTER/i.test(msg)) throw e;
    }
  };

  try {
    await tryUpdate([
      `CREATE SEQUENCE ${sequenceName}
       OPTIONS (sequence_kind = 'bit_reversed_positive', start_with_counter = 50)`,
    ]);

    await tryUpdate([
      `CREATE TABLE ${tableName} (
         id STRING(20) NOT NULL DEFAULT (
           CAST(GET_NEXT_SEQUENCE_VALUE(SEQUENCE ${sequenceName}) AS STRING)
         ),
         timestamp INT64 NOT NULL,
         name STRING(255) NOT NULL
       ) PRIMARY KEY (id)`,
    ]);

    await tryUpdate([
      `ALTER TABLE ${tableName}
         ALTER COLUMN id SET DEFAULT (
           CAST(GET_NEXT_SEQUENCE_VALUE(SEQUENCE ${sequenceName}) AS STRING)
         )`,
    ]);
  } finally {
    logger.info(`Ensured spanner migration table structure is according to TypeOrm's expectations`);
    await db.close();
  }
}
