import { processInBatches } from './batch-wrapper';

describe('Batch Wrapper Utility', () => {
  it('should process array in batches of 3', async () => {
    const batchSize = 3;
    const mockArr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    // Use jest.fn to spy on fetchBatchFn (typed with offset and limit)
    const fetchBatchFn = jest.fn(async ({ offset, limit }: { offset: number; limit: number }) =>
      mockArr.slice(offset, offset + limit)
    );
    const processBatchFn = jest.fn(async (_batch: number[]) => {});

    await processInBatches(fetchBatchFn, processBatchFn, batchSize);

    // For 13 items with a batch size of 3, the expected non-empty batches are:
    // [1,2,3], [4,5,6], [7,8,9], [10,11,12], and [13]
    // The function will make one extra call that returns [] and then break.
    expect(fetchBatchFn).toHaveBeenCalledTimes(5);
    expect(processBatchFn).toHaveBeenCalledTimes(5);
    expect(processBatchFn).toHaveBeenNthCalledWith(1, [1, 2, 3], 1);
    expect(processBatchFn).toHaveBeenNthCalledWith(2, [4, 5, 6], 2);
    expect(processBatchFn).toHaveBeenNthCalledWith(3, [7, 8, 9], 3);
    expect(processBatchFn).toHaveBeenNthCalledWith(4, [10, 11, 12], 4);
    expect(processBatchFn).toHaveBeenNthCalledWith(5, [13], 5);
  });

  it('should call processBatch for each batch with correct data', async () => {
    const batchSize = 3;
    const mockArr = [10, 20, 30, 40, 50, 60, 70];
    const fetchBatchFn = jest.fn(async ({ offset, limit }: { offset: number; limit: number }) =>
      mockArr.slice(offset, offset + limit)
    );
    const processBatchFn = jest.fn(async (_batch: number[]) => {});

    await processInBatches(fetchBatchFn, processBatchFn, batchSize);

    // Expected non-empty batches: [10,20,30], [40,50,60], [70]
    // Plus one extra fetch call that returns [].
    expect(fetchBatchFn).toHaveBeenCalledTimes(3);
    expect(processBatchFn).toHaveBeenCalledTimes(3);
    expect(processBatchFn).toHaveBeenNthCalledWith(1, [10, 20, 30], 1);
    expect(processBatchFn).toHaveBeenNthCalledWith(2, [40, 50, 60], 2);
    expect(processBatchFn).toHaveBeenNthCalledWith(3, [70], 3);
  });

  it('should handle an empty array', async () => {
    const batchSize = 3;
    const mockArr: number[] = [];
    const fetchBatchFn = jest.fn(async ({ offset, limit }: { offset: number; limit: number }) =>
      mockArr.slice(offset, offset + limit)
    );
    const processBatchFn = jest.fn(async (_batch: number[]) => {});

    await processInBatches(fetchBatchFn, processBatchFn, batchSize);

    // With an empty array, the first call returns [] and the loop exits immediately.
    expect(fetchBatchFn).toHaveBeenCalledTimes(1);
    expect(processBatchFn).not.toHaveBeenCalled();
  });

  it('should call fetchBatch with the correct offsets', async () => {
    const batchSize = 4;
    const mockArr = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const offsets: number[] = [];
    const fetchBatchFn = jest.fn(async ({ offset, limit }: { offset: number; limit: number }) => {
      offsets.push(offset);
      return mockArr.slice(offset, offset + limit);
    });
    const processBatchFn = jest.fn(async (_batch: number[]) => {});

    await processInBatches(fetchBatchFn, processBatchFn, batchSize);

    // For 9 items with a batch size of 4:
    // Iteration 1: offset=0, returns [1,2,3,4]
    // Iteration 2: offset=4, returns [5,6,7,8]
    // Iteration 3: offset=8, returns [9]
    expect(offsets).toEqual([0, 4, 8]);
  });

  it('should process when batch size is larger than the array length', async () => {
    const batchSize = 5;
    const mockArr = [100, 200];
    const fetchBatchFn = jest.fn(async ({ offset, limit }: { offset: number; limit: number }) =>
      mockArr.slice(offset, offset + limit)
    );
    const processBatchFn = jest.fn(async (_batch: number[]) => {});

    await processInBatches(fetchBatchFn, processBatchFn, batchSize);

    // With a batch size larger than the array length:
    // Iteration 1: offset=0, returns [100, 200]
    expect(fetchBatchFn).toHaveBeenCalledTimes(1);
    expect(processBatchFn).toHaveBeenCalledTimes(1);
    expect(processBatchFn).toHaveBeenCalledWith([100, 200], 1);
  });

  it('should process when array length is an exact multiple of the batch size', async () => {
    const batchSize = 3;
    const mockArr = [1, 2, 3, 4, 5, 6];
    const fetchBatchFn = jest.fn(async ({ offset, limit }: { offset: number; limit: number }) => {
      return mockArr.slice(offset, offset + limit);
    });
    const processBatchFn = jest.fn(async (_batch: number[]) => {});

    await processInBatches(fetchBatchFn, processBatchFn, batchSize);

    // For 6 items with a batch size of 3:
    // Iteration 1: offset=0, returns [1,2,3] → process it.
    // Iteration 2: offset=3, returns [4,5,6] → process it.
    // Iteration 3: offset=6, returns [] → exit the loop without processing.
    expect(fetchBatchFn).toHaveBeenCalledTimes(3);
    expect(processBatchFn).toHaveBeenCalledTimes(2);
    expect(processBatchFn).toHaveBeenNthCalledWith(1, [1, 2, 3], 1);
    expect(processBatchFn).toHaveBeenNthCalledWith(2, [4, 5, 6], 2);
  });
});
