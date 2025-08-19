type FetchBatchFn<T> = (params: { limit: number; offset: number }) => Promise<T[]>;

export async function processInBatches<T>(
  fetchBatch: FetchBatchFn<T>,
  processBatch: (batch: T[], batchNumber?: number) => Promise<void>,
  batchLimit: number
): Promise<void> {
  let offset = 0;
  let hasMore = true;
  let batchNumber = 1;

  while (hasMore) {
    const batch = await fetchBatch({ limit: batchLimit, offset });
    if (batch.length) {
      await processBatch(batch, batchNumber);
    }

    offset += batch.length;
    hasMore = batch.length === batchLimit;
    batchNumber += 1;
  }
}
