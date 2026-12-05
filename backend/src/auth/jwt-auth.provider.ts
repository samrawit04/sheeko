import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import { CaseworkersRepository } from './caseworkers.repository.js';
import type { StaffUser } from './caseworker.js';

/** Verifies `Authorization: Bearer <token>` and reloads the caseworker on every request. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<StaffUser> {
  constructor(private readonly caseworkers: CaseworkersRepository, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  validate({ sub }: JwtClaims) {
    return sub ? this.caseworkers.findById(sub) : null;
  }
}
