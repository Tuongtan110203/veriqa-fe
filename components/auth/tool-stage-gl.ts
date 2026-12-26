import * as THREE from "three";
import * as logos from "@/components/shared/brand-logos";

/* The sign-in scene (three.js): the Veriqa mark on a round stage, the tools it works with turning around it, and
   their test results flying in. Loaded only when the panel is visible. */

type Tool = { name: string; logo: logos.Logo; /** sends test results */ sends?: boolean };

const CONNECTED: Tool[] = [
  { name: "Playwright", logo: logos.playwright, sends: true },
  { name: "Slack", logo: logos.slack },
  { name: "GitHub", logo: logos.github, sends: true },
  { name: "Notion", logo: logos.notion },
  { name: "Jira", logo: logos.jira },
  { name: "Linear", logo: logos.linear },
  { name: "MCP", logo: logos.mcp },
];
const RESULTS: Tool[] = [
  { name: "Cypress", logo: logos.cypress, sends: true },
  { name: "Jest", logo: logos.jest, sends: true },
  { name: "Vitest", logo: logos.vitest, sends: true },
  { name: "pytest", logo: logos.pytest, sends: true },
  { name: "JUnit", logo: logos.junit, sends: true },
  { name: "GitLab CI", logo: logos.gitlab, sends: true },
  { name: "Jenkins", logo: logos.jenkins, sends: true },
  { name: ".NET", logo: logos.dotnet, sends: true },
  { name: "Go", logo: logos.go, sends: true },
  { name: "PHPUnit", logo: logos.php, sends: true },
  { name: "Robot Framework", logo: logos.robot, sends: true },
  { name: "Excel / CSV", logo: logos.excel },
];

const LIGHT = { floor: "#d9e5ff", steps: ["#e0eaff", "#ebf2ff", "#ffffff"], sky: "#a9c4ff", skyPower: 0.8, sun: "#fffaf2", sunPower: 1.25, air: "#c7d3fa", line: "#5b8cff" };
const DARK = { floor: "#050d33", steps: ["#081648", "#0c2060", "#16358f"], sky: "#2a4596", skyPower: 0.85, sun: "#dfe8ff", sunPower: 2, air: "#7f98ea", line: "#6f9cff" };
const PASS = new THREE.Color("#19b36b");
const FAIL = new THREE.Color("#f0484f");

/** radius and height of the steps, from the widest to the one that carries the mark */
const STEPS = [[4.72, -0.33], [3.2, 0], [1.6, 0.33]] as const;
/** the outer circle of tools: distance from the middle, height, size */
const OUTER = [4, -0.33, 0.88] as const;
const FOV = 26;
/** room around the stage, in pixels */
const MARGIN = 22;
const SHARP = [1.75, 1.25, 1, 0.8];
const BEAD_LIFE = 1.7;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 with a small overshoot, like something heavy coming to rest */
const settle = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(7.5 * t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;

/** A squircle that swells a little towards the middle, so the light runs over it (1 × 1, `depth` thick). */
function pillow(depth: number, corner: number, edge: number, rings: number, around: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= rings; i++) {
      const u = Math.sin(((i / rings) * Math.PI) / 2);
      const z = ((side * depth) / 2) * Math.max(0, 1 - u ** edge) ** (1 / 2.4);
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const r = (0.5 * u) / (Math.abs(c) ** corner + Math.abs(s) ** corner) ** (1 / corner);
        pos.push(c * r, s * r, z);
        uv.push(c * r + 0.5, s * r + 0.5);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < around; j++) {
        const a = base + i * (around + 1) + j, b = a + around + 1;
        if (side > 0) idx.push(a, b, b + 1, a, b + 1, a + 1);
        else idx.push(a, b + 1, b, a, a + 1, b + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** One round step with a soft edge; darker close to the step that stands on it. */
function step(radius: number, above: number) {
  const soft = 0.09;
  const line: [number, number][] = [];
  // points close together where the shade changes: around the step above
  const inner = Math.min(above * 0.96, radius);
  line.push([0, 0], [inner * 0.99, 0]);
  for (let i = 0; i <= 16; i++) line.push([inner + (i / 16) ** 1.6 * (radius - soft - inner), 0]);
  for (let i = 1; i <= 7; i++) {
    const a = ((i / 7) * Math.PI) / 2;
    line.push([radius - soft + Math.sin(a) * soft, Math.cos(a) * soft - soft]);
  }
  line.push([radius, -1.2]);
  const g = new THREE.LatheGeometry(line.reverse().map(([x, y]) => new THREE.Vector2(x, y)), 144);
  const p = g.getAttribute("position");
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const far = Math.hypot(p.getX(i), p.getZ(i)) - above;
    const lit = p.getY(i) < -soft ? 0.8 : above ? 1 - 0.32 * Math.exp(-Math.max(0, far) / 0.28) : 1;
    colors.set([lit * (0.9 + 0.1 * lit), lit * (0.95 + 0.05 * lit), lit ** 0.8], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.rotateX(Math.PI / 2);
  return g;
}

function picture(px: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

async function logoPicture({ w, h, body }: logos.Logo) {
  const px = 320;
  const k = (px * 0.54) / Math.max(w, h);
  const img = new Image();
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * k * 2}" height="${h * k * 2}" viewBox="0 0 ${w} ${h}" color="#16181d">${body}</svg>`)}`;
  await img.decode();
  return picture(px, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, px, px);
    c.drawImage(img, (px - w * k) / 2, (px - h * k) / 2, w * k, h * k);
  });
}

/** Shiny things without a picture get a white one: all of them then share one shader, which is slow to build. */
const plain = () =>
  picture(4, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 4, 4);
  });

