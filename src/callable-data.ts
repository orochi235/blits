const classSource = /^class\b/;
export const isClass = (fn: object): boolean =>
  Object.hasOwn(fn, 'prototype') && classSource.test(Function.prototype.toString.call(fn));

/**
 * The data a callable carries for its holder, apart from the usual properties given to every
 * function. Its `prototype` and accessors are code, as an instance's prototype is, and a class's
 * statics belong to the class: a state that names it no more holds them than an instance does.
 */
export function* callableData(fn: object): Generator<[PropertyKey, PropertyDescriptor]> {
  if (isClass(fn)) return;
  for (const key of Reflect.ownKeys(fn)) {
    if (
      key === 'length' ||
      key === 'name' ||
      key === 'arguments' ||
      key === 'caller' ||
      key === 'prototype'
    )
      continue;
    const descriptor = Object.getOwnPropertyDescriptor(fn, key) as PropertyDescriptor;
    if ('value' in descriptor) yield [key, descriptor];
  }
}
