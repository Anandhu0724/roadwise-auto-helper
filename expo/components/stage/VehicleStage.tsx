// The phone's live 3D vehicle. Browsers use VehicleStage.web.tsx.
import { useRef } from "react";

import { Scene3D, type Scene3DApi } from "@/components/three";
import { useReduceMotion } from "@/lib/motion";
import { createStage, type Stage } from "@/lib/stage";

import { StageFrame, useHotspotPositions, useSpin, type VehicleStageProps } from "./shared";

export function VehicleStage({ bodyType, paint, overhead = false, areas, label }: VehicleStageProps) {
  const { spin, gesture } = useSpin();
  const positions = useHotspotPositions();
  const stage = useRef<Stage | null>(null);
  const reduce = useReduceMotion();
  const live = useRef({ bodyType, paint, overhead, reduce, place: positions.place });
  live.current = { bodyType, paint, overhead, reduce, place: positions.place };

  const setup = ({ scene, camera, markReady }: Scene3DApi) => {
    const built = createStage(scene, camera);
    built.set(live.current);
    stage.current = built;
    markReady();
    return () => {
      built.dispose();
      stage.current = null;
    };
  };

  const frame = ({ size }: Scene3DApi, dt: number) => {
    const current = stage.current;
    if (!current) return;
    current.set(live.current);
    live.current.place(current.frame(dt, spin.current, size, live.current.reduce));
  };

  return (
    <StageFrame areas={areas} label={label} positions={positions} gesture={gesture}>
      <Scene3D
        label={label}
        poster={require("../../assets/car-poster.png")}
        background="#0b0b0d"
        camera={{ fov: 32, position: [0, 2.6, 7.2], target: [0, 0.72, 0] }}
        setup={setup}
        frame={frame}
      />
    </StageFrame>
  );
}
