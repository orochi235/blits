import { existsSync } from 'node:fs';

const file = ['../.scour/config.mjs', '../scour.config.mjs', '../skulkr.config.mjs']
  .map((path) => new URL(path, import.meta.url))
  .find((url) => existsSync(url));
const { default: config } = await import(file.href);

export default {
  ...config,
  saturate: { ...config.saturate, sources: ['codex'], matcher: 'codex', spotFix: 'hand' },
};
