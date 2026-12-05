import { BadRequestException } from '@nestjs/common';
import { AiService } from './ai.service.js';

const user = (text: string) => ({ role: 'user' as const, text });

function mockProvider(text: string, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ content: [{ type: 'text', text }] }), { status })),
  );
}

describe('AiService', () => {
  const ai = new AiService();

  beforeEach(() => {
    process.env.AI_PROVIDER = 'anthropic';
    process.env.ANTHROPIC_API_KEY = 'test-key';
  });
  afterEach(() => vi.unstubAllGlobals());

  describe('validate', () => {
    it('drops a leading assistant greeting and keeps the user turn', () => {
      const r = ai.validate({ mode: 'safe', messages: [{ role: 'assistant', text: 'ሰላም' }, user('ሰላም')] });
      expect(r.messages).toEqual([user('ሰላም')]);
    });

    it('rejects a bad mode', () => {
      expect(() => ai.validate({ mode: 'admin', messages: [user('hi')] })).toThrow(BadRequestException);
    });

    it('trims long messages and long histories', () => {
      const many = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', text: 'x'.repeat(5000) }));
      many.push(user('last'));
      const r = ai.validate({ mode: 'shop', messages: many });
      expect(r.messages.length).toBeLessThanOrEqual(12);
      expect(r.messages.every((m) => m.text.length <= 1000)).toBe(true);
      expect(r.messages[0].role).toBe('user');
    });
  });

  describe('reply (safe mode)', () => {
    it('returns the model reply and actions', async () => {
      mockProvider('{"reply":"ከእርስዎ ጋር ነኝ።","actions":["talk","report"],"risk":"low"}');
      const r = await ai.reply({ mode: 'safe', messages: [user('ምን ማድረግ እንዳለብኝ አላውቅም')] });
      expect(r).toMatchObject({ reply: 'ከእርስዎ ጋር ነኝ።', actions: ['talk', 'report'], risk: 'low', source: 'ai' });
    });

    it('forces urgent + hotlines on danger words even if the model misses them', async () => {
      mockProvider('{"reply":"ስለነገሩኝ አመሰግናለሁ።","actions":["talk"],"risk":"low"}');
      const r = await ai.reply({ mode: 'safe', messages: [user('ዛሬ ማታ ይገድለኛል ብሎ ዛተ')] });
      expect(r.risk).toBe('high');
      expect(r.actions[0]).toBe('urgent');
      expect(r.reply).toContain('991');
    });

    it('accepts JSON wrapped in a code fence', async () => {
      mockProvider('```json\n{"reply":"እሺ","actions":["inperson","bogus"]}\n```');
      const r = await ai.reply({ mode: 'safe', messages: [user('የት መሄድ እችላለሁ?')] });
      expect(r.actions).toEqual(['inperson']);
    });

    it('falls back safely when the provider fails, still showing hotlines in danger', async () => {
      mockProvider('error', 500);
      const r = await ai.reply({ mode: 'safe', messages: [user('ቢላ ይዞ እየዛተ ነው')] });
      expect(r.source).toBe('fallback');
      expect(r.actions[0]).toBe('urgent');
      expect(r.reply).toContain('7711');
    });

    it('falls back when no API key is set', async () => {
      delete process.env.ANTHROPIC_API_KEY;
      const r = await ai.reply({ mode: 'safe', messages: [user('ሰላም')] });
      expect(r.source).toBe('fallback');
    });
  });

  describe('languages', () => {
    it('reads the app language and defaults to Amharic', () => {
      expect(ai.validate({ mode: 'safe', lang: 'om', messages: [user('hi')] }).lang).toBe('om');
      expect(ai.validate({ mode: 'safe', lang: 'fr', messages: [user('hi')] }).lang).toBe('am');
      expect(ai.validate({ mode: 'safe', messages: [user('hi')] }).lang).toBe('am');
    });

    it('tells the model which language to reply in', async () => {
      const fn = vi.fn(async () => new Response(JSON.stringify({ content: [{ type: 'text', text: '{"reply":"I hear you.","actions":[],"risk":"low"}' }] })));
      vi.stubGlobal('fetch', fn);
      await ai.reply({ mode: 'safe', lang: 'en', messages: [user('I am scared')] });
      const body = JSON.parse((fn.mock.calls[0] as unknown as [string, { body: string }])[1].body);
      expect(JSON.stringify(body)).toContain('The app is set to English');
    });

    it('adds the hotline line in her language on danger (Afaan Oromoo)', async () => {
      mockProvider('{"reply":"Si dhaga\'eera.","actions":[],"risk":"low"}');
      const r = await ai.reply({ mode: 'safe', lang: 'om', messages: [user('Har\'a halkan na ajjeesa jedhe')] });
      expect(r.risk).toBe('high');
      expect(r.reply).toContain('bilbili');
    });

    it('falls back in her language (Tigrinya) and still catches Tigrinya danger words', async () => {
      mockProvider('error', 500);
      const r = await ai.reply({ mode: 'safe', lang: 'ti', messages: [user('ክቐትለኒ እዩ ኢሉ')] });
      expect(r.source).toBe('fallback');
      expect(r.actions[0]).toBe('urgent');
      expect(r.reply).toContain('ደውሊ');
    });
  });

  describe('reply (shop mode)', () => {
    it('never returns support actions', async () => {
      mockProvider('{"reply":"የጽጌረዳ ሽቶ ምርጥ ስጦታ ነው።","actions":["urgent"]}');
      const r = await ai.reply({ mode: 'shop', messages: [user('ለስጦታ ምን ይመክራሉ?')] });
      expect(r.actions).toEqual([]);
      expect(r.reply).toContain('ሽቶ');
    });
  });
});

