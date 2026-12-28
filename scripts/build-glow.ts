/**
 * Bakes the lime light behind the phone (see LimeGlow.tsx) into small transparent images.
 * Run with: npm run build:glow
 *
 * Colour is always the brand lime (#ccff33); only the transparency changes. The shapes are soft, so
 * small textures stretched by the GPU look the same as full-size gradients and cost almost nothing.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const LIME = [204, 255, 51];
const OUT = join(process.cwd(), "public", "glow");
type Stop = [at: number, alpha: number];

/** Linear interpolation between gradient stops, clamped at both ends (like a CSS gradient). */
function ramp(stops: Stop[], v: number) {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [a, from] = stops[i - 1];
    const [b, to] = stops[i];
    if (v <= b) return from + ((to - from) * (v - a)) / (b - a);
  }
  return stops[stops.length - 1][1];
}

/** `alpha` gets the distance from the center (1 = the edge) and the angle in degrees from the top, clockwise. */
async function bake(name: string, size: number, alpha: (r: number, deg: number) => number) {
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5) / size) * 2 - 1;
      const dy = ((y + 0.5) / size) * 2 - 1;
      const r = Math.hypot(dx, dy);
      const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      px.set([...LIME, Math.round(255 * (r >= 1 ? 0 : alpha(r, deg)))], (y * size + x) * 4);
    }
  }
  const file = join(OUT, `${name}.webp`);
  const { size: bytes } = await sharp(px, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 100, exact: true, effort: 6 })
    .toFile(file);
  console.log(`${name}.webp  ${size}px  ${(bytes / 1024).toFixed(1)} KB`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const core: Stop[] = [[0, 1], [0.26, 0.92], [0.52, 0.5], [0.76, 0.16], [1, 0]];
  const blob: Stop[] = [[0, 0.85], [0.55, 0.3], [1, 0]];
  const rays: Stop[] = [[0, 0], [35, 0.55], [80, 0], [140, 0.45], [200, 0], [270, 0.5], [330, 0]];
  const fade: Stop[] = [[0.3, 1], [0.6, 0.5], [1, 0]];
  // The core is a plain circle, so turning it changes nothing: it shares the rays' image, which
  // saves a whole screen-sized layer. The rays reach 24% further out than the core. Stacking two
  // layers of one colour gives 1 - (1 - a)(1 - b), in any order.
  await bake("lime-light", 512, (r, deg) => 1 - (1 - ramp(core, r * 1.24)) * (1 - ramp(rays, deg) * ramp(fade, r)));
  await bake("lime-blob", 256, (r) => ramp(blob, r));
}

main();
