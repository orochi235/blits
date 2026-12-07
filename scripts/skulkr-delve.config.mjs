import config from '../skulkr.config.mjs';

export default {
  ...config,
  saturate: { ...config.saturate, sources: ['codex'], matcher: 'codex', spotFix: 'hand' },
};
