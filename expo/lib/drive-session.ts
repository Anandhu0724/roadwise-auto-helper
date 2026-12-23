// The drive in progress. It lives outside any screen, so switching tabs doesn't stop it, and it is written to the
// phone every few seconds, so a drive cut short by the app closing can still be saved.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Location from "expo-location";
import { useSyncExternalStore } from "react";

import { addFix, startDrive, type Drive } from "./drive";

export type DriveSession = { vehicleId: string; drive: Drive; endedAt?: number };

type State = {
  /** Being recorded now. */
  active: DriveSession | null;
  /** Finished, or interrupted, and not saved yet. */
  unsaved: DriveSession | null;
};

const KEY = "automata.drive";
const AWAKE = "automata-drive";
let state: State = { active: null, unsaved: null };
let watcher: { remove(): void } | null = null;
let lastWrite = 0;
const listeners = new Set<() => void>();

function publish(next: Partial<State>) {
  state = { ...state, ...next };
  for (const notify of listeners) notify();
}

function write(session: DriveSession | null) {
  lastWrite = Date.now();
  void (session ? AsyncStorage.setItem(KEY, JSON.stringify(session)) : AsyncStorage.removeItem(KEY));
}

// A drive found on launch was interrupted: offer it for saving, ended at its last counted fix.
AsyncStorage.getItem(KEY).then(
  (raw) => {
    if (!raw || state.active || state.unsaved) return;
    try {
      const session = JSON.parse(raw) as DriveSession;
      const endedAt = session.endedAt ?? session.drive.anchor?.time ?? session.drive.startedAt;
      publish({ unsaved: { ...session, endedAt } });
    } catch {
      void AsyncStorage.removeItem(KEY);
    }
  },
  () => {},
);

/** Starts recording. Asks for location when it hasn't been granted yet. */
export async function beginDrive(vehicleId: string): Promise<"started" | "denied" | "failed"> {
  if (state.active) return "started";
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return "denied";
    const session: DriveSession = { vehicleId, drive: startDrive(Date.now()) };
    publish({ active: session });
    write(session);
    watcher = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
      (position) => {
        const current = state.active;
        if (!current) return;
        const next: DriveSession = {
          ...current,
          drive: addFix(current.drive, {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            time: position.timestamp,
          }),
        };
        publish({ active: next });
        if (Date.now() - lastWrite > 5000) write(next);
      },
    );
    // The phone only reports movement while the app is on screen, so the screen stays on.
    void activateKeepAwakeAsync(AWAKE).catch(() => {});
    return "started";
  } catch (error) {
    console.warn("[drive] could not start", error);
    watcher?.remove();
    watcher = null;
    publish({ active: null });
    write(null);
    return "failed";
  }
}

/** Stops recording and hands the drive over for saving. */
export function endDrive(): DriveSession | null {
  const current = state.active;
  if (!current) return null;
  watcher?.remove();
  watcher = null;
  void deactivateKeepAwake(AWAKE).catch(() => {});
  const finished: DriveSession = { ...current, endedAt: Date.now() };
  publish({ active: null, unsaved: finished });
  write(finished);
  return finished;
}

/** Forgets the unsaved drive, once it has been saved or the driver discards it. */
export function clearUnsaved() {
  publish({ unsaved: null });
  write(null);
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
const read = () => state;

export function useDriveSession(): State {
  return useSyncExternalStore(subscribe, read, read);
}
