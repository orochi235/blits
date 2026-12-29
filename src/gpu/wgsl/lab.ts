/** Linear sRGB to OKLab, as `labOf` reads it on the CPU. */
export const LAB_WGSL = /* wgsl */ `
fn blits_cbrt(x: f32) -> f32 { return sign(x) * pow(abs(x), 1.0 / 3.0); }
fn blits_cones(c: vec3f) -> vec3f {
  return vec3f(
    0.4122214708 * c.x + 0.5363325363 * c.y + 0.0514459929 * c.z,
    0.2119034982 * c.x + 0.6806995451 * c.y + 0.1073969566 * c.z,
    0.0883024619 * c.x + 0.2817188376 * c.y + 0.6299787005 * c.z,
  );
}
fn blits_lab(c: vec3f) -> vec3f {
  if (c.x == c.y && c.y == c.z) { return vec3f(blits_cbrt(c.x), 0.0, 0.0); }
  let cone = blits_cones(c);
  let l = blits_cbrt(cone.x);
  let m = blits_cbrt(cone.y);
  let s = blits_cbrt(cone.z);
  return vec3f(
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  );
}
`;

/** Compares packed colors without subtracting rounded OKLab lightnesses. */
export const LIGHT_DELTA_WGSL = /* wgsl */ `
fn blits_light_delta(layer: vec3f, base: vec3f) -> f32 {
  if (all(layer == base)) { return 0.0; }
  if (layer.x == layer.y && layer.y == layer.z && base.x == base.y && base.y == base.z) {
    return layer.x - base.x;
  }
  let l = blits_cones(layer);
  let b = blits_cones(base);
  let cl = vec3f(blits_cbrt(l.x), blits_cbrt(l.y), blits_cbrt(l.z));
  let cb = vec3f(blits_cbrt(b.x), blits_cbrt(b.y), blits_cbrt(b.z));
  let denominator = cl * cl + cl * cb + cb * cb;
  let delta = blits_cones(layer - base);
  let roots = delta / select(denominator, vec3f(1.0), denominator == vec3f(0.0));
  return 0.2104542553 * roots.x + 0.793617785 * roots.y - 0.0040720468 * roots.z;
}
`;
