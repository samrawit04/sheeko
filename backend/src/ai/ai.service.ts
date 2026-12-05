import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { callLlm, transcribeAudio, type ChatTurn } from './llm.js';
import { FALLBACK, HOTLINE_LINE, LANGS, SAFE_PROMPT, SHOP_PROMPT, withLanguage, type Lang } from './prompts.js';

export type { Lang } from './prompts.js';

export type Mode = 'shop' | 'safe';
export type Action = 'urgent' | 'report' | 'talk' | 'inperson';
export type Risk = 'high' | 'medium' | 'low';

export interface AssistantRequest {
  mode: Mode;
  messages: ChatTurn[];
  /** The app's selected language. Optional for older clients; defaults to Amharic. */
  lang?: Lang;
}

export interface AssistantReply {
  reply: string;
  actions: Action[];
  risk: Risk;
  source: 'ai' | 'fallback';
}

const ACTIONS: Action[] = ['urgent', 'report', 'talk', 'inperson'];
const MAX_TURNS = 12;
const MAX_CHARS = 1000;
const TIMEOUT_MS = 20_000;
const MAX_AUDIO_BASE64 = 4_000_000; // ≈ 60 s of 16 kHz mono WAV
const AUDIO_TYPES = ['audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/ogg', 'audio/flac', 'audio/aac', 'audio/aiff'];

export interface VoiceResult {
  transcript: string;
  ok: boolean;
}

// Checked on the server whatever the model says, so a model mistake can never
// hide the emergency numbers from someone in danger.
const DANGER = [
  'ይገድለኛል', 'ሊገድለኝ', 'ይገድላል', 'እገድልሻለሁ', 'ቢላ', 'ሽጉጥ', 'ዛሬ ማታ', 'ቆልፎ', 'ተቆልፌ',
  'ራሴን ማጥፋት', 'ራሴን ልገድል', 'መሞት እፈልጋለሁ',
  // English
  'kill', 'knife', 'gun', 'tonight', 'locked', 'suicide', 'end my life',
  // Afaan Oromoo
  'na ajjees', 'ajjeesuuf', 'si ajjeesa', 'billaa', 'qawwee', 'na cufe', 'of ajjeesuu', 'du\'uu barbaada',
  // Tigrinya
  'ክቐትለኒ', 'ክቐትለኪ', 'ቀቲሉኒ', 'ካራ', 'ዓጽዩኒ', 'ርእሰይ ክቐትል', 'ክሞት ደልየ', 'ሎሚ ምሸት',
];

