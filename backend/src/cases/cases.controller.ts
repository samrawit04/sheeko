import { Body, Controller, Delete, Get, Headers, Post } from '@nestjs/common';
import { CasesService, requireCode } from './cases.service.js';

@Controller()
export class CasesController {
  constructor(private readonly cases: CasesService) {}

  @Post('reports')
  createReport(@Body() body: unknown) {
    return this.cases.createReport(body);
  }

  @Get('cases/status')
  status(@Headers('x-case-code') code?: string) {
    return this.cases.getStatus(requireCode(code));
  }

  @Delete('cases')
  remove(@Headers('x-case-code') code?: string) {
    return this.cases.deleteCase(requireCode(code));
  }

  @Get('services')
  services() {
    return this.cases.listServices();
  }
}