import { NextResponse } from "next/server";
import {
  eventNarrationSeed,
  normalizeSurgeryEventName,
  type SurgeryThreeWsEventName,
} from "@/lib/integrations/threews/events";

const eventLines: Record<SurgeryThreeWsEventName, string[]> = {
  "surgery.room_created": [
    "Room created. The table is clean, which is already suspicious.",
    "A fresh operating room is open. Please contaminate responsibly.",
  ],
  "surgery.player_joined": [
    "Another operator scrubbed in. Confidence is not medically advised.",
    "New surgeon detected. The room just got less sterile.",
  ],
  "surgery.battle_started": [
    "Procedure started. Same kit, same clock, different disease.",
    "The clock is bleeding. Begin the remix incision.",
  ],
  "surgery.mutation_revealed": [
    "Mutation incoming. The patient is rejecting clean design.",
    "Protocol interrupt. The image has developed a second opinion.",
  ],
  "surgery.submission_received": [
    "Specimen received. It is legally an image now.",
    "Submission sealed. The tray is warmer than expected.",
  ],
  "surgery.voting_started": [
    "Voting has started. Blind medals, sharp hands.",
    "Masks down. Judge the specimens, not the surgeons.",
  ],
  "surgery.vote_received": [
    "Vote received. A medal has entered the bloodstream.",
    "Ballot logged. The chart twitched.",
  ],
  "surgery.results_revealed": [
    "Results revealed. The patient survived, but the culture did not.",
    "The sheet is off. Please do not make eye contact with the winning image.",
  ],
  "surgery.winner_declared": [
    "Winner declared. One surgeon leaves with the chart and the damage.",
    "The winning specimen has been archived for future symptoms.",
  ],
};

function pickLine(event: SurgeryThreeWsEventName, seed?: string) {
  const lines = eventLines[event];
  if (!seed) return lines[0];
  const total = Array.from(seed).reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return lines[total % lines.length];
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const input = body as { event?: string; type?: string; payload?: { battleId?: string; roomCode?: string } };
  const event = normalizeSurgeryEventName(input.event ?? input.type ?? "");
  if (!event) {
    return NextResponse.json(
      {
        error: "Unknown Meme Surgery event.",
        expected: "Use surgery.room_created, surgery.mutation_revealed, or another supported surgery.* hook.",
      },
      { status: 400 },
    );
  }

  const seed = `${input.payload?.battleId ?? ""}:${input.payload?.roomCode ?? ""}`;
  return NextResponse.json({
    event,
    voice: "meme-surgery-host",
    line: pickLine(event, seed),
    fallbackLine: eventNarrationSeed(event),
    maxLength: "short",
  });
}
