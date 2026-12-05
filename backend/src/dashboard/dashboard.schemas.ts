import { z } from 'zod';
import { API_STATUS } from '../common/contract.js';

export const caseIdSchema = z.uuid();
export const alertIdSchema = z.uuid();

export const replySchema = z.object({ text: z.string().trim().min(1).max(4000) });

export const caseUpdateSchema = z
  .object({
    status: z.enum(API_STATUS),
    referTo: z.string().trim().min(2).max(200), // service name shown to staff, e.g. "EWLA"
    serviceId: z.uuid(), // optional link to services table (Person 1)
    note: z.string().trim().min(1).max(2000),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
export type CaseUpdate = z.infer<typeof caseUpdateSchema>;
