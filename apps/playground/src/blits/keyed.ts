export function without<T extends object, K extends keyof T>(o: T, key: K): Omit<T, K> {
  const { [key]: _, ...rest } = o;
  return rest;
}

type RequiredKeys<T> = T extends object
  ? keyof {
      [K in keyof T as string extends K
        ? never
        : number extends K
          ? never
          : symbol extends K
            ? never
            : object extends Pick<T, K>
              ? never
              : K]: T[K];
    }
  : never;

/** `o` with `key` set to `value`, or without the key when `value` is undefined. */
export function withKey<T extends object, K extends keyof T>(
  o: T,
  key: K,
  value: (NoInfer<T[K]> | undefined) &
    (RequiredKeys<T> & NoInfer<K> extends never ? unknown : NonNullable<unknown> | null),
): T {
  // The signature permits deletion only where T does not require the key.
  return value === undefined ? (without(o, key) as T) : { ...o, [key]: value };
}
