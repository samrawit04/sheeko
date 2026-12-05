// Thin provider layer: one function, three providers, plain fetch (no SDKs).
// Choose with AI_PROVIDER=anthropic | openai | gemini in backend/.env.

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export type Provider = 'anthropic' | 'openai' | 'gemini';

const DEFAULT_MODEL: Record<Provider, string> = {
  anthropic: 'claude-haiku-5-5',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-3.5-flash-lite',
};

const KEY_VAR: Record<Provider, string> = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY',
};

/** Reads an env var forgivingly: trims spaces, drops quotes and a trailing "# comment". */
export function envValue(name: string): string | undefined {
  const raw = process.env[name];
  if (raw === undefined) return undefined;
  const v = raw.replace(/\s+#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  return v || undefined;
}

export function llmConfig(override?: Provider) {
  const provider = (override ?? (envValue('AI_PROVIDER') ?? 'gemini').toLowerCase()) as Provider;
  if (!(provider in DEFAULT_MODEL)) throw new Error(`Unknown AI_PROVIDER "${provider}" (use anthropic, openai or gemini)`);
  const key = envValue(KEY_VAR[provider]);
  // AI_MODEL only applies to the chosen AI_PROVIDER, not to an override.
  const model = (!override && envValue('AI_MODEL')) || DEFAULT_MODEL[provider];
  return { provider, key, model, keyVar: KEY_VAR[provider] };
}

export async function callLlm(system: string, turns: ChatTurn[], signal?: AbortSignal, override?: Provider): Promise<string> {
  const { provider, key, model, keyVar } = llmConfig(override);
  if (!key) throw new Error(`${keyVar} is not set in backend/.env`);

  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model,
        max_tokens: 900,
        system,
        messages: turns.map((t) => ({ role: t.role, content: t.text })),
      }),
    });
    const data = (await ok(res)) as { content?: { type: string; text?: string }[] };
    return (data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  }

  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        max_tokens: 900,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, ...turns.map((t) => ({ role: t.role, content: t.text }))],
      }),
    });
    const data = (await ok(res)) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? '';
  }

  // gemini
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
      generationConfig: { maxOutputTokens: 900, responseMimeType: 'application/json' },
    }),
  });
  const data = (await ok(res)) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
}

async function ok(res: Response): Promise<unknown> {
  if (!res.ok) {
    // Include the provider's own error message (e.g. "API key not valid"), which
    // helps setup. Never include the request body: that holds her messages.
    let detail = '';
    try {
      const j = (await res.json()) as { error?: { message?: string; status?: string } | string };
      detail = typeof j.error === 'string' ? j.error : [j.error?.status, j.error?.message].filter(Boolean).join(': ');
    } catch {
      /* no JSON body */
    }
    throw new Error(`AI provider returned HTTP ${res.status}${detail ? ` — ${detail.slice(0, 300)}` : ''}`);
  }
  return res.json();
}

// ---------- Voice: Gemini speech-to-text ----------
// Always Gemini (good Amharic, accepts audio directly), whatever AI_PROVIDER is.

const TRANSCRIBE_PROMPT = `Transcribe this audio recording exactly as spoken.
- If the speech is Amharic, write it in Ge'ez script (ፊደል). Other languages: write them in their usual script.
- Do NOT translate, summarise, answer, correct or add anything.
- If there is no clear speech, return an empty transcript.
Return ONLY JSON: {"transcript": "<text>"}`;

export function voiceConfig() {
  return { key: envValue('GEMINI_API_KEY'), model: envValue('GEMINI_VOICE_MODEL') || 'gemini-3.5-flash-lite' };
}

const SPOKEN: Record<string, string> = { am: 'Amharic', en: 'English', om: 'Afaan Oromoo', ti: 'Tigrinya' };

export async function transcribeAudio(base64: string, mimeType: string, signal?: AbortSignal, lang = 'am'): Promise<string> {
  const hint = `\n- The app is set to ${SPOKEN[lang] ?? 'Amharic'}, so that is the most likely language, but transcribe whatever language is actually spoken. Amharic and Tigrinya: Ge'ez script. Afaan Oromoo: Latin script (Qubee).`;
  const { key, model } = voiceConfig();
  if (!key) throw new Error('GEMINI_API_KEY is not set in backend/.env');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data: base64 } }, { text: TRANSCRIBE_PROMPT + hint }] }],
      generationConfig: { maxOutputTokens: 800, temperature: 0, responseMimeType: 'application/json' },
    }),
  });
  const data = (await ok(res)) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const raw = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const j = JSON.parse(m[0]) as { transcript?: unknown };
      return typeof j.transcript === 'string' ? j.transcript.trim() : '';
    } catch {
      /* fall through */
    }
  }
  return raw.trim();
}
