import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type {
  DoorPlacement,
  EmergencyWindowPlacement,
  Equipment,
  PorchConfig,
  WindowPlacement,
} from "./TrailerPlanner";
import { FEET_TO_METERS, TRAILER_WIDTH_FT } from "@/lib/trailer-3d";

const WALL_HEIGHT = 7.5 * FEET_TO_METERS;
const WALL_T = 0.08;
const INTERIOR_WHITE_COLOR = "#f2f4f5";
const INTERIOR_STAINLESS_COLOR = "#b2bac2";
const WHEEL_RADIUS = 0.34;
const AXLE_SPACING_FT = 2.75;
const WALL_BOTTOM_Y = -0.14;
const HOOD_OVERHANG_FT = 0.5;

type BodyMaterial = {
  color: string;
  metalness: number;
  roughness: number;
};

function makeBrushedStainlessTexture() {
  const width = 256;
  const height = 256;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const streak = 212 + ((y * 37) % 28) - 14;
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const grain = ((x * 13 + y * 7) % 11) - 5;
      const v = Math.max(170, Math.min(250, streak + grain));
      data[idx] = v;
      data[idx + 1] = Math.min(255, v + 3);
      data[idx + 2] = Math.min(255, v + 6);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getInteriorSurface(isCalifornia: boolean): BodyMaterial {
  return isCalifornia
    ? { color: INTERIOR_STAINLESS_COLOR, metalness: 0.92, roughness: 0.22 }
    : { color: INTERIOR_WHITE_COLOR, metalness: 0.05, roughness: 0.62 };
}

function getAxlePositionsM(lengthFt: number): number[] {
  const lengthM = lengthFt * FEET_TO_METERS;
  const axleCenter = -lengthM * 0.1;
  const spacingM = AXLE_SPACING_FT * FEET_TO_METERS;
  if (lengthFt >= 24) {
    return [axleCenter - spacingM, axleCenter, axleCenter + spacingM];
  }
  return [axleCenter - spacingM / 2, axleCenter + spacingM / 2];
}

function WallBox({
  size,
  position,
  body,
  interior = false,
  isCalifornia = false,
  stainlessTex,
}: {
  size: [number, number, number];
  position: [number, number, number];
  body: BodyMaterial;
  interior?: boolean;
  isCalifornia?: boolean;
  stainlessTex?: THREE.DataTexture | null;
}) {
  const interiorMat = getInteriorSurface(isCalifornia);
  const mat = interior ? interiorMat : body;
  const useStainlessTex = interior && isCalifornia && Boolean(stainlessTex);
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={mat.color}
        map={useStainlessTex ? stainlessTex : null}
        bumpMap={useStainlessTex ? stainlessTex : null}
        bumpScale={useStainlessTex ? 0.008 : 0}
        metalness={mat.metalness}
        roughness={mat.roughness}
        envMapIntensity={interior && isCalifornia ? 1.85 : 1.0}
      />
    </mesh>
  );
}

function AwningWindowLeaf({
  wM,
  hM,
  isOpen,
  isSelected,
  body,
}: {
  wM: number;
  hM: number;
  isOpen: boolean;
  isSelected: boolean;
  body: BodyMaterial;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const frameT = 0.045;
  const frameColor = isSelected ? "#f59e0b" : "#181a1c";

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    pivotRef.current.rotation.x +=
      ((isOpen ? -1.05 : 0) - pivotRef.current.rotation.x) * Math.min(1, delta * 4.5);
  });

  return (
    <group>
      <mesh position={[0, hM / 2, 0]} castShadow>
        <boxGeometry args={[wM + frameT, frameT, WALL_T + 0.035]} />
        <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, -hM / 2, 0]} castShadow>
        <boxGeometry args={[wM + frameT, frameT, WALL_T + 0.035]} />
        <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[-wM / 2, 0, 0]} castShadow>
        <boxGeometry args={[frameT, hM, WALL_T + 0.035]} />
        <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[wM / 2, 0, 0]} castShadow>
        <boxGeometry args={[frameT, hM, WALL_T + 0.035]} />
        <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
      </mesh>
      <group ref={pivotRef} position={[0, hM / 2 - frameT / 2, WALL_T / 2]}>
        <mesh position={[0, -hM / 2 + frameT / 2, 0.015]} castShadow receiveShadow>
          <boxGeometry args={[Math.max(0.1, wM - frameT), Math.max(0.1, hM - frameT), 0.035]} />
          <meshStandardMaterial color={body.color} metalness={body.metalness} roughness={body.roughness} />
        </mesh>
      </group>
    </group>
  );
}

function makeExitSignTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#dc2626";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", 128, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function EmergencyExitLeaf({
  wM,
  hM,
  isOpen,
  body,
  isCalifornia = false,
  stainlessTex,
}: {
  wM: number;
  hM: number;
  isOpen: boolean;
  body: BodyMaterial;
  isCalifornia?: boolean;
  stainlessTex?: THREE.DataTexture | null;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const exitTex = useMemo(() => makeExitSignTexture(), []);
  useEffect(() => () => exitTex?.dispose(), [exitTex]);
  const interiorMat = getInteriorSurface(isCalifornia);

  const frameT = 0.04;
  const leafW = Math.max(0.1, wM - frameT);
  const leafH = Math.max(0.1, hM - frameT);

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    pivotRef.current.rotation.x +=
      ((isOpen ? -1.05 : 0) - pivotRef.current.rotation.x) * Math.min(1, delta * 4.5);
  });

  return (
    <group>
      <mesh position={[0, hM / 2, 0]} castShadow>
        <boxGeometry args={[wM + frameT, frameT, WALL_T + 0.035]} />
        <meshStandardMaterial color="#181a1c" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, -hM / 2, 0]} castShadow>
        <boxGeometry args={[wM + frameT, frameT, WALL_T + 0.035]} />
        <meshStandardMaterial color="#181a1c" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[-wM / 2, 0, 0]} castShadow>
        <boxGeometry args={[frameT, hM, WALL_T + 0.035]} />
        <meshStandardMaterial color="#181a1c" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[wM / 2, 0, 0]} castShadow>
        <boxGeometry args={[frameT, hM, WALL_T + 0.035]} />
        <meshStandardMaterial color="#181a1c" metalness={0.7} roughness={0.35} />
      </mesh>

      <group ref={pivotRef} position={[0, hM / 2 - frameT / 2, WALL_T / 2]}>
        <mesh position={[0, -leafH / 2, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[leafW, leafH, 0.02]} />
          <meshStandardMaterial color={body.color} metalness={body.metalness} roughness={body.roughness} />
        </mesh>
        <mesh position={[0, -leafH / 2, -0.01]} castShadow receiveShadow>
          <boxGeometry args={[leafW, leafH, 0.02]} />
          <meshStandardMaterial
            color={interiorMat.color}
            map={isCalifornia ? stainlessTex ?? null : null}
            metalness={interiorMat.metalness}
            roughness={interiorMat.roughness}
            envMapIntensity={isCalifornia ? 1.85 : 1.0}
          />
        </mesh>
        <mesh position={[0, -leafH * 0.72, -0.03]}>
          <boxGeometry args={[leafW * 0.65, 0.04, 0.025]} />
          <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.2} />
        </mesh>
      </group>

      <group position={[0, hM / 2 + 0.12, -WALL_T / 2 - 0.015]} rotation={[0, Math.PI, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.32, 0.12, 0.025]} />
          <meshStandardMaterial color="#991b1b" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.014]}>
          <planeGeometry args={[0.3, 0.11]} />
          {exitTex ? (
            <meshStandardMaterial
              map={exitTex}
              emissiveMap={exitTex}
              emissive="#ff4444"
              emissiveIntensity={0.9}
              roughness={0.2}
            />
          ) : (
            <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={1} />
          )}
        </mesh>
      </group>
    </group>
  );
}

function makeMenuScreenTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, 512, 288);

  ctx.fillStyle = "#f97316";
  ctx.fillRect(18, 18, 476, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("MENU · 48\" DISPLAY", 34, 48);

  const rows = [
    ["TACOS AL PASTOR", "$12.00"],
    ["QUESADILLA DE RES", "$14.50"],
    ["BURRITO ESPECIAL", "$13.00"],
    ["COMBO + BEBIDA", "$16.50"],
  ];
  rows.forEach(([label, price], idx) => {
    const y = 98 + idx * 42;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(18, y - 24, 476, 34);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(label, 32, y - 1);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(price, 405, y - 1);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function TvWallCutoutLeaf({
  wM,
  hM,
  isOpen,
  body,
}: {
  wM: number;
  hM: number;
  isOpen: boolean;
  body: BodyMaterial;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const screenTexture = useMemo(() => makeMenuScreenTexture(), []);
  useEffect(() => () => screenTexture?.dispose(), [screenTexture]);

  const bezelT = 0.032;
  const tvDepth = 0.075;
  const innerW = Math.max(0.16, wM - bezelT * 2);
  const innerH = Math.max(0.14, hM - bezelT * 2);

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    pivotRef.current.rotation.x +=
      ((isOpen ? -1.15 : 0) - pivotRef.current.rotation.x) * Math.min(1, delta * 4.5);
  });

  return (
    <group>
      <mesh position={[0, 0, -WALL_T * 0.45]} castShadow receiveShadow>
        <boxGeometry args={[wM + 0.02, hM + 0.02, tvDepth]} />
        <meshStandardMaterial color="#090c10" metalness={0.65} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0, -WALL_T * 0.45 + tvDepth / 2 + 0.004]}>
        <planeGeometry args={[innerW, innerH]} />
        {screenTexture ? (
          <meshStandardMaterial
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#ffffff"
            emissiveIntensity={0.55}
            roughness={0.16}
            metalness={0.1}
          />
        ) : (
          <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.5} roughness={0.2} />
        )}
      </mesh>
      <mesh position={[0, -innerH / 2 + 0.012, -WALL_T * 0.45 + tvDepth / 2 + 0.008]}>
        <boxGeometry args={[innerW * 0.35, 0.012, 0.006]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
      </mesh>
      <group ref={pivotRef} position={[0, hM / 2, WALL_T / 2 + 0.014]}>
        <mesh position={[0, -hM / 2, 0.009]} castShadow receiveShadow>
          <boxGeometry args={[wM + 0.01, hM, 0.018]} />
          <meshStandardMaterial color={body.color} metalness={body.metalness} roughness={body.roughness} />
        </mesh>
      </group>
    </group>
  );
}

