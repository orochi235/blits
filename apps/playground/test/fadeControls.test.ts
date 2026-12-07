import { FADE, FADE_AUTO, fadeNodes, fadeOptions } from '@pg/app/FadeControls';
import { f, resolveConfigSchema } from '@weasel-js/labkit';
import { expect, it } from 'vitest';
import { subjects } from './helpers';

it('leaves fade defaults out and refuses to fade a missing selected subject', () => {
  const auto = new Set(FADE_AUTO);
  expect(fadeOptions({ ...FADE, one: true }, auto, undefined)).toBeNull();
  expect(fadeOptions({ ...FADE, one: true }, auto, subjects[0])).toEqual({ subject: subjects[0] });
  expect(fadeOptions({ ...FADE, when: 'rest' }, auto, undefined)).toEqual({ at: 'rest' });
  expect(fadeOptions({ ...FADE, when: 'rest' }, new Set(), undefined)).toEqual({
    over: FADE.over,
    at: 'rest',
    deadline: FADE.deadline,
  });
});

it('offers auto mode on both fields with engine defaults', () => {
  const schema = resolveConfigSchema(
    f.schema({
      fade: fadeNodes({ whole: false, picked: true, one: false, onFade() {}, onRise() {} }),
    }),
  );
  expect(schema.group.children.fade).toMatchObject({
    children: { over: { auto: {} }, deadline: { auto: {} } },
  });
});

it('keeps the subject mode reversible while its fade and rise are unavailable', () => {
  const schema = resolveConfigSchema(
    f.schema({
      fade: fadeNodes({ whole: false, picked: false, one: true, onFade() {}, onRise() {} }),
    }),
  );
  expect(schema.enableIf?.get('fade.one')?.({})).toBe(true);
  expect(schema.enableIf?.get('fade.act.fade')?.({})).toBe(false);
  expect(schema.enableIf?.get('fade.act.rise')?.({})).toBe(false);
});
