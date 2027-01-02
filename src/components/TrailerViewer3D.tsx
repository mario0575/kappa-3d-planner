import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type {
  DoorPlacement,
  EmergencyWindowPlacement,
  Equipment,
  PorchConfig,
  WindowPlacement,
} from "./TrailerPlanner";

const TRAILER_WIDTH_FT = 8.5;
const TRAILER_HEIGHT_FT = 7.5;
const WALL_THICKNESS_FT = 0.14;
const TONGUE_LENGTH_FT = 4.2;

interface TrailerViewer3DProps {
  items: Equipment[];
  length: number;
  door: DoorPlacement;
  porch: PorchConfig;
  windows: WindowPlacement[];
  tvItems?: Equipment[];
  selectedWindowId?: string;
  onSelectWindow?: (id: string) => void;
  onUpdateWindows?: React.Dispatch<React.SetStateAction<WindowPlacement[]>>;
  emergencyWindow?: EmergencyWindowPlacement;
  onChangeEmergencyWindow?: React.Dispatch<React.SetStateAction<EmergencyWindowPlacement>>;
  isCalifornia?: boolean;
  servingWindow: WindowPlacement;
}

function AcCondenserMesh({
  item,
  trailerLength,
}: {
  item: Pick<Equipment, "id" | "x" | "y" | "w" | "h" | "heightFt">;
  trailerLength: number;
}) {
  const condW = item.w || 2.6;
  const condD = item.h || 1.15;
  const condH = item.heightFt || 1.85;

  const posX = item.x + condW / 2 - trailerLength / 2;
  const isBackWall = item.y < TRAILER_WIDTH_FT / 2;
  const posZ = isBackWall
    ? -TRAILER_WIDTH_FT / 2 - condD / 2 - WALL_THICKNESS_FT * 0.5 - 0.04
    : TRAILER_WIDTH_FT / 2 + condD / 2 + WALL_THICKNESS_FT * 0.5 + 0.04;
  const posY = 4.45;

  return (
    <group position={[posX, posY, posZ]} rotation={[0, isBackWall ? Math.PI : 0, 0]}>
      {/* Ménsulas inferiores de soporte en acero negro */}
      <mesh position={[-condW * 0.34, -condH / 2 - 0.08, -condD * 0.05]} castShadow>
        <boxGeometry args={[0.14, 0.16, condD + 0.16]} />
        <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[condW * 0.34, -condH / 2 - 0.08, -condD * 0.05]} castShadow>
        <boxGeometry args={[0.14, 0.16, condD + 0.16]} />
        <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.35} />
      </mesh>

      {/* Gabinete principal del condensador */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[condW, condH, condD]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.45} roughness={0.35} />
      </mesh>

      {/* Panel frontal oscuro / rejilla */}
      <mesh position={[condW * 0.16, 0, condD / 2 + 0.015]}>
        <boxGeometry args={[condW * 0.58, condH * 0.84, 0.04]} />
        <meshStandardMaterial color="#111827" roughness={0.6} />
      </mesh>

      {/* Ventilador circular izquierdo */}
      <mesh position={[-condW * 0.27, 0, condD / 2 + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[condH * 0.36, condH * 0.36, 0.05, 28]} />
        <meshStandardMaterial color="#09090b" roughness={0.5} />
      </mesh>
      <mesh position={[-condW * 0.27, 0, condD / 2 + 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[condH * 0.36, 0.028, 10, 28]} />
        <meshStandardMaterial color="#52525b" metalness={0.65} roughness={0.3} />
      </mesh>
    </group>
  );
}

