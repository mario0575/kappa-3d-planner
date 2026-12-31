import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneModel } from "three/examples/jsm/utils/SkeletonUtils.js";
import type {
  DoorPlacement,
  EmergencyWindowPlacement,
  EmergencyWindowWall,
  Equipment,
  PorchConfig,
  WindowPlacement,
} from "./TrailerPlanner";
import { TrailerWalls } from "./TrailerWalls3D";
import {
  FEET_TO_METERS,
  TRAILER_WIDTH_FT,
  equipmentWorldTransform,
  unrotatedFootprint,
} from "@/lib/trailer-3d";

const WALL_HEIGHT = 7.5 * FEET_TO_METERS;
const WALL_HEIGHT_FT = 7.5;
const WALL_T = 0.08;
const FLOOR_TOP = 0.48;
const WHEEL_RADIUS = 0.34;
const AXLE_SPACING_FT = 2.75;
const SINGLE_HUNG_MAX_FT = 3.1;
const EXTRACTOR_MODEL_KEY = "extractor_centrifugo";
const INTERIOR_WHITE_COLOR = "#f2f4f5";
const INTERIOR_STAINLESS_COLOR = "#9aa3ab";

const BODY_COLORS = {
  white: { label: "Blanco", color: "#e7e8e5", metalness: 0.3, roughness: 0.42 },
  black: { label: "Negro Mate", color: "#252525", metalness: 0.12, roughness: 0.78 },
  stainless: { label: "Acero Inoxidable", color: "#b8c0c4", metalness: 0.88, roughness: 0.27 },
  red: { label: "Rojo", color: "#a52f2a", metalness: 0.3, roughness: 0.42 },
  blue: { label: "Azul", color: "#275b80", metalness: 0.3, roughness: 0.42 },
} as const;

type BodyColor = keyof typeof BODY_COLORS;
type Vec3 = [number, number, number];

class ViewerErrorBoundary extends Component<
  { children: ReactNode; onReset?: () => void },
  { errorMessage: string | null }
> {
  state = { errorMessage: null as string | null };

  static getDerivedStateFromError(error: unknown) {
    return {
      errorMessage: error instanceof Error ? error.message : "Error al renderizar la escena 3D.",
    };
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div className="flex h-[62vh] min-h-[430px] flex-col items-center justify-center gap-3 bg-zinc-950 p-6 text-center text-zinc-100">
          <p className="text-sm font-bold text-red-400">No se pudo cargar el visor 3D</p>
          <p className="max-w-lg text-xs text-zinc-400">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ errorMessage: null });
              this.props.onReset?.();
            }}
            className="rounded-md bg-red-600 px-4 py-2 text-xs font-bold text-white"
          >
            Reintentar 3D
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getAxleCount(lengthFt: number): 2 | 3 {
  return lengthFt >= 24 ? 3 : 2;
}

function getAxlePositionsM(lengthFt: number): number[] {
  const lengthM = lengthFt * FEET_TO_METERS;
  const axleCenter = -lengthM * 0.1;
  const spacingM = AXLE_SPACING_FT * FEET_TO_METERS;
  if (getAxleCount(lengthFt) === 3) {
    return [axleCenter - spacingM, axleCenter, axleCenter + spacingM];
  }
  return [axleCenter - spacingM / 2, axleCenter + spacingM / 2];
}

function getFenderLengthM(lengthFt: number): number {
  const spanFt = getAxleCount(lengthFt) === 3 ? AXLE_SPACING_FT * 2 + 3.25 : 6.0;
  return spanFt * FEET_TO_METERS;
}

function SteelBox({
  size,
  position,
  color = "#d8dee4",
  metalness = 0.85,
  roughness = 0.22,
}: {
  size: Vec3;
  position: Vec3;
  color?: string;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </mesh>
  );
}

function BodyPanel({
  size,
  position,
  body,
}: {
  size: Vec3;
  position: Vec3;
  body: (typeof BODY_COLORS)[BodyColor];
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={body.color} metalness={body.metalness} roughness={body.roughness} />
    </mesh>
  );
}

function InteriorWhitePanel({
  size,
  position,
  isCalifornia = false,
}: {
  size: Vec3;
  position: Vec3;
  isCalifornia?: boolean;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={isCalifornia ? INTERIOR_STAINLESS_COLOR : INTERIOR_WHITE_COLOR}
        metalness={isCalifornia ? 0.9 : 0.05}
        roughness={isCalifornia ? 0.24 : 0.62}
      />
    </mesh>
  );
}

const modelCache = new Map<string, Promise<THREE.Group | null>>();

async function loadOptionalModel(modelKey: string) {
  const cached = modelCache.get(modelKey);
  if (cached) return cached;
  const request = (async () => {
    try {
      const response = await fetch(`/models/${modelKey}.glb`);
      if (!response.ok) return null;
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 12 || new DataView(buffer).getUint32(0, true) !== 0x46546c67)
        return null;
      const gltf = await new GLTFLoader().parseAsync(buffer, "");
      return gltf.scene;
    } catch {
      return null;
    }
  })();
  modelCache.set(modelKey, request);
  return request;
}

const MODEL_YAW_OFFSET: Record<string, number> = {};

function normalizedModel(source: THREE.Group, w: number, d: number, h: number, yawOffset = 0) {
  const model = cloneModel(source);
  if (yawOffset !== 0) {
    model.rotation.y = yawOffset;
    model.updateMatrixWorld(true);
  }
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  if (size.x <= 0 || size.y <= 0 || size.z <= 0) return null;
  const center = box.getCenter(new THREE.Vector3());
  const scale = new THREE.Vector3(w / size.x, h / size.y, d / size.z);
  const wrapper = new THREE.Group();
  model.scale.copy(scale);
  model.position.set(-center.x * scale.x, -box.min.y * scale.y, -center.z * scale.z);
  wrapper.add(model);
  wrapper.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      const applyPbr = (material: THREE.Material): THREE.Material => {
        const mat = material.clone() as THREE.MeshStandardMaterial;
        if (!mat || !mat.color) return mat;
        const { r, g, b } = mat.color;
        const isHeatZone = r > 0.55 && g < 0.45 && b < 0.25;
        if (isHeatZone) {
          mat.color = new THREE.Color("#c85a32");
          mat.emissive = new THREE.Color("#ff4500");
          mat.emissiveIntensity = 0.35;
          mat.metalness = 0.2;
          mat.roughness = 0.48;
          mat.toneMapped = true;
          mat.userData = { ...(mat.userData ?? {}), heatGlow: true };
        } else {
          mat.metalness = Math.min(Math.max(mat.metalness ?? 0, 0.72), 0.85);
          mat.roughness = Math.max(Math.min(mat.roughness ?? 1, 0.38), 0.26);
        }
        mat.needsUpdate = true;
        return mat;
      };
      if (Array.isArray(child.material)) child.material = child.material.map(applyPbr);
      else if (child.material) child.material = applyPbr(child.material);
    }
  });
  return wrapper;
}

function CentrifugalRoofExhaustGlb({
  centerX,
  roofTopY,
  side,
}: {
  centerX: number;
  roofTopY: number;
  side: "back" | "front";
}) {
  const [glbGroup, setGlbGroup] = useState<THREE.Object3D | null>(null);
  const spinTargetsRef = useRef<THREE.Object3D[]>([]);
  const fanZ =
    side === "back"
      ? (-TRAILER_WIDTH_FT / 2) * FEET_TO_METERS + 0.42
      : (TRAILER_WIDTH_FT / 2) * FEET_TO_METERS - 0.42;

  useEffect(() => {
    let active = true;
    spinTargetsRef.current = [];
    setGlbGroup(null);

    void loadOptionalModel(EXTRACTOR_MODEL_KEY).then((source) => {
      if (!active || !source) return;
      const fitted = normalizedModel(source, 0.68, 0.68, 0.62, 0);
      if (!fitted) return;
      const rotorNodes: THREE.Object3D[] = [];
      fitted.traverse((obj) => {
        const n = (obj.name || "").toLowerCase();
        if (
          n.includes("pale") ||
          n.includes("blade") ||
          n.includes("impeller") ||
          n.includes("rotor") ||
          n.includes("turbine") ||
          n.includes("wheel") ||
          n.includes("roue")
        ) {
          rotorNodes.push(obj);
        }
      });
      if (rotorNodes.length > 0) {
        rotorNodes.forEach((node) => node.scale.multiplyScalar(0.28));
        spinTargetsRef.current = rotorNodes;
      } else {
        const spinner = new THREE.Group();
        spinner.position.set(0.24, 0.48, 0);
        const tab = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.025, 0.025),
          new THREE.MeshStandardMaterial({ color: "#9aa3a8", metalness: 0.85, roughness: 0.25 }),
        );
        spinner.add(tab);
        fitted.add(spinner);
        spinTargetsRef.current = [spinner];
      }
      setGlbGroup(fitted);
    });

    return () => {
      active = false;
    };
  }, []);

  useFrame((_, delta) => {
    for (const node of spinTargetsRef.current) node.rotation.y += delta * 5.5;
  });

  if (!glbGroup) return null;
  return (
    <group position={[centerX, roofTopY, fanZ]}>
      <primitive object={glbGroup} />
    </group>
  );
}

function SingleHingedDoor({ totalW, doorH, centerY, frontZ, isOpen, color = "#cfd6da" }: { totalW: number; doorH: number; centerY: number; frontZ: number; isOpen: boolean; color?: string }) {
  const pivotRef = useRef<THREE.Group>(null);
  const leafW = Math.max(0.15, totalW);
  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, isOpen ? -1.45 : 0, Math.min(1, delta * 5.0));
  });
  if (leafW < 0.15) return null;
  return (
    <group position={[0, centerY, frontZ]}>
      <group ref={pivotRef} position={[-leafW / 2, 0, 0]}>
        <SteelBox size={[leafW, doorH, 0.02]} position={[leafW / 2, 0, 0]} color={color} metalness={0.86} roughness={0.24} />
        <SteelBox size={[0.02, 0.13, 0.026]} position={[leafW - 0.035, 0, 0.018]} color="#1f2327" metalness={0.88} roughness={0.22} />
      </group>
    </group>
  );
}

