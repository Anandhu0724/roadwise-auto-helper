// Builds the procedural vehicle in plain three.js, one silhouette per body type, painted in the owner's colour.
// Units are metres, x runs tail to nose, y is up.
import * as THREE from "three/webgpu";

import type { Area } from "./health";

export type BodyType = string;

export type VehicleModel = {
  group: THREE.Group;
  /** Where each health hotspot sits, in the model's own space. z is mirrored to face the viewer. */
  anchors: Record<Area, THREE.Vector3>;
  setPaint: (hex: string) => void;
  dispose: () => void;
};

type Outline = [number, number][];

type CarSpec = {
  /** The lower body: top edge from tail to nose. */
  top: Outline;
  tail: number;
  nose: number;
  sill: number;
  glass: Outline;
  roof: Outline;
  wheelX: number;
  wheelR: number;
  width: number;
  pillarX: number[];
};

const CARS: Record<string, CarSpec> = {
  Sedan: {
    top: [[-2.2, 0.82], [-2.05, 1.02], [-1.35, 1.06], [0.95, 1.02], [1.95, 0.86], [2.18, 0.68]],
    tail: -2.18,
    nose: 2.18,
    sill: 0.34,
    glass: [[-1.45, 1.0], [-0.82, 1.5], [0.2, 1.52], [1.02, 1.0]],
    roof: [[-0.9, 1.47], [-0.72, 1.56], [0.16, 1.58], [0.38, 1.47]],
    wheelX: 1.38,
    wheelR: 0.42,
    width: 1.72,
    pillarX: [-0.3],
  },
  Hatchback: {
    top: [[-1.82, 0.9], [-1.76, 1.1], [0.9, 1.05], [1.65, 0.9], [1.88, 0.68]],
    tail: -1.84,
    nose: 1.88,
    sill: 0.34,
    glass: [[-1.72, 1.05], [-1.5, 1.6], [0.12, 1.62], [0.95, 1.03]],
    roof: [[-1.58, 1.57], [-1.42, 1.67], [0.06, 1.68], [0.3, 1.56]],
    wheelX: 1.18,
    wheelR: 0.4,
    width: 1.66,
    pillarX: [-0.45],
  },
  SUV: {
    top: [[-2.1, 1.05], [-2.05, 1.24], [1.05, 1.22], [1.95, 1.08], [2.14, 0.86]],
    tail: -2.12,
    nose: 2.14,
    sill: 0.44,
    glass: [[-1.98, 1.18], [-1.86, 1.86], [0.34, 1.88], [1.05, 1.19]],
    roof: [[-1.92, 1.83], [-1.76, 1.95], [0.26, 1.97], [0.52, 1.83]],
    wheelX: 1.36,
    wheelR: 0.5,
    width: 1.84,
    pillarX: [-0.9, 0.0],
  },
};

