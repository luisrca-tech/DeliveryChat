import {
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
  Component,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, Line, PerformanceMonitor } from "@react-three/drei";
import {
  CanvasTexture,
  Color,
  Matrix4,
  SRGBColorSpace,
  Euler,
  Vector3,
  type Group,
  type Mesh,
  type InstancedMesh,
  type LineBasicMaterial,
} from "three";
import { cinematicConversation } from "./cinematicConversation";
import { cinematicScenePose } from "./cinematicScenePose";

export interface ConversationSceneProps {
  active: boolean;
  onFailure: () => void;
}
const cyan = "#65f4e4";
const lime = "#d3fa79";

const constellation = Array.from({ length: 11 }, (_, index) => {
  const angle = (index * Math.PI * 2) / 11;
  return [
    Math.cos(angle) * 5.5,
    Math.sin(angle) * 3,
    -2 - (index % 3) * 0.6,
  ] as [number, number, number];
});

class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Slab({
  position,
  width,
  color = "#29474b",
}: {
  position: [number, number, number];
  width: number;
  color?: string;
}) {
  return (
    <RoundedBox
      args={[width, 0.045, 0.024]}
      radius={0.018}
      smoothness={2}
      bevelSegments={1}
      position={position}
    >
      <meshBasicMaterial color={color} />
    </RoundedBox>
  );
}

function createScreen(operator: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = operator ? 840 : 480;
  canvas.height = operator ? 570 : 850;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { canvas, texture, operator };
}

