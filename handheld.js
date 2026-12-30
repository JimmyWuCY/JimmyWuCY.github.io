/* 作品頁的 3D 掌機：three.js 繪圖，手是有 25 個關節的骨架模型（vendor/hand）。
   座標單位是畫面上的 1px，掌機正面在 z = 0，和 projects 排的 HTML 對齊。 */
function createHandheld(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" }); } catch { return null; }
  const { Vector3: V3, Quaternion, Matrix4, Group, Mesh } = THREE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const EYE = 1500;
  let THICK = 92;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 60, 14000);
  const sky = new THREE.AmbientLight("#cfd6ff", 1.5), lamp = new THREE.PointLight("#ffb060", 0, 0, 1.2), glow = new THREE.PointLight("#5fd0c0", 0, 0, 1.2);
  scene.add(sky, lamp, glow);
  const sun = new THREE.DirectionalLight("#ffe6c0", 3.1);
  sun.castShadow = true; sun.shadow.mapSize.set(...(innerWidth < 700 ? [2048, 2048] : [4096, 4096])); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 2.5;
  const rim = new THREE.DirectionalLight("#7f9dff", 1.1); rim.position.set(700, -100, -500);
  const fill = new THREE.DirectionalLight("#ffd2a0", 0); fill.position.set(-260, 420, 1200);   /* 晚上從正面補光，按鍵的字才看得清楚 */
  scene.add(sun, sun.target, rim, fill);

  /* 像素風的關鍵：每種材質只有四階明暗，不做漸層 */
  const steps = new THREE.DataTexture(new Uint8Array([70, 140, 205, 255]), 4, 1, THREE.RedFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
  const paint = (color, more) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more });
  const MAT = {
    shell: paint("#e6dac0"), back: paint("#cdb98f"), frame: paint("#4a3956"), glass: paint("#1a1320"), well: paint("#c3af87"),
    dark: paint("#2b2032"), red: paint("#cf5426"), grey: paint("#7d6f80"), slot: paint("#8f7d5c"), skin: paint("#eab58e"), nail: paint("#f7d3bd"), cloth: paint("#efe6d2"), cart: paint("#e2733d"), wood: paint("#7a4336"),
  };
  const add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  /* 四個角可以不同半徑的板子：r = [左上, 右上, 右下, 左下] */
  const plate = (w, h, r, depth, bevel = 0) => {
    const s = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel, [a, b, c, d] = r;
    s.moveTo(-x + a, y); s.lineTo(x - b, y); s.quadraticCurveTo(x, y, x, y - b); s.lineTo(x, -y + c); s.quadraticCurveTo(x, -y, x - c, -y);
    s.lineTo(-x + d, -y); s.quadraticCurveTo(-x, -y, -x, -y + d); s.lineTo(-x, y - a); s.quadraticCurveTo(-x, y, -x + a, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 });
    g.translate(0, 0, bevel); return g;
  };

  /* ===== 掌機 ===== */
  const rig = new Group(), device = new Group(), room = new Group(), hands = {}, B = {};   /* rig＝掌機加雙手，原點在掌機中心 */
  rig.add(device); scene.add(rig, room);
  let L = null;
  function build() {
    device.clear();
    const { body, screen, pad, a, b, start } = L, cx = body.x + body.w / 2, cy = body.y + body.h / 2, at = (r) => [r.x + r.w / 2 - cx, cy - r.y - r.h / 2];
    const W = body.w, H = body.h, k = W / 460;
    add(device, plate(W - 8, H - 8, Array(4).fill(22 * k), THICK * 0.62, 10), MAT.back, 0, 0, -THICK);
    add(device, plate(W, H, Array(4).fill(26 * k), THICK * 0.5, 9), MAT.shell, 0, 0, -THICK * 0.5);
    add(device, new THREE.BoxGeometry(W * 0.62, 60, 26), MAT.cart, 0, H / 2 - 18, -THICK * 0.72);
    const [sx, sy] = at(screen);
    add(device, plate(screen.w + L.rim * 2, screen.h + L.rim * 2, [10, 10, 10, 10], 5, 2), MAT.frame, sx, sy, -2);
    B.glass = add(device, plate(screen.w + 6, screen.h + 6, [3, 3, 3, 3], 1), MAT.glass, sx, sy, 2.6);
    add(device, new THREE.CylinderGeometry(4 * k, 4 * k, 3, 10).rotateX(Math.PI / 2), paint("#ff6a3a", { emissive: "#ff4a1a", emissiveIntensity: 1.4 }), sx - screen.w / 2 - L.rim / 2, sy + screen.h * 0.12, 4);
    /* 方向鍵 */
    const [px, py] = at(pad), p = pad.w, t = p / 3.1, round = (v) => { const s = new THREE.Shape(), q = p / 2 - 3, u = t / 2, c = 5;
      s.moveTo(-u, q - c); s.quadraticCurveTo(-u, q, -u + c, q); s.lineTo(u - c, q); s.quadraticCurveTo(u, q, u, q - c); s.lineTo(u, u); s.lineTo(q - c, u); s.quadraticCurveTo(q, u, q, u - c); s.lineTo(q, -u + c); s.quadraticCurveTo(q, -u, q - c, -u); s.lineTo(u, -u);
      s.lineTo(u, -q + c); s.quadraticCurveTo(u, -q, u - c, -q); s.lineTo(-u + c, -q); s.quadraticCurveTo(-u, -q, -u, -q + c); s.lineTo(-u, -u); s.lineTo(-q + c, -u); s.quadraticCurveTo(-q, -u, -q, -u + c); s.lineTo(-q, u - c); s.quadraticCurveTo(-q, u, -q + c, u); s.lineTo(-u, u);
      return new THREE.ExtrudeGeometry(s, { depth: v, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 3 }); };
    add(device, new THREE.CylinderGeometry(p * 0.6, p * 0.6, 2, 40).rotateX(Math.PI / 2), MAT.well, px, py, 0);
    B.pad = new Group(); B.pad.position.set(px, py, 0); device.add(B.pad);
    add(B.pad, round(9), MAT.dark, 0, 0, 1); add(B.pad, new THREE.CylinderGeometry(t * 0.3, t * 0.3, 1.5, 20).rotateX(Math.PI / 2), MAT.frame, 0, 0, 13);
    for (const [x, y, r] of [[0, 1, 0], [1, 0, -1], [0, -1, 2], [-1, 0, 1]]) { const s = new THREE.Shape(); s.moveTo(-5, -4); s.lineTo(5, -4); s.lineTo(0, 5); const m = add(B.pad, new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), MAT.grey, x * t, y * t, 12.6); m.rotation.z = r * Math.PI / 2; }
    /* A、B */
    const [ax, ay] = at(a), [bx, by] = at(b), r = a.w / 2, tilt = Math.atan2(ay - by, ax - bx);
    const tray = add(device, plate(Math.hypot(ax - bx, ay - by) + a.w * 1.34, a.w * 1.34, Array(4).fill(a.w * 0.67), 3, 1), MAT.well, (ax + bx) / 2, (ay + by) / 2, -1.4); tray.rotation.z = tilt;
    const cap = new THREE.LatheGeometry([[0, 12.5], [r * 0.5, 13], [r * 0.8, 14.5], [r * 0.93, 13.5], [r, 10], [r, 0]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 32).rotateX(Math.PI / 2);
    B.a = add(device, cap, MAT.red, ax, ay, 1); B.b = add(device, cap, MAT.red, bx, by, 1);
    const [tx, ty] = at({ ...start, h: 14 });
    B.start = add(device, new THREE.CapsuleGeometry(7, start.w - 14, 4, 12).rotateZ(Math.PI / 2), MAT.grey, tx, ty, 1);
    /* 喇叭孔：中間的小圓點，也是音效開關 */
    for (let i = 0; i < 12; i++) { const [gx, gy] = at(L.sound); add(device, new THREE.CylinderGeometry(5, 5, 2, 8).rotateX(Math.PI / 2), MAT.slot, gx + ((i % 4) - 1.5) * 17, gy + 11 - Math.floor(i / 4) * 17, 0); }
    B.at = { pad: [px, py], a: [ax, ay], b: [bx, by], start: [tx, ty] };
    L.c = new V3(cx - L.w / 2, L.h / 2 - cy, 0);
  }

  /* ===== 手 ===== */
  const FINGERS = ["index-finger", "middle-finger", "ring-finger", "pinky-finger"], BONES = ["phalanx-proximal", "phalanx-intermediate", "phalanx-distal"];
  const X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
  /* 平常握著時四指彎多少（掌指、近端、遠端），單位是弧度 */
  const GRIP = {
    dir: [-0.453, 0.689, -0.405], palm: [-0.248, -0.535, 0.567], wrist: [217, -179, -22], size: 3050,
    curl: [[0.4, 0.2, 0.72], [0.42, 0.52, 0.4], [0.45, 0.78, 0.6], [0.51, 0.6, 0.41]],
  };
  function setupHand(gltf, side) {
    const root = new Group(), skin = gltf.scene, bone = {};
    let mesh; skin.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
    mesh.material = MAT.skin; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    skin.updateMatrixWorld(true);
    mesh.skeleton.bones.forEach((b) => { bone[b.name] = b; });
    /* 原本每個關節各自獨立，改成一節接一節，轉前面的關節後面才會跟著走 */
    const link = (names) => names.reduce((p, n) => { bone[p].attach(bone[n]); return n; });
    link(["wrist", "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"]);
    for (const f of FINGERS) link(["wrist", `${f}-metacarpal`, ...BONES.map((b) => `${f}-${b}`), `${f}-tip`]);
    const wrist = bone.wrist, home = new Matrix4().copy(wrist.matrixWorld).invert();
    /* 以手腕為原點，讓「手指方向、手背、拇指側」有固定的軸 */
    skin.applyMatrix4(home); root.add(skin); skin.updateMatrixWorld(true);
    for (const n in bone) bone[n].userData.rest = bone[n].quaternion.clone();
    /* 指甲和袖子 */
    const nail = add(bone["thumb-phalanx-distal"], new THREE.CapsuleGeometry(0.0062, 0.006, 4, 12), MAT.nail);
    const tip = bone["thumb-tip"].position; nail.position.copy(tip).multiplyScalar(0.82).add(new V3(0, 0.0062, 0)); nail.scale.set(1, 1, 0.45); nail.rotation.x = Math.PI / 2 ;
    const sleeve = new Group(); root.add(sleeve);
    add(sleeve, new THREE.CylinderGeometry(0.036, 0.06, 1.1, 20).rotateX(Math.PI / 2), MAT.cloth, 0, 0, 0.59);
    const cuff = add(sleeve, new THREE.CylinderGeometry(0.038, 0.037, 0.03, 20).rotateX(Math.PI / 2), MAT.cloth, 0, 0, 0.045); cuff.scale.y = 0.92;
    const wristSkin = add(root, new THREE.CylinderGeometry(0.026, 0.03, 0.07, 16).rotateX(Math.PI / 2), MAT.skin, 0, 0, 0.03); wristSkin.scale.y = 0.8;
    rig.add(root);
    const pts = sample(mesh);
    return { root, bone, side, pose: null, home: new V3(), thumb: pts.filter((p) => p.thumb), rest: pts.filter((p) => !p.thumb), pts };
  }
  /* ===== 碰撞：掌機當成有厚度的板子，按鍵的位置比較高。回傳某一點陷進去多深 ===== */
  function sink(x, y, z) {
    const w = L.body.w / 2 - Math.abs(x), h = L.body.h / 2 - Math.abs(y);
    if (w <= 0 || h <= 0 || z <= -THICK) return 0;
    let top = 0;
    const [px, py] = B.at.pad, R = L.pad.w / 2, t = R / 3.1;
    if ((Math.abs(x - px) < t && Math.abs(y - py) < R) || (Math.abs(y - py) < t && Math.abs(x - px) < R)) top = 11;
    for (const n of ["a", "b"]) if (Math.hypot(x - B.at[n][0], y - B.at[n][1]) < L.a.w / 2) top = 12;
    return z >= top ? 0 : Math.min(top - z, z + THICK, w, h);
  }
  /* 皮膚上的取樣點，先換算成各關節的座標，移動關節後就能直接算出位置 */
  function sample(mesh) {
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes, out = [];
    for (let i = 0; i < position.count; i++) {
      const p = new V3().fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix), parts = [];
      for (let k = 0; k < 4; k++) { const w = skinWeight.getComponent(i, k), b = skinIndex.getComponent(i, k); if (w > 0.02) parts.push([w, mesh.skeleton.bones[b], p.clone().applyMatrix4(mesh.skeleton.boneInverses[b])]); }
      parts.sort((a, b) => b[0] - a[0]);
      out.push({ parts, thumb: parts[0][1].name.startsWith("thumb") });
    }
    return out;
  }
  const spot = new V3(), bit = new V3();
  const where = (pt) => { spot.set(0, 0, 0); for (const [w, b, p] of pt.parts) spot.addScaledVector(bit.copy(p).applyMatrix4(b.matrixWorld), w); return spot; };
  /* 回傳 [最深, 總和] */
  function clash(pts, skip = 1) {
    let deep = 0, sum = 0;
    for (let i = 0; i < pts.length; i += skip) { const p = where(pts[i]), d = sink(p.x, p.y, p.z); if (d > 0) { deep = Math.max(deep, d); sum += d; } }
    return [deep, sum];
  }
  const q1 = new Quaternion(), q2 = new Quaternion();
  const bend = (b, flex, spread = 0) => b.quaternion.copy(b.userData.rest).multiply(q1.setFromAxisAngle(Y, spread)).multiply(q2.setFromAxisAngle(X, -flex));
  /* 拇指四個角度：掌骨彎、掌骨張、近端彎、遠端彎 */
  const RANGE = [[-0.9, 0.9], [-0.9, 0.9], [-0.35, 1.0], [-0.3, 1.1]];
  function setThumb(h, p) {
    bend(h.bone["thumb-metacarpal"], p[0], p[1] * h.side); bend(h.bone["thumb-phalanx-proximal"], p[2]); bend(h.bone["thumb-phalanx-distal"], p[3]);
  }
  /* 一起找拇指的四個角度和整隻手的小位移：指腹要碰到目標，皮膚不能陷進機身，手盡量少動 */
  const pad = new V3();
  function reach(h, target, from) {
    const tip = h.bone["thumb-tip"], root = h.bone["thumb-metacarpal"];
    let touch = 1.6;
    const cost = (p) => {
      setThumb(h, p); root.updateWorldMatrix(false, true);
      pad.set(0, -0.007, 0.004).applyMatrix4(tip.matrixWorld);
      let sum = 0;
      for (let i = 0; i < h.thumb.length; i += 3) { const q = where(h.thumb[i]); sum += sink(q.x + p[4], q.y + p[5], q.z + p[6]); }
      for (const q of h.solid) sum += sink(q.x + p[4], q.y + p[5], q.z + p[6]);
      return Math.hypot(pad.x + p[4] - target.x, pad.y + p[5] - target.y, pad.z + p[6] - target.z) * touch + sum * 0.5 + Math.hypot(p[4], p[5], p[6] * 2) * 0.22 + (Math.abs(p[2] - 0.25) + Math.abs(p[3] - 0.35)) * 6 + Math.abs(p[0]) * 3;
    };
    let p = [...from, 0, 0, 0], best;
    const settle = (first) => {
      best = cost(p);
      for (let step = first; step > 0.006; step *= 0.6) for (let n = 0; n < 8; n++) {
        const was = best;
        for (let i = 0; i < 7; i++) for (const s of [step, -step]) {
          const q = [...p]; q[i] = i < 4 ? Math.min(RANGE[i][1], Math.max(RANGE[i][0], q[i] + s)) : q[i] + s * 120 * L.hand;
          const c = cost(q); if (c < best) { best = c; p = q; }
        }
        if (best === was) break;
      }
    };
    settle(0.4);
    /* 還差一段就把整隻手移過去，再重新避開機身 */
    const left = Math.hypot(target.x - pad.x - p[4], target.y - pad.y - p[5]);
    if (left < 60 * L.hand) { touch = 5; cost(p); p[4] += target.x - pad.x - p[4]; p[5] += target.y - pad.y - p[5]; settle(0.2); }   /* 差太遠就不硬按，免得手穿過機身 */
    cost(p);
    const shift = new V3(p[4], p[5], p[6]);
    return { p: p.slice(0, 4), miss: pad.add(shift).distanceTo(target), shift, cost: best };
  }
  function placeHands() {
    if (!hands.R) return;
    const { body } = L, k = L.hand, D = new V3();
    rig.position.set(0, 0, 0); rig.quaternion.identity(); rig.updateMatrixWorld(true);
    for (const h of [hands.L, hands.R]) {
      const s = h.side, f = new V3(GRIP.dir[0] * s, GRIP.dir[1], GRIP.dir[2]).normalize(), up = new V3(-GRIP.palm[0] * s, -GRIP.palm[1], -GRIP.palm[2]);
      up.addScaledVector(f, -up.dot(f)).normalize();
      const z = f.clone().negate(), x = new V3().crossVectors(up, z);
      h.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, up, z));
      h.root.scale.setScalar(GRIP.size * k);
      h.root.position.set(D.x + s * (body.w / 2 + GRIP.wrist[0] * k), D.y + B.at.pad[1] + GRIP.wrist[1] * k, GRIP.wrist[2] * k);
      FINGERS.forEach((name, i) => BONES.forEach((b, j) => bend(h.bone[`${name}-${b}`], GRIP.curl[i][j])));
      h.home.copy(h.root.position);
      h.root.updateMatrixWorld(true);
      h.solid = h.rest.filter((_, i) => i % 4 === 0).map((q) => where(q).clone());
      const point = ([px, py], z0) => new V3(D.x + px, D.y + py, z0), t = L.pad.w / 3.1, mid = [0, 0, 0.25, 0.35];
      const go = (p, z0) => reach(h, point(p, z0), mid);
      h.pose = s < 0
        ? { rest: go([B.at.pad[0] - t * 0.55, B.at.pad[1] - t * 0.2], 30), left: go([B.at.pad[0] - t, B.at.pad[1]], 12), right: go([B.at.pad[0] + t, B.at.pad[1]], 12), up: go([B.at.pad[0], B.at.pad[1] + t], 12), down: go([B.at.pad[0], B.at.pad[1] - t], 12) }
        : { rest: go([B.at.a[0] + L.a.w * 0.12, B.at.a[1] - L.a.w * 0.62], 34), a: go(B.at.a, 13), b: go(B.at.b, 13), start: go(B.at.start, 9) };
    }
    api.miss = Object.fromEntries(["L", "R"].flatMap((n) => Object.entries(hands[n].pose).map(([k2, v]) => [n + "." + k2, +v.miss.toFixed(1)])));
  }

  /* ===== 按鍵：手指先到，再一起壓下去，然後放開 ===== */
  const act = { L: null, R: null }, NAMES = { "-1,0": "left", "1,0": "right", "0,1": "up", "0,-1": "down" };
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const amount = (t) => t < 0.11 ? ease(t / 0.11) : t < 0.2 ? 1 : 1 - ease((t - 0.2) / 0.24);   /* 手指靠近的程度 */
  const push = (t) => t < 0.09 ? 0 : t < 0.14 ? (t - 0.09) / 0.05 : t < 0.2 ? 1 : Math.max(0, 1 - (t - 0.2) / 0.07);
  /* ===== 場景：就是工作室那個房間。1 格＝掌機寬度的四分之一，和工作室桌上那台一樣大 ===== */
  const END = 3.2, S = { t: END }, SEAT = [121, 28.5, 37], REST = [110.7, 20.42, 17.1], TILT = 0.2;
  let playing = null, part = "", U = 120;
  const span = (a, b) => ease((S.t - a) / (b - a));
  function buildScene() {
    const now = dayPart(taipei());
    if (now !== part) {
      part = now;
      room.clear();
      const model = buildRoom(part, false), lit = [], shine = [];
      for (const v of [model.main.v, model.back.v]) for (let i = 0; i < v.length; i += 30) (v[i + 9] >= 0.5 ? shine : lit).push(...v.slice(i, i + 30));
      const mesh = (v, mat) => {
        const g = new THREE.BufferGeometry(), n = v.length / 10, p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), col = new THREE.Color();
        for (let i = 0; i < n; i++) { p.set(v.slice(i * 10, i * 10 + 3), i * 3); nn.set(v.slice(i * 10 + 3, i * 10 + 6), i * 3); col.setRGB(v[i * 10 + 6], v[i * 10 + 7], v[i * 10 + 8], THREE.SRGBColorSpace); c.set([col.r, col.g, col.b], i * 3); }
        g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nn, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
        const m = new Mesh(g, mat); room.add(m); return m;
      };
      const solid = mesh(lit, grain(paint("#ffffff", { vertexColors: true }))); solid.castShadow = solid.receiveShadow = true;
      mesh(shine, new THREE.MeshBasicMaterial({ vertexColors: true }));
      const night = part === "night", low = part === "dusk" || part === "dawn";
      sky.color.set(night ? "#6a70b8" : low ? "#ffd0b8" : "#dfe6ff"); sky.intensity = night ? 0.95 : 1.25;
      sun.color.set(night ? "#8a94e0" : low ? "#ff9a5c" : "#fff0d8"); sun.intensity = night ? 0.7 : low ? 1.7 : 1.9;
      fill.intensity = night ? 0.75 : low ? 0.4 : 0;
      lamp.userData.on = night ? 1 : part === "dusk" ? 0.6 : 0; glow.userData.on = night ? 1 : 0.25;
    }
    U = L.body.w / 4.2;
    room.scale.setScalar(U); room.rotation.x = TILT;
    room.position.copy(new V3(...SEAT).multiplyScalar(-U).applyEuler(room.rotation)).add(L.c);
    room.updateMatrixWorld(true);
    const at = (p) => room.localToWorld(new V3(...p));
    /* 桌燈在左上方；螢幕的青光從後面照過來 */
    lamp.position.copy(at([98, 40, 34])); lamp.intensity = lamp.userData.on * 1.3 * Math.pow(U * 18, 1.2);
    glow.position.copy(at([124, 32, 14])); glow.intensity = glow.userData.on * 3 * Math.pow(U * 12, 1.2);
    const slim = L.w < 700;   /* 手機畫面窄，鏡頭直接對著掌機 */
    L.from = { eye: at(slim ? [111.5, 44, 41] : [117, 41, 45]), look: at(slim ? [111, 21.5, 15] : [113.5, 22, 13]) };
    L.lie = at(REST);
  }
  /* 近看時一個方塊會佔很大一片，補上像素大小的紋理：木頭有橫紋，其他只有淡淡的色塊差 */
  function grain(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying vec3 vUp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vUp = normal;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vAt; varying vec3 vUp;
float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`).replace("#include <color_fragment>", `#include <color_fragment>
{
  vec3 a = abs(vUp); vec2 p = a.y > 0.5 ? vAt.xz : a.z > 0.5 ? vAt.xy : vAt.zy;
  vec2 t = floor(p * 7.0 + 0.01);
  bool wood = vColor.r > vColor.b * 2.2 && vColor.r > vColor.g * 1.15;
  float n = dice(t), row = dice(vec2(t.y, 3.0)), run = dice(vec2(floor(t.x / 9.0 + row * 9.0), t.y));
  float k = wood ? (run > 0.72 ? 0.84 : run < 0.16 ? 1.1 : 1.0) : (n > 0.93 ? 0.9 : n < 0.05 ? 1.1 : 1.0);
  diffuseColor.rgb *= k;
}`);
    };
    return mat;
  }
  /* ===== 後製：先畫在小畫布上，再描邊。輪廓用深色一格，轉角用亮色一格，最後把亮度收成固定幾階 ===== */
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  target.depthTexture = new THREE.DepthTexture(1, 1);
  const facing = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), normals = new THREE.MeshNormalMaterial();
  const ink = new THREE.ShaderMaterial({
    uniforms: { shot: { value: target.texture }, deep: { value: target.depthTexture }, face: { value: facing.texture }, cell: { value: new THREE.Vector2() }, clip: { value: new THREE.Vector2(60, 14000) } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D shot, deep, face; uniform vec2 cell, clip; varying vec2 at;
float far(vec2 o) { float d = texture2D(deep, at + o * cell).r; return clip.x * clip.y / (clip.y - d * (clip.y - clip.x)); }
vec3 dir(vec2 o) { return texture2D(face, at + o * cell).rgb * 2.0 - 1.0; }
void main() {
  vec4 c = texture2D(shot, at);
  float d = far(vec2(0.0)), rim = 0.0, crease = 0.0; vec3 n = dir(vec2(0.0));
  for (int i = 0; i < 4; i++) {
    vec2 o = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
    float gap = far(o) - d; vec3 m = dir(o);
    rim = max(rim, step(d * 0.022, gap));
    crease += (1.0 - dot(n, m)) * step(-d * 0.004, gap) * step(0.0, dot(n - m, vec3(-0.4, 1.0, 0.5)));
  }
  vec3 rgb = c.rgb;
  float v = max(rgb.r, max(rgb.g, rgb.b));
  if (v > 0.0) { float g = pow(v, 1.0 / 2.2); rgb *= pow((floor(g * 13.0 + 0.5)) / 13.0, 2.2) / v; }
  if (rim > 0.0) rgb *= vec3(0.2, 0.16, 0.24); else if (crease > 0.28) rgb = min(rgb * 1.45 + 0.012, 1.0);
  gl_FragColor = vec4(rgb, c.a);
  #include <colorspace_fragment>
}`, depthTest: false, depthWrite: false, transparent: true,
  });
  const sheet = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  sheet.add(new Mesh(new THREE.PlaneGeometry(2, 2), ink));
  function show() {
    renderer.setRenderTarget(target); renderer.render(scene, camera);
    scene.overrideMaterial = normals; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(facing); renderer.render(scene, camera);
    scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = true;
    renderer.setRenderTarget(null); renderer.render(sheet, flat);
  }

  const pose0 = new Quaternion(), pose1 = new Quaternion(), look = new Matrix4();
  /* 依時間擺好鏡頭和掌機：桌上 → 拿起來 → 眼前 */
  function stage() {
    const cam = span(0.9, 2.7), lift = span(1.2, 2.6), turn = span(1.25, 2.35), arch = Math.sin(Math.PI * lift);
    camera.position.set(0, 0, EYE).lerp(L.from.eye, 1 - cam);
    pose0.setFromRotationMatrix(look.lookAt(L.from.eye, L.from.look, Y));
    camera.quaternion.copy(pose0).slerp(pose1.identity(), cam);
    rig.position.copy(L.lie).lerp(L.c, lift); rig.position.y += arch * U * 2.6;
    pose0.setFromEuler(new THREE.Euler(TILT - Math.PI / 2, 0, 0.12, "XYZ"));
    rig.quaternion.copy(pose0).slerp(pose1.identity(), turn);
    MAT.glass.emissive.set("#35273b"); MAT.glass.emissiveIntensity = span(2.7, 3.1);
  }

  function draw(now = performance.now()) {
    if (!L) return false;
    let busy = false;
    if (playing) { S.t = Math.min(END, (now - playing.from) / 1000); if (S.t >= END) { const { done } = playing; playing = null; done(); } else busy = true; }
    stage();
    B.pad.rotation.set(0, 0, 0); for (const n of ["pad", "a", "b", "start"]) B[n].position.z = n === "pad" ? 0 : 1;
    for (const n of ["L", "R"]) {
      const h = hands[n], a = act[n], t = a ? (now - a.t) / 1000 : 9;
      if (a && t > 0.46) act[n] = null; else if (a) busy = true;
      if (!h?.pose) continue;
      const m = a ? amount(t) : 0, down = a ? push(t) : 0, goal = h.pose[a?.key] ?? h.pose.rest;
      const hold = S.t >= END ? 1 : span(0.95, 1.3), away = S.t >= END ? 0 : 1 - span(0.2, 1.05);
      setThumb(h, h.pose.rest.p.map((v, i) => v + (goal.p[i] - v) * m + (i === 0 ? -0.55 : i === 1 ? 0.25 : 0) * (1 - hold)));
      FINGERS.forEach((name, i) => BONES.forEach((b, j) => bend(h.bone[`${name}-${b}`], GRIP.curl[i][j] * (0.35 + 0.65 * hold))));
      h.root.position.copy(h.home).addScaledVector(h.pose.rest.shift, 1 - m).addScaledVector(goal.shift, m).add(new V3(h.side * 760 * away, -900 * away, 0));
      if (!a) continue;
      if (n === "L") { const [dx, dy] = a.dir; B.pad.rotation.set(-dy * 0.11 * down, dx * 0.11 * down, 0); B.pad.position.z = -2 * down; }
      else B[a.key].position.z = 1 - 6 * down;
      h.bone["thumb-phalanx-distal"].rotateX(-0.04 * down);   /* 用力時最後一節再彎一點 */
    }
    show();
    return busy;
  }
  let raf = 0;
  const tick = (now) => { raf = draw(now) ? requestAnimationFrame(tick) : 0; };
  const api = {
    miss: null, hands, GRIP, clash, sink, setThumb, bend, FINGERS, BONES, get B() { return B; }, get L() { return L; }, get T() { return THICK; }, rig,
    layout(next) {
      L = next; L.hand ??= Math.min(1, L.body.w / 480); THICK = 74 * L.hand;
      renderer.setPixelRatio(1); renderer.setSize(Math.round(L.w / L.px), Math.round(L.h / L.px), false);
      const cw = canvas.width, ch = canvas.height; target.setSize(cw, ch); facing.setSize(cw, ch); ink.uniforms.cell.value.set(1 / cw, 1 / ch);
      camera.fov = 2 * Math.atan(L.h / 2 / EYE) * 180 / Math.PI; camera.aspect = L.w / L.h; camera.position.set(0, 0, EYE); camera.updateProjectionMatrix();
      sun.position.set(-620, 1150, 1000); const c = sun.shadow.camera, R = 1900; Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 100, far: 7600 }); c.updateProjectionMatrix();
      build(); buildScene(); placeHands(); draw();
    },
    play(done) { S.t = 0; api.ready.then(() => { playing = { from: performance.now(), done }; if (!raf) raf = requestAnimationFrame(tick); }); draw(); },
    finish() { const p = playing; playing = null; S.t = END; draw(); p?.done(); },
    at(t) { playing = null; S.t = t; draw(); },
    press(key, dir) { const n = key === "pad" ? "L" : "R"; act[n] = { key: dir ? NAMES[dir.join()] : key, dir, t: performance.now() }; if (!raf) raf = requestAnimationFrame(tick); },
    pose(key, t) { const n = "ab".includes(key) || key === "start" ? "R" : "L"; S.t = END; act.L = act.R = null; act[n] = key ? { key, dir: { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[key], t: 0 } : null; draw(t * 1000); act[n] = null; },
    redo() { placeHands(); draw(); }, onLost: null, camera, scene, renderer,
  };
  canvas.addEventListener("webglcontextlost", () => { cancelAnimationFrame(raf); api.onLost?.(); });
  const loader = new THREE.GLTFLoader();
  api.ready = Promise.all(["left", "right"].map((n) => loader.loadAsync(`vendor/hand/${n}.glb`))).then(([l, r]) => { hands.L = setupHand(l, -1); hands.R = setupHand(r, 1); placeHands(); draw(); }).catch(() => {});   /* 手載不到時，掌機照樣能用 */
  return api;
}
