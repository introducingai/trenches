import assert from "node:assert/strict";
import test from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { useBattle } from "../lib/game/use-battle.ts";

test("room polling does not stall the countdown, creation clock, or resume", async (t) => {
  const start = Date.UTC(2026, 0, 1);
  t.mock.timers.enable({ apis: ["Date", "setInterval", "setTimeout"], now: start });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  t.after(() => {
    if (supabaseUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
  });

  // No elements are rendered. React only needs an event target for the root.
  const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const window = Object.assign(new EventTarget(), {
    document,
    HTMLIFrameElement: class {},
    localStorage: { getItem: () => null, setItem() {} },
    setInterval, clearInterval, setTimeout, clearTimeout,
  });
  Object.assign(globalThis, { document, window, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(Object.assign(new EventTarget(), { nodeType: 1, tagName: "DIV", ownerDocument: document }));
  t.after(async () => {
    await act(async () => root.unmount());
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  const startsAt = start + 5000;
  const mutationAt = startsAt + 3000;
  const requests = t.mock.method(globalThis, "fetch", async () => Response.json({
    battle: {
      id: "room",
      status: Date.now() < startsAt ? "countdown" : "creating",
      startsAt: new Date(startsAt).toISOString(),
      mutationRevealsAt: new Date(mutationAt).toISOString(),
      endsAt: new Date(mutationAt + 30000).toISOString(),
    },
  }));

  let room;
  function Observer() {
    room = useBattle("ROOM12");
    return null;
  }
  await act(async () => root.render(createElement(Observer)));
  await act(async () => t.mock.timers.tick(0));
  assert.equal(room.phase, "countdown");

  // Flush each poll before the next interval, as the browser does.
  for (let elapsed = 0; elapsed < 5500; elapsed += 50) {
    await act(async () => t.mock.timers.tick(50));
  }
  assert.ok(requests.mock.callCount() >= 9, "expected fresh bundles every 650 ms");
  assert.equal(room.phase, "creating");
  assert.equal(room.now, start + 5000);

  t.mock.timers.setTime(mutationAt + 500);
  await act(async () => window.dispatchEvent(new Event("pageshow")));
  assert.equal(room.now, mutationAt + 500);
  assert.equal(room.phase, "mutation_revealed");
});
