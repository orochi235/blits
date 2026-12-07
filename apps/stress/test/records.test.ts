import { Writable } from 'node:stream';
import { createRecorder } from '@stress/records';
import { expect, test } from 'vitest';

const sink = () => {
  const chunks: Buffer[] = [];
  const out = new Writable({
    write(chunk: Buffer, _enc, done) {
      chunks.push(chunk);
      done();
    },
  });
  return { out, text: () => Buffer.concat(chunks).toString('utf8') };
};

test('keeps records and the cap marker within the cap, counted in bytes', async () => {
  const { out, text } = sink();
  let caps = 0;
  const rec = createRecorder(out, 200, () => caps++);
  rec.write({ host: 'ホスト名ホスト名ホスト名' });
  for (let f = 0; f < 20; f++) rec.write({ f, step: 0.1234 }, f);
  await rec.end();
  expect(Buffer.byteLength(text())).toBeLessThanOrEqual(200);
  expect(text()).toMatch(/\{"capped":\d+\}\n$/);
  expect(caps).toBe(1);
});
