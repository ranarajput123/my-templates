const testPath = expect.getState().testPath || '';

const filesToExcludeMocking = ['in-memory-cache.test.ts'];

const shouldMock = !filesToExcludeMocking.some((file) => testPath.includes(file));

if (shouldMock) {
  jest.mock('./src/common/utilities/in-memory-cache', () => {
    return jest.fn().mockImplementation(() => ({
      getOrSet: (_key: string, fetchFunction: () => Promise<any>) => fetchFunction(),
    }));
  });
}
