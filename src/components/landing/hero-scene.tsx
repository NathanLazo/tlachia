"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Hero: a topographic field (ranch land) rendered as glowing contour lines,
 * with a chain of seven blocks — one per stage — floating above it.
 * A pulse travels along the chain: an event being hashed and anchored.
 */

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
float fbm(vec2 p){ float f=0.0; float a=0.5; for(int i=0;i<5;i++){ f+=a*snoise(p); p*=2.02; a*=0.5; } return f; }
`;

const terrainVertex = /* glsl */ `
uniform float uTime; uniform vec2 uPointer;
varying float vH; varying vec2 vUv; varying float vDist;
${NOISE}
void main(){
  vUv = uv;
  vec3 p = position;
  vec2 q = p.xy * 0.18 + vec2(0.0, uTime * 0.025);
  float h = fbm(q) * 1.6;
  float d = distance(p.xy, uPointer * vec2(9.0, 5.0));
  h += exp(-d * d * 0.08) * 0.9;
  p.z += h; vH = h;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const terrainFragment = /* glsl */ `
uniform vec3 uGold; uniform vec3 uBase;
varying float vH; varying vec2 vUv; varying float vDist;
void main(){
  float lines = vH * 7.0;
  float f = abs(fract(lines - 0.5) - 0.5) / fwidth(lines);
  float contour = 1.0 - min(f, 1.0);
  float major = 1.0 - min(abs(fract(vH * 1.4 - 0.5) - 0.5) / fwidth(vH * 1.4), 1.0);
  float fog = smoothstep(26.0, 6.0, vDist);
  float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
  vec3 col = mix(uBase, uGold, clamp(vH * 0.5 + 0.35, 0.0, 1.0));
  float a = (contour * 0.35 + major * 0.55) * fog * edge;
  gl_FragColor = vec4(col, a);
}`;

function Terrain({ animate }: { animate: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef(new THREE.Vector2());
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uGold: { value: new THREE.Color("#e8c14a") },
      uBase: { value: new THREE.Color("#5b5a63") },
    }),
    [],
  );
  useFrame((state, dt) => {
    if (!mat.current) return;
    if (animate) uniforms.uTime.value += dt;
    pointer.current.lerp(state.pointer, 0.04);
    uniforms.uPointer.value.copy(pointer.current);
  });
  return (
    <mesh rotation={[-Math.PI / 2.35, 0, 0]} position={[0, -2.2, -4]}>
      <planeGeometry args={[30, 18, 260, 160]} />
      <shaderMaterial ref={mat} vertexShader={terrainVertex} fragmentShader={terrainFragment} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  );
}

const STAGE_HEX = ["#6c8fe0", "#5fb47a", "#4fb3c4", "#e0675a", "#e19a48", "#c47ad6", "#e8c14a"];

function Chain({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const blocks = useRef<THREE.Mesh[]>([]);
  const points = useMemo(
    () => STAGE_HEX.map((_, i) => new THREE.Vector3((i - 3) * 1.55, Math.sin(i * 0.9) * 0.35 + 0.4, Math.cos(i * 0.7) * 0.5)),
    [],
  );
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points), [points]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 200, 0.012, 6, false), [curve]);
  const box = useMemo(() => new THREE.BoxGeometry(0.55, 0.55, 0.55), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(box), [box]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, state.pointer.x * 0.25, 0.05);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -state.pointer.y * 0.12, 0.05);
    }
    if (!animate) return;
    blocks.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.x = t * 0.25 + i;
      m.rotation.y = t * 0.35 + i * 0.6;
      m.position.y = points[i]!.y + Math.sin(t * 0.8 + i) * 0.08;
    });
    if (pulse.current) {
      const u = (t * 0.12) % 1;
      pulse.current.position.copy(curve.getPointAt(u));
      const s = 0.6 + Math.sin(t * 6) * 0.15;
      pulse.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={tube}>
        <meshBasicMaterial color="#e8c14a" transparent opacity={0.35} />
      </mesh>
      {points.map((p, i) => (
        <group key={i}>
          <mesh ref={(m) => { if (m) blocks.current[i] = m; }} position={p} geometry={box}>
            <meshStandardMaterial color="#141416" metalness={0.6} roughness={0.25} emissive={STAGE_HEX[i]} emissiveIntensity={0.12} transparent opacity={0.92} />
            <lineSegments geometry={edges}>
              <lineBasicMaterial color={STAGE_HEX[i]} />
            </lineSegments>
          </mesh>
        </group>
      ))}
      <mesh ref={pulse}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#fff3c4" />
      </mesh>
    </group>
  );
}

function Rig() {
  const { camera } = useThree();
  useFrame((state) => {
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, state.pointer.x * 0.6, 0.03);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function HeroScene({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.6, 7.5], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={reduceMotion ? "demand" : "always"}
      aria-hidden
    >
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} color="#fff1cc" />
      <pointLight position={[-4, 2, 2]} intensity={8} color="#6c8fe0" />
      <Terrain animate={!reduceMotion} />
      <Chain animate={!reduceMotion} />
      <Rig />
    </Canvas>
  );
}
