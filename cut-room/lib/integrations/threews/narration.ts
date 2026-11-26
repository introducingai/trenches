import { normalizeSurgeryEventName, type SurgeryThreeWsEventName } from "./events";

export type AnimationCue = "idle" | "wave" | "laugh" | "taunt" | "facepalm" | "celebrate" | "defeated" | "pray";

const lines: Record<SurgeryThreeWsEventName, { line: string; animationCue: AnimationCue }> = {
  "surgery.room_created": { line: "Operating theater initialized.", animationCue: "wave" },
  "surgery.player_joined": { line: "Another operator scrubbed in.", animationCue: "wave" },
  "surgery.battle_started": { line: "Scalpels up. The clock is bleeding.", animationCue: "taunt" },
  "surgery.mutation_revealed": {
    line: "Mutation incoming. The patient is rejecting clean design.",
    animationCue: "facepalm",
  },
  "surgery.submission_received": {
    line: "Specimen received. It may still be contagious.",
    animationCue: "laugh",
  },
  "surgery.voting_started": {
    line: "Blind judgment begins. Place your medals carefully.",
    animationCue: "pray",
  },
  "surgery.vote_received": { line: "Medal grafted. The chart twitched.", animationCue: "taunt" },
  "surgery.results_revealed": { line: "Results revealed. Nobody leaves clean.", animationCue: "laugh" },
  "surgery.winner_declared": { line: "Winner declared. Malpractice successful.", animationCue: "celebrate" },
};

export function generateHostLine(
  eventType: string,
  payload: Record<string, unknown> = {},
  hostPersonality = "ritual arcade surgeon",
) {
  const event = normalizeSurgeryEventName(eventType);
  if (!event) return { line: "The host stares at an unknown symptom.", animationCue: "idle" as AnimationCue };
  const template = lines[event];
  if (event === "surgery.winner_declared" && typeof payload.winnerAlias === "string") {
    return {
      line: `Winner declared. ${payload.winnerAlias} made malpractice look useful.`,
      animationCue: template.animationCue,
    };
  }
  if (event === "surgery.mutation_revealed" && typeof payload.mutationRule === "string") {
    return {
      line: `Mutation incoming. ${payload.mutationRule}`,
      animationCue: template.animationCue,
    };
  }
  if (hostPersonality.toLowerCase().includes("grim") && event === "surgery.submission_received") {
    return { line: "Specimen received. Prognosis: expensive.", animationCue: "taunt" as AnimationCue };
  }
  return template;
}
