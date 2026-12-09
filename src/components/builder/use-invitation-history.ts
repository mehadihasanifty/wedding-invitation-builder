"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InvitationDraftData } from "@/components/builder/invitation-schema";

const HISTORY_LIMIT = 40;
type Snapshot = InvitationDraftData;

interface HistoryState { past: Snapshot[]; future: Snapshot[]; current: Snapshot }

export function useInvitationHistory(data: InvitationDraftData, applySnapshot: (data: InvitationDraftData) => void) {
  const history = useRef<HistoryState>({ past: [], future: [], current: structuredClone(data) });
  const [availability, setAvailability] = useState({ canUndo: false, canRedo: false });

  const refresh = useCallback(() => setAvailability(() => ({ canUndo: history.current.past.length > 0, canRedo: history.current.future.length > 0 })), []);

  useEffect(() => {
    const next = structuredClone(data);
    if (JSON.stringify(next) === JSON.stringify(history.current.current)) return;
    history.current.past = [...history.current.past.slice(-(HISTORY_LIMIT - 1)), history.current.current];
    history.current.current = next;
    history.current.future = [];
    refresh();
  }, [data, refresh]);

  const replaceHistory = useCallback((snapshot: InvitationDraftData) => {
    const copy = structuredClone(snapshot);
    history.current = { past: [], future: [], current: copy };
    refresh();
  }, [refresh]);

  const undo = useCallback(() => {
    const previous = history.current.past.pop();
    if (!previous) return;
    history.current.future.unshift(history.current.current);
    history.current.current = previous;
    applySnapshot(structuredClone(previous));
    refresh();
  }, [applySnapshot, refresh]);

  const redo = useCallback(() => {
    const next = history.current.future.shift();
    if (!next) return;
    history.current.past.push(history.current.current);
    history.current.current = next;
    applySnapshot(structuredClone(next));
    refresh();
  }, [applySnapshot, refresh]);

  return { ...availability, undo, redo, replaceHistory };
}
