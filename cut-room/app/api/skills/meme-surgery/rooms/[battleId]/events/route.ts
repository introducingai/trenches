import { getBattleEvents } from "@/lib/integrations/threews/skill-service";
import { serializeBattleEvent, serializeSseEvent } from "@/lib/integrations/threews/sse";

type Params = Promise<{ battleId: string }>;

export async function GET(request: Request, { params }: { params: Params }) {
  const { battleId } = await params;
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      let closed = false;
      let cursor: { createdAt: string; id: string } | undefined;
      const seen = new Set<string>();
      const send = (value: string) => {
        if (!closed) controller.enqueue(encoder.encode(value));
      };
      const flush = async () => {
        try {
          const events = await getBattleEvents(battleId, cursor);
          for (const event of events) {
            if (seen.has(event.id)) continue;
            seen.add(event.id);
            cursor = { createdAt: event.createdAt, id: event.id };
            send(serializeBattleEvent(event));
          }
        } catch (cause) {
          send(serializeSseEvent("error", {
            message: cause instanceof Error ? cause.message : "Could not fetch battle events.",
          }));
        }
      };
      send(serializeSseEvent("ready", { battleId }));
      void flush();
      const poll = setInterval(() => {
        void flush();
      }, 1_500);
      const heartbeat = setInterval(() => {
        send(serializeSseEvent("heartbeat", { ok: true }));
      }, 15_000);
      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(poll);
        clearInterval(heartbeat);
        try {
          controller.close();
        } catch {
          // The client may have already closed the stream.
        }
      };
      request.signal.addEventListener("abort", cleanup, { once: true });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
