import { Body, Controller, Delete, Get, Headers, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { CasesService, requireCode } from './cases.service.js';

/** Survivor side: no account, so @Public() (the global guard is for caseworkers). */
@Public()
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