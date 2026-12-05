import { z } from 'zod';

export const chatMessageSchema = z.object({
  text: z.string().trim().min(1).max(4000),
}).strict();
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;

export const startChatSchema = z.object({
  counsellorId: z.string().trim().min(1).max(64),
}).strict();
export type StartChatInput = z.infer<typeof startChatSchema>;

export const chatConsentSchema = z.object({
  consent: z.boolean(),
}).strict();
export type ChatConsentInput = z.infer<typeof chatConsentSchema>;

export const counsellorsQuerySchema = z.object({
  type: z.enum(['lawyer', 'psychologist', 'social_worker', 'health_worker']).optional(),
}).strict();
export type CounsellorsQuery = z.infer<typeof counsellorsQuerySchema>;

export const chatCaseCodeSchema = z.string().trim().min(3).max(64);