function SlidingDoorsPair({ totalW, doorH, centerY, frontZ, isOpen, color = "#cfd6da" }: { totalW: number; doorH: number; centerY: number; frontZ: number; isOpen: boolean; color?: string }) {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const overlap = Math.min(0.02, totalW * 0.02);
  const leafW = totalW / 2 + overlap;
  const closedLeft = -totalW / 2 + leafW / 2;
  const closedRight = totalW / 2 - leafW / 2;
  const maxSlide = Math.max(0, (totalW / 2 - leafW / 2) * 0.72);
  useFrame((_, delta) => {
    const t = Math.min(1, delta * 5.0);
    if (leftRef.current) leftRef.current.position.x = THREE.MathUtils.lerp(leftRef.current.position.x, isOpen ? closedLeft + maxSlide : closedLeft, t);
    if (rightRef.current) rightRef.current.position.x = THREE.MathUtils.lerp(rightRef.current.position.x, isOpen ? closedRight - maxSlide : closedRight, t);
  });
  if (totalW < 0.25) return null;
  return (
    <group position={[0, centerY, frontZ]}>
      <SteelBox size={[totalW, 0.018, 0.04]} position={[0, doorH / 2 - 0.009, 0]} color="#495056" />
      <SteelBox size={[totalW, 0.018, 0.04]} position={[0, -doorH / 2 + 0.009, 0]} color="#495056" />
      <group ref={leftRef} position={[closedLeft, 0, 0.009]}>
        <SteelBox size={[leafW, doorH, 0.016]} position={[0, 0, 0]} color={color} metalness={0.86} roughness={0.24} />
        <SteelBox size={[0.02, 0.12, 0.022]} position={[-leafW / 2 + 0.035, 0, 0.015]} color="#1f2327" />
      </group>
      <group ref={rightRef} position={[closedRight, 0, -0.009]}>
        <SteelBox size={[leafW, doorH, 0.016]} position={[0, 0, 0]} color={color} metalness={0.86} roughness={0.24} />
        <SteelBox size={[0.02, 0.12, 0.022]} position={[leafW / 2 - 0.035, 0, 0.015]} color="#1f2327" />
      </group>
    </group>
  );
}

function SmartCabinetDoors({ spanFt, totalW, doorH, centerY, frontZ, isOpen, color = "#cfd6da" }: { spanFt: number; totalW: number; doorH: number; centerY: number; frontZ: number; isOpen: boolean; color?: string }) {
  if (spanFt <= SINGLE_HUNG_MAX_FT) {
    return <SingleHingedDoor totalW={totalW} doorH={doorH} centerY={centerY} frontZ={frontZ} isOpen={isOpen} color={color} />;
  }
  return <SlidingDoorsPair totalW={totalW} doorH={doorH} centerY={centerY} frontZ={frontZ} isOpen={isOpen} color={color} />;
}

interface MergedCounterGroup {
  key: string;
  spanFt: number;
  centerX: number;
  centerZ: number;
  rotationY: number;
  wM: number;
  dM: number;
  hM: number;
}

function MergedCounterStand3D({ group, isOpen }: { group: MergedCounterGroup; isOpen: boolean }) {
  const { spanFt, centerX, centerZ, rotationY, wM, dM, hM, key } = group;
  const topThickness = 0.065;
  const legHeight = hM - topThickness;
  const legInset = 0.055;
  const frontZ = dM / 2 - 0.032;
  const doorH = Math.max(0.2, legHeight - 0.05);
  const legXPositions = useMemo(() => {
    if (wM <= 1.4) return [-wM / 2 + legInset, wM / 2 - legInset];
    const count = Math.max(2, Math.round(wM / 1.1) + 1);
    return Array.from({ length: count }, (_, i) => -wM / 2 + legInset + (i / (count - 1)) * (wM - legInset * 2));
  }, [wM]);

  return (
    <group key={key} position={[centerX, 0, centerZ]} rotation={[0, rotationY, 0]}>
      <SteelBox size={[wM, topThickness, dM]} position={[0, hM - topThickness / 2, 0]} color="#cfd6da" />
      <SteelBox size={[0.024, legHeight, dM - 0.04]} position={[-wM / 2 + 0.016, legHeight / 2, 0]} color="#b8c0c4" metalness={0.86} roughness={0.26} />
      <SteelBox size={[0.024, legHeight, dM - 0.04]} position={[wM / 2 - 0.016, legHeight / 2, 0]} color="#b8c0c4" metalness={0.86} roughness={0.26} />
      <SteelBox size={[wM - 0.04, legHeight, 0.024]} position={[0, legHeight / 2, -dM / 2 + 0.016]} color="#b8c0c4" metalness={0.86} roughness={0.26} />
      {legXPositions.map((lx) => (
        <group key={lx}>
          <SteelBox size={[0.045, legHeight, 0.045]} position={[lx, legHeight / 2, -dM / 2 + legInset]} color="#687075" />
          <SteelBox size={[0.045, legHeight, 0.045]} position={[lx, legHeight / 2, dM / 2 - legInset]} color="#687075" />
        </group>
      ))}
      <SteelBox size={[wM - 0.1, 0.035, dM - 0.1]} position={[0, hM * 0.18, 0]} color="#687075" />
      <SmartCabinetDoors spanFt={spanFt} totalW={Math.max(0.15, wM - 0.08)} doorH={doorH} centerY={0.05 + doorH / 2} frontZ={frontZ} isOpen={isOpen} />
    </group>
  );
}

function makeFloorTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const v = x < 3 || y < 3 ? 58 : 30 + ((x * 7 + y * 5) % 6);
      data[idx] = v;
      data[idx + 1] = v + 2;
      data[idx + 2] = v + 4;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeAluminumDiamondTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const lx = x % 32;
      const ly = y % 32;
      const lugA = Math.abs(lx - 8) + Math.abs(ly - 8) <= 4 && Math.abs(lx - ly) <= 2;
      const lugB = Math.abs(lx - 24) + Math.abs(ly - 24) <= 4 && Math.abs((lx - 24) + (ly - 24)) <= 2;
      const v = lugA || lugB ? 248 : 210 + ((x + y) % 5);
      data[idx] = v;
      data[idx + 1] = v + 3;
      data[idx + 2] = Math.min(255, v + 6);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function BeamBetween({ start, end }: { start: Vec3; end: Vec3 }) {
  const beam = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const dir = b.clone().sub(a);
    return {
      length: dir.length(),
      position: a.add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize()),
    };
  }, [start, end]);
  return (
    <mesh position={beam.position} quaternion={beam.quaternion} castShadow>
      <boxGeometry args={[0.11, 0.11, beam.length]} />
      <meshStandardMaterial color="#3c4247" metalness={0.8} roughness={0.35} />
    </mesh>
  );
}

function Wheel({ x, z, radius }: { x: number; z: number; radius: number }) {
  const side = Math.sign(z);
  return (
    <group position={[x, radius, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, 0.2, 32]} />
        <meshStandardMaterial color="#181a1c" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0, side * 0.106]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.53, radius * 0.53, 0.022, 24]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.3} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0, side * 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.14, radius * 0.14, 0.028, 16]} />
        <meshStandardMaterial color="#454c50" metalness={0.75} roughness={0.35} />
      </mesh>
    </group>
  );
}

function ExteriorFender({
  axlePositionsM,
  wallZ,
  side,
}: {
  axlePositionsM: number[];
  wallZ: number;
  side: -1 | 1;
}) {
  const trimGeo = useMemo(() => {
    const innerR = WHEEL_RADIUS + 0.045;
    const outerR = innerR + 0.036;
    const firstCx = axlePositionsM[0];
    const lastCx = axlePositionsM[axlePositionsM.length - 1];

    const shape = new THREE.Shape();
    shape.absarc(firstCx, 0, outerR, Math.PI, Math.PI / 2, true);
    shape.lineTo(lastCx, outerR);
    shape.absarc(lastCx, 0, outerR, Math.PI / 2, 0, true);

    for (let i = axlePositionsM.length - 1; i >= 0; i--) {
      const cx = axlePositionsM[i];
      shape.lineTo(cx + innerR, 0);
      shape.absarc(cx, 0, innerR, 0, Math.PI, false);
    }
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.026,
      bevelEnabled: false,
      curveSegments: 36,
    });
  }, [axlePositionsM]);

  useEffect(() => () => trimGeo.dispose(), [trimGeo]);

  const zBase = side === 1 ? wallZ + WALL_T : -(wallZ + WALL_T + 0.026);

  return (
    <group position={[0, WHEEL_RADIUS, zBase]}>
      <mesh geometry={trimGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#d7dfe4" metalness={0.92} roughness={0.18} />
      </mesh>
    </group>
  );
}