function drawScreen(screen: ReturnType<typeof createScreen>, progress: number) {
  const { canvas, texture, operator } = screen;
  const context = canvas.getContext("2d");
  if (!context) return;
  const state = cinematicConversation(progress);
  const width = canvas.width;
  context.fillStyle = "#0b1b1e";
  context.fillRect(0, 0, width, canvas.height);
  context.fillStyle = "#132d30";
  context.fillRect(0, 0, width, operator ? 85 : 120);
  context.font = "600 29px Arial, sans-serif";
  context.fillStyle = "#effbf4";
  context.fillText(
    operator ? "Team inbox" : "DeliveryChat",
    24,
    operator ? 37 : 48,
  );
  context.font = "20px Arial, sans-serif";
  context.fillStyle = "#84b5ac";
  context.fillText("Illustrative conversation", 24, operator ? 66 : 82);
  let left = 16;
  if (operator) {
    context.fillStyle = "#10272b";
    context.fillRect(0, 85, 175, canvas.height - 85);
    context.fillStyle = "#d3fa79";
    context.font = "600 22px Arial, sans-serif";
    context.fillText("Website", 18, 131);
    context.font = "20px Arial, sans-serif";
    context.fillStyle = "#a8cbc4";
    context.fillText("Visitor 01", 18, 166);
    context.fillStyle = "#65f4e4";
    context.fillText("Connected", 18, 207);
    left = 193;
  }
  const available = width - left - 16;
  let y = operator ? 101 : 144;
  if (!state.messages.length) {
    context.fillStyle = "#d3fa79";
    context.font = "600 30px Arial, sans-serif";
    context.fillText("A conversation begins.", left + 14, y + 45);
  }
  state.messages.forEach((message) => {
    const outgoing = operator
      ? message.sender !== "visitor"
      : message.sender === "visitor";
    const bubbleWidth = available * 0.94;
    const x = outgoing ? left + available - bubbleWidth : left;
    context.font = "28px Arial, sans-serif";
    const lines: string[] = [];
    let line = "";
    for (const word of message.text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width > bubbleWidth - 30 && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    const height = 40 + lines.length * 32 + 13;
    context.fillStyle = outgoing ? "#224e43" : "#173137";
    context.beginPath();
    context.roundRect(x, y, bubbleWidth, height, 13);
    context.fill();
    context.font = "600 20px Arial, sans-serif";
    context.fillStyle =
      message.sender === "assistant"
        ? "#65f4e4"
        : message.sender === "operator"
          ? "#d3fa79"
          : "#c4dcd6";
    context.fillText(message.label, x + 15, y + 26);
    context.font = "28px Arial, sans-serif";
    context.fillStyle = "#f3fbf4";
    lines.forEach((text, index) =>
      context.fillText(text, x + 15, y + 59 + index * 32),
    );
    y += height + 12;
  });
  if (state.typing) {
    context.font = "24px Arial, sans-serif";
    context.fillStyle = state.typing === "assistant" ? "#65f4e4" : "#d3fa79";
    const identity =
      state.typing === "assistant"
        ? "AI assistant"
        : state.typing === "operator"
          ? "Alex"
          : "Visitor";
    context.fillText(`${identity} is typing…`, left + 12, y + 30);
  }
  texture.needsUpdate = true;
}

function Phone({ texture }: { texture: CanvasTexture }) {
  return (
    <group position={[-3.2, 0, 0]} rotation={[0.05, 0.22, -0.12]}>
      <RoundedBox
        args={[2.15, 3.9, 0.3]}
        radius={0.23}
        smoothness={3}
        bevelSegments={2}
      >
        <meshStandardMaterial
          color="#3f5a5c"
          metalness={0.85}
          roughness={0.22}
        />
      </RoundedBox>
      <RoundedBox
        args={[2.02, 3.76, 0.12]}
        radius={0.2}
        smoothness={3}
        bevelSegments={2}
        position={[0, 0, 0.18]}
      >
        <meshStandardMaterial color="#081719" roughness={0.32} />
      </RoundedBox>
      <RoundedBox
        args={[0.62, 0.12, 0.02]}
        radius={0.055}
        smoothness={2}
        bevelSegments={1}
        position={[0, 1.65, 0.26]}
      >
        <meshBasicMaterial color="#03090a" />
      </RoundedBox>
      <mesh position={[0, -0.08, 0.3]}>
        <planeGeometry args={[1.82, 3.22]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <Slab position={[0, -1.71, 0.28]} width={0.6} color="#76958f" />
    </group>
  );
}

function Portal() {
  return (
    <group>
      {[1.3, 1.55, 1.83].map((radius, index) => (
        <group
          key={radius}
          rotation={[0.3 + index * 0.5, index * 0.65, index * 0.5]}
        >
          <mesh>
            <torusGeometry args={[radius, index ? 0.013 : 0.035, 8, 64]} />
            <meshStandardMaterial
              color={index === 1 ? lime : cyan}
              emissive={index === 1 ? lime : cyan}
              emissiveIntensity={2}
              metalness={0.6}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[radius, 0, 0]}>
            <sphereGeometry args={[0.07, 12, 8]} />
            <meshBasicMaterial color={lime} />
          </mesh>
        </group>
      ))}
      <mesh>
        <icosahedronGeometry args={[0.58, 1]} />
        <meshStandardMaterial
          color="#153b3a"
          emissive={cyan}
          emissiveIntensity={0.18}
          metalness={0.8}
          roughness={0.15}
          flatShading
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.63, 1]} />
        <meshBasicMaterial color={cyan} wireframe transparent opacity={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 1.9, side * 0.9, -0.7]}
          rotation={[0, side * -0.25, side * 0.13]}
        >
          <RoundedBox
            args={[1.05, 0.65, 0.12]}
            radius={0.12}
            smoothness={2}
            bevelSegments={2}
          >
            <meshStandardMaterial
              color="#1a3338"
              metalness={0.5}
              roughness={0.3}
            />
          </RoundedBox>
          <Slab position={[0, 0.09, 0.08]} width={0.7} color={cyan} />
          <Slab position={[-0.1, -0.07, 0.08]} width={0.5} />
        </group>
      ))}
    </group>
  );
}

