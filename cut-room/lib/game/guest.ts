"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { GuestUser } from "./types";

const NAME_KEY = "meme-surgery:display-name";
const LOCAL_ID_KEY = "meme-surgery:guest-id";
const aliases = [
  "Surgeon",
  "GlitchDentist",
  "CursorPriest",
  "NullNurse",
  "PixelMedic",
  "PatchClerk",
  "ChartButcher",
  "PrinterOracle",
];

function makeName() {
  const alias = aliases[Math.floor(Math.random() * aliases.length)];
  const code = alias === "Surgeon"
    ? String(Math.floor(Math.random() * 1000)).padStart(3, "0")
    : String(Math.floor(Math.random() * 99) + 1);
  return `${alias}_${code}`;
}

function savedDisplayName(storage: Storage) {
  const saved = storage.getItem(NAME_KEY);
  if (saved?.includes("_")) return saved;
  const generated = makeName();
  storage.setItem(NAME_KEY, generated);
  return generated;
}

export async function ensureGuestUser(): Promise<GuestUser> {
  const supabase = getSupabaseBrowserClient();
  const identityStorage = window.localStorage;
  const displayName = savedDisplayName(identityStorage);

  if (!supabase) {
    let id = identityStorage.getItem(LOCAL_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      identityStorage.setItem(LOCAL_ID_KEY, id);
    }
    return { id, displayName };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  let user = sessionData.session?.user;
  if (!user) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) {
      throw new Error(error?.message ?? "Guest sign-in failed. Enable anonymous auth in Supabase.");
    }
    user = data.user;
  }

  const { error } = await supabase
    .from("users")
    .upsert({ id: user.id, display_name: displayName }, { onConflict: "id" });
  if (error) throw new Error(`Could not register guest: ${error.message}`);

  return { id: user.id, displayName };
}

export function setGuestDisplayName(displayName: string) {
  const trimmed = displayName.trim().replace(/\s+/g, " ").slice(0, 30);
  if (!trimmed) throw new Error("Choose a player name.");
  window.localStorage.setItem(NAME_KEY, trimmed);
  return trimmed;
}

const ROOM_SEAT_PREFIX = "meme-surgery:seat:";

export function saveRoomSeat(battleId: string, roomCode: string, seatToken: string) {
  window.localStorage.setItem(`${ROOM_SEAT_PREFIX}${battleId}`, seatToken);
  window.localStorage.setItem(`${ROOM_SEAT_PREFIX}${roomCode.toUpperCase()}`, seatToken);
}

export function getRoomSeat(idOrCode: string) {
  return window.localStorage.getItem(`${ROOM_SEAT_PREFIX}${idOrCode}`)
    ?? window.localStorage.getItem(`${ROOM_SEAT_PREFIX}${idOrCode.toUpperCase()}`);
}
