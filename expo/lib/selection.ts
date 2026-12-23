// Which vehicle the person is looking at, shared by every tab and remembered between launches.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

const KEY = "automata.vehicle";
let selected: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY).then((value) => {
  if (value && !selected) {
    selected = value;
    notify();
  }
});

export function selectVehicle(id: string) {
  selected = id;
  notify();
  void AsyncStorage.setItem(KEY, id);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const read = () => selected;

export function useSelectedVehicle<T extends { id: string }>(vehicles: T[] | undefined): T | undefined {
  const id = useSyncExternalStore(subscribe, read, read);
  return vehicles?.find((v) => v.id === id) ?? vehicles?.[0];
}
