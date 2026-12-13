/**
 * Tier S #4 — Zero-Server Shareable Brief Link (URL #hash fragment).
 * Encodes a clean, read-only snapshot of the draft brief into `#brief=...`.
 *
 * Privacy guarantee (F38):
 *   - URL fragments (`#...`) are never transmitted in HTTP requests by browsers.
 *   - Uses native CompressionStream('deflate-raw') when available (`z1.`),
 *     with a deterministic pure-JS UTF-8 Base64URL fallback (`u1.`).
 *   - Zero server, zero database, zero accounts, zero network calls.
 */

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url) {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/')
    + '==='.slice((b64url.length + 3) % 4);
  if (typeof atob === 'function') {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function buildSharePayload(analysis) {
  if (!analysis || !analysis.brief) return null;
  return {
    v: 1,
    clarity: Number(analysis.clarity) || 0,
    templateId: String(analysis.templateId || 'general'),
    threadCount: Array.isArray(analysis.thread) ? analysis.thread.length : 1,
    fields: analysis.brief.fields.map((f) => ({
      id: String(f.id || ''),
      label: String(f.label || ''),
      value: f.value ? String(f.value) : null,
      status: f.status === 'confirmed' ? 'confirmed' : 'tbc',
      source: String(f.source || 'client'),
      edited: Boolean(f.edited),
    })),
    checklist: (analysis.checklist || []).map((c) => ({
      label: String(c.label || ''),
      done: Boolean(c.done),
      source: String(c.source || 'client'),
    })),
    questions: (analysis.questions || []).map((q) => ({
      text: String(q.text || ''),
      priority: String(q.priority || 'medium'),
      answered: Boolean(q.answered),
      answerQuote: q.answerQuote ? String(q.answerQuote) : null,
    })),
  };
}

// Decline oversized exports instead of silently truncating their contents.
function fits(p) {
  return p.fields.length <= 12 && p.checklist.length <= 40 && p.questions.length <= 20
    && p.fields.every(f => !f.value || f.value.length <= 2000)
    && p.checklist.every(c => c.label.length <= 200)
    && p.questions.every(q => q.text.length <= 300 && (!q.answerQuote || q.answerQuote.length <= 300));
}

function fragment(version, bytes) {
  const token = bytesToBase64Url(bytes);
  return token.length <= 32000 ? '#brief=' + version + '.' + token : '';
}

function validatePayload(obj) {
  if (!obj || typeof obj !== 'object' || obj.v !== 1) return null;
  if (!Array.isArray(obj.fields) || !Array.isArray(obj.checklist) || !Array.isArray(obj.questions)) {
    return null;
  }
  return {
    v: 1,
    clarity: Math.max(0, Math.min(100, Number(obj.clarity) || 0)),
    templateId: String(obj.templateId || 'general').slice(0, 32),
    threadCount: Math.max(1, Math.min(50, Number(obj.threadCount) || 1)),
    fields: obj.fields.slice(0, 12).map((f) => ({
      id: String(f.id || '').slice(0, 40),
      label: String(f.label || '').slice(0, 80),
      value: typeof f.value === 'string' && f.value.trim() ? f.value.slice(0, 2000) : null,
      status: f.status === 'confirmed' && f.value ? 'confirmed' : 'tbc',
      source: String(f.source || 'client').slice(0, 20),
      edited: Boolean(f.edited),
    })),
    checklist: obj.checklist.slice(0, 40).map((c) => ({
      label: String(c.label || '').slice(0, 200),
      done: Boolean(c.done),
      source: String(c.source || 'client').slice(0, 20),
    })),
    questions: obj.questions.slice(0, 20).map((q) => ({
      text: String(q.text || '').slice(0, 300),
      priority: ['high', 'medium', 'low'].includes(q.priority) ? q.priority : 'medium',
      answered: Boolean(q.answered),
      answerQuote: typeof q.answerQuote === 'string' ? q.answerQuote.slice(0, 300) : null,
    })),
  };
}

/** Synchronous pure-JS UTF-8 Base64URL encoding (`#brief=u1.<token>`). */
export function encodeBriefHashSync(analysis) {
  const payload = buildSharePayload(analysis);
  if (!payload || !fits(payload)) return '';
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return fragment('u1', bytes);
}

export function decodeBriefHashSync(hashStr) {
  const cleaned = String(hashStr || '').replace(/^#/, '');
  if (!cleaned.startsWith('brief=u1.')) return null;
  try {
    const token = cleaned.slice('brief=u1.'.length);
    if (!token || token.length > 32000) return null;
    const bytes = base64UrlToBytes(token);
    const json = new TextDecoder().decode(bytes);
    return validatePayload(JSON.parse(json));
  } catch {
    return null;
  }
}

/** Compressed URL hash (`#brief=z1.<deflate-base64url>`) with sync fallback. */
export async function encodeBriefHash(analysis) {
  const payload = buildSharePayload(analysis);
  if (!payload || !fits(payload)) return '';
  const rawBytes = new TextEncoder().encode(JSON.stringify(payload));

  if (rawBytes.length > 262144) return '';
  if (typeof CompressionStream === 'function') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return fragment('z1', new Uint8Array(buf));
    } catch {
      return fragment('u1', rawBytes);
    }
  }
  return fragment('u1', rawBytes);
}

export async function decodeBriefHash(hashStr) {
  const cleaned = String(hashStr || '').replace(/^#/, '');
  if (!cleaned.startsWith('brief=')) return null;
  if (cleaned.startsWith('brief=u1.')) return decodeBriefHashSync(cleaned);
  if (!cleaned.startsWith('brief=z1.')) return null;

  if (typeof DecompressionStream !== 'function') return null;
  try {
    const token = cleaned.slice('brief=z1.'.length);
    if (!token || token.length > 32000) return null;
    const compressed = base64UrlToBytes(token);
    const ds = new DecompressionStream('deflate-raw');
    const reader = new Blob([compressed]).stream().pipeThrough(ds).getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let json = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 262144) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
    json += decoder.decode();
    return validatePayload(JSON.parse(json));
  } catch {
    return null;
  }
}