function FloorWithWheelNotches({
  lengthFt,
  floorTexture,
  isCalifornia = false,
}: {
  lengthFt: number;
  floorTexture: THREE.DataTexture;
  isCalifornia?: boolean;
}) {
  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  const axles = getAxlePositionsM(lengthFt);
  const archR = WHEEL_RADIUS + 0.055;
  const wellStart = axles[0] - archR;
  const wellEnd = axles[axles.length - 1] + archR;
  const wellDepthZ = 0.28;
  const centerW = Math.max(0.5, width - wellDepthZ * 2);

  const rearLen = Math.max(0, wellStart - -length / 2);
  const frontLen = Math.max(0, length / 2 - wellEnd);

  const floorColor = isCalifornia ? "#dce2e8" : "#363b40";
  const floorMetalness = isCalifornia ? 0.82 : 0.55;
  const floorRoughness = isCalifornia ? 0.28 : 0.48;

  return (
    <group>
      <mesh position={[0, -0.07, 0]} receiveShadow castShadow>
        <boxGeometry args={[length, 0.14, centerW]} />
        <meshStandardMaterial
          map={floorTexture}
          bumpMap={isCalifornia ? floorTexture : undefined}
          bumpScale={isCalifornia ? 0.012 : 0}
          color={floorColor}
          metalness={floorMetalness}
          roughness={floorRoughness}
        />
      </mesh>
      {[-1, 1].map((side) => {
        const zSide = side * (width / 2 - wellDepthZ / 2);
        return (
          <group key={side}>
            {rearLen > 0.02 && (
              <mesh position={[-length / 2 + rearLen / 2, -0.07, zSide]} receiveShadow castShadow>
                <boxGeometry args={[rearLen, 0.14, wellDepthZ]} />
                <meshStandardMaterial
                  map={floorTexture}
                  bumpMap={isCalifornia ? floorTexture : undefined}
                  bumpScale={isCalifornia ? 0.012 : 0}
                  color={floorColor}
                  metalness={floorMetalness}
                  roughness={floorRoughness}
                />
              </mesh>
            )}
            {frontLen > 0.02 && (
              <mesh position={[wellEnd + frontLen / 2, -0.07, zSide]} receiveShadow castShadow>
                <boxGeometry args={[frontLen, 0.14, wellDepthZ]} />
                <meshStandardMaterial
                  map={floorTexture}
                  bumpMap={isCalifornia ? floorTexture : undefined}
                  bumpScale={isCalifornia ? 0.012 : 0}
                  color={floorColor}
                  metalness={floorMetalness}
                  roughness={floorRoughness}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

function InteriorWheelWells({
  lengthFt,
  floorTexture,
  isCalifornia = false,
}: {
  lengthFt: number;
  floorTexture: THREE.DataTexture;
  isCalifornia?: boolean;
}) {
  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  const axleCenter = -length * 0.1;
  const fenderLengthM = getFenderLengthM(lengthFt);
  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[axleCenter, 0.12, side * (width / 2 - 0.13)]} castShadow receiveShadow>
          <boxGeometry args={[fenderLengthM, 0.24, 0.26]} />
          <meshStandardMaterial
            map={floorTexture}
            bumpMap={isCalifornia ? floorTexture : undefined}
            bumpScale={isCalifornia ? 0.012 : 0}
            color={isCalifornia ? "#dce2e8" : "#363b40"}
            metalness={isCalifornia ? 0.82 : 0.55}
            roughness={isCalifornia ? 0.28 : 0.48}
          />
        </mesh>
      ))}
    </group>
  );
}

function AccessDoor3D({
  door,
  lengthFt,
  isOpen,
  body,
  isCalifornia = false,
}: {
  door: DoorPlacement;
  lengthFt: number;
  isOpen: boolean;
  body: (typeof BODY_COLORS)[BodyColor];
  isCalifornia?: boolean;
}) {
  const leafRef = useRef<THREE.Group>(null);
  const length = lengthFt * FEET_TO_METERS;
  const doorW = (door.widthFt ?? 3.0) * FEET_TO_METERS;
  const doorH = 6.5 * FEET_TO_METERS;
  const isLeft = door.wall === "left";
  const wallX = isLeft ? -length / 2 - WALL_T / 2 : length / 2 + WALL_T / 2;
  const centerZ = (door.offsetFt + (door.widthFt ?? 3.0) / 2 - TRAILER_WIDTH_FT / 2) * FEET_TO_METERS;
  const frameT = 0.055;
  const leafW = doorW - frameT;
  const leafThick = 0.045;

  useFrame((_, delta) => {
    if (!leafRef.current) return;
    const targetRot = isOpen ? (isLeft ? -Math.PI * 0.55 : Math.PI * 0.55) : 0;
    leafRef.current.rotation.y = THREE.MathUtils.lerp(leafRef.current.rotation.y, targetRot, Math.min(1, delta * 3.5));
  });

  return (
    <group position={[wallX, 0, centerZ]}>
      <SteelBox size={[WALL_T + 0.04, doorH + frameT, frameT]} position={[0, (doorH + frameT) / 2, -doorW / 2]} color="#262a2e" metalness={0.6} roughness={0.4} />
      <SteelBox size={[WALL_T + 0.04, doorH + frameT, frameT]} position={[0, (doorH + frameT) / 2, doorW / 2]} color="#262a2e" metalness={0.6} roughness={0.4} />
      <SteelBox size={[WALL_T + 0.04, frameT, doorW + frameT]} position={[0, doorH + frameT / 2, 0]} color="#262a2e" metalness={0.6} roughness={0.4} />
      <group ref={leafRef} position={[0, 0, -leafW / 2]}>
        <BodyPanel body={body} size={[leafThick / 2, doorH, leafW]} position={[isLeft ? -leafThick / 4 : leafThick / 4, doorH / 2, leafW / 2]} />
        <InteriorWhitePanel
          size={[leafThick / 2, doorH, leafW]}
          position={[isLeft ? leafThick / 4 : -leafThick / 4, doorH / 2, leafW / 2]}
          isCalifornia={isCalifornia}
        />
        <SteelBox size={[0.11, 0.14, 0.045]} position={[isLeft ? -0.04 : 0.04, 1.0, leafW * 0.85]} color="#1d2024" />
      </group>
    </group>
  );
}

function PorchStructure3D({
  porch,
  lengthFt,
  isOpen,
  body,
  isCalifornia = false,
}: {
  porch: PorchConfig;
  lengthFt: number;
  isOpen: boolean;
  body: (typeof BODY_COLORS)[BodyColor];
  isCalifornia?: boolean;
}) {
  const dividerDoorRef = useRef<THREE.Group>(null);
  const accessDoorRef = useRef<THREE.Group>(null);

  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  const porchW = porch.depthFt * FEET_TO_METERS;
  const wallX = -length / 2 + porchW;
  const halfW = width / 2;
  const doorH = 6.5 * FEET_TO_METERS;
  const headerH = Math.max(0.05, WALL_HEIGHT - doorH);
  const frameT = 0.055;
  const leafThick = 0.045;

  const divDoorW = porch.dividerDoorWidthFt * FEET_TO_METERS;
  const divStart = porch.dividerDoorOffsetFt * FEET_TO_METERS;
  const divEnd = divStart + divDoorW;
  const divLeafW = Math.max(0.2, divDoorW - frameT);

  const accDoorW = porch.accessDoorWidthFt * FEET_TO_METERS;
  const accStart = porch.accessDoorOffsetFt * FEET_TO_METERS;
  const accEnd = accStart + accDoorW;
  const accLeafW = Math.max(0.2, accDoorW - frameT);
  const porchStartX = -length / 2;

  useFrame((_, delta) => {
    const t = Math.min(1, delta * 4.5);
    if (dividerDoorRef.current) {
      dividerDoorRef.current.rotation.y = THREE.MathUtils.lerp(dividerDoorRef.current.rotation.y, isOpen ? -Math.PI * 0.5 : 0, t);
    }
    if (accessDoorRef.current) {
      accessDoorRef.current.rotation.y = THREE.MathUtils.lerp(accessDoorRef.current.rotation.y, isOpen ? Math.PI * 0.55 : 0, t);
    }
  });

  const leftSideSpan = Math.max(0, accStart);
  const rightSideSpan = Math.max(0, porchW - accEnd);

  return (
    <group>
      {divStart > 0.02 && <InteriorWhitePanel isCalifornia={isCalifornia} size={[WALL_T, WALL_HEIGHT, divStart]} position={[wallX, WALL_HEIGHT / 2, -halfW + divStart / 2]} />}
      {width - divEnd > 0.02 && <InteriorWhitePanel isCalifornia={isCalifornia} size={[WALL_T, WALL_HEIGHT, width - divEnd]} position={[wallX, WALL_HEIGHT / 2, -halfW + divEnd + (width - divEnd) / 2]} />}
      <InteriorWhitePanel isCalifornia={isCalifornia} size={[WALL_T, headerH, divDoorW]} position={[wallX, doorH + headerH / 2, -halfW + divStart + divDoorW / 2]} />

      <group ref={dividerDoorRef} position={[wallX, 0, -halfW + divStart]}>
        <SteelBox size={[0.045, doorH, divLeafW]} position={[0, doorH / 2, divLeafW / 2]} color={isCalifornia ? INTERIOR_STAINLESS_COLOR : INTERIOR_WHITE_COLOR} metalness={isCalifornia ? 0.9 : 0.08} roughness={isCalifornia ? 0.24 : 0.55} />
        <SteelBox size={[0.09, 0.14, 0.04]} position={[0.03, 1.0, divLeafW * 0.85]} color="#1d2024" />
      </group>

      {porch.accessWall === "bottom" && (
        <>
          {leftSideSpan > 0.01 && <BodyPanel body={body} size={[leftSideSpan, WALL_HEIGHT, WALL_T]} position={[porchStartX + leftSideSpan / 2, WALL_HEIGHT / 2, halfW + WALL_T / 2]} />}
          {rightSideSpan > 0.01 && <BodyPanel body={body} size={[rightSideSpan, WALL_HEIGHT, WALL_T]} position={[porchStartX + accEnd + rightSideSpan / 2, WALL_HEIGHT / 2, halfW + WALL_T / 2]} />}
          <BodyPanel body={body} size={[accDoorW, headerH, WALL_T]} position={[porchStartX + accStart + accDoorW / 2, doorH + headerH / 2, halfW + WALL_T / 2]} />
        </>
      )}

      {porch.hasWindow && (
        <group position={[-length / 2 - WALL_T / 2, 1.35, 0]}>
          <SteelBox size={[WALL_T + 0.04, 0.9, 1.2]} position={[0, 0, 0]} color="#262a2e" />
          <mesh position={[-WALL_T / 2 - 0.01, 0, 0]}>
            <boxGeometry args={[0.02, 0.8, 1.1]} />
            <meshStandardMaterial color="#8ecae6" metalness={0.15} roughness={0.1} transparent opacity={0.75} />
          </mesh>
        </group>
      )}

      {porch.accessWall === "left" ? (
        <group position={[-length / 2 - WALL_T / 2, 0, -halfW + accStart + accDoorW / 2]}>
          <SteelBox size={[WALL_T + 0.04, doorH + frameT, frameT]} position={[0, (doorH + frameT) / 2, -accDoorW / 2]} color="#262a2e" />
          <SteelBox size={[WALL_T + 0.04, doorH + frameT, frameT]} position={[0, (doorH + frameT) / 2, accDoorW / 2]} color="#262a2e" />
          <SteelBox size={[WALL_T + 0.04, frameT, accDoorW + frameT]} position={[0, doorH + frameT / 2, 0]} color="#262a2e" />
          <group ref={accessDoorRef} position={[0, 0, accLeafW / 2]}>
            <BodyPanel body={body} size={[leafThick / 2, doorH, accLeafW]} position={[-leafThick / 4, doorH / 2, -accLeafW / 2]} />
            <InteriorWhitePanel isCalifornia={isCalifornia} size={[leafThick / 2, doorH, accLeafW]} position={[leafThick / 4, doorH / 2, -accLeafW / 2]} />
            <SteelBox size={[0.11, 0.14, 0.045]} position={[-0.04, 1.0, -accLeafW * 0.85]} color="#1d2024" />
          </group>
        </group>
      ) : (
        <group position={[-length / 2 + accStart + accDoorW / 2, 0, halfW + WALL_T / 2]}>
          <SteelBox size={[frameT, doorH + frameT, WALL_T + 0.04]} position={[-accDoorW / 2, (doorH + frameT) / 2, 0]} color="#262a2e" />
          <SteelBox size={[frameT, doorH + frameT, WALL_T + 0.04]} position={[accDoorW / 2, (doorH + frameT) / 2, 0]} color="#262a2e" />
          <SteelBox size={[accDoorW + frameT, frameT, WALL_T + 0.04]} position={[0, doorH + frameT / 2, 0]} color="#262a2e" />
          <group ref={accessDoorRef} position={[accLeafW / 2, 0, 0]}>
            <BodyPanel body={body} size={[accLeafW, doorH, leafThick / 2]} position={[-accLeafW / 2, doorH / 2, leafThick / 4]} />
            <InteriorWhitePanel isCalifornia={isCalifornia} size={[accLeafW, doorH, leafThick / 2]} position={[-accLeafW / 2, doorH / 2, -leafThick / 4]} />
            <SteelBox size={[0.045, 0.14, 0.11]} position={[-accLeafW * 0.85, 1.0, 0.04]} color="#1d2024" />
          </group>
        </group>
      )}
    </group>
  );
}

function NightLightsAndPlate3D({ lengthFt }: { lengthFt: number }) {
  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  const rearX = -length / 2 - WALL_T - 0.01;
  const halfW = width / 2;
  const stopLeftZ = -halfW + 0.34;
  const stopRightZ = halfW - 0.34;
  const topRowZOffsets = [-halfW + 0.45, -0.35, 0, 0.35, halfW - 0.45];

  return (
    <group>
      {topRowZOffsets.map((zPos, idx) => (
        <mesh key={`rear-top-${idx}`} position={[rearX, WALL_HEIGHT - 0.14, zPos]}>
          <boxGeometry args={[0.014, 0.055, 0.085]} />
          <meshStandardMaterial
            color={idx === 0 || idx === topRowZOffsets.length - 1 ? "#f59e0b" : "#ef4444"}
            emissive={idx === 0 || idx === topRowZOffsets.length - 1 ? "#f59e0b" : "#dc2626"}
            emissiveIntensity={1.6}
            roughness={0.2}
          />
        </mesh>
      ))}
      {[stopLeftZ, stopRightZ].map((zPos, idx) => (
        <group key={`stop-bar-${idx}`} position={[rearX, 1.12, zPos]}>
          <SteelBox size={[0.022, 0.56, 0.08]} position={[0, 0, 0]} color="#151719" metalness={0.6} roughness={0.35} />
          <mesh position={[-0.013, 0, 0]}>
            <boxGeometry args={[0.012, 0.5, 0.05]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.75} roughness={0.2} />
          </mesh>
        </group>
      ))}
      <group position={[rearX, 0.66, stopLeftZ]}>
        <SteelBox size={[0.026, 0.18, 0.32]} position={[0, 0, 0]} color="#16181a" metalness={0.65} roughness={0.35} />
        <mesh position={[-0.015, 0.01, 0]}>
          <boxGeometry args={[0.01, 0.12, 0.26]} />
          <meshStandardMaterial color="#e5e7eb" emissive="#cbd5e1" emissiveIntensity={0.35} roughness={0.3} />
        </mesh>
        <mesh position={[-0.016, -0.105, 0]}>
          <boxGeometry args={[0.012, 0.025, 0.14]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={1.5} roughness={0.2} />
        </mesh>
      </group>
      {[-1, 1].map((side) => {
        const wallZ = side * (halfW + WALL_T + 0.012);
        const xPositions = [-length / 2 + 0.16, -length / 2 + length * 0.36, length / 2 - 0.16];
        return (
          <group key={`side-lights-${side}`}>
            {xPositions.map((xPos, idx) => (
              <mesh key={`side-marker-${side}-${idx}`} position={[xPos, WALL_HEIGHT - 0.14, wallZ]}>
                <boxGeometry args={[0.09, 0.05, 0.014]} />
                <meshStandardMaterial
                  color={idx === 0 ? "#ef4444" : "#f59e0b"}
                  emissive={idx === 0 ? "#dc2626" : "#f59e0b"}
                  emissiveIntensity={1.65}
                  roughness={0.2}
                />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function FoldingExteriorShelf({
  extW,
  exteriorDepth,
  shelfY,
  isOpen,
}: {
  extW: number;
  exteriorDepth: number;
  shelfY: number;
  isOpen: boolean;
}) {
  const hingeRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!hingeRef.current) return;
    // Baja hacia abajo cuando está cerrada la tapa y sube a horizontal al abrir
    const targetX = isOpen ? 0 : Math.PI * 0.48;
    hingeRef.current.rotation.x = THREE.MathUtils.lerp(
      hingeRef.current.rotation.x,
      targetX,
      Math.min(1, delta * 5.0),
    );
  });

  return (
    <group ref={hingeRef} position={[0, shelfY, WALL_T]}>
      <SteelBox
        size={[extW, 0.05, exteriorDepth]}
        position={[0, -0.025, exteriorDepth / 2]}
        color="#cfd6da"
        metalness={0.88}
        roughness={0.22}
      />
      {[-extW * 0.38, extW * 0.38].map((bx) => (
        <SteelBox
          key={bx}
          size={[0.04, 0.22, exteriorDepth * 0.7]}
          position={[bx, -0.135, exteriorDepth * 0.35]}
          color="#52585e"
        />
      ))}
    </group>
  );
}

function ServingCounters3D({
  windowsList,
  items,
  lengthFt,
  isOpen,
}: {
  windowsList: WindowPlacement[];
  items: Equipment[];
  lengthFt: number;
  isOpen: boolean;
}) {
  const wallZ = (TRAILER_WIDTH_FT / 2) * FEET_TO_METERS;
  const interiorDepth = (19 / 12) * FEET_TO_METERS;
  const counterHeight = 3.0 * FEET_TO_METERS;
  const exteriorDepth = 1.0 * FEET_TO_METERS;
  const bodyHeight = Math.max(0.2, counterHeight - 0.06);
  const doorH = Math.max(0.18, bodyHeight - 0.06);
  const frontZ = -interiorDepth + 0.015;

  return (
    <group>
      {windowsList.map((win, idx) => {
        const winStart = win.offsetFt;
        const winEnd = win.offsetFt + win.widthFt;
        const sillFt = win.sillHeightFt ?? 3.0;
        const showCounter = sillFt >= 2.2;

        const hasTortillaInFront = items.some(
          (it) =>
            (it.type === "tortilla_auto" || it.modelKey === "tortilladora_maiz") &&
            it.placement !== "exterior" &&
            it.y + it.h >= TRAILER_WIDTH_FT - 3.6 &&
            it.x + it.w > winStart - 0.25 &&
            it.x < winEnd + 0.25,
        );

        const blockers = items
          .filter(
            (it) =>
              it.placement !== "wall" &&
              it.placement !== "exterior" &&
              it.y + it.h >= TRAILER_WIDTH_FT - 2.4 &&
              it.x + it.w > winStart + 0.05 &&
              it.x < winEnd - 0.05,
          )
          .sort((a, b) => a.x - b.x);

        let cursor = winStart;
        const segments: { startFt: number; endFt: number }[] = [];
        if (!hasTortillaInFront) {
          for (const blk of blockers) {
            const bStart = Math.max(winStart, blk.x);
            const bEnd = Math.min(winEnd, blk.x + blk.w);
            if (bStart > cursor + 0.05) segments.push({ startFt: cursor, endFt: bStart });
            cursor = Math.max(cursor, bEnd);
          }
          if (winEnd > cursor + 0.05) segments.push({ startFt: cursor, endFt: winEnd });
        }

        const extW = win.widthFt * FEET_TO_METERS;
        const extCenterX = (win.offsetFt + win.widthFt / 2 - lengthFt / 2) * FEET_TO_METERS;
        const shelfY = Math.max(0.25, sillFt * FEET_TO_METERS);

        return (
          <group key={win.id ?? idx}>
            <group position={[extCenterX, 0, wallZ]}>
              <FoldingExteriorShelf
                extW={extW}
                exteriorDepth={exteriorDepth}
                shelfY={shelfY}
                isOpen={isOpen}
              />
            </group>
            {showCounter &&
              !hasTortillaInFront &&
              segments.map((seg, sIdx) => {
                const spanFt = seg.endFt - seg.startFt;
                const w = spanFt * FEET_TO_METERS;
                const centerX = ((seg.startFt + seg.endFt) / 2 - lengthFt / 2) * FEET_TO_METERS;
                return (
                  <group key={`${win.id ?? idx}-seg-${sIdx}`} position={[centerX, 0, wallZ]}>
                    <SteelBox
                      size={[w, bodyHeight, interiorDepth - 0.04]}
                      position={[0, bodyHeight / 2, -interiorDepth / 2]}
                      color="#3b4046"
                    />
                    <SteelBox
                      size={[w, 0.06, interiorDepth]}
                      position={[0, counterHeight - 0.03, -interiorDepth / 2]}
                      color="#cfd6da"
                    />
                    <SmartCabinetDoors
                      spanFt={spanFt}
                      totalW={Math.max(0.15, w - 0.08)}
                      doorH={doorH}
                      centerY={0.03 + doorH / 2}
                      frontZ={frontZ}
                      isOpen={isOpen}
                    />
                  </group>
                );
              })}
          </group>
        );
      })}
    </group>
  );
}

function TongueDeck({ frontX, items }: { frontX: number; items: Equipment[] }) {
  const tongueItems = useMemo(
    () =>
      items.filter(
        (it) =>
          it.placement === "exterior" &&
          (it.modelKey === "tanque_lp" || it.modelKey === "generador_12kw"),
      ),
    [items],
  );

  const bounds = useMemo(() => {
    if (tongueItems.length === 0) return null;
    const padX = 0.1;
    const padZ = 0.1;

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const it of tongueItems) {
      const centerX = frontX + (it.x + it.w / 2) * FEET_TO_METERS;
      const centerZ = (it.y + it.h / 2 - TRAILER_WIDTH_FT / 2) * FEET_TO_METERS;
      const halfW = (it.w * FEET_TO_METERS) / 2;
      const halfD = (it.h * FEET_TO_METERS) / 2;

      minX = Math.min(minX, centerX - halfW);
      maxX = Math.max(maxX, centerX + halfW);
      minZ = Math.min(minZ, centerZ - halfD);
      maxZ = Math.max(maxZ, centerZ + halfD);
    }

    return {
      deckLength: Math.max(0.4, maxX - minX + padX * 2),
      deckWidth: Math.max(0.4, maxZ - minZ + padZ * 2),
      centerX: (minX + maxX) / 2,
      centerZ: (minZ + maxZ) / 2,
    };
  }, [tongueItems, frontX]);

  if (!bounds) return null;

  const { deckLength, deckWidth, centerX, centerZ } = bounds;
  const deckY = FLOOR_TOP - 0.025;

  return (
    <group position={[centerX, deckY, centerZ]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[deckLength, 0.045, deckWidth]} />
        <meshStandardMaterial color="#2b3035" metalness={0.72} roughness={0.44} />
      </mesh>
      <SteelBox size={[deckLength, 0.06, 0.035]} position={[0, 0.02, deckWidth / 2 - 0.0175]} color="#1b1f23" metalness={0.8} roughness={0.38} />
      <SteelBox size={[deckLength, 0.06, 0.035]} position={[0, 0.02, -deckWidth / 2 + 0.0175]} color="#1b1f23" metalness={0.8} roughness={0.38} />
      <SteelBox size={[0.035, 0.06, deckWidth]} position={[deckLength / 2 - 0.0175, 0.02, 0]} color="#1b1f23" metalness={0.8} roughness={0.38} />
      <SteelBox size={[0.035, 0.06, deckWidth]} position={[-deckLength / 2 + 0.0175, 0.02, 0]} color="#1b1f23" metalness={0.8} roughness={0.38} />
    </group>
  );
}

function Chassis({ lengthFt, items }: { lengthFt: number; items: Equipment[] }) {
  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  const axles = getAxlePositionsM(lengthFt);
  const front = length / 2 + WALL_T;
  const tongueLengthM = 5 * FEET_TO_METERS;
  const tongueTip = front + tongueLengthM;
  const wheelOffsetZ = width / 2 - 0.04;

  return (
    <group>
      {axles.map((x) => (
        <group key={x}>
          <mesh position={[x, WHEEL_RADIUS - 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, width - 0.1, 12]} />
            <meshStandardMaterial color="#383d40" metalness={0.7} roughness={0.45} />
          </mesh>
          <Wheel x={x} z={wheelOffsetZ} radius={WHEEL_RADIUS} />
          <Wheel x={x} z={-wheelOffsetZ} radius={WHEEL_RADIUS} />
        </group>
      ))}
      <ExteriorFender axlePositionsM={axles} wallZ={width / 2} side={1} />
      <ExteriorFender axlePositionsM={axles} wallZ={width / 2} side={-1} />
      <group position={[0, FLOOR_TOP, 0]}>
        <BeamBetween start={[front, -0.2, -width * 0.32]} end={[tongueTip, -0.2, 0]} />
        <BeamBetween start={[front, -0.2, width * 0.32]} end={[tongueTip, -0.2, 0]} />
        <BeamBetween start={[front + 0.4, -0.2, 0]} end={[tongueTip + 0.18, -0.2, 0]} />
        <SteelBox size={[0.3, 0.16, 0.22]} position={[tongueTip + 0.15, -0.17, 0]} color="#50585e" />
      </group>
      <TongueDeck frontX={front} items={items} />
    </group>
  );
}

function Roof({ lengthFt, body }: { lengthFt: number; body: (typeof BODY_COLORS)[BodyColor] }) {
  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  return (
    <BodyPanel
      body={body}
      size={[length + WALL_T * 2 + 0.08, 0.09, width + WALL_T * 2 + 0.08]}
      position={[0, WALL_HEIGHT + 0.045, 0]}
    />
  );
}

function SingleHood3D({ side, hotItems, lengthFt, porch }: { side: "back" | "front"; hotItems: Equipment[]; lengthFt: number; porch?: PorchConfig }) {
  const hoodGeometry = useMemo(() => {
    if (!hotItems.length) return null;
    const minX = Math.min(...hotItems.map((i) => i.x));
    const maxX = Math.max(...hotItems.map((i) => i.x + i.w));
    const minBoundaryFt = porch?.enabled ? porch.depthFt : 0;
    const startFt = minX <= minBoundaryFt + 0.01 ? minBoundaryFt : Math.max(minBoundaryFt, minX - 0.5);
    const endFt = maxX >= lengthFt - 0.01 ? lengthFt : Math.min(lengthFt, maxX + 0.5);
    const w = Math.max(0.4, endFt - startFt) * FEET_TO_METERS;
    const dBottom = 3.0 * FEET_TO_METERS;
    const dTop = 1.65 * FEET_TO_METERS;
    const h = 1.5 * FEET_TO_METERS;
    const shape = new THREE.Shape();
    shape.moveTo(0, -h / 2);
    shape.lineTo(-dBottom, -h / 2);
    shape.lineTo(-dTop, h / 2);
    shape.lineTo(0, h / 2);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-w / 2, 0, 0);
    const centerX = ((startFt + endFt) / 2 - lengthFt / 2) * FEET_TO_METERS;
    const wallZ = side === "back" ? (-TRAILER_WIDTH_FT / 2) * FEET_TO_METERS + 0.015 : (TRAILER_WIDTH_FT / 2) * FEET_TO_METERS - 0.015;
    return { geo, w, dBottom, h, centerX, wallZ, bottomY: 6.0 * FEET_TO_METERS };
  }, [hotItems, lengthFt, side, porch]);

  useEffect(() => () => hoodGeometry?.geo.dispose(), [hoodGeometry]);
  if (!hoodGeometry) return null;
  const { geo, w, dBottom, h, centerX, wallZ, bottomY } = hoodGeometry;
  return (
    <group>
      <group position={[centerX, bottomY + h / 2, wallZ]} rotation={[0, side === "back" ? 0 : Math.PI, 0]}>
        <mesh geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial color="#1d2024" metalness={0.85} roughness={0.26} />
        </mesh>
        <SteelBox size={[w * 0.96, 0.03, dBottom * 0.88]} position={[0, -h / 2 + 0.02, dBottom * 0.48]} color="#6a7378" metalness={0.9} roughness={0.22} />
        <mesh position={[0, -h / 2 + 0.005, dBottom * 0.65]}>
          <boxGeometry args={[w * 0.9, 0.012, 0.05]} />
          <meshStandardMaterial color="#fff4db" emissive="#ffdf9e" emissiveIntensity={1.6} />
        </mesh>
      </group>
      <CentrifugalRoofExhaustGlb centerX={centerX} roofTopY={WALL_HEIGHT + 0.09} side={side} />
    </group>
  );
}

function ExhaustHood3D({ items, lengthFt, porch }: { items: Equipment[]; lengthFt: number; porch?: PorchConfig }) {
  const minBoundaryFt = porch?.enabled ? porch.depthFt : 0;
  const backHot = items.filter((i) => i.isHotGas && i.placement !== "exterior" && i.x >= minBoundaryFt - 0.05 && i.y + i.h / 2 < TRAILER_WIDTH_FT / 2);
  const frontHot = items.filter((i) => i.isHotGas && i.placement !== "exterior" && i.x >= minBoundaryFt - 0.05 && i.y + i.h / 2 >= TRAILER_WIDTH_FT / 2);
  return (
    <group>
      {backHot.length > 0 && <SingleHood3D side="back" hotItems={backHot} lengthFt={lengthFt} porch={porch} />}
      {frontHot.length > 0 && <SingleHood3D side="front" hotItems={frontHot} lengthFt={lengthFt} porch={porch} />}
    </group>
  );
}

function ExteriorCage({ w, d, h }: { w: number; d: number; h: number }) {
  const pad = 0.06;
  const cw = w + pad * 2;
  const cd = d + pad * 2;
  const ch = h + 0.08;
  const bar = 0.032;
  const color = "#141619";
  const railCount = Math.max(4, Math.round(ch / 0.24));

  return (
    <group>
      <SteelBox size={[cw, 0.04, cd]} position={[0, 0.02, 0]} color="#1d2024" metalness={0.7} roughness={0.45} />
      {[
        [-cw / 2, -cd / 2],
        [cw / 2, -cd / 2],
        [-cw / 2, cd / 2],
        [cw / 2, cd / 2],
      ].map(([px, pz], idx) => (
        <SteelBox key={`post-${idx}`} size={[bar, ch, bar]} position={[px, ch / 2, pz]} color={color} metalness={0.78} roughness={0.38} />
      ))}
      {Array.from({ length: railCount }, (_, i) => {
        const y = ((i + 1) / railCount) * ch;
        return (
          <group key={`rail-${i}`}>
            <SteelBox size={[bar, bar, cd]} position={[cw / 2, y, 0]} color={color} metalness={0.78} roughness={0.38} />
            <SteelBox size={[cw, bar, bar]} position={[0, y, -cd / 2]} color={color} metalness={0.78} roughness={0.38} />
            <SteelBox size={[cw, bar, bar]} position={[0, y, cd / 2]} color={color} metalness={0.78} roughness={0.38} />
          </group>
        );
      })}
    </group>
  );
}

function EquipmentFallback({ type, spanFt, w, d, h, isOpen, isOnMergedCounter = false }: { type: string; spanFt: number; w: number; d: number; h: number; isOpen: boolean; isOnMergedCounter?: boolean }) {
  if (type.startsWith("table")) {
    const topThickness = 0.065;
    const legHeight = h - topThickness;
    const legInset = 0.055;
    const frontZ = d / 2 - 0.032;
    const doorH = Math.max(0.2, legHeight - 0.05);
    const legCount = w <= 1.4 ? 2 : Math.max(2, Math.round(w / 1.1) + 1);
    const legXPositions = Array.from(
      { length: legCount },
      (_, i) => -w / 2 + legInset + (i / (legCount - 1)) * (w - legInset * 2),
    );

    return (
      <group>
        <SteelBox size={[w, topThickness, d]} position={[0, h - topThickness / 2, 0]} color="#cfd6da" />
        <SteelBox size={[0.024, legHeight, d - 0.04]} position={[-w / 2 + 0.016, legHeight / 2, 0]} color="#b8c0c4" metalness={0.86} roughness={0.26} />
        <SteelBox size={[0.024, legHeight, d - 0.04]} position={[w / 2 - 0.016, legHeight / 2, 0]} color="#b8c0c4" metalness={0.86} roughness={0.26} />
        <SteelBox size={[w - 0.04, legHeight, 0.024]} position={[0, legHeight / 2, -d / 2 + 0.016]} color="#b8c0c4" metalness={0.86} roughness={0.26} />
        {legXPositions.map((lx) => (
          <group key={lx}>
            <SteelBox size={[0.045, legHeight, 0.045]} position={[lx, legHeight / 2, -d / 2 + legInset]} color="#687075" />
            <SteelBox size={[0.045, legHeight, 0.045]} position={[lx, legHeight / 2, d / 2 - legInset]} color="#687075" />
          </group>
        ))}
        <SteelBox size={[w - 0.1, 0.035, d - 0.1]} position={[0, h * 0.18, 0]} color="#687075" />
        <SmartCabinetDoors
          spanFt={spanFt}
          totalW={Math.max(0.15, w - 0.08)}
          doorH={doorH}
          centerY={0.05 + doorH / 2}
          frontZ={frontZ}
          isOpen={isOpen}
        />
      </group>
    );
  }
  if (type === "minisplit") {
    return (
      <group>
        <SteelBox size={[w, h, d]} position={[0, h / 2, 0]} color="#f8fafc" metalness={0.12} roughness={0.32} />
        <SteelBox size={[w * 0.9, h * 0.2, 0.025]} position={[0, h * 0.22, d / 2 + 0.01]} color="#334155" metalness={0.3} roughness={0.45} />
      </group>
    );
  }
  if (type === "repisa_inox") {
    return (
      <group>
        <SteelBox size={[w, 0.045, d]} position={[0, h - 0.0225, 0]} color="#cfd6da" />
        <SteelBox size={[0.04, h - 0.045, d * 0.7]} position={[-w * 0.42, (h - 0.045) / 2, -d * 0.15]} color="#9aa3a8" />
        <SteelBox size={[0.04, h - 0.045, d * 0.7]} position={[w * 0.42, (h - 0.045) / 2, -d * 0.15]} color="#9aa3a8" />
      </group>
    );
  }
  if (type === "gen_12kw") {
    return (
      <group>
        <SteelBox size={[w, h * 0.85, d]} position={[0, h * 0.425, 0]} color="#252a2e" metalness={0.55} roughness={0.42} />
        <SteelBox size={[w * 0.72, h * 0.45, 0.04]} position={[0, h * 0.48, d / 2 + 0.01]} color="#d0d6da" />
        <SteelBox size={[w, 0.07, d]} position={[0, 0.035, 0]} color="#111315" />
      </group>
    );
  }
  if (type === "lp_tank") {
    return (
      <group>
        <mesh position={[0, h * 0.48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[Math.min(w, d) * 0.42, Math.min(w, d) * 0.42, h * 0.82, 24]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.45} roughness={0.32} />
        </mesh>
        <SteelBox size={[w * 0.55, 0.14, d * 0.55]} position={[0, h * 0.92, 0]} color="#334155" />
      </group>
    );
  }
  if (type === "tv_ext" || type === "sign_3d") {
    return (
      <group>
        <SteelBox size={[w, h, d * 0.35]} position={[0, h / 2, 0]} color="#14171a" />
        <mesh position={[0, h / 2, d * 0.19]}>
          <boxGeometry args={[w * 0.94, h * 0.88, 0.02]} />
          <meshStandardMaterial
            color={type === "sign_3d" ? "#fff7ed" : "#1e293b"}
            emissive={type === "sign_3d" ? "#fb923c" : "#38bdf8"}
            emissiveIntensity={type === "sign_3d" ? 1.4 : 0.45}
            roughness={0.2}
          />
        </mesh>
      </group>
    );
  }
  if (type === "hot_case12") {
    return (
      <group>
        <SteelBox size={[w, h * 0.25, d]} position={[0, h * 0.125, 0]} color="#334155" />
        <mesh position={[0, h * 0.62, 0]}>
          <boxGeometry args={[w * 0.92, h * 0.72, d * 0.92]} />
          <meshPhysicalMaterial color="#fde68a" transmission={0.55} opacity={0.45} transparent roughness={0.12} />
        </mesh>
      </group>
    );
  }
  if (type === "overhead_cab") {
    return (
      <group>
        <SteelBox size={[w, h, d]} position={[0, h / 2, 0]} color="#cbd5e1" />
        <SteelBox size={[0.02, h * 0.22, 0.04]} position={[0, h * 0.5, d / 2 + 0.015]} color="#1e293b" />
      </group>
    );
  }
  return (
    <group>
      {!isOnMergedCounter && <SteelBox size={[w, h - 0.06, d - 0.05]} position={[0, (h - 0.06) / 2, -0.025]} color="#4a5055" />}
      <SteelBox size={[w, 0.06, d]} position={[0, 0.03, 0]} color="#cfd6da" />
      {isOpen && spanFt > 0 && <SteelBox size={[0.02, 0.02, 0.02]} position={[0, h * 0.5, 0]} color="#cfd6da" />}
    </group>
  );
}

const EQUIPMENT_HEIGHT_FT: Record<string, number> = {
  fryer40: 3.75,
  griddle48: 1.27,
  griddle36: 1.27,
  griddle24: 1.27,
  grill36: 1.25,
  grill24: 1.25,
  stove4q: 1.11,
  stove2q: 1.11,
  stove4q_oven: 3.95,
  stove6q_oven: 3.95,
  griddle_oven: 3.95,
  stockpot: 1.89,
  trompo: 2.5,
  bme3: 2.85,
  bme2: 2.95,
  warmer50: 0.75,
  fridge1p: 6.69,
  fridge2p: 6.69,
  undercounter2p: 3.0,
  prep29: 3.67,
  prep48: 3.67,
  freezer1p: 6.69,
  chest_freezer: 2.8,
  sink92: 3.58,
  sink74: 3.58,
  sink63: 3.58,
  repisa_inox: 1.0,
};

const AUTO_STAND_HEIGHT_FT = 2.5;

function isRefrigeratorModel(item: Equipment) {
  return (
    item.modelKey.startsWith("refrigerador") ||
    item.modelKey.startsWith("congelador_1p") ||
    item.modelKey.startsWith("congelador_2p") ||
    item.type.includes("fridge") ||
    item.type.includes("freezer")
  );
}

interface DoorPivotRig {
  pivot: THREE.Object3D;
  openAngle: number;
}

function hasBaseUnder(item: Equipment, allItems: Equipment[]) {
  if (item.placement !== "counter") return false;
  return allItems.some(
    (b) => b.placement === "base" && item.x >= b.x - 0.05 && item.x + item.w <= b.x + b.w + 0.05 && item.y >= b.y - 0.05 && item.y + item.h <= b.y + b.h + 0.05,
  );
}

function buildMergedCounterGroups(allItems: Equipment[], lengthFt: number): MergedCounterGroup[] {
  const standItems = allItems.filter((item) => item.placement === "counter" && !hasBaseUnder(item, allItems));
  if (!standItems.length) return [];
  const sorted = [...standItems].sort((a, b) => a.x - b.x || a.y - b.y);
  const visited = new Set<string>();
  const clusters: Equipment[][] = [];

  for (const seed of sorted) {
    if (visited.has(seed.id)) continue;
    visited.add(seed.id);
    const cluster = [seed];
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (const cand of sorted) {
        if (visited.has(cand.id)) continue;
        const touches = cluster.some((m) => {
          const deg = ((m.rotation % 360) + 360) % 360;
          const isHoriz = deg === 0 || deg === 180;
          return isHoriz
            ? Math.abs(m.y - cand.y) < 1.3 && Math.max(cand.x - (m.x + m.w), m.x - (cand.x + cand.w)) <= 0.85
            : Math.abs(m.x - cand.x) < 1.3 && Math.max(cand.y - (m.y + m.h), m.y - (cand.y + cand.h)) <= 0.85;
        });
        if (touches) {
          visited.add(cand.id);
          cluster.push(cand);
          expanded = true;
        }
      }
    }
    clusters.push(cluster);
  }

  return clusters.map((cluster) => {
    const ref = cluster[0];
    const deg = ((ref.rotation % 360) + 360) % 360;
    const isHoriz = deg === 0 || deg === 180;
    const minX = Math.min(...cluster.map((c) => c.x));
    const maxX = Math.max(...cluster.map((c) => c.x + c.w));
    const minY = Math.min(...cluster.map((c) => c.y));
    const maxY = Math.max(...cluster.map((c) => c.y + c.h));
    const spanFt = isHoriz ? maxX - minX : maxY - minY;
    const depthFt = isHoriz ? Math.max(...cluster.map((c) => c.h)) : Math.max(...cluster.map((c) => c.w));
    return {
      key: cluster.map((c) => c.id).join("_"),
      spanFt,
      centerX: ((minX + maxX) / 2 - lengthFt / 2) * FEET_TO_METERS,
      centerZ: ((minY + maxY) / 2 - TRAILER_WIDTH_FT / 2) * FEET_TO_METERS,
      rotationY: (-deg * Math.PI) / 180,
      wM: spanFt * FEET_TO_METERS,
      dM: depthFt * FEET_TO_METERS,
      hM: AUTO_STAND_HEIGHT_FT * FEET_TO_METERS,
    };
  });
}

function Equipment3D({ item, lengthFt, allItems, isOpen }: { item: Equipment; lengthFt: number; allItems: Equipment[]; isOpen: boolean }) {
  const [model, setModel] = useState<THREE.Object3D | null>(null);
  const doorRigsRef = useRef<DoorPivotRig[]>([]);
  const footprint = unrotatedFootprint(item);
  const w = footprint.w * FEET_TO_METERS;
  const d = footprint.h * FEET_TO_METERS;
  const rawHeightFt = item.heightFt ?? EQUIPMENT_HEIGHT_FT[item.type] ?? 2.5;
  const h = rawHeightFt * FEET_TO_METERS;
  const transform = equipmentWorldTransform(item, lengthFt);
  const yawOffset = MODEL_YAW_OFFSET[item.modelKey] ?? Math.PI;

  const isExterior = item.placement === "exterior";
  const hideIn3D =
    (item.type === "tv_ext" && item.placement === "wall") ||
    item.modelKey === "letrero_basico";
  const lengthM = lengthFt * FEET_TO_METERS;
  const frontX = lengthM / 2 + WALL_T;

  const centerFtX = item.x + item.w / 2;
  const centerFtY = item.y + item.h / 2;
  const exteriorPosition: Vec3 = [frontX + centerFtX * FEET_TO_METERS, 0.02, (centerFtY - TRAILER_WIDTH_FT / 2) * FEET_TO_METERS];

  const baseUnder =
    item.placement === "counter"
      ? allItems.find(
          (b) => b.placement === "base" && item.x >= b.x - 0.05 && item.x + item.w <= b.x + b.w + 0.05 && item.y >= b.y - 0.05 && item.y + item.h <= b.y + b.h + 0.05,
        )
      : undefined;
  const isOnMergedCounter = item.placement === "counter" && !baseUnder;
  const elevationFt =
    item.placement === "wall"
      ? (item.mountHeightFt ?? 6.3)
      : isOnMergedCounter
        ? AUTO_STAND_HEIGHT_FT
        : (baseUnder?.surfaceHeightFt ?? 0);
  const isFridge = isRefrigeratorModel(item);
  const isTwoDoorFridge =
    item.modelKey.includes("2p") || item.type.includes("2p") || item.type.includes("glass_fridge2p");
  const isGriddle = item.modelKey.startsWith("plancha_") || item.type.startsWith("griddle");

  useEffect(() => {
    if (hideIn3D) return;
    let active = true;
    doorRigsRef.current = [];
    setModel(null);

    void loadOptionalModel(item.modelKey).then((source) => {
      if (!active || !source) return;
      const fitted = normalizedModel(source, w, d, h, yawOffset);
      if (!fitted) return;

      const doorNodes: THREE.Object3D[] = [];
      fitted.traverse((obj) => {
        const n = (obj.name || "").toLowerCase();
        if (obj !== fitted && (n.includes("door") || n.includes("puerta") || n.includes("leaf") || n.includes("wing"))) {
          doorNodes.push(obj);
        }
      });

      if (isFridge && doorNodes.length > 0) {
        const rigs: DoorPivotRig[] = [];
        for (const node of doorNodes) {
          const box = new THREE.Box3().setFromObject(node);
          const center = box.getCenter(new THREE.Vector3());
          const isRightLeaf = center.x >= 0;
          const hingePos = new THREE.Vector3(isRightLeaf ? box.max.x : box.min.x, box.min.y, box.max.z);
          const parent = node.parent ?? fitted;
          const pivot = new THREE.Group();
          pivot.position.copy(hingePos);
          parent.add(pivot);
          pivot.attach(node);
          rigs.push({ pivot, openAngle: isRightLeaf ? Math.PI * 0.52 : -Math.PI * 0.52 });
        }
        doorRigsRef.current = rigs;
      }

      setModel(fitted);
    });

    return () => {
      active = false;
    };
  }, [hideIn3D, item.modelKey, item.type, item.placement, w, d, h, yawOffset, isFridge]);

  useFrame((_, delta) => {
    const t = Math.min(1, delta * 5.0);
    for (const rig of doorRigsRef.current) {
      rig.pivot.rotation.y = THREE.MathUtils.lerp(rig.pivot.rotation.y, isOpen ? rig.openAngle : 0, t);
    }
  });

  if (hideIn3D) {
    return null;
  }

  if (isExterior) {
    const showCage = item.modelKey === "tanque_lp" || item.modelKey === "generador_12kw";
    return (
      <group name={item.modelKey} position={exteriorPosition} rotation={[0, (-item.rotation * Math.PI) / 180, 0]}>
        {model ? <primitive object={model} /> : <EquipmentFallback type={item.type} spanFt={footprint.w} w={w} d={d} h={h} isOpen={isOpen} />}
        {showCage && <ExteriorCage w={w} d={d} h={h} />}
      </group>
    );
  }

  return (
    <group name={item.modelKey} position={transform.position} rotation={[0, transform.rotationY, 0]}>
      <group position={[0, elevationFt * FEET_TO_METERS, 0]}>
        {model ? (
          <primitive object={model} />
        ) : (
          <EquipmentFallback type={item.type} spanFt={footprint.w} w={w} d={d} h={h} isOpen={isOpen} isOnMergedCounter={isOnMergedCounter} />
        )}
        {isGriddle && (
          <mesh position={[0, h * 0.62, -d * 0.46]} castShadow={false} receiveShadow>
            <boxGeometry args={[w * 0.98, h * 0.55, 0.028]} />
            <meshStandardMaterial color="#b8c0c4" metalness={0.72} roughness={0.42} />
          </mesh>
        )}
        {isFridge && model && doorRigsRef.current.length === 0 && (
          <group position={[0, 0, d * 0.49]}>
            {isTwoDoorFridge ? (
              <>
                <SingleHingedDoor totalW={w * 0.48} doorH={h * 0.92} centerY={h * 0.5} frontZ={0.015} isOpen={isOpen} color="#c4ccd1" />
                <group position={[w * 0.5, h * 0.5, 0.015]} rotation={[0, isOpen ? 1.42 : 0, 0]}>
                  <SteelBox size={[w * 0.48, h * 0.92, 0.03]} position={[-w * 0.24, 0, 0]} color="#c4ccd1" />
                </group>
              </>
            ) : (
              <SingleHingedDoor totalW={w * 0.94} doorH={h * 0.92} centerY={h * 0.5} frontZ={0.015} isOpen={isOpen} color="#c4ccd1" />
            )}
          </group>
        )}
      </group>
    </group>
  );
}

function TrailerModel({
  lengthFt,
  items,
  door,
  porch,
  windowsList,
  tvItems,
  emergencyWindow,
  selectedWindowId,
  bodyColor,
  interior,
  openDoors,
  isCalifornia = false,
}: {
  lengthFt: number;
  items: Equipment[];
  door: DoorPlacement;
  porch?: PorchConfig;
  windowsList: WindowPlacement[];
  tvItems?: Equipment[];
  emergencyWindow?: EmergencyWindowPlacement;
  selectedWindowId?: string;
  bodyColor: BodyColor;
  interior: boolean;
  openDoors: boolean;
  isCalifornia?: boolean;
}) {
  const body = BODY_COLORS[bodyColor];
  const standardFloorTexture = useMemo(makeFloorTexture, []);
  const aluminumFloorTexture = useMemo(makeAluminumDiamondTexture, []);
  useEffect(
    () => () => {
      standardFloorTexture.dispose();
      aluminumFloorTexture.dispose();
    },
    [standardFloorTexture, aluminumFloorTexture],
  );
  const activeFloorTexture = isCalifornia ? aluminumFloorTexture : standardFloorTexture;
  const mergedCounters = useMemo(() => buildMergedCounterGroups(items, lengthFt), [items, lengthFt]);
  const primaryWindow = windowsList[0] ?? { offsetFt: 5.5, widthFt: 4 };

  return (
    <group>
      <Chassis lengthFt={lengthFt} items={items} />
      <group position={[0, FLOOR_TOP, 0]}>
        <FloorWithWheelNotches lengthFt={lengthFt} floorTexture={activeFloorTexture} isCalifornia={isCalifornia} />
        <InteriorWheelWells lengthFt={lengthFt} floorTexture={activeFloorTexture} isCalifornia={isCalifornia} />
        <ServingCounters3D windowsList={windowsList} items={items} lengthFt={lengthFt} isOpen={openDoors} />
        {!porch?.enabled && <AccessDoor3D door={door} lengthFt={lengthFt} isOpen={openDoors} body={body} isCalifornia={isCalifornia} />}
        {porch?.enabled && <PorchStructure3D porch={porch} lengthFt={lengthFt} isOpen={openDoors} body={body} isCalifornia={isCalifornia} />}
        <TrailerWalls
          lengthFt={lengthFt}
          body={body}
          door={door}
          porch={porch}
          interior={interior}
          isCalifornia={isCalifornia}
          servingWindow={primaryWindow}
          windows={windowsList}
          tvItems={tvItems}
          items={items}
          emergencyWindow={emergencyWindow}
          selectedWindowId={selectedWindowId}
          isOpen={openDoors}
        />
        <NightLightsAndPlate3D lengthFt={lengthFt} />
        {!interior && <Roof lengthFt={lengthFt} body={body} />}
        <ExhaustHood3D items={items} lengthFt={lengthFt} porch={porch} />
        {mergedCounters.map((g) => (
          <MergedCounterStand3D key={g.key} group={g} isOpen={openDoors} />
        ))}
        {items.map((item) => (
          <Equipment3D key={item.id} item={item} lengthFt={lengthFt} allItems={items} isOpen={openDoors} />
        ))}
      </group>
    </group>
  );
}

function ReadySignal() {
  const ready = useRef(false);
  useFrame((state) => {
    if (ready.current) return;
    ready.current = true;
    state.gl.domElement.closest("[data-viewer-root]")?.setAttribute("data-scene-ready", "true");
  });
  return null;
}

export function TrailerViewer3D({
  items,
  length,
  door,
  porch,
  windows,
  tvItems,
  emergencyWindow,
  onChangeEmergencyWindow,
  selectedWindowId,
  onSelectWindow,
  onUpdateWindows,
  isCalifornia = false,
  servingWindow = { offsetFt: 5.5, widthFt: 4, heightFt: 3.5, sillHeightFt: 3.0 },
}: {
  items: Equipment[];
  length: number;
  door: DoorPlacement;
  porch?: PorchConfig;
  windows?: WindowPlacement[];
  tvItems?: Equipment[];
  emergencyWindow?: EmergencyWindowPlacement;
  onChangeEmergencyWindow?: (
    updater: (prev: EmergencyWindowPlacement) => EmergencyWindowPlacement,
  ) => void;
  selectedWindowId?: string;
  onSelectWindow?: (id: string) => void;
  onUpdateWindows?: (updater: (prev: WindowPlacement[]) => WindowPlacement[]) => void;
  isCalifornia?: boolean;
  servingWindow?: WindowPlacement;
}) {
  const [interior, setInterior] = useState(false);
  const [openDoors, setOpenDoors] = useState(false);
  const [bodyColor, setBodyColor] = useState<BodyColor>("white");
  const [canvasKey, setCanvasKey] = useState(0);
  const axleCount = getAxleCount(length);
  const lengthMeters = length * FEET_TO_METERS;
  const cameraPosition: Vec3 = [lengthMeters * 0.72 + 2.4, 4.8 + length * 0.08, lengthMeters * 0.95 + 4];
  const shadowSpan = Math.max(8, lengthMeters);
  const windowsList = windows && windows.length > 0 ? windows : [servingWindow];
  const activeWin = windowsList.find((w) => w.id === selectedWindowId) ?? windowsList[0];
  const activeWinId = activeWin?.id ?? "win-1";
  const activeHeight = activeWin?.heightFt ?? 3.5;
  const activeSill = activeWin?.sillHeightFt ?? 3.0;
  const activeWidth = activeWin?.widthFt ?? 4.0;

  function patchActiveWindow(fn: (w: Required<WindowPlacement>) => Required<WindowPlacement>) {
    if (!onUpdateWindows || !activeWin) return;
    onUpdateWindows((prev) =>
      prev.map((w) => {
        const id = w.id ?? "win-1";
        if (id !== activeWinId) return w;
        const current: Required<WindowPlacement> = {
          id,
          offsetFt: w.offsetFt,
          widthFt: w.widthFt,
          heightFt: w.heightFt ?? 3.5,
          sillHeightFt: w.sillHeightFt ?? 3.0,
        };
        return fn(current);
      }),
    );
  }

  function handleEmergencyWallChange(wall: EmergencyWindowWall) {
    if (!onChangeEmergencyWindow) return;
    onChangeEmergencyWindow((prev) => {
      const spanMax = wall === "right" ? TRAILER_WIDTH_FT - prev.widthFt - 0.5 : length - prev.widthFt - 0.5;
      return {
        ...prev,
        wall,
        offsetFt: clamp(prev.offsetFt, 0.5, Math.max(0.5, spanMax)),
      };
    });
  }

  function handleEmergencyOffsetNudge(delta: number) {
    if (!onChangeEmergencyWindow) return;
    onChangeEmergencyWindow((prev) => {
      const spanMax =
        prev.wall === "right" ? TRAILER_WIDTH_FT - prev.widthFt - 0.5 : length - prev.widthFt - 0.5;
      return {
        ...prev,
        offsetFt: clamp(Number((prev.offsetFt + delta).toFixed(2)), 0.5, Math.max(0.5, spanMax)),
      };
    });
  }

  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-[#12141a] text-zinc-100" data-viewer-root>
      <div className="border-b border-zinc-800 bg-[#171a21] px-3 py-2 sm:px-4 sm:py-3">
        <div className="grid grid-cols-2 items-center gap-1.5 sm:flex sm:flex-wrap sm:justify-between sm:gap-3">
          <button
            type="button"
            onClick={() => setInterior((v) => !v)}
            className="w-full rounded-md bg-red-600 px-2.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 sm:w-auto sm:px-4 sm:text-sm"
          >
            {interior ? "VER EXTERIOR" : "VER INTERIOR"}
          </button>
          <button
            type="button"
            onClick={() => setOpenDoors((v) => !v)}
            className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-[11px] font-bold leading-tight text-zinc-100 shadow-sm transition hover:bg-zinc-800 sm:w-auto sm:px-4 sm:text-sm"
          >
            {openDoors ? "CERRAR PUERTA Y VENTANA" : "ABRIR PUERTA Y VENTANA"}
          </button>
          <div className="flex w-full items-center gap-1.5 sm:w-auto sm:gap-2">
            <label htmlFor="body-color" className="text-[11px] font-bold tracking-wider text-zinc-400 sm:text-xs">
              COLOR
            </label>
            <select
              id="body-color"
              value={bodyColor}
              onChange={(e) => setBodyColor(e.target.value as BodyColor)}
              className="min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 sm:flex-none sm:px-3 sm:py-2 sm:text-sm"
            >
              {Object.entries(BODY_COLORS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <span className="col-span-2 text-center text-[11px] font-medium text-zinc-300 sm:w-auto sm:text-left sm:text-xs">
            {length} × 8.5 ft · {axleCount} ejes · {items.length} equipo(s) · {windowsList.length} ventana(s)
          </span>
        </div>
      </div>

      {onUpdateWindows && activeWin && (
        <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-[#1d2029] px-4 py-2 text-xs font-bold text-zinc-200">
          {windowsList.length > 1 && (
            <select
              value={activeWinId}
              onChange={(e) => onSelectWindow?.(e.target.value)}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs font-bold text-zinc-100"
            >
              {windowsList.map((w, i) => (
                <option key={w.id ?? i} value={w.id ?? `win-${i}`}>
                  Ventana {i + 1}
                </option>
              ))}
            </select>
          )}
          <span className="text-zinc-300">
            {activeWidth.toFixed(1)}' × {activeHeight.toFixed(1)}' · antepecho {activeSill.toFixed(1)}'
          </span>
          <div className="flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-100">
            <span>Mover</span>
            <button type="button" onClick={() => patchActiveWindow((w) => ({ ...w, offsetFt: clamp(Number((w.offsetFt - 0.5).toFixed(2)), 0, Math.max(0, length - w.widthFt)) }))} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">←</button>
            <button type="button" onClick={() => patchActiveWindow((w) => ({ ...w, offsetFt: clamp(Number((w.offsetFt + 0.5).toFixed(2)), 0, Math.max(0, length - w.widthFt)) }))} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">→</button>
          </div>
          <div className="flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-100">
            <span>Ancho</span>
            <button type="button" onClick={() => patchActiveWindow((w) => { const nextW = clamp(Number((w.widthFt - 0.5).toFixed(2)), 1.5, length); return { ...w, widthFt: nextW, offsetFt: clamp(w.offsetFt, 0, Math.max(0, length - nextW)) }; })} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">-0.5'</button>
            <button type="button" onClick={() => patchActiveWindow((w) => { const nextW = clamp(Number((w.widthFt + 0.5).toFixed(2)), 1.5, length); return { ...w, widthFt: nextW, offsetFt: clamp(w.offsetFt, 0, Math.max(0, length - nextW)) }; })} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">+0.5'</button>
          </div>
          <div className="flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-100">
            <span>Alto</span>
            <button type="button" onClick={() => patchActiveWindow((w) => { const nextH = clamp(Number((w.heightFt - 0.5).toFixed(2)), 1.0, WALL_HEIGHT_FT); return { ...w, heightFt: nextH, sillHeightFt: clamp(w.sillHeightFt, 0, Math.max(0, WALL_HEIGHT_FT - nextH)) }; })} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">-0.5'</button>
            <button type="button" onClick={() => patchActiveWindow((w) => { const nextH = clamp(Number((w.heightFt + 0.5).toFixed(2)), 1.0, WALL_HEIGHT_FT); return { ...w, heightFt: nextH, sillHeightFt: clamp(w.sillHeightFt, 0, Math.max(0, WALL_HEIGHT_FT - nextH)) }; })} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">+0.5'</button>
          </div>
          <div className="flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-100">
            <span>Antepecho</span>
            <button type="button" onClick={() => patchActiveWindow((w) => ({ ...w, sillHeightFt: clamp(Number((w.sillHeightFt - 0.5).toFixed(2)), 0.0, Math.max(0.0, WALL_HEIGHT_FT - w.heightFt)) }))} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">↓ -0.5'</button>
            <button type="button" onClick={() => patchActiveWindow((w) => ({ ...w, sillHeightFt: clamp(Number((w.sillHeightFt + 0.5).toFixed(2)), 0.0, Math.max(0.0, WALL_HEIGHT_FT - w.heightFt)) }))} className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700">↑ +0.5'</button>
          </div>
        </div>
      )}

      {emergencyWindow?.enabled && onChangeEmergencyWindow && (
        <div className="flex flex-wrap items-center gap-2 border-b border-red-900/60 bg-red-950/35 px-4 py-1.5 text-[11px] font-bold text-red-100">
          <span className="font-black text-red-400">EXIT 24"×36" (CA):</span>
          {(
            [
              { id: "back", label: "Trasera" },
              { id: "front", label: "Frontal" },
              { id: "right", label: "Derecha" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleEmergencyWallChange(opt.id)}
              className={`rounded px-2 py-0.5 text-[10px] font-extrabold transition ${
                emergencyWindow.wall === opt.id
                  ? "bg-red-600 text-white"
                  : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
          <div className="flex items-center gap-1 rounded border border-red-900/70 bg-zinc-900 px-2 py-0.5">
            <span>Mover</span>
            <button
              type="button"
              onClick={() => handleEmergencyOffsetNudge(-0.5)}
              className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => handleEmergencyOffsetNudge(0.5)}
              className="rounded bg-zinc-800 px-1.5 py-0.5 hover:bg-zinc-700"
            >
              →
            </button>
          </div>
        </div>
      )}

      <div className="relative h-[62vh] min-h-[430px] w-full">
        <ViewerErrorBoundary onReset={() => setCanvasKey((k) => k + 1)}>
          <Canvas
            key={canvasKey}
            shadows
            dpr={[1, 1.5]}
            camera={{ position: cameraPosition, fov: 42, near: 0.05, far: 200 }}
            gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
              gl.shadowMap.type = THREE.PCFShadowMap;
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                setCanvasKey((k) => k + 1);
              });
            }}
          >
            <color attach="background" args={["#d9dcde"]} />
            <ambientLight intensity={0.34} />
            <hemisphereLight args={["#eef2f5", "#2d3236", 0.55]} />
            <directionalLight
              position={[lengthMeters * 0.25, 10, 7]}
              intensity={2.2}
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-camera-left={-shadowSpan}
              shadow-camera-right={shadowSpan}
              shadow-camera-top={shadowSpan}
              shadow-camera-bottom={-shadowSpan}
              shadow-camera-near={0.5}
              shadow-camera-far={40}
              shadow-bias={-0.002}
              shadow-normalBias={0.05}
            />
            <Environment resolution={128}>
              <Lightformer intensity={1.8} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
              <Lightformer intensity={1.4} color="#e7f0f5" position={[-6, 3, -4]} rotation={[0, Math.PI / 2, 0]} scale={[9, 4, 1]} />
              <Lightformer intensity={1.2} color="#fff3e5" position={[5, 2, 5]} rotation={[0, -Math.PI / 3, 0]} scale={[8, 3, 1]} />
              <Lightformer intensity={1.4} color="#f4f8fb" position={[0, 3, 6]} scale={[10, 2, 1]} />
            </Environment>
            <TrailerModel
              lengthFt={length}
              items={items}
              door={door}
              porch={porch}
              windowsList={windowsList}
              tvItems={tvItems}
              emergencyWindow={emergencyWindow}
              selectedWindowId={activeWinId}
              bodyColor={bodyColor}
              interior={interior}
              openDoors={openDoors}
              isCalifornia={isCalifornia}
            />
            <mesh position={[0, -0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[200, 200]} />
              <meshStandardMaterial color="#cfd3d6" roughness={0.92} metalness={0.02} />
            </mesh>
            <ContactShadows
              position={[0, 0.005, 0]}
              opacity={0.45}
              scale={Math.max(18, lengthMeters * 2.4)}
              blur={2.2}
              far={6.5}
              frames={1}
              resolution={512}
            />
            <OrbitControls
              makeDefault
              target={[0, FLOOR_TOP + 0.85, 0]}
              enablePan
              enableZoom
              enableRotate
              minDistance={1.2}
              maxDistance={Math.max(30, lengthMeters * 4)}
              maxPolarAngle={Math.PI / 2.02}
            />
            <ReadySignal />
          </Canvas>
        </ViewerErrorBoundary>
        <p className="pointer-events-none absolute bottom-3 left-1/2 max-w-[92%] -translate-x-1/2 truncate rounded-md bg-zinc-900/90 px-3 py-1.5 text-[10px] text-zinc-200 shadow-sm sm:text-xs">
          Arrastra para rotar 360° · rueda para zoom · clic derecho para desplazar
        </p>
      </div>
    </section>
  );
}