export function toLang(v: unknown): Lang {
  return LANGS.includes(v as Lang) ? (v as Lang) : 'am';
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  validate(body: unknown): AssistantRequest {
    const b = body as Partial<AssistantRequest> | null;
    if (!b || (b.mode !== 'shop' && b.mode !== 'safe') || !Array.isArray(b.messages)) {
      throw new BadRequestException('Expected { mode: "shop" | "safe", messages: [{ role, text }] }');
    }
    const messages = b.messages
      .filter((m): m is ChatTurn => !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim() !== '')
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_CHARS) }));
    // Providers require the conversation to start with the user.
    while (messages.length && messages[0].role !== 'user') messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== 'user') {
      throw new BadRequestException('The last message must be from the user');
    }
    return { mode: b.mode, messages, lang: toLang((b as { lang?: unknown }).lang) };
  }

  /** Voice → text. The audio is only held in memory for this request and never stored or logged. */
  async transcribe(body: unknown): Promise<VoiceResult> {
    const b = body as { audio?: unknown; mimeType?: unknown; lang?: unknown } | null;
    const audio = typeof b?.audio === 'string' ? b.audio : '';
    const mimeType = typeof b?.mimeType === 'string' ? b.mimeType.split(';')[0].trim().toLowerCase() : '';
    if (!audio || !AUDIO_TYPES.includes(mimeType)) {
      throw new BadRequestException(`Expected { audio: <base64>, mimeType: one of ${AUDIO_TYPES.join(', ')} }`);
    }
    if (audio.length > MAX_AUDIO_BASE64 || !/^[A-Za-z0-9+/]+=*$/.test(audio)) {
      throw new BadRequestException('Audio is too long (max 60 seconds) or not valid base64');
    }
    try {
      const transcript = (await transcribeAudio(audio, mimeType, AbortSignal.timeout(TIMEOUT_MS), toLang(b?.lang))).slice(0, MAX_CHARS);
      return { transcript, ok: transcript.length > 0 };
    } catch (e) {
      this.logger.warn(`Voice transcription failed: ${(e as Error).message}`);
      return { transcript: '', ok: false };
    }
  }

  isDanger(text: string): boolean {
    const t = text.toLowerCase();
    return DANGER.some((w) => t.includes(w));
  }

  async reply(req: AssistantRequest): Promise<AssistantReply> {
    const lastUser = req.messages[req.messages.length - 1].text;
    const danger = req.mode === 'safe' && this.isDanger(lastUser);

    let raw = '';
    try {
      const lang = req.lang ?? 'am';
      raw = await callLlm(withLanguage(req.mode === 'safe' ? SAFE_PROMPT : SHOP_PROMPT, lang), req.messages, AbortSignal.timeout(TIMEOUT_MS));
    } catch (e) {
      // Log only the error type — never her message.
      this.logger.warn(`AI call failed: ${(e as Error).message}`);
      return this.fallback(req.mode, danger, req.lang);
    }

    const parsed = this.parse(raw);
    if (!parsed) return this.fallback(req.mode, danger, req.lang);

    if (req.mode === 'shop') {
      return { reply: parsed.reply, actions: [], risk: 'low', source: 'ai' };
    }
    return this.enforceSafety(parsed, danger, req.lang);
  }

  /** Accepts plain JSON, JSON in ```code fences```, or JSON with text around it. */
  parse(raw: string): { reply: string; actions: Action[]; risk: Risk } | null {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return raw.trim() ? { reply: raw.trim(), actions: [], risk: 'low' } : null;
    try {
      const j = JSON.parse(match[0]) as { reply?: unknown; actions?: unknown; risk?: unknown };
      if (typeof j.reply !== 'string' || !j.reply.trim()) return null;
      const actions = Array.isArray(j.actions) ? j.actions.filter((a): a is Action => ACTIONS.includes(a as Action)) : [];
      const risk: Risk = j.risk === 'high' || j.risk === 'medium' ? j.risk : 'low';
      return { reply: j.reply.trim(), actions: [...new Set(actions)].slice(0, 2), risk };
    } catch {
      return null;
    }
  }

  enforceSafety(r: { reply: string; actions: Action[]; risk: Risk }, danger: boolean, lang: Lang = 'am'): AssistantReply {
    const high = danger || r.risk === 'high';
    let { reply, actions } = r;
    if (high) {
      actions = (['urgent', ...actions.filter((a) => a !== 'urgent')] as Action[]).slice(0, 3);
      if (!reply.includes('991') && !reply.includes('7711')) reply = `${reply}\n\n${HOTLINE_LINE[lang]}`;
    }
    return { reply, actions, risk: high ? 'high' : r.risk, source: 'ai' };
  }

  fallback(mode: Mode, danger: boolean, lang: Lang = 'am'): AssistantReply {
    const f = FALLBACK[lang];
    if (mode === 'shop') return { reply: f.shop, actions: [], risk: 'low', source: 'fallback' };
    return danger
      ? { reply: `${f.withYou} ${HOTLINE_LINE[lang]}`, actions: ['urgent', 'talk'], risk: 'high', source: 'fallback' }
      : { reply: f.safe, actions: ['talk', 'report', 'inperson'], risk: 'low', source: 'fallback' };
  }
}