function EquipmentMesh({
  item,
  trailerLength,
}: {
  item: Equipment;
  trailerLength: number;
}) {
  const w = Math.max(0.2, item.w);
  const d = Math.max(0.2, item.h);
  const h = Math.max(0.25, item.heightFt || 2.5);

  const posX = item.x + w / 2 - trailerLength / 2;
  const posZ = item.y + d / 2 - TRAILER_WIDTH_FT / 2;

  let posY = h / 2 + 0.35;
  if (item.placement === "wall") {
    posY = item.mountHeightFt ?? 5.5;
  } else if (item.placement === "counter") {
    posY = 3.0 + h / 2 + 0.35;
  } else if (item.placement === "exterior") {
    posY = h / 2 + 0.42;
  }

  const isSink = item.type.startsWith("sink");
  const isLp = item.type === "lp_tank";
  const isGen = item.type === "gen_12kw";
  const isHot = item.isHotGas;

  const color = isLp
    ? "#cbd5e1"
    : isGen
      ? "#27272a"
      : isSink
        ? "#94a3b8"
        : isHot
          ? "#334155"
          : "#475569";

  return (
    <group position={[posX, posY, posZ]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} metalness={0.55} roughness={0.38} />
      </mesh>
      {isSink && (
        <mesh position={[0, h / 2 + 0.03, 0]}>
          <boxGeometry args={[w * 0.88, 0.06, d * 0.72]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
        </mesh>
      )}
    </group>
  );
}

function TrailerScene({
  items,
  length,
  door,
  porch,
  windows,
  tvItems = [],
  selectedWindowId,
  onSelectWindow,
  emergencyWindow,
  isCalifornia,
  servingWindow,
}: TrailerViewer3DProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const dist = Math.max(16, length * 1.15);
    camera.position.set(dist * 0.72, dist * 0.56, dist * 0.88);
    controlsRef.current?.target.set(0, 2.6, 0);
    controlsRef.current?.update();
  }, [camera, length]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  const tongueCenterX = -length / 2 - TONGUE_LENGTH_FT / 2;
  const condenserItems = useMemo(
    () => items.filter((i) => i.type === "ac_condenser"),
    [items],
  );
  const standardItems = useMemo(
    () => items.filter((i) => i.type !== "ac_condenser"),
    [items],
  );

  const activeWindows = windows.length ? windows : [servingWindow];

  return (
    <>
      <color attach="background" args={["#12141a"]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[14, 22, 16]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.8} position={[0, 12, 0]} scale={[20, 20, 1]} />
      </Environment>

      {/* Piso exterior */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#181a20" roughness={0.9} />
      </mesh>

      {/* Chasis y lengua */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[length + 0.3, 0.3, TRAILER_WIDTH + 0.2]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.45} />
      </mesh>
      <mesh position={[tongueCenterX, 0.32, -1.3]} rotation={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[TONGUE_LENGTH_FT, 0.24, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[tongueCenterX, 0.32, 1.3]} rotation={[0, -0.22, 0]} castShadow>
        <boxGeometry args={[TONGUE_LENGTH_FT, 0.24, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* Piso interior */}
      <mesh position={[0, 0.38, 0]} receiveShadow>
        <boxGeometry args={[length, 0.08, TRAILER_WIDTH]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.5} />
      </mesh>

      {/* Pared trasera (Y=0 en 2D -> -Z en 3D) */}
      <mesh position={[0, 0.4 + TRAILER_HEIGHT_FT / 2, -TRAILER_WIDTH_FT / 2]} castShadow receiveShadow>
        <boxGeometry args={[length, TRAILER_HEIGHT_FT, WALL_THICKNESS_FT]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>

      {/* Pared frontal / de servicio (Y=8.5 en 2D -> +Z en 3D) */}
      <mesh position={[0, 0.4 + TRAILER_HEIGHT_FT / 2, TRAILER_WIDTH_FT / 2]} castShadow receiveShadow>
        <boxGeometry args={[length, TRAILER_HEIGHT_FT, WALL_THICKNESS_FT]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} opacity={0.45} transparent />
      </mesh>

      {/* Pared derecha (X=length -> +X en 3D) */}
      <mesh position={[length / 2, 0.4 + TRAILER_HEIGHT_FT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL_THICKNESS_FT, TRAILER_HEIGHT_FT, TRAILER_WIDTH_FT]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.45} />
      </mesh>

      {/* Pared izquierda / puerta (X=0 -> -X en 3D) */}
      <mesh position={[-length / 2, 0.4 + TRAILER_HEIGHT_FT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL_THICKNESS_FT, TRAILER_HEIGHT_FT, TRAILER_WIDTH_FT]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.45} />
      </mesh>

      {/* Puerta de acceso */}
      <mesh
        position={[
          door.wall === "left" ? -length / 2 - 0.08 : length / 2 + 0.08,
          3.4,
          door.offsetFt - TRAILER_WIDTH_FT / 2 + (door.widthFt ?? 3) / 2,
        ]}
      >
        <boxGeometry args={[0.1, 5.8, door.widthFt ?? 3]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>

      {/* Ventanas de servicio */}
      {activeWindows.map((win, idx) => {
        const key = win.id ?? `win-${idx}`;
        const isSelected = selectedWindowId === key;
        const winX = win.offsetFt + win.widthFt / 2 - length / 2;
        const winH = win.heightFt ?? 3.5;
        const winY = (win.sillHeightFt ?? 3.0) + winH / 2 + 0.4;
        return (
          <mesh
            key={key}
            position={[winX, winY, TRAILER_WIDTH_FT / 2 + 0.06]}
            onClick={(e) => {
              e.stopPropagation();
              if (win.id && onSelectWindow) onSelectWindow(win.id);
            }}
          >
            <boxGeometry args={[win.widthFt, winH, 0.14]} />
            <meshStandardMaterial
              color={isSelected ? "#38bdf8" : "#0284c7"}
              opacity={0.45}
              transparent
            />
          </mesh>
        );
      })}

      {/* Ventana de emergencia California */}
      {(isCalifornia || emergencyWindow?.enabled) && emergencyWindow && (
        <mesh
          position={
            emergencyWindow.wall === "right"
              ? [length / 2 + 0.08, 4.4, emergencyWindow.offsetFt + emergencyWindow.widthFt / 2 - TRAILER_WIDTH_FT / 2]
              : [
                  emergencyWindow.offsetFt + emergencyWindow.widthFt / 2 - length / 2,
                  4.4,
                  emergencyWindow.wall === "back"
                    ? -TRAILER_WIDTH_FT / 2 - 0.08
                    : TRAILER_WIDTH_FT / 2 + 0.08,
                ]
          }
        >
          <boxGeometry
            args={[
              emergencyWindow.wall === "right" ? 0.14 : emergencyWindow.widthFt,
              emergencyWindow.heightFt || 3.0,
              emergencyWindow.wall === "right" ? emergencyWindow.widthFt : 0.14,
            ]}
          />
          <meshStandardMaterial color="#dc2626" roughness={0.4} />
        </mesh>
      )}

      {/* Porche opcional */}
      {porch.enabled && (
        <mesh position={[length / 2 + porch.depthFt / 2, 0.35, 0]} receiveShadow>
          <boxGeometry args={[porch.depthFt, 0.16, TRAILER_WIDTH_FT]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
      )}

      {/* Equipos estándar */}
      {standardItems.map((item) => (
        <EquipmentMesh key={item.id} item={item} trailerLength={length} />
      ))}

      {/* TVs de muro */}
      {tvItems.map((tv) => (
        <mesh key={tv.id} position={[tv.x + tv.w / 2 - length / 2, tv.mountHeightFt ?? 4.8, TRAILER_WIDTH_FT / 2 + 0.16]}>
          <boxGeometry args={[tv.w, tv.heightFt || 2.0, 0.18]} />
          <meshStandardMaterial color="#09090b" roughness={0.3} />
        </mesh>
      ))}

      {/* Condensador A/C exterior */}
      {condenserItems.map((cond) => (
        <AcCondenserMesh key={cond.id} item={cond} trailerLength={length} />
      ))}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={7}
        maxDistance={65}
      />
    </>
  );
}

export function TrailerViewer3D(props: TrailerViewer3DProps) {
  const [contextLost, setContextLost] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, []);

  if (contextLost) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-zinc-800 bg-[#0d1016] text-xs text-zinc-300">
        Contexto WebGL perdido. Recarga la pestaña para restaurar la vista 3D.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-zinc-800 bg-[#12141a]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.1, far: 250 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          canvasRef.current = gl.domElement;
        }}
      >
        <TrailerScene {...props} />
      </Canvas>
    </div>
  );
}
