import { PassThrough, Writable } from 'node:stream';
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

test('rejects when a blocked stream closes before draining', async () => {
  const out = new Writable({ highWaterMark: 1, write() {} });
  const rec = createRecorder(out, 100);
  rec.write({ f: 0 });
  expect(out.writableNeedDrain).toBe(true);
  const drained = rec.drain();
  out.destroy();
  await expect(drained).rejects.toMatchObject({ code: 'ERR_STREAM_PREMATURE_CLOSE' });
  await expect(rec.end()).rejects.toMatchObject({ code: 'ERR_STREAM_PREMATURE_CLOSE' });
});

test('observes asynchronous stream errors even below the high-water mark', async () => {
  const error = new Error('sink could not write');
  const out = new Writable({
    write(_chunk, _enc, done) {
      setImmediate(() => done(error));
    },
  });
  const rec = createRecorder(out, 100);
  rec.write({ f: 0 });
  expect(out.writableNeedDrain).toBe(false);
  await rec.drain();
  await new Promise<void>((resolve) => setImmediate(resolve));
  await expect(rec.drain()).rejects.toBe(error);
  await expect(rec.end()).rejects.toBe(error);
});

test('finishes writing a duplex before its readable side is consumed', async () => {
  const out = new PassThrough();
  const rec = createRecorder(out, 100);
  rec.write({ f: 0 });
  await rec.end();
  expect(out.read()?.toString()).toBe('{"f":0}\n');
}, 1000);

test('ending a recorder twice removes its completion listeners', async () => {
  const { out } = sink();
  const counts = () =>
    ['error', 'finish', 'close', 'end', 'drain'].map((event) => out.listenerCount(event));
  const baseline = counts();
  const rec = createRecorder(out, 100);
  rec.write({ f: 0 });
  await rec.end();
  await rec.end();
  expect(counts()).toEqual(baseline);
});

test('rejects values that do not serialize to JSON', async () => {
  const { out, text } = sink();
  const rec = createRecorder(out, 100);
  expect(() => rec.write(undefined)).toThrow(TypeError);
  expect(() => rec.write(Symbol('record'))).toThrow(TypeError);
  rec.write(null);
  await rec.end();
  expect(text()).toBe('null\n');
});

test('does not write a cap marker larger than the remaining limit', async () => {
  const { out, text } = sink();
  let caps = 0;
  const rec = createRecorder(out, 10, () => caps++);
  rec.write({ f: 0 });
  rec.write({ f: 1 }, 1);
  await rec.end();
  expect(text()).toBe('');
  expect(caps).toBe(1);
});
