import assert from "node:assert/strict";
import test from "node:test";

test("renders the shared universe navigation and theme controls", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
  assert.match(html, /class="universe-brand"/);
  assert.match(html, /aria-label="The Trenches"/);
  assert.match(html, /name="theme-color" content="#181715"/);
  assert.match(html, /meme-surgery-theme/);
  assert.match(html, /Switch to light mode/);
});
