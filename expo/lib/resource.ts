// A small shared cache: screens show what they have at once and refresh when they gain focus.
import { useFocusEffect } from "expo-router";
import { useCallback, useSyncExternalStore } from "react";

import { supabase } from "../integrations/supabase/client";

type State<T> = { data: T | undefined; error: boolean; loading: boolean };

const resets: (() => void)[] = [];
const refreshes: (() => void)[] = [];

/** Drops every cached list and loads again the ones on screen. For a change of whose data is shown. */
export function refreshAll() {
  for (const refresh of refreshes) refresh();
}

export function createResource<T>(fetcher: () => Promise<T>) {
  let state: State<T> = { data: undefined, error: false, loading: false };
  let run = 0;
  const listeners = new Set<() => void>();
  const publish = (next: Partial<State<T>>) => {
    state = { ...state, ...next };
    for (const notify of listeners) notify();
  };
  const subscribe = (notify: () => void) => {
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
    };
  };
  const read = () => state;

  async function reload() {
    const mine = ++run;
    publish({ loading: true });
    try {
      const data = await fetcher();
      if (mine === run) publish({ data, error: false, loading: false });
    } catch (error) {
      console.warn("[data] load failed", error);
      if (mine === run) publish({ error: true, loading: false });
    }
  }

  /** Writes a change into the cache at once, ahead of the next reload. */
  function update(change: (data: T) => T) {
    if (state.data !== undefined) {
      run++;
      publish({ data: change(state.data), loading: false });
    }
  }

  resets.push(() => {
    run++;
    publish({ data: undefined, error: false, loading: false });
  });

  refreshes.push(() => {
    run++;
    publish({ data: undefined, error: false, loading: false });
    if (listeners.size > 0) void reload();
  });

  function useResource() {
    const snapshot = useSyncExternalStore(subscribe, read, read);
    useFocusEffect(
      useCallback(() => {
        void reload();
      }, []),
    );
    return { ...snapshot, reload, update };
  }

  return { useResource, reload, update };
}

// One person's data must never show under the next sign-in.
let currentUser: string | undefined;
supabase.auth.onAuthStateChange((_event, session) => {
  const next = session?.user.id;
  if (next !== currentUser) {
    currentUser = next;
    for (const reset of resets) reset();
  }
});
