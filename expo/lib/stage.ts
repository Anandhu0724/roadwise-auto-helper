// The showroom the vehicle floats in: platform ring, bob, slow turn, drag, and where the hotspots land on screen.
// Shared by the phone (Scene3D) and the browser (WebGL) hosts.
import * as THREE from "three/webgpu";

import type { Area } from "./health";
import { buildVehicle, type VehicleModel } from "./vehicle-model";

export const AREAS: Area[] = ["engine", "wheels", "battery"];

export type StageSpin = { yaw: number; velocity: number; dragging: boolean };

export type ScreenPoint = { x: number; y: number; front: boolean };

export type StageInput = { bodyType: string; paint: string; overhead?: boolean };

export function createStage(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const root = new THREE.Group();
  scene.add(root);

  const floorMaterial = new THREE.MeshBasicMaterial({ color: 0xe10600, transparent: true, opacity: 0.9 });
  const faintMaterial = new THREE.MeshBasicMaterial({ color: 0x8c95a1, transparent: true, opacity: 0.22 });
  const discMaterial = new THREE.MeshBasicMaterial({ color: 0xe10600, transparent: true, opacity: 0.12 });
  const flat: THREE.Mesh[] = [
    new THREE.Mesh(new THREE.RingGeometry(2.42, 2.46, 96), floorMaterial),
    new THREE.Mesh(new THREE.RingGeometry(2.78, 2.795, 96), faintMaterial),
    new THREE.Mesh(new THREE.CircleGeometry(2.42, 96), discMaterial),
  ];
  // Instrument ticks around the platform.
  const tick = new THREE.PlaneGeometry(0.02, 0.12);
  for (let i = 0; i < 60; i++) {
    const mark = new THREE.Mesh(tick, faintMaterial);
    const a = (i / 60) * Math.PI * 2;
    mark.position.set(Math.cos(a) * 2.62, Math.sin(a) * 2.62, 0);
    mark.rotation.z = a - Math.PI / 2;
    flat.push(mark);
  }
  const floor = new THREE.Group();
  floor.add(...flat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.18;
  root.add(floor);

  const rim = new THREE.DirectionalLight(0xff3b30, 2.2);
  rim.position.set(4, 2, -5);
  const warm = new THREE.DirectionalLight(0xffe2bd, 1.1);
  warm.position.set(5, 3, 3);
  scene.add(rim, warm);

  let model: VehicleModel | null = null;
  let builtFor = "";
  let overhead = false;
  let elapsed = 0;
  const world = new THREE.Vector3();
  const toCamera = new THREE.Vector3();

  return {
    set({ bodyType, paint, overhead: above = false }: StageInput) {
      overhead = above;
      if (bodyType !== builtFor) {
        model?.dispose();
        model = buildVehicle(bodyType, paint);
        root.add(model.group);
        builtFor = bodyType;
      } else {
        model?.setPaint(paint);
      }
    },
    /** Advances one frame and returns where each hotspot is, in the canvas's own points. */
    frame(dt: number, spin: StageSpin, size: { width: number; height: number }, still: boolean): ScreenPoint[] {
      elapsed += dt;
      if (!spin.dragging) {
        // A flick coasts, then settles back into a slow turn.
        const idle = still ? 0 : 0.28;
        spin.velocity += (idle - spin.velocity) * (1 - Math.exp(-2.2 * dt));
        spin.yaw += spin.velocity * dt;
      }

      // Keep the whole platform in frame on narrow and wide canvases alike.
      const aspect = size.width / Math.max(1, size.height);
      const halfWidth = Math.tan((camera.fov * Math.PI) / 360) * aspect;
      const distance = Math.max(7.4, 2.85 / halfWidth);
      // Overhead: looking down on the roof, as in a showroom photograph taken from a gantry.
      if (overhead) camera.position.set(0, 0.4 + distance * 0.92, distance * 0.66);
      else camera.position.set(0, 0.72 + distance * 0.27, distance);
      camera.lookAt(0, overhead ? 0.4 : 0.72, 0);
      camera.updateMatrixWorld();

      if (!model) return [];
      model.group.rotation.y = spin.yaw;
      model.group.position.y = still ? 0.04 : 0.04 + Math.sin(elapsed * 1.4) * 0.045;
      model.group.updateMatrixWorld();

      return AREAS.map((area) => {
        world.copy(model!.anchors[area]);
        // Side hotspots jump to whichever flank faces the viewer.
        if (area !== "engine" && Math.cos(spin.yaw) < 0) world.z = -world.z;
        model!.group.localToWorld(world);
        toCamera.copy(camera.position).sub(world);
        const front = area === "engine" || toCamera.z > 0;
        world.project(camera);
        return { x: ((world.x + 1) / 2) * size.width, y: ((1 - world.y) / 2) * size.height, front };
      });
    },
    dispose() {
      model?.dispose();
      root.removeFromParent();
      rim.removeFromParent();
      warm.removeFromParent();
    },
  };
}

export type Stage = ReturnType<typeof createStage>;
