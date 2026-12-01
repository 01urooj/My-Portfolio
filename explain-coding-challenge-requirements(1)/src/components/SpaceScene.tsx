import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

// Planet placement is defined in screen space (relative to the content column and viewport),
// so the planet keeps the same proportions on any screen size or browser zoom level.
type Pose = { x: number; y: number; r: number; tilt: number };

const desktopPoses: Record<string, Pose> = {
  home: { x: 0.27, y: -0.01, r: 0.15, tilt: 0.42 },
  about: { x: 0.64, y: 0.3, r: 0.085, tilt: 0.2 },
  skills: { x: 0.26, y: -0.15, r: 0.075, tilt: 0.7 },
  projects: { x: 0.27, y: 0.18, r: 0.065, tilt: 0.35 },
  contact: { x: -0.3, y: 0.3, r: 0.1, tilt: 0.1 },
};

const mobilePoses: Record<string, Pose> = {
  home: { x: 0.1, y: -0.22, r: 0.215, tilt: 0.42 },
  about: { x: 0.52, y: -0.33, r: 0.1, tilt: 0.2 },
  skills: { x: 0.52, y: -0.33, r: 0.1, tilt: 0.7 },
  projects: { x: 0.52, y: -0.33, r: 0.1, tilt: 0.35 },
  contact: { x: 0.52, y: -0.33, r: 0.1, tilt: 0.1 },
};

const CAMERA_Z = 7.2;
const target = new THREE.Vector3();

const noise = /* glsl */ `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
    vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=mod289(i);
    vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx; vec4 j=p-49.0*floor(p*ns.z*ns.z);
    vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_); vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
  }`;

function Planet({ section, reduced }: { section: string; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const moons = useRef<THREE.Group>(null);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLight: { value: new THREE.Vector3(-0.6, 0.45, 0.75).normalize() } },
    vertexShader: `varying vec3 vNormal; varying vec3 vPos; varying vec3 vView;
      void main(){ vPos=position; vNormal=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vView=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uLight; varying vec3 vNormal; varying vec3 vPos; varying vec3 vView; ${noise}
      void main(){
        vec3 p=normalize(vPos);
        float warp=snoise(p*2.2+vec3(0.0,uTime*0.025,0.0))*0.55+snoise(p*4.5)*0.2;
        float lat=p.y*3.2+warp;
        float bands=0.5+0.5*sin(lat*3.4);
        float fine=0.5+0.5*sin(lat*11.0+snoise(p*6.0)*1.2);
        vec3 night=vec3(0.07,0.07,0.2); vec3 violet=vec3(0.36,0.3,0.78); vec3 teal=vec3(0.32,0.8,0.86); vec3 peach=vec3(1.0,0.72,0.6);
        vec3 col=mix(night, violet, smoothstep(0.1,0.7,bands));
        col=mix(col, teal, smoothstep(0.55,0.95,bands*0.7+fine*0.4)*0.75);
        col=mix(col, peach, smoothstep(0.82,1.0,fine)*smoothstep(-0.2,0.6,p.y+warp*0.3)*0.55);
        float light=clamp(dot(vNormal,uLight)*0.9+0.1,0.0,1.0);
        col*=0.12+pow(light,0.85)*1.1;
        float rim=pow(1.0-max(dot(vNormal,vView),0.0),3.0);
        col+=vec3(0.45,0.8,1.0)*rim*0.45*(0.35+light);
        gl_FragColor=vec4(col,1.0);
      }`,
  }), []);
  const atmosphere = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vNormal; void main(){ vNormal=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vNormal; void main(){ float i=pow(max(0.68-dot(vNormal,vec3(0.0,0.0,1.0)),0.0),3.0); gl_FragColor=vec4(0.4,0.72,1.0,1.0)*i*0.9; }`,
  }), []);
  const ring = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec3 vPos; void main(){ vUv=uv; vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vPos; void main(){ float r=length(vPos.xy); float t=(r-1.45)/(2.35-1.45);
      float stripes=0.55+0.45*sin(r*48.0)*sin(r*13.0); float fade=smoothstep(0.0,0.12,t)*smoothstep(1.0,0.7,t);
      vec3 col=mix(vec3(0.55,0.86,0.95), vec3(0.98,0.7,0.58), t); gl_FragColor=vec4(col, fade*stripes*0.5); }`,
  }), []);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const { width, height } = state.size;
    const mobile = width < 760;
    const pose = (mobile ? mobilePoses : desktopPoses)[section] || desktopPoses.home;
    const content = mobile ? width : Math.min(width - 48, 1180);
    const worldPerPx = (2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(25))) / height;
    const scroll = typeof window !== "undefined" ? window.scrollY : 0;

    let xPx = pose.x * content;
    let yPx = pose.y * height;
    let rPx = pose.r * content;
    if (!mobile) rPx = Math.min(rPx, (section === "home" ? 0.21 : 0.15) * height);
    if (section === "home") {
      // On the home page the planet drifts up and away while scrolling, so it never covers the cards.
      const progress = Math.min(1, scroll / (height * 0.85));
      yPx -= progress * height * 1.05;
      xPx += progress * content * 0.08;
      rPx *= 1 - progress * 0.3;
    } else {
      yPx -= Math.min(scroll, height * 1.5) * 0.18;
    }

    const k = 1 - Math.exp(-delta * 2.6);
    target.set(xPx * worldPerPx, -yPx * worldPerPx, 0);
    g.position.lerp(target, k);
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, Math.max(0.05, rPx * worldPerPx), k));
    const px = reduced ? 0 : state.pointer.x * 0.18;
    const py = reduced ? 0 : state.pointer.y * 0.12;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, pose.tilt * 0.35 - py, k);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, -0.22 + px * 0.5, k);
    if (body.current) body.current.rotation.y += delta * (reduced ? 0.01 : 0.06);
    if (moons.current) moons.current.rotation.y += delta * (reduced ? 0.02 : 0.22);
    material.uniforms.uTime.value += reduced ? 0 : delta;
  });

  return (
    <group ref={group} position={[2.3, 0, 0]} scale={1.3}>
      <mesh ref={body} material={material}><sphereGeometry args={[1, 96, 96]} /></mesh>
      <mesh material={atmosphere} scale={1.14}><sphereGeometry args={[1, 64, 64]} /></mesh>
      <mesh material={ring} rotation={[-Math.PI / 2.35, 0.18, 0]}><ringGeometry args={[1.45, 2.35, 160]} /></mesh>
      <group ref={moons} rotation={[0.35, 0, 0.12]}>
        <mesh position={[2.9, 0.1, 0]}><sphereGeometry args={[0.12, 32, 32]} /><meshStandardMaterial color="#f6b59a" roughness={0.8} /></mesh>
        <mesh position={[-2.1, -0.15, 1.9]}><sphereGeometry args={[0.07, 32, 32]} /><meshStandardMaterial color="#9fe7f0" roughness={0.6} /></mesh>
      </group>
    </group>
  );
}

