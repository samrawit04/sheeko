import { Module } from '@nestjs/common';
import { CasesController } from './cases.controller.js';
import { CasesService } from './cases.service.js';
import { PgPoolModule } from './pg-pool.module.js';

@Module({
  imports: [PgPoolModule],
  controllers: [CasesController],
  providers: [CasesService],
})
export class CasesModule {}