describe('AiService.transcribe', () => {
  const ai = new AiService();
  const wav = Buffer.from('RIFF....WAVEfmt fake audio').toString('base64');

  beforeEach(() => { process.env.GEMINI_API_KEY = 'test-key'; });
  afterEach(() => vi.unstubAllGlobals());

  function mockGemini(text: string, status = 200) {
    const fn = vi.fn(async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status }));
    vi.stubGlobal('fetch', fn);
    return fn;
  }

  it('sends the audio inline to Gemini and returns the transcript', async () => {
    const fetchMock = mockGemini('{"transcript":"ባለቤቴ ዛሬ ማታ ይገድለኛል ብሏል"}');
    const r = await ai.transcribe({ audio: wav, mimeType: 'audio/wav' });
    expect(r).toEqual({ transcript: 'ባለቤቴ ዛሬ ማታ ይገድለኛል ብሏል', ok: true });
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body.contents[0].parts[0].inlineData).toEqual({ mimeType: 'audio/wav', data: wav });
  });

  it('passes the app language to Gemini as a hint', async () => {
    const fetchMock = mockGemini('{"transcript":"I need help"}');
    await ai.transcribe({ audio: wav, mimeType: 'audio/wav', lang: 'ti' });
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body.contents[0].parts[1].text).toContain('Tigrinya');
  });

  it('returns ok:false when nothing was heard', async () => {
    mockGemini('{"transcript":""}');
    expect(await ai.transcribe({ audio: wav, mimeType: 'audio/wav' })).toEqual({ transcript: '', ok: false });
  });

  it('returns ok:false (not a crash) when Gemini fails', async () => {
    mockGemini('x', 503);
    expect((await ai.transcribe({ audio: wav, mimeType: 'audio/wav' })).ok).toBe(false);
  });

  it('rejects non-audio and oversized input', async () => {
    await expect(ai.transcribe({ audio: wav, mimeType: 'text/html' })).rejects.toThrow(BadRequestException);
    await expect(ai.transcribe({ audio: 'A'.repeat(4_000_004), mimeType: 'audio/wav' })).rejects.toThrow(BadRequestException);
    await expect(ai.transcribe({ audio: 'not base64!', mimeType: 'audio/wav' })).rejects.toThrow(BadRequestException);
  });
});

describe('env handling', () => {
  it('tolerates spaces, quotes and trailing comments in .env values', async () => {
    const { envValue } = await import('./llm.js');
    process.env.X_TEST = '   "abc123"     # my key';
    expect(envValue('X_TEST')).toBe('abc123');
    process.env.X_TEST = '';
    expect(envValue('X_TEST')).toBeUndefined();
  });

  it('reports the provider error message without the request', async () => {
    process.env.AI_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'bad';
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { status: 'INVALID_ARGUMENT', message: 'API key not valid.' } }), { status: 400 })));
    const { callLlm } = await import('./llm.js');
    await expect(callLlm('s', [{ role: 'user', text: 'secret story' }])).rejects.toThrow(/400 — INVALID_ARGUMENT: API key not valid/);
    await expect(callLlm('s', [{ role: 'user', text: 'secret story' }])).rejects.not.toThrow(/secret story/);
    vi.unstubAllGlobals();
  });
});
