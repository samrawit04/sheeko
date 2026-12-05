import { z } from 'zod';

export const startChatSchema = z.object({
  counsellorId: z.uuid(),
  // She decides whether the AI summary is shared. If false, `summary` is ignored and nothing is stored.
  shareSummary: z.boolean().default(false),
  summary: z.string().trim().max(1000).optional(),
});
export type StartChatInput = z.infer<typeof startChatSchema>;

export const chatMessageSchema = z.object({ text: z.string().trim().min(1).max(4000) });
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;

export const consentSchema = z.object({ consent: z.boolean() });
export type ConsentInput = z.infer<typeof consentSchema>;

/** Her case code from the X-Case-Code header (never the URL). */
export const caseCodeSchema = z.string().trim().min(3).max(64);
