'use strict';

/*
 * Server-side provider boundary for Kanton Zug 3D.
 * Never load this module in the browser or place provider keys in the itch.io ZIP.
 */
const PROVIDERS = Object.freeze({
  openai: Object.freeze({
    keyEnv: 'OPENAI_API_KEY',
    endpoint: 'https://api.openai.com/v1/responses',
    modelEnv: 'OPENAI_MODEL'
  })
});

function resolveConfig(env = process.env) {
  const provider = String(env.AI_PROVIDER || 'openai').toLowerCase();
  const definition = PROVIDERS[provider];
  if (!definition) throw new Error('Unsupported AI_PROVIDER: ' + provider);
  return {
    provider,
    endpoint: definition.endpoint,
    apiKey: String(env[definition.keyEnv] || ''),
    model: String(env[definition.modelEnv] || ''),
    configured: Boolean(env[definition.keyEnv] && env[definition.modelEnv]),
    keyEnv: definition.keyEnv,
    modelEnv: definition.modelEnv
  };
}

function getStatus(env = process.env) {
  const config = resolveConfig(env);
  return Object.freeze({
    provider: config.provider,
    configured: config.configured,
    model: config.model || null,
    secretSource: 'server_environment',
    secretExposed: false
  });
}

async function respond(options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const config = resolveConfig(env);
  if (!config.apiKey) throw new Error(config.keyEnv + ' is not configured.');
  if (!config.model) throw new Error(config.modelEnv + ' is not configured.');
  if (typeof fetchImpl !== 'function') throw new Error('Server fetch implementation is unavailable.');
  if (typeof options.input !== 'string' || !options.input.trim()) throw new TypeError('input must be a non-empty string.');

  const response = await fetchImpl(config.endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + config.apiKey
    },
    body: JSON.stringify({ model: config.model, input: options.input })
  });
  if (!response.ok) {
    // Do not forward provider response bodies: they may contain sensitive diagnostics.
    throw new Error('AI provider request failed with HTTP ' + response.status + '.');
  }
  const payload = await response.json();
  const text = typeof payload.output_text === 'string'
    ? payload.output_text
    : (Array.isArray(payload.output) ? payload.output.flatMap(item => item.content || []).filter(item => item.type === 'output_text').map(item => item.text || '').join('\n') : '');
  return { provider: config.provider, model: config.model, text };
}

module.exports = Object.freeze({ resolveConfig, getStatus, respond });
