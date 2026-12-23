// The map in a browser: the same page as the phone, in a frame.
import { createElement, useEffect, useRef, useState } from "react";

import { MAP_HTML, readMapMessage } from "@/lib/leaflet-html";

import type { MapViewProps } from "./types";

export function MapView({ onPick, onSelect, ...data }: MapViewProps) {
  const ref = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const handlers = useRef({ onPick, onSelect });
  handlers.current = { onPick, onSelect };
  const json = JSON.stringify(data);

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow) return;
      const message = readMapMessage(event.data);
      if (message?.type === "ready") setReady(true);
      if (message?.type === "pick") {
        handlers.current.onPick?.({ latitude: message.latitude, longitude: message.longitude });
      }
      if (message?.type === "select") handlers.current.onSelect?.(message.id);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);

  useEffect(() => {
    if (ready) ref.current?.contentWindow?.postMessage({ type: "render", data: JSON.parse(json) }, "*");
  }, [ready, json]);

  return createElement("iframe", {
    ref,
    title: "Map",
    srcDoc: MAP_HTML,
    style: { width: "100%", height: "100%", border: 0, background: "#0f1217" },
  });
}
