"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { ensureGuestUser } from "./guest";
import { deriveDisplayStatus, lifecycleNeedsSync } from "./lifecycle";
import { loadBattle, subscribeToBattle, synchronizeBattle } from "./service";
import type { BattleBundle, GuestUser } from "./types";

export function useBattle(roomCode: string) {
  const [bundle, setBundle] = useState<BattleBundle | null>(null);
  const [user, setUser] = useState<GuestUser | null>(null);
  const [bundleLoading, setBundleLoading] = useState(true);
  const [identityLoading, setIdentityLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const synchronizing = useRef(false);
  const requestSequence = useRef(0);
  const lastAppliedSequence = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current;
    try {
      const data = await loadBattle(roomCode);
      if (requestId < lastAppliedSequence.current) return;
      lastAppliedSequence.current = requestId;
      setBundle(data);
      setError(data ? null : "Battle not found.");
    } catch (cause) {
      if (requestId < lastAppliedSequence.current) return;
      setError(cause instanceof Error ? cause.message : "Could not load battle.");
    } finally {
      if (requestId >= lastAppliedSequence.current) setBundleLoading(false);
    }
  }, [roomCode]);

  const applyBundle = useCallback((next: BattleBundle) => {
    const requestId = ++requestSequence.current;
    lastAppliedSequence.current = requestId;
    setBundle(next);
    setBundleLoading(false);
    setError(null);
  }, []);

  useEffect(() => {
    let active = true;
    ensureGuestUser()
      .then((identity) => {
        if (active) {
          setUser(identity);
          setNow(new Date().getTime());
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Guest sign-in failed.");
      })
      .finally(() => {
        if (active) setIdentityLoading(false);
      });
    const initialRefresh = window.setTimeout(() => void refresh(), 0);
    return () => {
      active = false;
      window.clearTimeout(initialRefresh);
    };
  }, [refresh]);

  useEffect(() => {
    if (!bundle?.battle.id) return;
    return subscribeToBattle(bundle.battle.id, () => void refresh());
  }, [bundle?.battle.id, refresh]);

  useEffect(() => {
    const refreshWhenActive = () => {
      if (document.visibilityState !== "visible") return;
      setNow(Date.now());
      void refresh();
    };
    window.addEventListener("focus", refreshWhenActive);
    window.addEventListener("pageshow", refreshWhenActive);
    window.addEventListener("online", refreshWhenActive);
    document.addEventListener("visibilitychange", refreshWhenActive);
    return () => {
      window.removeEventListener("focus", refreshWhenActive);
      window.removeEventListener("pageshow", refreshWhenActive);
      window.removeEventListener("online", refreshWhenActive);
      document.removeEventListener("visibilitychange", refreshWhenActive);
    };
  }, [refresh]);

  const tick = useEffectEvent(() => {
    const instant = new Date();
    setNow(instant.getTime());
    if (!bundle || !user || synchronizing.current || !lifecycleNeedsSync(bundle.battle, instant)) return;
    synchronizing.current = true;
    void synchronizeBattle(bundle.battle)
      .then(refresh)
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : "Could not synchronize battle clock.");
      })
      .finally(() => {
        synchronizing.current = false;
      });
  });

  useEffect(() => {
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const phase = bundle ? deriveDisplayStatus(bundle.battle, new Date(now)) : null;
  const resolvedUser = user && bundle?.viewerUserId && bundle.viewerUserId !== user.id
    ? { ...user, id: bundle.viewerUserId }
    : user;

  return { applyBundle, bundle, user: resolvedUser, loading: bundleLoading || identityLoading, error, refresh, phase, now };
}