function HoodStainlessSplashback({
  side,
  items,
  lengthFt,
  porch,
  zPos,
  stainlessTex,
}: {
  side: "back" | "front";
  items?: Equipment[];
  lengthFt: number;
  porch?: PorchConfig;
  zPos: number;
  stainlessTex?: THREE.DataTexture | null;
}) {
  const panel = useMemo(() => {
    const list = items ?? [];
    const minBoundaryFt = porch?.enabled ? porch.depthFt : 0;
    const hotItems = list.filter(
      (i) =>
        i.isHotGas &&
        i.placement !== "exterior" &&
        i.x >= minBoundaryFt - 0.05 &&
        (side === "back"
          ? i.y + i.h / 2 < TRAILER_WIDTH_FT / 2
          : i.y + i.h / 2 >= TRAILER_WIDTH_FT / 2),
    );
    if (!hotItems.length) return null;

    const minX = Math.min(...hotItems.map((i) => i.x));
    const maxX = Math.max(...hotItems.map((i) => i.x + i.w));
    const startFt = minX <= minBoundaryFt + 0.01 ? minBoundaryFt : Math.max(minBoundaryFt, minX - HOOD_OVERHANG_FT);
    const endFt = maxX >= lengthFt - 0.01 ? lengthFt : Math.min(lengthFt, maxX + HOOD_OVERHANG_FT);
    const spanFt = Math.max(0.4, endFt - startFt);
    const centerX = ((startFt + endFt) / 2 - lengthFt / 2) * FEET_TO_METERS;
    const height = WALL_HEIGHT - WALL_BOTTOM_Y;
    const centerY = (WALL_HEIGHT + WALL_BOTTOM_Y) / 2;
    const faceZ = side === "back" ? zPos + WALL_T + 0.008 : zPos - 0.008;

    return {
      wM: spanFt * FEET_TO_METERS,
      height,
      centerX,
      centerY,
      faceZ,
    };
  }, [items, lengthFt, porch, side, zPos]);

  if (!panel) return null;

  return (
    <mesh position={[panel.centerX, panel.centerY, panel.faceZ]} receiveShadow>
      <boxGeometry args={[panel.wM, panel.height, 0.014]} />
      <meshStandardMaterial
        color={INTERIOR_STAINLESS_COLOR}
        map={stainlessTex ?? null}
        bumpMap={stainlessTex ?? null}
        bumpScale={stainlessTex ? 0.008 : 0}
        metalness={0.92}
        roughness={0.22}
        envMapIntensity={1.85}
      />
    </mesh>
  );
}

