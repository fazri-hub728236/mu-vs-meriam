// Renderer, lights-to-screen pipeline and camera.
// One scene pass into a half-float target with depth, a quarter-size blur shared by the depth of
// field and the bloom, then a single composite with ACES. Kept to this on purpose: weak GPU.
import * as THREE from "three";

export const W = 1080;
export const H = 1920;

/** Lingkungan pantulan stadion malam: langit biru tua, rumput di bawah, empat panel lampu sorot, garis atap. */
function stadiumEnvironment() {
  const s = new THREE.Scene();
  const put = (w, h, pos, color, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.BoxGeometry(16, 10, 16), new THREE.MeshBasicMaterial({ color: "#070c1c", side: THREE.BackSide })));
  put(16, 16, [0, -4.2, 0.01], "#1d4a22", 0.5);
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(2.6, 1.5, [x * 5.2, 3.6, z * 5.2], "#eaf2ff", 14);
  put(9, 0.35, [0, 2.6, -7], "#ffd9b0", 3);
  put(9, 0.35, [0, 2.6, 7], "#ffd9b0", 3);
  put(3.2, 1.2, [-6.5, 1, 1], "#ff4a3a", 1.6);
  put(3.2, 1.2, [6.5, 1, -1], "#6f9dff", 2);
  return s;
}

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a1430");
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(stadiumEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;

  const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 800);

  const hf = { type: THREE.HalfFloatType, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  main.depthTexture = new THREE.DepthTexture(W, H);
  const q = [0, 1].map(() => new THREE.WebGLRenderTarget(W / 4, H / 4, hf));
  const b = [0, 1].map(() => new THREE.WebGLRenderTarget(W / 4, H / 4, hf));

  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  tri.frustumCulled = false;
  const flat = new THREE.Scene();
  flat.add(tri);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (mat, target) => {
    tri.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(flat, ortho);
  };

  const common = { vertexShader: VERT, depthTest: false, depthWrite: false };
  // bright = 0: plain downsample; 1: keep only the glowing parts (clamped, so no NaN or fireflies)
  const down = new THREE.ShaderMaterial({
    ...common,
    toneMapped: false,
    uniforms: { map: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, bright: { value: 0 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform vec2 px; uniform float bright;
      void main(){
        vec3 c = vec3(0.0);
        for (int i=-1;i<=1;i+=2) for (int j=-1;j<=1;j+=2) c += min(texture2D(map, vUv + px*vec2(i,j)).rgb, vec3(12.0));
        c *= 0.25;
        if (bright > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.1, 2.4, l); }
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
      }`,
  });
  const blur = new THREE.ShaderMaterial({
    ...common,
    toneMapped: false,
    uniforms: { map: { value: null }, dir: { value: new THREE.Vector2() } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform vec2 dir;
      void main(){
        vec3 c = texture2D(map, vUv).rgb * 0.1964;
        c += (texture2D(map, vUv + dir*1.411).rgb + texture2D(map, vUv - dir*1.411).rgb) * 0.2969;
        c += (texture2D(map, vUv + dir*3.294).rgb + texture2D(map, vUv - dir*3.294).rgb) * 0.0945;
        c += (texture2D(map, vUv + dir*5.176).rgb + texture2D(map, vUv - dir*5.176).rgb) * 0.0104;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const comp = new THREE.ShaderMaterial({
    ...common,
    uniforms: {
      map: { value: main.texture }, depth: { value: main.depthTexture }, soft: { value: null }, glow: { value: null },
      near: { value: 0.1 }, far: { value: 800 }, focus: { value: 5 }, range: { value: 1 }, lembut: { value: 9 }, dof: { value: 1 }, bloom: { value: 0.5 }, dark: { value: 0 }, whip: { value: 0 }, biru: { value: 0 },
    },
    fragmentShader: `varying vec2 vUv; uniform sampler2D map, depth, soft, glow;
      uniform float near, far, focus, range, lembut, dof, bloom, dark, whip, biru;
      void main(){
        float d = texture2D(depth, vUv).x;
        float z = near * far / (far - d * (far - near));
        float behind = smoothstep(range, range + lembut, z - focus) * 0.85;
        float front = smoothstep(range * 0.6 + 0.4, range * 0.6 + 2.6, focus - z);
        float coc = clamp(max(behind, front) * dof, 0.0, 1.0);
        vec3 c = mix(texture2D(map, vUv).rgb, texture2D(soft, vUv).rgb, coc);
        if (whip > 0.001) { // sapuan whip pan
          c = vec3(0.0);
          for (int i = -8; i <= 8; i++) c += min(texture2D(map, vec2(clamp(vUv.x + float(i) * 0.02 * whip, 0.0, 1.0), vUv.y)).rgb, vec3(3.0));
          c /= 17.0;
        }
        c += texture2D(glow, vUv).rgb * bloom;
        vec2 p = vUv - 0.5;
        c *= 1.0 - dot(p, p) * 0.95;
        c = mix(c, dot(c, vec3(0.25, 0.62, 0.13)) * vec3(0.62, 0.86, 1.4), 0.5 * biru); // suasana sendu
        c *= 1.0 - dark;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const sebelum = []; // dipanggil dengan kamera yang sudah siap (misalnya memilih detail penonton)
  function draw(fx = {}) {
    renderer.info.reset();
    camera.updateMatrixWorld();
    for (const f of sebelum) f(camera);
    scene.updateMatrixWorld();
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);

    down.uniforms.map.value = main.texture;
    const soften = (pair, bright, steps) => {
      down.uniforms.bright.value = bright;
      pass(down, pair[0]);
      for (const s of steps) {
        blur.uniforms.map.value = pair[0].texture;
        blur.uniforms.dir.value.set((s * 4) / W, 0);
        pass(blur, pair[1]);
        blur.uniforms.map.value = pair[1].texture;
        blur.uniforms.dir.value.set(0, (s * 4) / H);
        pass(blur, pair[0]);
      }
    };
    soften(q, 0, [0.9]);
    soften(b, 1, [1, 2.6]);
    const u = comp.uniforms;
    u.soft.value = q[0].texture;
    u.glow.value = b[0].texture;
    u.focus.value = fx.focus ?? 5;
    u.range.value = fx.range ?? 1.5;
    u.lembut.value = fx.lembut ?? 9;
    u.dof.value = fx.dof ?? 1;
    u.bloom.value = fx.bloom ?? 0.5;
    u.dark.value = fx.dark ?? 0;
    u.whip.value = fx.whip ?? 0;
    u.biru.value = fx.biru ?? 0;
    pass(comp, null);
  }

  /** Aim the camera: position, look-at point, roll (rad), vertical fov (deg), turun = picture shift downwards. */
  function aim(p, at, { roll = 0, fov = 34, turun = 0 } = {}) {
    camera.position.set(...p);
    camera.up.set(0, 1, 0);
    camera.lookAt(...at);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] += turun; // geser gambar ke bawah (1 = setengah layar) tanpa mengubah sudut kamera
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }

  return { renderer, scene, camera, draw, aim, sebelum };
}

