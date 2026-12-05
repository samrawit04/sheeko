import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Counsellor } from './counsellor.entity.js';
import { CounsellorService } from './counsellors.service.js';
import { CounsellorController } from './counsellors.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Counsellor])],
  providers: [CounsellorService],
  controllers: [CounsellorController],
  exports: [CounsellorService],
})
export class CounsellorModule {}
