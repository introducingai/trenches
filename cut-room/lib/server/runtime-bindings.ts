export type D1PreparedStatement = {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<unknown>;
};

export type D1Binding = {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown>;
};

export type StoredImage = {
  body: ReadableStream<Uint8Array> | null;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
};

export type R2Binding = {
  put(
    key: string,
    value: Uint8Array,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>;
  get(key: string): Promise<StoredImage | null>;
  delete(key: string): Promise<void>;
};

export type RuntimeBindings = {
  DB?: D1Binding;
  BUCKET?: R2Binding;
};

const runtime = globalThis as typeof globalThis & {
  __MEME_SURGERY_BINDINGS__?: RuntimeBindings;
};

/**
 * Vinext receives Cloudflare bindings at the Worker entry point. Keep the
 * immutable deployment bindings on the isolate global so route modules can
 * read them without importing the Cloudflare-only `cloudflare:workers`
 * protocol (which is intentionally unavailable to Node artifact validators).
 */
export function setRuntimeBindings(bindings: RuntimeBindings) {
  runtime.__MEME_SURGERY_BINDINGS__ = bindings;
}

export function getRuntimeBindings() {
  return runtime.__MEME_SURGERY_BINDINGS__ ?? {};
}
