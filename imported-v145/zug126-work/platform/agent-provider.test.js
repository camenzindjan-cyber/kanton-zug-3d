'use strict';
const assert = require('node:assert/strict');
const provider = require('./agent-provider');

async function main() {
  assert.equal(provider.getStatus({ AI_PROVIDER: 'openai' }).configured, false);
  assert.equal(provider.getStatus({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test-secret', OPENAI_MODEL: 'test-model' }).configured, true);
  assert.equal(provider.getStatus({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test-secret', OPENAI_MODEL: 'test-model' }).secretExposed, false);
  assert.throws(() => provider.resolveConfig({ AI_PROVIDER: 'unknown' }), /Unsupported AI_PROVIDER/);
  await assert.rejects(() => provider.respond({ env: {}, input: 'test', fetchImpl: async () => ({ ok: true, json: async () => ({}) }) }), /OPENAI_API_KEY is not configured/);

  let request;
  const result = await provider.respond({
    env: { AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test-secret', OPENAI_MODEL: 'test-model' },
    input: 'status check',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ output_text: 'ready' }) };
    }
  });
  assert.equal(request.url, 'https://api.openai.com/v1/responses');
  assert.equal(request.options.headers.authorization, 'Bearer test-secret');
  assert.equal(result.text, 'ready');
  assert.equal(result.model, 'test-model');
  process.stdout.write('AI provider adapter: 9 assertions passed.\n');
}

main().catch(error => { process.stderr.write(String(error.stack || error) + '\n'); process.exitCode = 1; });