/** The Veriqa mark as an object: same shapes and places as `LogoMark`. */
function veriqaMark() {
  const size = 2.4, front = 0.37;
  const mark = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    mark.add(mesh);
    return mesh;
  };
  const at = (x: number, y: number, z = front) => new THREE.Vector3(((x - 16) / 30) * size, ((16 - y) / 30) * size, z);
  const blue = picture(256, (c) => {
    const g = c.createLinearGradient(26, 0, 230, 256);
    g.addColorStop(0, "#2f7bff");
    g.addColorStop(0.5, "#3d57f5");
    g.addColorStop(1, "#7a35ee");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const body = add(pillow(0.3, 5, 9, 28, 104), new THREE.MeshPhysicalMaterial({ map: blue, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }));
  body.scale.setScalar(size);
  const white = new THREE.MeshPhysicalMaterial({ map: plain(), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06 });
  // the solid arm
  const a = at(13.6, 22.2), b = at(22.6, 8.6), along = b.clone().sub(a);
  const arm = add(new THREE.CapsuleGeometry(0.14, along.length(), 12, 32), white);
  arm.position.copy(a).add(b).multiplyScalar(0.5);
  arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
  // the steps of the test
  const dot = new THREE.SphereGeometry(0.13, 32, 24);
  for (const i of [0, 1, 2]) add(dot, white).position.copy(at(8 + i * 1.93, 10.5 + i * 4.03));
  // the spark
  const star = new THREE.Shape();
  star.moveTo(0, 0.25);
  for (let i = 1; i <= 4; i++) {
    const to = Math.PI / 2 - (i * Math.PI) / 2, mid = to + Math.PI / 4;
    star.quadraticCurveTo(Math.cos(mid) * 0.05, Math.sin(mid) * 0.05, Math.cos(to) * 0.25, Math.sin(to) * 0.25);
  }
  add(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 10 }), white).position.copy(at(24.2, 22.3, front - 0.02));
  return mark;
}

export type ToolStage = {
  play: (on: boolean) => void;
  /** pointer over the panel, −1 … 1 on both axes; null = gone */
  point: (at: [number, number] | null) => void;
  /** pushes the tools around by so many pixels */
  spin: (px: number) => void;
  dispose: () => void;
};

