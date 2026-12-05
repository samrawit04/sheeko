/** The signed-in caseworker, as every dashboard route sees it (never includes the password hash). */
export interface StaffUser {
  id: string;
  username: string;
  role: 'caseworker' | 'admin';
  organizationId: string;
  organizationName: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: StaffUser;
    refreshTokens: false;
  }
}
