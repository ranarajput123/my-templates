import { BaseApiClient, logger, safeRequest } from '../../common/utilities';
import InMemCache from '../../common/utilities/in-memory-cache';
import { CreateExampleRequestDto } from '../../controllers/dtos/example.dto';
import { dataSource, ExampleTable } from '../../database';
import { RandomDogResponse } from './dtos';

/**
 * Example Service for a controller
 */

export class ExampleService extends BaseApiClient {
  cache: InMemCache;
  constructor() {
    super({
      baseUrl: `https://dog.ceo/api`,
      config: { headers: { 'Content-Type': 'application/json' } },
      serviceName: 'My Random Dog Pic Generator',
    });
    const ONE_DAY_CACHE_TTL = 60 * 60 * 24;

    this.cache = new InMemCache(ONE_DAY_CACHE_TTL);
  }

  async getRandomDog() {
    return this.cache.getOrSet(`getRandomDog`, async () => {
      const [response, error] = await safeRequest(() =>
        this.request<RandomDogResponse>({
          path: `/breeds/image/random`,
          method: 'GET',
        })
      );

      if (response) {
        return response.body;
      }

      throw error || new Error('Error fetching installed meters');
    });
  }

  async createExampleRecord(dto: CreateExampleRequestDto) {
    const entityName = ExampleTable.name;
    try {
      const repository = dataSource.getRepository(ExampleTable);
      const entity = repository.create([
        {
          some_column: dto.someColumn,
          some_column2: dto.someColumn2,
        },
      ]);
      return repository.save(entity);
    } catch (error: any) {
      logger.error(`Error in findOne for ${entityName} entity`, {
        error,
      });
      throw error;
    }
  }

  async getExampleRecord() {
    const entityName = ExampleTable.name;
    let result;
    try {
      const repository = dataSource.getRepository(ExampleTable);
      result = await repository.find({ where: {} });
      return result;
    } catch (error: any) {
      logger.error(`Error in findOne for ${entityName} entity`, {
        error,
      });
      throw error;
    }
  }
}

const dogServiceClient = new ExampleService();
export default dogServiceClient;