/** Without a graphics card the processor would draw every frame, and freeze the form beside it. */
function drawnByProcessor(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** Lets the page answer the keyboard between two pieces of preparation. */
const breathe = () => new Promise((done) => setTimeout(done, 30));

/** Builds the scene in `canvas`, below `words`. `label` is moved to the tool under the pointer and gets its name. Null when
    the computer has no graphics card. */
export async function createToolStage(canvas: HTMLCanvasElement, words: HTMLElement, label: HTMLElement, dark: boolean): Promise<ToolStage | null> {
  const look = dark ? DARK : LIGHT;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  if (drawnByProcessor(renderer.getContext())) {
    renderer.dispose();
    renderer.forceContextLoss();
    return null;
  }
  const pictures = await Promise.all([...CONNECTED, ...RESULTS].map((t) => logoPicture(t.logo)));
  await breathe();
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(look.floor);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);

  // what the shiny surfaces mirror: a bright room with a few big lamps
  const room = new THREE.Scene();
  room.background = new THREE.Color(look.sky);
  for (const [power, w, h, x, y, z] of [[4, 8, 3.5, -4, 9, 3], [2.8, 2.2, 9, 9, 2, 3], [1.4, 6, 2, 3, -8, 6], [2.4, 2, 7, -9, 1, 2]] as const) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    lamp.position.set(x, y, z);
    lamp.lookAt(0, 0, 0);
    room.add(lamp);
  }
  const mirror = new THREE.PMREMGenerator(renderer);
  const surroundings = mirror.fromScene(room);
  await breathe();

  const sun = new THREE.DirectionalLight(look.sun, look.sunPower);
  sun.position.set(-5, 9, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 8;
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 3, far: 22 });
  scene.add(sun);

  const stage = new THREE.Group();
  scene.add(stage);
  const ground = (g: THREE.BufferGeometry, color: string, order: number) => {
    // most of the picture is ground, so it gets the cheapest shading: the sun, plus the light of the room as a constant
    const own = new THREE.Color(color);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, vertexColors: true, emissive: own.clone().multiply(new THREE.Color(look.air)) }));
    m.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("vec3 totalEmissiveRadiance = emissive;", "vec3 totalEmissiveRadiance = emissive * vColor.rgb;");
    };
    m.castShadow = m.receiveShadow = true;
    // drawn from the top down, after the tools: what they cover is not painted at all
    m.renderOrder = order;
    stage.add(m);
    return m;
  };
  ground(step(16, STEPS[0][0]), look.floor, 4).position.z = -0.66;
  const steps = STEPS.map(([radius], i) => ground(step(radius, STEPS[i + 1]?.[0] ?? 0), look.steps[i]!, 3 - i));
  const lineColor = new THREE.Color(look.line);
  const lines = STEPS.map(([radius, z]) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.03, 0.022, 6, 160), new THREE.MeshBasicMaterial({ color: lineColor }));
    m.position.z = z - 0.3;
    stage.add(m);
    return m;
  });

  const mark = veriqaMark();
  stage.add(mark);

  const shape = pillow(0.34, 4.6, 7, 13, 64);
  const ring = (tools: Tool[], first: number, radius: number, height: number, size: number, way: number) =>
    tools.map((tool, i) => {
      const mesh = new THREE.Mesh(shape, new THREE.MeshPhysicalMaterial({ map: pictures[first + i]!, roughness: 0.6, clearcoat: 0.45, clearcoatRoughness: 0.12 }));
      mesh.castShadow = mesh.receiveShadow = true;
      stage.add(mesh);
      return { tool, mesh, radius, height, size, way, turn: (i / tools.length) * Math.PI * 2 + (way < 0 ? 0.26 : 0.1), hop: -9, lift: 0 };
    });
  const tiles = [...ring(CONNECTED, 0, 2.48, 0, 0.98, 1), ...ring(RESULTS, CONNECTED.length, ...OUTER, -0.7)];
  const senders = tiles.filter((t) => t.tool.sends);

  const ball = new THREE.SphereGeometry(0.12, 28, 20);
  const beads = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(ball, new THREE.MeshPhysicalMaterial({ map: plain(), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.visible = false;
    stage.add(mesh);
    return { mesh, from: new THREE.Vector3(), start: -9, fail: false, busy: false };
  });

  let time = 0;
  let sent = 0;
  let nextBead = 3;
  let wave = { at: -9, fail: false };
  let playing = true;
  let level = 0;
  let slow = 0;
  let frame = 0;
  let last = 0;
  let gone = false;
  let pointer: [number, number] | null = null;
  let turned = 0;
  let push = 0;
  let speed = 0.1;
  const eye = { x: 0, y: 0 };
  let size = { w: 0, h: 0, top: 0 };
  /** measured by the observer below: asking the page in every frame would make it lay itself out again */
  let panel = size;
  /** how far the stage leans back: more on a wide panel, so that it fills the height as well as the width */
  let tilt = 0.72;

  const corner = new THREE.Vector3();
  /** Where the stage and its outer circle of tools end on the screen when one unit is `unit` pixels. */
  const frameOf = (unit: number) => {
    const { w, h } = size;
    const far = h / (2 * Math.tan((FOV * Math.PI) / 360) * unit);
    camera.userData.far = far;
    camera.clearViewOffset();
    camera.position.set(0, far * 0.03, far);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const seen = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    const include = () => {
      corner.project(camera);
      const x = ((corner.x + 1) * w) / 2, y = ((1 - corner.y) * h) / 2;
      seen.left = Math.min(seen.left, x);
      seen.right = Math.max(seen.right, x);
      seen.top = Math.min(seen.top, y);
      seen.bottom = Math.max(seen.bottom, y);
    };
    const [radius, height, tile] = OUTER;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      stage.localToWorld(corner.set(c * STEPS[0][0], s * STEPS[0][0], -0.7));
      include();
      for (const side of [-1, 1]) {
        stage.localToWorld(corner.set(c * radius, s * radius, height + tile * 0.5 + 0.15));
        corner.x += side * tile * 0.55;
        corner.y += side * tile * 0.6;
        include();
      }
    }
    return seen;
  };

  const resize = () => {
    const { w, h, top } = panel;
    if (!w || !h) return false;
    // at most ~1.5 million pixels, whatever the screen
    const sharp = Math.min(SHARP[level]!, Math.sqrt(1.5e6 / (w * h)), Math.max(1, window.devicePixelRatio * 1.25));
    if (size.w === w && size.h === h && size.top === top && renderer.getPixelRatio() === sharp) return true;
    size = { w, h, top };
    renderer.setPixelRatio(sharp);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const roomX = w - 2 * MARGIN, roomY = h - top - 2 * MARGIN;
    tilt = Math.acos(Math.min(0.88, Math.max(0.66, roomY / roomX - 0.14)));
    stage.rotation.x = -tilt;
    stage.updateMatrixWorld();
    // the largest picture in which the whole stage and every tool on it are visible
    let small = 5, large = 400;
    for (let i = 0; i < 18; i++) {
      const unit = (small + large) / 2;
      const seen = frameOf(unit);
      if (seen.right - seen.left <= roomX && seen.bottom - seen.top <= roomY) small = unit;
      else large = unit;
    }
    const seen = frameOf(small);
    const middleY = top + MARGIN + roomY / 2;
    camera.setViewOffset(w, h, (seen.left + seen.right) / 2 - w / 2, (seen.top + seen.bottom) / 2 - middleY, w, h);
    return true;
  };

  const spot = new THREE.Vector3();
  const hover = () => {
    let best: (typeof tiles)[number] | null = null;
    if (pointer && time > 2.5) {
      let nearest = Infinity;
      for (const t of tiles) {
        t.mesh.getWorldPosition(spot);
        const z = spot.z;
        spot.project(camera);
        const dx = ((spot.x - pointer[0]) * size.w) / 2, dy = ((spot.y - pointer[1]) * size.h) / 2;
        const reach = (size.h / (2 * Math.tan((FOV * Math.PI) / 360) * camera.userData.far)) * t.size * 0.56;
        const away = Math.max(Math.abs(dx), Math.abs(dy));
        // behind the mark = not visible
        const hidden = z < 0 && Math.abs(spot.x * size.w) / 2 < reach * 1.6;
        if (!hidden && away < reach && away < nearest) {
          nearest = away;
          best = t;
          label.style.transform = `translate(-50%, 8px) translate(${((spot.x + 1) * size.w) / 2}px, ${((1 - spot.y) * size.h) / 2 + reach}px)`;
        }
      }
    }
    if (best) label.textContent = best.tool.name;
    label.style.opacity = best ? "1" : "0";
    return best;
  };

  const draw = (dt: number) => {
    if (!resize()) return;
    const over = pointer ? hover() : (label.style.opacity = "0", null);
    speed += ((over ? 0.02 : 0.1) - speed) * Math.min(1, dt * 4);
    turned += dt * (speed + push);
    push *= Math.exp(-dt * 2.2);
    eye.x += ((pointer?.[0] ?? 0) - eye.x) * Math.min(1, dt * 3);
    eye.y += ((pointer?.[1] ?? 0) - eye.y) * Math.min(1, dt * 3);

    // a result arrived: a wave of light runs from the mark to the edge
    const since = time - wave.at;
    const pulse = (delay: number) => {
      const x = Math.max(0, since - delay) * 3.4;
      return x * Math.exp(1 - x);
    };
    steps.forEach((m, i) => {
      const [, z] = STEPS[i]!;
      m.position.z = z - 2.2 * (1 - settle(time - 0.1 - i * 0.14));
      const line = lines[2 - i]!;
      const glow = pulse(i * 0.13);
      line.material.color.copy(lineColor).lerp(wave.fail ? FAIL : PASS, Math.min(1, glow * 1.6));
      line.scale.setScalar(1 + glow * 0.006);
      line.position.z = STEPS[2 - i]![1] - 0.3 - 0.4 * (1 - clamp((time - 0.6) * 2));
    });

    const landed = settle(time - 0.55);
    const bump = 0.035 * Math.sin(Math.PI * easeOut(since / 0.9)) ** 2;
    mark.position.set(0, 0, 1.65 + Math.sin(time * 1.1) * 0.05 + 7 * (1 - landed) * (time < 1.6 ? 1 : 0.4));
    mark.scale.setScalar((0.6 + 0.4 * easeOut((time - 0.4) * 1.6)) * (1 + bump));
    mark.visible = time > 0.4;
    mark.rotation.set(tilt - 0.2 - eye.y * 0.16, 0, 0);
    mark.rotateY(-0.2 + Math.sin(time * 0.5) * 0.2 + eye.x * 0.35 - Math.PI * 2 * (1 - easeOut((time - 0.4) / 1.7)));

    tiles.forEach((t, i) => {
      const a = t.turn + turned * t.way;
      const pop = settle((time - 1 - i * 0.055) * 1.2);
      t.lift += ((t === over ? 1 : 0) - t.lift) * Math.min(1, dt * 10);
      const jump = Math.sin(Math.PI * clamp((time - t.hop) / 0.8)) ** 2 * 0.24;
      t.mesh.position.set(Math.cos(a) * t.radius, Math.sin(a) * t.radius, t.height + t.size * 0.5 + 0.1 + Math.sin(time * 0.9 + t.turn * 3) * 0.05 + jump + t.lift * 0.22 - (1 - pop) * 0.5);
      t.mesh.scale.setScalar(Math.max(0.001, t.size * pop * (1 + t.lift * 0.12)));
      const sway = (1 - t.lift) * (Math.sin(time * 0.7 + t.turn * 2) * 0.12 + 0.1 * Math.cos(a));
      t.mesh.rotation.set(tilt - 0.3 * (1 - t.lift * 0.5) - eye.y * 0.12, 0, 0);
      t.mesh.rotateY(sway + eye.x * 0.2 + (1 - clamp(pop)) * -1.4);
    });

    if (time > nextBead) {
      const bead = beads.find((b) => !b.busy);
      // the third of every seven fails
      const from = senders[(sent * 5 + 3) % senders.length]!;
      if (bead) {
        Object.assign(bead, { start: time + 0.3, fail: sent % 7 === 2, busy: true });
        bead.mesh.material.color.copy(bead.fail ? FAIL : PASS);
        bead.from.copy(from.mesh.position);
        from.hop = time;
        sent++;
      }
      nextBead = time + 1.05;
    }
    for (const b of beads) {
      const u = (time - b.start) / BEAD_LIFE;
      b.mesh.visible = b.busy && u > 0;
      if (!b.mesh.visible) continue;
      const go = u * u * (3 - 2 * u);
      b.mesh.position.copy(b.from).lerp(mark.position, go);
      b.mesh.position.z += Math.sin(Math.PI * go) * 1.5 + (1 - go) * 0.5;
      b.mesh.scale.setScalar(Math.max(0.001, Math.min(easeOut(u * 6), (1 - u) * 6)));
      if (u >= 1) {
        b.busy = b.mesh.visible = false;
        wave = { at: time, fail: b.fail };
      }
    }

    const far = camera.userData.far as number;
    camera.position.set(eye.x * 0.9, far * 0.03 + eye.y * 0.6, far);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    frame = 0;
    if (gone || !playing) return;
    const gap = last ? (now - last) / 1000 : 0;
    last = now;
    // seconds spent on frames slower than 48 a second, minus the quick ones: too many = draw fewer pixels
    if (gap < 0.4) slow = Math.max(0, slow + (gap > 0.021 ? gap : -gap * 1.5));
    if (slow > 0.5 && level < SHARP.length - 1) {
      level++;
      slow = 0;
    }
    const dt = Math.min(gap, 0.05);
    time += dt;
    draw(dt);
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    last = 0;
    if (!frame && playing && !gone) frame = requestAnimationFrame(tick);
  };
  const watch = new ResizeObserver(() => {
    panel = { w: canvas.clientWidth, h: canvas.clientHeight, top: words.offsetHeight };
    if (!playing && !gone) draw(0);
  });
  watch.observe(canvas);
  watch.observe(words);
  // everything is prepared and drawn once, very small, before the first real frame: otherwise the scene stops for a
  // second whenever something appears for the first time
  for (const b of beads) b.mesh.visible = true;
  camera.position.z = 40;
  renderer.setSize(64, 64, false);
  // only the shiny things mirror the room
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshPhysicalMaterial) Object.assign(o.material, { envMap: surroundings.texture, envMapIntensity: look.skyPower });
  });
  await renderer.compileAsync(scene, camera);
  await breathe();
  renderer.render(scene, camera);
  for (const b of beads) b.mesh.visible = false;
  await breathe();
  start();

  return {
    play(on) {
      playing = on;
      start();
    },
    point(at) {
      pointer = at;
      if (!playing) draw(0);
    },
    spin(px) {
      push = Math.max(-2.5, Math.min(2.5, push + px * 0.02));
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      for (const s of [scene, room])
        s.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        });
      surroundings.dispose();
      mirror.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
