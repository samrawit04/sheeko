import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Request } from 'express';
import { DataSource } from 'typeorm';
import { Case } from '../cases/case.entity.js';
import { createHmac } from 'node:crypto';

@Injectable()
export class CaseCodeGuard implements CanActivate {
  constructor(private dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const codeHeader = request.headers['x-case-code'] as string | undefined;

    if (!codeHeader) {
      throw new NotFoundException('X-Case-Code header required');
    }

    const codeHmac = this.hashCode(codeHeader);
    const caseRepo = this.dataSource.getRepository(Case);
    const foundCase = await caseRepo.findOne({
      where: { codeHmac },
    });

    if (!foundCase) {
      throw new NotFoundException('Case not found');
    }

    request.caseId = foundCase.id;
    return true;
  }

  private hashCode(code: string): Buffer {
    const secret = process.env.CASE_CODE_SECRET;
    if (!secret) throw new Error('CASE_CODE_SECRET is required');
    return createHmac('sha256', secret).update(code.toUpperCase()).digest();
  }
}

declare global {
  namespace Express {
    interface Request {
      caseId?: string;
    }
  }
}
