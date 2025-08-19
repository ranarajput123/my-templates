import { Body, Controller, Get, Post, Route, SuccessResponse } from 'tsoa';
import dogServiceClient from '../services/example/example.service';
import { ExampleTable } from '../database';
import { CreateExampleRequestDto } from './dtos/example.dto';

/**
 * Returns random dog
 */
@Route('random')
export class RandomController extends Controller {
  @Get('dog')
  public async getRandomDog() {
    return dogServiceClient.getRandomDog();
  }

  @Get('test')
  public async getExamples(): Promise<ExampleTable[]> {
    return dogServiceClient.getExampleRecord();
  }

  @SuccessResponse('201', 'Created')
  @Post('test')
  public async postExample(@Body() body: CreateExampleRequestDto) {
    await dogServiceClient.createExampleRecord(body);
    this.setStatus(201);
    return;
  }
}
