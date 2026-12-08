/** Linear sRGB to OKLab, as `labOf` reads it on the CPU. */
export const LAB_WGSL = /* wgsl */ `
fn blits_cbrt(x: f32) -> f32 { return sign(x) * pow(abs(x), 1.0 / 3.0); }
fn blits_lab(c: vec3f) -> vec3f {
  if (c.x == c.y && c.y == c.z) { return vec3f(blits_cbrt(c.x), 0.0, 0.0); }
  let l = blits_cbrt(0.4122214708 * c.x + 0.5363325363 * c.y + 0.0514459929 * c.z);
  let m = blits_cbrt(0.2119034982 * c.x + 0.6806995451 * c.y + 0.1073969566 * c.z);
  let s = blits_cbrt(0.0883024619 * c.x + 0.2817188376 * c.y + 0.6299787005 * c.z);
  return vec3f(
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  );
}
`;
