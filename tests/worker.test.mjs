import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';
const fields = { name: 'Client Test', phone: '0621162315', email: 'client@example.com', city: 'Nantes', project: 'Électricité', message: 'Installation de prises.', consent: '1', website: '' };
function setup(overrides = {}, options = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...fields, ...overrides })) form.set(key, value);
  if (options.photos) for (const photo of options.photos) form.append('photos[]', photo);
  const sent = [];
  const env = { ASSETS: { fetch: async () => new Response('asset') }, QUOTE_RATE_LIMITER: { limit: async () => ({ success: !options.limited }) }, EMAIL: { send: async value => { if (options.emailError) throw new Error('provider'); sent.push(value); } } };
  const request = new Request('https://naonedatelier.fr/api/devis', { method: 'POST', body: form, headers: { Origin: options.origin ?? 'https://naonedatelier.fr', Accept: 'application/json' } });
  return { request, env, sent };
}
test('valid request sends email with reply address and photo', async () => {
  const context = setup({}, { photos: [new File(['photo'], 'test.jpg', { type: 'image/jpeg' })] });
  const result = await worker.fetch(context.request, context.env);
  assert.equal(result.status, 200); assert.equal(context.sent.length, 1);
  assert.equal(context.sent[0].replyTo, fields.email); assert.equal(context.sent[0].attachments.length, 1);
});
test('invalid fields and missing consent never send', async () => {
  for (const bad of [{ email: 'bad' }, { consent: '' }, { project: 'arbitrary' }, { message: '' }]) {
    const context = setup(bad); assert.equal((await worker.fetch(context.request, context.env)).status, 400); assert.equal(context.sent.length, 0);
  }
});
test('cross origin, spam and rate limits never send', async () => {
  for (const [fields, options, expected] of [[{}, { origin: 'https://other.example' }, 403], [{ website: 'spam' }, {}, 200], [{}, { limited: true }, 429]]) {
    const context = setup(fields, options); assert.equal((await worker.fetch(context.request, context.env)).status, expected); assert.equal(context.sent.length, 0);
  }
});
test('rejects unsupported and oversized photo files', async () => {
  for (const file of [new File(['x'], 'x.svg', { type: 'image/svg+xml' }), new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'x.jpg', { type: 'image/jpeg' })]) {
    const context = setup({}, { photos: [file] }); assert.equal((await worker.fetch(context.request, context.env)).status, 400); assert.equal(context.sent.length, 0);
  }
});
test('provider failure returns actionable error', async () => {
  const context = setup({}, { emailError: true }); const response = await worker.fetch(context.request, context.env);
  assert.equal(response.status, 503); assert.match((await response.json()).message, /06 21 16 23 15/);
});
test('static requests use assets, unsupported API methods fail', async () => {
  const context = setup(); assert.equal(await (await worker.fetch(new Request('https://naonedatelier.fr/'), context.env)).text(), 'asset');
  assert.equal((await worker.fetch(new Request('https://naonedatelier.fr/api/devis'), context.env)).status, 405);
});

test('email errors retain their diagnostic code without logging contact details', async () => {
  const context = setup();
  context.env.EMAIL.send = async () => { throw Object.assign(new Error('client@example.com: sender not verified'), { code: 'E_SENDER_NOT_VERIFIED' }); };
  const logs = [];
  const originalError = console.error;
  console.error = value => logs.push(JSON.parse(value));
  try {
    const response = await worker.fetch(context.request, context.env);
    assert.equal(response.status, 503);
    assert.deepEqual(logs, [{ event: 'quote_email_failed', code: 'E_SENDER_NOT_VERIFIED' }]);
    assert.doesNotMatch(JSON.stringify(logs), /client@example.com/);
  } finally { console.error = originalError; }
});
