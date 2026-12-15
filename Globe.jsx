import React, { useState, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as T from "three";
export const url = (k) => window.assets?.[k] || "./" + k + ".jpg";
const available = !!document.createElement("canvas").getContext("webgl2");
function Sphere({ p, spin, drag }) {
  const group = useRef();
  const [day, night, cloud] = useLoader(T.TextureLoader, [
    url(p.slug),
    url("earth_nightmap"),
    url("earth_clouds"),
  ]);
  useFrame(({ pointer }, dt) => {
    let g = group.current;
    if (spin) drag.current += Math.min(dt, 0.08) * 0.037;
    g.rotation.y = drag.current + pointer.x * 0.09;
    g.rotation.x = 0.17 - pointer.y * 0.09;
  });
  return (
    <group
      ref={group}
      rotation-z={-0.19}
      scale={p.slug === "saturn" ? 0.62 : 1}
    >
      <mesh>
        <sphereGeometry args={[1, 112, 80]} />
        <shaderMaterial
          key={p.slug}
          uniforms={{
            day: { value: day },
            night: { value: night },
            cloud: { value: cloud },
            earth: { value: p.slug === "earth" },
            tint: { value: new T.Color(p.color) },
          }}
          vertexShader={`varying vec2 v;varying vec3 n;void main(){v=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 v;varying vec3 n;uniform sampler2D day,night,cloud;uniform bool earth;uniform vec3 tint;
void main(){vec3 N=normalize(n);float d=dot(N,normalize(vec3(-.86,.6,.09)));float rim=1.-max(N.z,0.);vec3 a=texture2D(day,v).rgb;
if(earth){a*=vec3(.82,1.06,1.48);a=mix(a,vec3(1.),texture2D(cloud,v).r*.92);}
vec3 dark=earth?texture2D(night,v).rgb*vec3(1.45,1.,.65):a*.045;
vec3 c=mix(dark,a*(.35+.93*max(d,0.)),smoothstep(-.28,.31,d));c+=tint*(pow(rim,2.6)*.92+.09)*smoothstep(-.65,.45,d)+vec3(.7,.9,1.)*pow(rim,10.)*max(d,0.);
gl_FragColor=vec4(c,1.);}`}
        />
      </mesh>
      {p.slug === "saturn" && (
        <mesh rotation-x={1.57}>
          <ringGeometry args={[1.2, 1.74, 128]} />
          <meshBasicMaterial
            color="#d7c7ab"
            side={T.DoubleSide}
            transparent
            opacity={0.63}
          />
        </mesh>
      )}
    </group>
  );
}
export default function Globe({ p, spin = true }) {
  let drag = useRef(-1.75),
    [fallback, set] = useState(!available);
  return (
    <div
      className={"globe " + (p.slug === "saturn" ? "rings" : "")}
      style={{ "--tone": p.color }}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          drag.current += e.movementX * 0.009;
      }}
    >
      <div className="halo" />
      {fallback ? (
        <div
          className="ball"
          style={{ backgroundImage: "url(" + url(p.slug) + ")" }}
        />
      ) : (
        <Canvas
          orthographic
          camera={{ position: [0, 0, 5] }}
          dpr={[1, 1.5]}
          onCreated={({ gl }) =>
            gl.domElement.addEventListener("webglcontextlost", () => set(true))
          }
        >
          <Fit />
          <React.Suspense fallback={null}>
            <Sphere p={p} drag={drag} spin={spin} />
          </React.Suspense>
        </Canvas>
      )}
    </div>
  );
}
function Fit() {
  useFrame(({ camera, size }) => {
    if (camera.zoom !== size.width / 2.28) {
      camera.zoom = size.width / 2.28;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
