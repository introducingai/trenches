import type { BattleEvent } from "./skill-service";

export function serializeSseEvent(eventName: string, data: unknown) {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}

export function serializeBattleEvent(event: BattleEvent) {
  return serializeSseEvent("surgery.event", event);
}
