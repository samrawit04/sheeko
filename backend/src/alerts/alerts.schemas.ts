import { z } from 'zod';

// Ethiopian or international number, spaces/dashes allowed: 0911 22 33 44, +251 911 223344
const phone = z
  .string()
  .transform((s) => s.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^\+?\d{9,13}$/, 'Not a phone number'));

export const alertSchema = z.object({
  source: z.enum(['silent_alert', 'emergency_pin']).default('silent_alert'),
  contacts: z.array(phone).max(3).default([]),
  // Only sent when SHE triggers an alert; otherwise location never leaves the phone.
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
});
export type AlertInput = z.infer<typeof alertSchema>;

export const caseCodeHeaderSchema = z.string().trim().min(3).max(64);
