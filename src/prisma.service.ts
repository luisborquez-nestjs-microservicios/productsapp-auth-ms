import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client';


@Injectable()
export class PrismaService extends PrismaClient {
  private readonly logger = new Logger('PrismaService');
  constructor() {
    super();
    this.logger.log('Database connected');
  }
}