function Inbox({ texture }: { texture: CanvasTexture }) {
  return (
    <group position={[3.5, 0, -0.1]} rotation={[0.02, -0.2, 0.07]}>
      <RoundedBox
        args={[3.65, 2.65, 0.24]}
        radius={0.15}
        smoothness={3}
        bevelSegments={2}
      >
        <meshStandardMaterial
          color="#304747"
          metalness={0.8}
          roughness={0.28}
        />
      </RoundedBox>
      <RoundedBox
        args={[3.47, 2.47, 0.08]}
        radius={0.1}
        smoothness={3}
        bevelSegments={2}
        position={[0, 0, 0.15]}
      >
        <meshStandardMaterial color="#09181b" />
      </RoundedBox>
      <mesh position={[0, 0.03, 0.22]}>
        <planeGeometry args={[3.25, 2.2]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh position={[0, -1.6, -0.1]}>
        <boxGeometry args={[0.38, 0.5, 0.24]} />
        <meshStandardMaterial color="#284242" metalness={0.8} />
      </mesh>
      <RoundedBox
        args={[1.5, 0.08, 0.7]}
        radius={0.04}
        smoothness={2}
        bevelSegments={2}
        position={[0, -1.87, 0.06]}
      >
        <meshStandardMaterial color="#3a5551" metalness={0.8} roughness={0.3} />
      </RoundedBox>
    </group>
  );
}

function Constellation({
  material,
}: {
  material: RefObject<LineBasicMaterial | null>;
}) {
  const markers = useRef<InstancedMesh>(null);
  const positions = useMemo(
    () =>
      new Float32Array(constellation.flatMap((point) => [...point, 0, 0, 0])),
    [],
  );
  useLayoutEffect(() => {
    const mesh = markers.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    const color = new Color();
    constellation.forEach((point, index) => {
      const scale = index % 3 ? 0.08 : 0.13;
      matrix.makeScale(scale, scale, scale).setPosition(...point);
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color.set(index % 3 ? cyan : lime));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <>
      <instancedMesh
        ref={markers}
        args={[undefined, undefined, constellation.length]}
      >
        <octahedronGeometry args={[1]} />
        <meshBasicMaterial />
      </instancedMesh>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          ref={material}
          color={cyan}
          transparent
          opacity={0.045}
        />
      </lineSegments>
    </>
  );
}

function World({ active, onFailure }: ConversationSceneProps) {
  const { camera, size, invalidate, gl } = useThree();
  const progress = useRef(
    Number(
      document.querySelector<HTMLElement>(".cinema-track")?.dataset.progress ||
        0,
    ),
  );
  const root = useRef<Group>(null);
  const signal = useRef<Group>(null);
  const halo = useRef<Mesh>(null);
  const portal = useRef<Group>(null);
  const ambientTime = useRef(0);
  const ambientPaused = useRef(
    document.querySelector<HTMLElement>(".cinema-track")?.dataset
      .ambientPaused === "true",
  );
  const screens = useMemo(() => [createScreen(false), createScreen(true)], []);
  const milestone = useRef("");
  const connections = useRef<Group>(null);
  const connectionMaterial = useRef<LineBasicMaterial>(null);
  const signalPosition = useMemo(() => new Vector3(), []);
  const activeRef = useRef(active);
  activeRef.current = active;
  const target = useMemo(() => new Vector3(), []);
  const worldRotation = useMemo(() => new Euler(), []);
  const applyPose = useCallback(() => {
    const pose = cinematicScenePose(progress.current);
    const conversation = cinematicConversation(progress.current);
    if (milestone.current !== conversation.milestone) {
      screens.forEach((screen) => drawScreen(screen, progress.current));
      milestone.current = conversation.milestone;
    }
    const mobile = size.width < 768;
    camera.position.set(...pose.camera);
    if (mobile) camera.position.z += 3;
    worldRotation.set(...pose.rotation);
    // Track the actual rotated subject; the canvas already occupies the copy-free side.
    target.set(...pose.target).applyEuler(worldRotation);
    if (mobile) target.y += 1.1;
    camera.lookAt(target);
    root.current?.rotation.set(...pose.rotation);
    signalPosition.set(...pose.signal);
    signal.current?.position.copy(signalPosition);
    if (halo.current) halo.current.rotation.z = progress.current * 8;
    const opacity =
      0.045 + 0.125 * Math.max(0, Math.min(1, (progress.current - 0.7) / 0.3));
    if (connectionMaterial.current)
      connectionMaterial.current.opacity = opacity;
    if (activeRef.current) invalidate();
  }, [
    camera,
    size.width,
    target,
    worldRotation,
    invalidate,
    screens,
    signalPosition,
  ]);
  useLayoutEffect(applyPose, [applyPose, active]);
  useEffect(
    () => () => screens.forEach((screen) => screen.texture.dispose()),
    [screens],
  );
  useFrame((_, delta) => {
    if (!activeRef.current || ambientPaused.current) return;
    ambientTime.current += Math.min(delta, 0.05);
    const time = ambientTime.current;
    if (portal.current) {
      portal.current.rotation.y = time * 0.13;
      portal.current.rotation.z = Math.sin(time * 0.23) * 0.08;
    }
    if (connections.current) {
      connections.current.rotation.z = Math.sin(time * 0.17) * 0.045;
      connections.current.position.y = Math.sin(time * 0.4) * 0.08;
    }
    if (signal.current) {
      signal.current.position.set(
        signalPosition.x + Math.sin(time * 0.7) * 0.16,
        signalPosition.y + Math.cos(time * 0.9) * 0.1,
        signalPosition.z + Math.sin(time * 0.5) * 0.1,
      );
      signal.current.scale.setScalar(1 + Math.sin(time * 1.8) * 0.08);
    }
    if (halo.current) halo.current.rotation.z += Math.min(delta, 0.05) * 0.3;
    invalidate();
  });
  useEffect(() => {
    const update = (event: Event) => {
      progress.current = (
        event as CustomEvent<{ progress: number }>
      ).detail.progress;
      applyPose();
    };
    const ambient = (event: Event) => {
      ambientPaused.current = (
        event as CustomEvent<{ paused: boolean }>
      ).detail.paused;
      if (activeRef.current) invalidate();
    };
    window.addEventListener("cinema:progress", update);
    window.addEventListener("cinema:ambient", ambient);
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      window.removeEventListener("cinema:progress", update);
      window.removeEventListener("cinema:ambient", ambient);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, onFailure, applyPose]);
  return useMemo(
    () => (
      <group ref={root}>
        <Phone texture={screens[0].texture} />
        <group ref={portal}>
          <Portal />
        </group>
        <Inbox texture={screens[1].texture} />
        <Line
          points={[
            [-3.2, 0.6, 0.5],
            [-2, -1, 0.8],
            [0, 0.15, 1.25],
            [1.8, 1.4, 0.8],
            [3.5, 0.65, 0.55],
          ]}
          color={cyan}
          lineWidth={1.6}
          transparent
          opacity={0.35}
        />
        <group ref={connections}>
          <Constellation material={connectionMaterial} />
        </group>
        <group ref={signal}>
          <mesh>
            <sphereGeometry args={[0.16, 16, 12]} />
            <meshBasicMaterial color="#efffc4" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.29, 16, 12]} />
            <meshBasicMaterial
              color={lime}
              transparent
              opacity={0.16}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={halo} rotation={[0.3, 0.2, 0]}>
            <torusGeometry args={[0.34, 0.015, 8, 40]} />
            <meshBasicMaterial color={lime} />
          </mesh>
          <pointLight intensity={4} distance={3} color={lime} />
        </group>
        <group position={[0, -2.1, -1]} rotation={[-Math.PI / 2, 0, 0]}>
          {[3.4, 5.7, 8].map((radius) => (
            <mesh key={radius}>
              <torusGeometry args={[radius, 0.008, 6, 96]} />
              <meshBasicMaterial color={cyan} transparent opacity={0.12} />
            </mesh>
          ))}
        </group>
      </group>
    ),
    [screens],
  );
}

export default function ConversationScene({
  active,
  onFailure,
}: ConversationSceneProps) {
  const [ready, setReady] = useState(false);
  const [dpr, setDpr] = useState(() =>
    Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)),
  );
  const reduceResolution = useCallback(() => {
    setDpr((current) => Math.max(0.75, current - 0.25));
  }, []);
  return (
    <SceneBoundary onFailure={onFailure}>
      <Canvas
        className={
          ready ? "conversation-canvas is-ready" : "conversation-canvas"
        }
        frameloop="demand"
        // Parent transforms animate the composition, not the drawing buffer size.
        resize={{ scroll: false, offsetSize: true }}
        dpr={dpr}
        camera={{ position: [-2.2, 1.5, 9], fov: 43 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        fallback={<span />}
        onCreated={() => setReady(true)}
      >
        <ambientLight intensity={0.85} />
        <directionalLight
          position={[2, 6, 5]}
          intensity={3.5}
          color="#ddfff5"
        />
        <pointLight position={[-4, 1, 3]} intensity={18} color={cyan} />
        <pointLight position={[4, 3, 2]} intensity={14} color={lime} />
        {active && (
          <PerformanceMonitor
            bounds={() => [45, 58]}
            onDecline={reduceResolution}
          />
        )}
        <World active={active} onFailure={onFailure} />
      </Canvas>
    </SceneBoundary>
  );
}
