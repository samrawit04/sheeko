import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { AiService, type AssistantReply, type VoiceResult } from './ai.service.js';
import { callLlm, llmConfig, voiceConfig, type Provider } from './llm.js';

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  /** POST /ai/assistant  { mode: 'shop' | 'safe', lang?: 'am' | 'en' | 'om' | 'ti', messages: [{ role: 'user' | 'assistant', text }] } */
  @Public() // survivors and shoppers have no account
  @Post('assistant')
  @HttpCode(200)
  async assistant(@Body() body: unknown): Promise<AssistantReply> {
    return this.ai.reply(this.ai.validate(body));
  }

  /** POST /ai/voice  { audio: <base64 WAV>, mimeType: 'audio/wav', lang?: 'am' | 'en' | 'om' | 'ti' } → { transcript, ok }
   *  Only transcribes. The frontend shows the text for her to confirm, then sends it to /ai/assistant. */
  @Public()
  @Post('voice')
  @HttpCode(200)
  async voice(@Body() body: unknown): Promise<VoiceResult> {
    return this.ai.transcribe(body);
  }

  /** GET /ai/test — makes one tiny real call to each configured provider and reports what went wrong.
   *  Sends only the word "ping"; never returns the key. */
  @Get('test')
  async test() {
    const tryOne = async (provider?: Provider) => {
      let cfg: ReturnType<typeof llmConfig>;
      try {
        cfg = llmConfig(provider);
      } catch (e) {
        return { ok: false, error: (e as Error).message };
      }
      const info = { provider: cfg.provider, model: cfg.model, keySet: !!cfg.key };
      try {
        const reply = await callLlm('Reply with the single word: pong', [{ role: 'user', text: 'ping' }], AbortSignal.timeout(20_000), provider);
        return { ...info, ok: true, reply: reply.slice(0, 80) };
      } catch (e) {
        return { ...info, ok: false, error: (e as Error).message };
      }
    };
    const chat = await tryOne();
    // Voice always uses Gemini; if chat already tested Gemini, that result covers voice too.
    const voice = 'provider' in chat && chat.provider === 'gemini' ? { sameAsChat: true, model: voiceConfig().model } : await tryOne('gemini');
    return { chat, voice };
  }

  /** GET /ai/status — quick check that a key is configured (never returns the key). */
  @Public() // only says whether a key is set, never the key
  @Get('status')
  status() {
    const { provider, model, key } = llmConfig();
    const voice = voiceConfig();
    return { provider, model, configured: !!key, voice: { model: voice.model, configured: !!voice.key } };
  }
}
