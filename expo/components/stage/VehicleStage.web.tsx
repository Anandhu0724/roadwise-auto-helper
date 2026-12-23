// The browser's live 3D vehicle: the same model and stage as the phone, drawn with WebGL.
import { createElement, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as THREE from "three/webgpu";

import { Text } from "@/components/ui/Text";
import { useReduceMotion } from "@/lib/motion";
import { createStage } from "@/lib/stage";

import { StageFrame, useHotspotPositions, useSpin, type VehicleStageProps } from "./shared";

export function VehicleStage({ bodyType, paint, overhead = false, areas, label }: VehicleStageProps) {
  const { spin, gesture } = useSpin();
  const positions = useHotspotPositions();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduce = useReduceMotion();
  const live = useRef({ bodyType, paint, overhead, reduce, place: positions.place });
  live.current = { bodyType, paint, overhead, reduce, place: positions.place };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    (async () => {
      const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: true, forceWebGL: true });
      await renderer.init();
      if (disposed) {
        renderer.dispose();
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = environment.texture;
      scene.environmentIntensity = 0.6;
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      const key = new THREE.DirectionalLight(0xffffff, 2);
      key.position.set(-3, 6, 4);
      scene.add(key);
      const stage = createStage(scene, camera);

      const size = { width: 0, height: 0 };
      let last = 0;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        if (width !== size.width || height !== size.height) {
          size.width = width;
          size.height = height;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        }
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
        last = now;
        stage.set(live.current);
        live.current.place(stage.frame(dt, spin.current, size, live.current.reduce));
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);
      cleanup = () => {
        stage.dispose();
        environment.dispose();
        pmrem.dispose();
        renderer.dispose();
      };
    })().catch((error) => {
      console.warn("[3D] could not start", error);
      setFailed(true);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup();
    };
  }, [spin]);

  if (failed) {
    return (
      <View className="flex-1 items-center justify-center px-margin">
        <Text variant="caption" className="text-center">
          The 3D view can't run in this browser.
        </Text>
      </View>
    );
  }

  return (
    <StageFrame areas={areas} label={label} positions={positions} gesture={gesture}>
      {createElement("canvas", {
        ref: canvasRef,
        "data-testid": "vehicle-3d",
        style: { width: "100%", height: "100%", display: "block", touchAction: "pan-y", cursor: "grab" },
      })}
    </StageFrame>
  );
}