function WheelCutoutSideWall({
  lengthFt,
  body,
  zPos,
  side,
  interior = false,
  isCalifornia = false,
  stainlessTex,
  windowsList,
  tvList,
  items,
  porch,
  emergencyWindow,
  selectedWindowId,
  isOpen,
}: {
  lengthFt: number;
  body: BodyMaterial;
  zPos: number;
  side: "back" | "front";
  interior?: boolean;
  isCalifornia?: boolean;
  stainlessTex?: THREE.DataTexture | null;
  windowsList?: WindowPlacement[];
  tvList?: Equipment[];
  items?: Equipment[];
  porch?: PorchConfig;
  emergencyWindow?: EmergencyWindowPlacement;
  selectedWindowId?: string;
  isOpen?: boolean;
}) {
  const length = lengthFt * FEET_TO_METERS;
  const halfL = length / 2;
  const axles = useMemo(() => getAxlePositionsM(lengthFt), [lengthFt]);
  const archR = WHEEL_RADIUS + 0.045;
  const interiorMat = getInteriorSurface(isCalifornia);

  const list = windowsList ?? [];
  const sortedWindows = useMemo(
    () => [...list].sort((a, b) => a.offsetFt - b.offsetFt),
    [list],
  );

  const sideTvItems = useMemo(() => {
    const tvs = tvList ?? [];
    return tvs.filter((tv) => {
      const centerY = tv.y + tv.h / 2;
      return side === "front" ? centerY >= TRAILER_WIDTH_FT / 2 : centerY < TRAILER_WIDTH_FT / 2;
    });
  }, [tvList, side]);

  const hasEmergencyOnThisSide = Boolean(emergencyWindow?.enabled && emergencyWindow.wall === side);

  const wallHalfGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-halfL, WALL_BOTTOM_Y);

    for (const cx of axles) {
      shape.lineTo(cx - archR, WALL_BOTTOM_Y);
      shape.absarc(cx, WALL_BOTTOM_Y, archR, Math.PI, 0, true);
    }

    shape.lineTo(halfL, WALL_BOTTOM_Y);
    shape.lineTo(halfL, WALL_HEIGHT);
    shape.lineTo(-halfL, WALL_HEIGHT);
    shape.closePath();

    if (side === "front") {
      for (const win of sortedWindows) {
        const wM = win.widthFt * FEET_TO_METERS;
        const x1 = (win.offsetFt - lengthFt / 2) * FEET_TO_METERS;
        const x2 = x1 + wM;
        const y1 = Math.max(0.05, (win.sillHeightFt ?? 3.0) * FEET_TO_METERS);
        const y2 = Math.min(WALL_HEIGHT - 0.05, y1 + (win.heightFt ?? 3.5) * FEET_TO_METERS);
        if (x2 > x1 + 0.05 && y2 > y1 + 0.05) {
          const hole = new THREE.Path();
          hole.moveTo(x1, y1);
          hole.lineTo(x1, y2);
          hole.lineTo(x2, y2);
          hole.lineTo(x2, y1);
          hole.closePath();
          shape.holes.push(hole);
        }
      }
    }

    if (hasEmergencyOnThisSide && emergencyWindow) {
      const wM = emergencyWindow.widthFt * FEET_TO_METERS;
      const x1 = (emergencyWindow.offsetFt - lengthFt / 2) * FEET_TO_METERS;
      const x2 = x1 + wM;
      const y1 = Math.max(0.05, emergencyWindow.sillHeightFt * FEET_TO_METERS);
      const y2 = Math.min(WALL_HEIGHT - 0.05, y1 + emergencyWindow.heightFt * FEET_TO_METERS);
      if (x2 > x1 + 0.05 && y2 > y1 + 0.05) {
        const hole = new THREE.Path();
        hole.moveTo(x1, y1);
        hole.lineTo(x1, y2);
        hole.lineTo(x2, y2);
        hole.lineTo(x2, y1);
        hole.closePath();
        shape.holes.push(hole);
      }
    }

    for (const tv of sideTvItems) {
      const isVert = tv.rotation === 90 || tv.rotation === 270;
      const spanFt = isVert ? tv.h : tv.w;
      const wM = spanFt * FEET_TO_METERS;
      const centerFtX = tv.x + tv.w / 2;
      const x1 = (centerFtX - spanFt / 2 - lengthFt / 2) * FEET_TO_METERS;
      const x2 = x1 + wM;
      const hFt = tv.heightFt ?? 2.1;
      const y1 = Math.max(0.05, ((tv.mountHeightFt ?? 4.5) - hFt / 2) * FEET_TO_METERS);
      const y2 = Math.min(WALL_HEIGHT - 0.05, y1 + hFt * FEET_TO_METERS);
      if (x2 > x1 + 0.05 && y2 > y1 + 0.05) {
        const hole = new THREE.Path();
        hole.moveTo(x1, y1);
        hole.lineTo(x1, y2);
        hole.lineTo(x2, y2);
        hole.lineTo(x2, y1);
        hole.closePath();
        shape.holes.push(hole);
      }
    }

    return new THREE.ExtrudeGeometry(shape, {
      depth: WALL_T / 2,
      bevelEnabled: false,
      curveSegments: 32,
    });
  }, [halfL, axles, archR, side, sortedWindows, sideTvItems, lengthFt, hasEmergencyOnThisSide, emergencyWindow]);

  useEffect(() => () => wallHalfGeo.dispose(), [wallHalfGeo]);

  const exteriorZ = side === "back" ? zPos : zPos + WALL_T / 2;
  const interiorZ = side === "back" ? zPos + WALL_T / 2 : zPos;

  return (
    <group>
      <mesh position={[0, 0, exteriorZ]} geometry={wallHalfGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={body.color}
          metalness={body.metalness}
          roughness={body.roughness}
        />
      </mesh>

      <mesh position={[0, 0, interiorZ]} geometry={wallHalfGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={interiorMat.color}
          map={isCalifornia ? stainlessTex ?? null : null}
          bumpMap={isCalifornia ? stainlessTex ?? null : null}
          bumpScale={isCalifornia ? 0.008 : 0}
          metalness={interiorMat.metalness}
          roughness={interiorMat.roughness}
          envMapIntensity={isCalifornia ? 1.85 : 1.0}
        />
      </mesh>

      {!isCalifornia && (
        <HoodStainlessSplashback
          side={side}
          items={items}
          lengthFt={lengthFt}
          porch={porch}
          zPos={zPos}
          stainlessTex={stainlessTex}
        />
      )}

      {hasEmergencyOnThisSide && emergencyWindow && (
        <group
          position={[
            (emergencyWindow.offsetFt + emergencyWindow.widthFt / 2 - lengthFt / 2) * FEET_TO_METERS,
            (emergencyWindow.sillHeightFt + emergencyWindow.heightFt / 2) * FEET_TO_METERS,
            zPos + WALL_T / 2,
          ]}
          rotation={[0, side === "front" ? 0 : Math.PI, 0]}
        >
          <EmergencyExitLeaf
            wM={emergencyWindow.widthFt * FEET_TO_METERS}
            hM={emergencyWindow.heightFt * FEET_TO_METERS}
            isOpen={Boolean(isOpen)}
            body={body}
            isCalifornia={isCalifornia}
            stainlessTex={stainlessTex}
          />
        </group>
      )}

      {side === "front" &&
        !interior &&
        sortedWindows.map((win, idx) => {
          const wM = win.widthFt * FEET_TO_METERS;
          const sillM = Math.max(0.05, (win.sillHeightFt ?? 3.0) * FEET_TO_METERS);
          const winHM = Math.max(0.2, Math.min(WALL_HEIGHT - sillM - 0.05, (win.heightFt ?? 3.5) * FEET_TO_METERS));
          const centerX = (win.offsetFt + win.widthFt / 2 - lengthFt / 2) * FEET_TO_METERS;
          const centerY = sillM + winHM / 2;
          const id = win.id ?? `win-${idx}`;
          return (
            <group key={id} position={[centerX, centerY, zPos + WALL_T / 2]}>
              <AwningWindowLeaf
                wM={wM}
                hM={winHM}
                isOpen={Boolean(isOpen)}
                isSelected={id === selectedWindowId}
                body={body}
              />
            </group>
          );
        })}

      {!interior &&
        sideTvItems.map((tv) => {
          const isVert = tv.rotation === 90 || tv.rotation === 270;
          const spanFt = isVert ? tv.h : tv.w;
          const wM = spanFt * FEET_TO_METERS;
          const hM = (tv.heightFt ?? 2.1) * FEET_TO_METERS;
          const centerX = (tv.x + tv.w / 2 - lengthFt / 2) * FEET_TO_METERS;
          const centerY = (tv.mountHeightFt ?? 4.5) * FEET_TO_METERS;
          return (
            <group
              key={tv.id}
              position={[centerX, centerY, zPos + WALL_T / 2]}
              rotation={[0, side === "front" ? 0 : Math.PI, 0]}
            >
              <TvWallCutoutLeaf wM={wM} hM={hM} isOpen={Boolean(isOpen)} body={body} />
            </group>
          );
        })}
    </group>
  );
}

export function TrailerWalls({
  lengthFt,
  body,
  door,
  porch,
  interior,
  isCalifornia = false,
  servingWindow,
  windows,
  tvItems,
  items,
  emergencyWindow,
  selectedWindowId,
  isOpen,
}: {
  lengthFt: number;
  body: BodyMaterial;
  door: DoorPlacement;
  porch?: PorchConfig;
  interior: boolean;
  isCalifornia?: boolean;
  servingWindow: WindowPlacement;
  windows?: WindowPlacement[];
  tvItems?: Equipment[];
  items?: Equipment[];
  emergencyWindow?: EmergencyWindowPlacement;
  selectedWindowId?: string;
  isOpen: boolean;
}) {
  const length = lengthFt * FEET_TO_METERS;
  const width = TRAILER_WIDTH_FT * FEET_TO_METERS;
  const halfL = length / 2;
  const halfW = width / 2;
  const wallTotalH = WALL_HEIGHT - WALL_BOTTOM_Y;
  const wallCenterY = (WALL_HEIGHT + WALL_BOTTOM_Y) / 2;
  const stainlessTex = useMemo(makeBrushedStainlessTexture, []);
  useEffect(() => () => stainlessTex.dispose(), [stainlessTex]);

  const list = windows && windows.length > 0 ? windows : [servingWindow];
  const doorW = (door.widthFt ?? 3.0) * FEET_TO_METERS;
  const doorH = 6.5 * FEET_TO_METERS;
  const doorStart = door.offsetFt * FEET_TO_METERS;
  const doorEnd = doorStart + doorW;

  const renderEndWall = (side: "left" | "right") => {
    const wallX = side === "left" ? -halfL - WALL_T / 2 : halfL + WALL_T / 2;
    const hasDoor = !porch?.enabled && door.wall === side;
    const hasEmergency = side === "right" && Boolean(emergencyWindow?.enabled && emergencyWindow.wall === "right");

    if (hasEmergency && emergencyWindow) {
      const emW = emergencyWindow.widthFt * FEET_TO_METERS;
      const emH = emergencyWindow.heightFt * FEET_TO_METERS;
      const emStart = emergencyWindow.offsetFt * FEET_TO_METERS;
      const emEnd = emStart + emW;
      const emY1 = emergencyWindow.sillHeightFt * FEET_TO_METERS;
      const emY2 = Math.min(WALL_HEIGHT - 0.05, emY1 + emH);
      const leftSpan = Math.max(0, emStart);
      const rightSpan = Math.max(0, width - emEnd);
      const bottomH = Math.max(0.05, emY1 - WALL_BOTTOM_Y);
      const topH = Math.max(0.05, WALL_HEIGHT - emY2);
      const centerZ = -halfW + emStart + emW / 2;

      return (
        <group>
          {leftSpan > 0.01 && (
            <>
              <WallBox size={[WALL_T / 2, wallTotalH, leftSpan]} position={[wallX + WALL_T / 4, wallCenterY, -halfW + leftSpan / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
              <WallBox size={[WALL_T / 2, wallTotalH, leftSpan]} position={[wallX - WALL_T / 4, wallCenterY, -halfW + leftSpan / 2]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
            </>
          )}
          {rightSpan > 0.01 && (
            <>
              <WallBox size={[WALL_T / 2, wallTotalH, rightSpan]} position={[wallX + WALL_T / 4, wallCenterY, -halfW + emEnd + rightSpan / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
              <WallBox size={[WALL_T / 2, wallTotalH, rightSpan]} position={[wallX - WALL_T / 4, wallCenterY, -halfW + emEnd + rightSpan / 2]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
            </>
          )}
          <WallBox size={[WALL_T / 2, bottomH, emW]} position={[wallX + WALL_T / 4, WALL_BOTTOM_Y + bottomH / 2, centerZ]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          <WallBox size={[WALL_T / 2, bottomH, emW]} position={[wallX - WALL_T / 4, WALL_BOTTOM_Y + bottomH / 2, centerZ]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          <WallBox size={[WALL_T / 2, topH, emW]} position={[wallX + WALL_T / 4, emY2 + topH / 2, centerZ]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          <WallBox size={[WALL_T / 2, topH, emW]} position={[wallX - WALL_T / 4, emY2 + topH / 2, centerZ]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />

          <group position={[wallX, emY1 + emH / 2, centerZ]} rotation={[0, Math.PI / 2, 0]}>
            <EmergencyExitLeaf wM={emW} hM={emH} isOpen={isOpen} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          </group>
        </group>
      );
    }

    if (!hasDoor) {
      return (
        <group>
          <WallBox size={[WALL_T / 2, wallTotalH, width]} position={[wallX + (side === "left" ? -WALL_T / 4 : WALL_T / 4), wallCenterY, 0]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          <WallBox size={[WALL_T / 2, wallTotalH, width]} position={[wallX + (side === "left" ? WALL_T / 4 : -WALL_T / 4), wallCenterY, 0]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
        </group>
      );
    }

    const leftSpan = Math.max(0, doorStart);
    const rightSpan = Math.max(0, width - doorEnd);
    const headerH = Math.max(0.05, WALL_HEIGHT - doorH);

    return (
      <group>
        {leftSpan > 0.01 && (
          <>
            <WallBox size={[WALL_T / 2, wallTotalH, leftSpan]} position={[wallX + (side === "left" ? -WALL_T / 4 : WALL_T / 4), wallCenterY, -halfW + leftSpan / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
            <WallBox size={[WALL_T / 2, wallTotalH, leftSpan]} position={[wallX + (side === "left" ? WALL_T / 4 : -WALL_T / 4), wallCenterY, -halfW + leftSpan / 2]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          </>
        )}
        {rightSpan > 0.01 && (
          <>
            <WallBox size={[WALL_T / 2, wallTotalH, rightSpan]} position={[wallX + (side === "left" ? -WALL_T / 4 : WALL_T / 4), wallCenterY, -halfW + doorEnd + rightSpan / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
            <WallBox size={[WALL_T / 2, wallTotalH, rightSpan]} position={[wallX + (side === "left" ? WALL_T / 4 : -WALL_T / 4), wallCenterY, -halfW + doorEnd + rightSpan / 2]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          </>
        )}
        <WallBox size={[WALL_T / 2, headerH, doorW]} position={[wallX + (side === "left" ? -WALL_T / 4 : WALL_T / 4), doorH + headerH / 2, -halfW + doorStart + doorW / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
        <WallBox size={[WALL_T / 2, headerH, doorW]} position={[wallX + (side === "left" ? WALL_T / 4 : -WALL_T / 4), doorH + headerH / 2, -halfW + doorStart + doorW / 2]} body={body} interior isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
      </group>
    );
  };

  return (
    <group>
      <WheelCutoutSideWall
        lengthFt={lengthFt}
        body={body}
        zPos={-halfW - WALL_T}
        side="back"
        interior={interior}
        isCalifornia={isCalifornia}
        stainlessTex={stainlessTex}
        tvList={tvItems}
        items={items}
        porch={porch}
        emergencyWindow={emergencyWindow}
        isOpen={isOpen}
      />
      {renderEndWall("left")}
      {renderEndWall("right")}
      <WallBox size={[WALL_T, wallTotalH, WALL_T]} position={[-halfL - WALL_T / 2, wallCenterY, -halfW - WALL_T / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
      <WallBox size={[WALL_T, wallTotalH, WALL_T]} position={[halfL + WALL_T / 2, wallCenterY, -halfW - WALL_T / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
      {!interior && (
        <>
          <WheelCutoutSideWall
            lengthFt={lengthFt}
            body={body}
            zPos={halfW}
            side="front"
            interior={false}
            isCalifornia={isCalifornia}
            stainlessTex={stainlessTex}
            windowsList={list}
            tvList={tvItems}
            items={items}
            porch={porch}
            emergencyWindow={emergencyWindow}
            selectedWindowId={selectedWindowId}
            isOpen={isOpen}
          />
          <WallBox size={[WALL_T, wallTotalH, WALL_T]} position={[-halfL - WALL_T / 2, wallCenterY, halfW + WALL_T / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
          <WallBox size={[WALL_T, wallTotalH, WALL_T]} position={[halfL + WALL_T / 2, wallCenterY, halfW + WALL_T / 2]} body={body} isCalifornia={isCalifornia} stainlessTex={stainlessTex} />
        </>
      )}
    </group>
  );
}
