export type DeepFryLevel = 0 | 1 | 2 | 3;

export const DEEP_FRY_PRESETS: Array<{
  level: DeepFryLevel;
  label: string;
  description: string;
}> = [
  { level: 0, label: "Clean", description: "Original colors" },
  { level: 1, label: "Crispy", description: "Punchy and warm" },
  { level: 2, label: "Burnt", description: "Posterized and noisy" },
  { level: 3, label: "Nuclear", description: "Maximum internet damage" },
];

const SETTINGS = {
  1: { block: 1, brightness: 1.03, contrast: 1.24, noise: 5, saturation: 1.65, shift: 0, step: 20, tear: 0 },
  2: { block: 2, brightness: 1.06, contrast: 1.62, noise: 14, saturation: 2.75, shift: 2, step: 34, tear: 4 },
  3: { block: 1, brightness: 1.2, contrast: 2.2, noise: 62, saturation: 1.9, shift: 1, step: 8, tear: 0 },
} as const;

export function deepFryCssFilter(level: DeepFryLevel) {
  if (level === 0) return "none";
  const settings = SETTINGS[level];
  return `contrast(${settings.contrast}) saturate(${settings.saturation}) brightness(${settings.brightness})`;
}

function clamp(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function noiseAt(x: number, y: number, channel: number) {
  const hash = Math.sin((x + 17) * 12.9898 + (y + 31) * 78.233 + channel * 37.719) * 43758.5453;
  return (hash - Math.floor(hash)) * 2 - 1;
}

function sourceIndex(width: number, height: number, x: number, y: number) {
  const safeX = Math.max(0, Math.min(width - 1, x));
  const safeY = Math.max(0, Math.min(height - 1, y));
  return (safeY * width + safeX) * 4;
}

function nuclearChannel(
  channelValue: number,
  luminance: number,
  x: number,
  y: number,
  channel: number,
) {
  // Nuclear is distressed photocopy damage: bleach paper/highlights, retain a
  // little color, crush the ink, then erode it with fine monochrome grain.
  const highlight = Math.max(0, Math.min(1, (luminance - 58) / 154));
  let value = luminance + (channelValue - luminance) * SETTINGS[3].saturation;
  value = (value - 128) * SETTINGS[3].contrast + 128;
  value *= SETTINGS[3].brightness;
  value = Math.min(value, 228);
  value += (255 - value) * highlight * 0.7;

  if (luminance < 92) {
    value = (value - 128) * 1.18 + 102;
  }

  const monoGrain = noiseAt(x, y, 41) * SETTINGS[3].noise;
  const fineGrain = noiseAt(x * 3, y * 3, channel + 7) * 5;
  value += monoGrain + fineGrain;

  // Sparse, irregular toner loss and ink flecks. The shared noise seed keeps
  // these marks neutral instead of producing a coloured digital checkerboard.
  const speckle = noiseAt(x, y, 53);
  if (speckle > 0.72) value = 255;
  else if (speckle < -0.72) value *= 0.04;

  return clamp(Math.round(value / SETTINGS[3].step) * SETTINGS[3].step);
}

export function deepFryPixels(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  level: DeepFryLevel,
) {
  const output = new Uint8ClampedArray(source);
  if (level === 0) return output;

  const settings = SETTINGS[level];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;

      if (level === 3) {
        const redIndex = sourceIndex(width, height, x + settings.shift, y);
        const greenIndex = sourceIndex(width, height, x, y);
        const blueIndex = sourceIndex(width, height, x - settings.shift, y);
        const red = source[redIndex];
        const green = source[greenIndex + 1];
        const blue = source[blueIndex + 2];
        const luminance = red * 0.299 + green * 0.587 + blue * 0.114;

        output[index] = nuclearChannel(red, luminance, x, y, 0);
        output[index + 1] = nuclearChannel(green, luminance, x, y, 1);
        output[index + 2] = nuclearChannel(blue, luminance, x, y, 2);
        continue;
      }

      const band = Math.floor(y / 11);
      const bandSignal = noiseAt(0, band, 11);
      const tear = settings.tear && Math.abs(bandSignal) > 0.78
        ? Math.round(bandSignal * settings.tear)
        : 0;
      const sampleX = Math.floor((x + tear) / settings.block) * settings.block;
      const sampleY = Math.floor(y / settings.block) * settings.block;
      const redIndex = sourceIndex(width, height, sampleX + settings.shift, sampleY);
      const greenIndex = sourceIndex(width, height, sampleX, sampleY);
      const blueIndex = sourceIndex(width, height, sampleX - settings.shift, sampleY);
      const red = source[redIndex];
      const green = source[greenIndex + 1];
      const blue = source[blueIndex + 2];
      const luminance = red * 0.299 + green * 0.587 + blue * 0.114;
      const channels = [red, green, blue];

      for (let channel = 0; channel < 3; channel += 1) {
        let value = luminance + (channels[channel] - luminance) * settings.saturation;
        value = (value - 128) * settings.contrast + 128;
        value *= settings.brightness;
        const blockNoise = noiseAt(Math.floor(x / settings.block), Math.floor(y / settings.block), channel + 4);
        const grain = noiseAt(x, y, channel);
        value += blockNoise * settings.noise * 0.35;
        value += grain * settings.noise * 0.65;

        value = Math.round(value / settings.step) * settings.step;
        output[index + channel] = clamp(value);
      }
    }
  }
  return output;
}

export function deepFryCanvas(canvas: HTMLCanvasElement, level: DeepFryLevel) {
  if (level === 0) return canvas;
  const output = document.createElement("canvas");
  output.width = canvas.width;
  output.height = canvas.height;
  const context = output.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas;
  context.drawImage(canvas, 0, 0);
  const image = context.getImageData(0, 0, output.width, output.height);
  image.data.set(deepFryPixels(image.data, output.width, output.height, level));
  context.putImageData(image, 0, 0);
  return output;
}
