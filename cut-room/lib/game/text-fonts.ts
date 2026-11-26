import type { TextFontFamily } from "./types";

export const DEFAULT_TEXT_FONT: TextFontFamily = "Impact";

export const TEXT_FONT_OPTIONS: ReadonlyArray<{
  value: TextFontFamily;
  label: string;
  description: string;
  stack: string;
}> = [
  {
    value: "Impact",
    label: "Impact",
    description: "Classic meme",
    stack: "Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",
  },
  {
    value: "Arial",
    label: "Arial",
    description: "Clean sans",
    stack: "Arial, Helvetica, sans-serif",
  },
  {
    value: "Courier New",
    label: "Machine",
    description: "Arcade mono",
    stack: "'Courier New', Courier, monospace",
  },
];

export function textFontStack(fontFamily?: TextFontFamily) {
  return TEXT_FONT_OPTIONS.find((option) => option.value === fontFamily)?.stack
    ?? TEXT_FONT_OPTIONS[0].stack;
}

export function isTextFontFamily(value: unknown): value is TextFontFamily {
  return TEXT_FONT_OPTIONS.some((option) => option.value === value);
}