export function buildVehicle(bodyType: BodyType, paintHex: string): VehicleModel {
  const group = new THREE.Group();
  const owned: { dispose: () => void }[] = [];
  const own = <T extends { dispose: () => void }>(value: T): T => {
    owned.push(value);
    return value;
  };

  const paint = own(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paintHex),
      metalness: 0.45,
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    }),
  );
  const glass = own(new THREE.MeshPhysicalMaterial({ color: 0x0b1420, metalness: 0.7, roughness: 0.06 }));
  const rubber = own(new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.9 }));
  const chrome = own(new THREE.MeshStandardMaterial({ color: 0xd7dce3, metalness: 1, roughness: 0.22 }));
  const dark = own(new THREE.MeshStandardMaterial({ color: 0x16181d, metalness: 0.4, roughness: 0.55 }));
  const headlight = own(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xcfe2ff, emissiveIntensity: 1.6 }),
  );
  const taillight = own(
    new THREE.MeshStandardMaterial({ color: 0x5a0a0d, emissive: 0xff2b33, emissiveIntensity: 1.1 }),
  );

  function add(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }

  /** A side profile pushed out to the given width, with softened edges. */
  function extrude(shape: THREE.Shape, width: number, bevel: number) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.7,
      bevelSegments: 4,
      curveSegments: 20,
    });
    geometry.translate(0, 0, -(width - bevel * 2) / 2);
    return geometry;
  }

  function polygon(points: Outline) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();
    return shape;
  }

  function wheel(x: number, z: number, r: number, thickness: number) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(x, r, z);
    const tyre = new THREE.Mesh(own(new THREE.TorusGeometry(r - thickness / 2, thickness / 2, 16, 40)), rubber);
    wheelGroup.add(tyre);
    const hubDepth = thickness * 0.7;
    const disc = new THREE.Mesh(own(new THREE.CylinderGeometry(r * 0.64, r * 0.64, hubDepth * 0.6, 32)), dark);
    disc.rotation.x = Math.PI / 2;
    wheelGroup.add(disc);
    // Five spokes, each from the hub out to the rim.
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(own(new THREE.BoxGeometry(r * 0.13, r * 0.62, hubDepth)), chrome);
      const angle = (i / 5) * Math.PI * 2;
      spoke.position.set(-Math.sin(angle) * r * 0.31, Math.cos(angle) * r * 0.31, 0);
      spoke.rotation.z = angle;
      wheelGroup.add(spoke);
    }
    const cap = new THREE.Mesh(own(new THREE.CylinderGeometry(r * 0.14, r * 0.14, hubDepth * 1.15, 20)), chrome);
    cap.rotation.x = Math.PI / 2;
    wheelGroup.add(cap);
    const rim = new THREE.Mesh(own(new THREE.TorusGeometry(r * 0.64, r * 0.05, 10, 40)), chrome);
    rim.position.z = Math.sign(z || 1) * hubDepth * 0.5;
    wheelGroup.add(rim);
    group.add(wheelGroup);
  }

  let anchors: Record<Area, THREE.Vector3>;

  if (bodyType === "Motorcycle") {
    const tube = (from: [number, number, number], to: [number, number, number], r: number, m: THREE.Material) => {
      const a = new THREE.Vector3(...from);
      const b = new THREE.Vector3(...to);
      const dir = b.clone().sub(a);
      const mesh = add(new THREE.CylinderGeometry(r, r, dir.length(), 14), m);
      mesh.position.copy(a.add(b).multiplyScalar(0.5));
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    };
    wheel(-1.15, 0, 0.56, 0.2);
    wheel(1.2, 0, 0.56, 0.16);
    for (const z of [-0.14, 0.14]) {
      tube([1.2, 0.56, z], [0.72, 1.42, z], 0.045, chrome);
      tube([-1.15, 0.56, z], [-0.2, 0.62, z], 0.05, dark);
    }
    tube([-0.55, 0.9, 0], [0.72, 1.24, 0], 0.07, dark);
    tube([-0.55, 0.9, 0], [-0.2, 0.55, 0], 0.06, dark);
    tube([0.72, 1.24, 0], [0.45, 0.6, 0], 0.06, dark);
    tube([0.66, 1.52, -0.42], [0.66, 1.52, 0.42], 0.035, dark);
    add(new THREE.BoxGeometry(0.62, 0.42, 0.34), dark, 0.1, 0.66, 0);
    for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.46, 0.03, 0.4), chrome, 0.14, 0.55 + i * 0.07, 0);
    const tank = add(new THREE.SphereGeometry(0.5, 32, 20), paint, 0.18, 1.1, 0);
    tank.scale.set(1.05, 0.56, 0.52);
    tank.rotation.z = 0.12;
    const seat = add(new THREE.CapsuleGeometry(0.13, 0.62, 8, 16), rubber, -0.5, 1.04, 0);
    seat.rotation.z = Math.PI / 2;
    seat.scale.z = 1.35;
    add(extrude(polygon([[-1.42, 1.16], [-0.78, 0.9], [-0.68, 1.04], [-1.3, 1.26]]), 0.34, 0.06), paint);
    const fender = add(new THREE.TorusGeometry(0.66, 0.07, 10, 32, Math.PI * 0.55), paint, 1.2, 0.56, 0);
    fender.rotation.z = Math.PI * 0.22;
    tube([0.35, 0.5, 0.24], [-1.35, 0.5, 0.26], 0.085, chrome);
    const lamp = add(new THREE.SphereGeometry(0.17, 24, 16), dark, 0.9, 1.32, 0);
    lamp.scale.x = 0.9;
    add(new THREE.CircleGeometry(0.12, 24), headlight, 1.06, 1.32, 0).rotation.y = Math.PI / 2;
    add(new THREE.BoxGeometry(0.06, 0.08, 0.18), taillight, -1.42, 1.19, 0);
    anchors = {
      engine: new THREE.Vector3(0.1, 0.72, 0.3),
      wheels: new THREE.Vector3(1.2, 0.3, 0.2),
      battery: new THREE.Vector3(-0.55, 1.12, 0.22),
    };
  } else {
    const spec = CARS[bodyType] ?? CARS["Sedan"]!;
    const { wheelX, wheelR, sill, width } = spec;
    const arch = wheelR + 0.08;

    const body = new THREE.Shape();
    body.moveTo(spec.tail, sill);
    // The underside, tail to nose, rising over each wheel.
    for (const x of [-wheelX, wheelX]) {
      const dx = Math.sqrt(Math.max(0, arch * arch - (wheelR - sill) ** 2));
      const start = Math.atan2(sill - wheelR, -dx);
      const end = Math.atan2(sill - wheelR, dx);
      body.lineTo(x - dx, sill);
      body.absarc(x, wheelR, arch, start, end, true);
    }
    body.lineTo(spec.nose, sill);
    body.quadraticCurveTo(spec.nose + 0.08, sill + 0.14, spec.nose, sill + 0.34);
    for (const [x, y] of [...spec.top].reverse()) body.lineTo(x, y);
    body.quadraticCurveTo(spec.tail - 0.08, sill + 0.3, spec.tail, sill);
    add(extrude(body, width, 0.14), paint);

    add(extrude(polygon(spec.glass), width - 0.24, 0.08), glass);
    add(extrude(polygon(spec.roof), width - 0.3, 0.07), paint);
    for (const x of spec.pillarX) {
      const roofY = spec.roof[1]![1] - 0.04;
      const beltY = spec.glass[0]![1];
      add(new THREE.BoxGeometry(0.1, roofY - beltY, width - 0.22), paint, x, (roofY + beltY) / 2, 0);
    }

    // Wheel wells, so the arches read as hollow.
    for (const x of [-wheelX, wheelX]) {
      const well = add(new THREE.CylinderGeometry(arch - 0.01, arch - 0.01, width - 0.5, 28), dark, x, wheelR, 0);
      well.rotation.x = Math.PI / 2;
      for (const side of [-1, 1]) wheel(x, side * (width / 2 - 0.08), wheelR, 0.22);
    }

    const noseY = spec.top[spec.top.length - 1]![1] - 0.06;
    for (const side of [-1, 1]) {
      add(new THREE.BoxGeometry(0.1, 0.11, 0.42), headlight, spec.nose + 0.03, noseY, side * (width / 2 - 0.4));
      add(new THREE.BoxGeometry(0.1, 0.12, 0.46), taillight, spec.tail - 0.02, spec.top[0]![1] - 0.08, side * (width / 2 - 0.4));
      const mirror = add(new THREE.BoxGeometry(0.16, 0.12, 0.24), paint, spec.glass[3]![0] - 0.14, spec.glass[0]![1] + 0.1, side * (width / 2 + 0.06));
      mirror.rotation.y = side * 0.15;
      // Door handles and the chrome line under the glass.
      add(new THREE.BoxGeometry(0.22, 0.04, 0.03), chrome, -0.1, spec.glass[0]![1] - 0.16, side * (width / 2 + 0.005));
      add(
        new THREE.BoxGeometry(spec.glass[3]![0] - spec.glass[0]![0] - 0.1, 0.025, 0.02),
        chrome,
        (spec.glass[3]![0] + spec.glass[0]![0]) / 2,
        spec.glass[0]![1] + 0.07,
        side * (width / 2 - 0.1),
      );
    }
    add(new THREE.BoxGeometry(0.08, 0.2, width * 0.5), dark, spec.nose + 0.04, sill + 0.2, 0);
    add(new THREE.BoxGeometry(spec.nose - spec.tail - 1.9, 0.08, width + 0.02), dark, 0, sill + 0.02, 0);

    anchors = {
      engine: new THREE.Vector3(wheelX + 0.1, spec.top[spec.top.length - 2]![1] + 0.14, 0.2),
      wheels: new THREE.Vector3(wheelX, wheelR, width / 2 + 0.08),
      battery: new THREE.Vector3(-wheelX + 0.45, spec.glass[0]![1] - 0.16, width / 2 + 0.04),
    };
  }

  return {
    group,
    anchors,
    setPaint: (hex) => paint.color.set(hex),
    dispose: () => {
      group.removeFromParent();
      for (const item of owned) item.dispose();
    },
  };
}