function Starfield({ warp, reduced, count }: { warp: boolean; reduced: boolean; count: number }) {
  const points = useRef<THREE.Points>(null);
  const speed = useRef(0.6);
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#9fe7f0"), new THREE.Color("#c9c3ff"), new THREE.Color("#ffd2bf")];
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 26;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = Math.sin(a) * r * 0.62;
      positions[i * 3 + 2] = -70 + Math.random() * 76;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors.set([c.r, c.g, c.b], i * 3);
    }
    return { positions, colors };
  }, [count]);

  useFrame((state, delta) => {
    const target = reduced ? 0.05 : warp ? 26 : 0.6;
    speed.current = THREE.MathUtils.lerp(speed.current, target, 1 - Math.exp(-delta * (warp ? 5 : 2.2)));
    const attr = points.current?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!attr) return;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 2] += speed.current * delta;
      if (arr[i * 3 + 2] > 6) arr[i * 3 + 2] -= 76;
    }
    attr.needsUpdate = true;
    const cam = state.camera as THREE.PerspectiveCamera;
    cam.fov = THREE.MathUtils.lerp(cam.fov, warp && !reduced ? 64 : 50, 1 - Math.exp(-delta * 3));
    cam.updateProjectionMatrix();
    if (!reduced) {
      cam.position.x = THREE.MathUtils.lerp(cam.position.x, state.pointer.x * 0.35, 1 - Math.exp(-delta * 1.5));
      cam.position.y = THREE.MathUtils.lerp(cam.position.y, state.pointer.y * 0.22, 1 - Math.exp(-delta * 1.5));
      cam.lookAt(0, 0, -2);
    }
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.055} sizeAttenuation vertexColors transparent opacity={0.9} depthWrite={false} />
    </points>
  );
}

export default function SpaceScene({ section, warp, reduced }: { section: string; warp: boolean; reduced: boolean }) {
  const small = typeof window !== "undefined" && window.innerWidth < 760;
  return (
    <div className="space-canvas" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 7.2], fov: 50 }} dpr={[1, small ? 1.25 : 1.6]} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
        <ambientLight intensity={0.25} />
        <directionalLight position={[-4, 3, 5]} intensity={1.6} color="#fff1e6" />
        <Starfield warp={warp} reduced={reduced} count={small ? 1100 : 2200} />
        <Planet section={section} reduced={reduced} />
      </Canvas>
    </div>
  );
}
