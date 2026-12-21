import {instruments,dialogue} from "./src/telemetry"
import {creditsBody} from "./src/credits"
import {ionFront} from "./src/aegis/aero.js"
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  world = new T.Scene(),
  cam = new T.PerspectiveCamera(63, 1, 0.04, 17000),
  r = new T.WebGLRenderer({ antialias: true }),
  ui = document.querySelector("#ui") as HTMLElement;
document.body.append(r.domElement);
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  r.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
let sun = new T.DirectionalLight(0xffc999, 3),
  ambient = new T.HemisphereLight(0xddeaff, 0x936979, 2);
sun.position.set(5, 4, -3);
world.add(sun, ambient);
world.fog = new T.FogExp2(0xfba58c, 0.00061);
let sky = new T.Mesh(
  new T.SphereGeometry(14000, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { day: { value: 1 } },
    vertexShader:
      "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform float day;void main(){vec3 n=normalize(d);float a=distance(n,normalize(vec3(.32,.076,-1.)));vec3 c=mix(vec3(1.,.57,.43),vec3(.12,.28,.52),smoothstep(.0,.52,n.y));c+=vec3(1.,.65,.28)*(.07/(a+.03)+step(a,.047));gl_FragColor=vec4(mix(vec3(.025,.05,.13),c,day),1.);}`,
  }),
);
world.add(sky);
let seed = 45,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 2, 0.14),
  steel = 0x202a3a,
  ice = 0x68ffff;
function part(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  soft = false,
) {
  let m = new T.Mesh(
    soft ? round : cube,
    c === ice
      ? new T.MeshBasicMaterial({ color: c })
      : new T.MeshStandardMaterial({
          color: c,
          roughness: 0.34,
          metalness: 0.32,
        }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  g.add(m);
  return m;
}
let tex = document.createElement("canvas");
tex.width = 128;
tex.height = 256;
let ctx = tex.getContext("2d")!;
ctx.fillStyle = "#616878";
ctx.fillRect(0, 0, 128, 256);
for (let i = 0; i < 128; i += 8)
  for (let j = 0; j < 256; j += 8) {
    ctx.fillStyle =
      rand() < 0.095 ? "#ffd397" : rand() < 0.6 ? "#293652" : "#455473";
    ctx.fillRect(i, j, 6, 6);
  }
let map = new T.CanvasTexture(tex);
map.colorSpace = T.SRGBColorSpace;
let city = new T.InstancedMesh(cube, new T.MeshLambertMaterial({ map }), 16000),
  obj = new T.Object3D(),
  count = 0,
  blocks: number[][] = [];
function tower(x: number, z: number, h: number, w = 61, d = 59, y = 0) {
  obj.position.set(x, y + h / 2, z);
  obj.scale.set(w, h, d);
  obj.updateMatrix();
  city.setMatrixAt(count, obj.matrix);
  city.setColorAt(count++, new T.Color().setScalar(0.55 + rand()));
  blocks.push([x, z, y + h, w / 2, d / 2]);
}
part(world, 0x195779, 0, -3, 0, 24000, 5, 24000);
for (let [x, z, w, d] of [
  [0, 0, 1550, 8900],
  [2600, 0, 2450, 9000],
  [-3200, 0, 2300, 9000],
  [0, 5390, 770, 650],
  [-2450, 6500, 3000, 2100],
  [1080, -1600, 135, 1800],
  [0, -5700, 3000, 2000],
]) {
  part(world, 0x374550, x, -3, z, w, 6, d);
  for (let i = x - w / 2 + 55; i < x + w / 2 - 40; i += 100)
    for (let j = z - d / 2 + 55; j < z + d / 2 - 40; j += 90) {
      if (
        (Math.abs(i) < 250 && j < -520 && j > -2600) ||
        (Math.abs(i) < 90 && Math.abs(j) < 500)
      )
        continue;
      tower(
        i,
        j,
        18 +
          rand() ** 2 *
            (Math.abs(i) < 800 && (Math.abs(j) < 900 || j > 3300) ? 242 : 75),
        66,
        65,
      );
    }
}
for (let [x, z, h] of [
  [0, 0, 320],
  [-180, -395, 405],
  [320, -305, 365],
  [0, 4100, 510],
  [-620, 120, 310],
]) {
  for (let i = 0; i < 5; i++)
    tower(
      x,
      z,
      h * (i ? 0.07 : 0.72),
      88 - i * 15,
      78 - i * 13,
      i ? h * (0.65 + i * 0.07) : 0,
    );
  part(world, ice, x, h + 25, z, 2, 50, 2);
  blocks.push([x, z, h + 50, 2, 2]);
}
city.count = count;
world.add(city);
part(world, 0x258059, 0, 1, -1550, 500, 2, 2050);
part(world, 0x267499, 0, 3, -1900, 350, 2, 450);
for (let z of [3800, 3400, 2100, -3900]) {
  let x = z < 0 ? -1400 : 1080;
  part(world, steel, x, 46, z, 1500, 7, 28);
  for (let a of [-290, 290]) {
    part(world, 0xb89c88, x + a, 69, z, 23, 138, 40);
    blocks.push([x + a, z, 138, 12, 20]);
    for (let b of [-1, 1])
      part(world, steel, x + a + b * 145, 94, z, 306, 4, 4).rotation.z =
        -b * 0.29;
  }
}
part(world, 0x746957, -870, 18, 4930, 95, 40, 95);
part(world, 0x54ab91, -870, 62, 4930, 20, 50, 19, true);
part(world, 0x54ab91, -884, 88, 4930, 6, 38, 6).rotation.z = 0.4;
part(world, ice, -891, 108, 4930, 7, 11, 7);
let hero = new T.Group(),
  p = hero.position,
  v = V(),
  keys: any = {},
  yaw = 0,
  pitch = 0,
  roll = 0,
  t = 0,
  mode = 0,
  speed = 115;
world.add(hero);
const front=ionFront(world)
p.set(0, 300, 310);
onkeydown = (e) => (keys[e.code] = 1);
onkeyup = (e) => (keys[e.code] = 0);
onmousemove = (e) => {
  if (document.pointerLockElement && !paused) {
    yaw -= e.movementX * 0.003 * (save.cfg.sens || 1);
    pitch = T.MathUtils.clamp(
      pitch -
        e.movementY * 0.003 * (save.cfg.inv ? -1 : 1) * (save.cfg.sens || 1),
      -1.45,
      1.45,
    );
  }
};
let dir = V(),
  right = V();
function fly(dt: number) {
  dir.set(0, 0, -1).applyEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
  right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  let input = (a: string, b: string) => (keys[a] || 0) - (keys[b] || 0);
  let goal = dir
    .clone()
    .multiplyScalar(input("KeyW", "KeyS"))
    .addScaledVector(right, input("KeyD", "KeyA"));
  goal.y += input("Space", "KeyC");
  v.lerp(
    goal
      .normalize()
      .multiplyScalar(
        (p.y < 0 ? (s === 4 ? 240 : 45) : speed) * (keys.ShiftLeft ? 3.3 : 1),
      ),
    1 - Math.exp(-dt * (keys.KeyX ? 16 : 4)),
  );
  if(mode===1&&time<2&&!goal.length()&&!keys.KeyX)v.set(0,0,-28);
  if (keys.KeyX) v.multiplyScalar(0.65);
  let old = p.clone();
  p.addScaledVector(v, dt);
  if (Math.abs(p.x) < 775 && Math.abs(p.z) < 4450) p.y = Math.max(1.65, p.y);
  for (let [x, z, h, w, d] of blocks)
    if (
      Math.abs(p.x - x) < w + 1 &&
      Math.abs(p.z - z) < d + 1 &&
      p.y < h + 1.6
    ) {
      if (old.y >= h + 1.59) {
        p.y = h + 1.6;
        v.y = 0;
      } else {
        p.copy(old);
        v.setScalar(0);
        break;
      }
    }
  p.clamp(V(-4900, -85, -6800), V(4900, s === 5 ? 9000 : 2300, 7400));
  roll = Math.max(0, roll - dt * 10);
  hero.rotation.set(
    pitch - v.length() / 600,
    yaw,
    roll - input("KeyD", "KeyA") * 0.4,
    "YXZ",
  );
  cam.position.copy(p).addScaledVector(dir, -6).addScaledVector(right, 1);
  cam.position.y += 1.35;
  cam.lookAt(p.clone().addScaledVector(dir, 20));
  cam.fov = 62 + Math.min(22, v.length() * 0.055);
  cam.updateProjectionMatrix();
}
let last = performance.now();
function loop(now: number) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  life();
  update(dt);
  sky.position.copy(cam.position);
  r.render(world, cam);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
let foes: any[] = [],
  hp = 100,
  heat = 0,
  cool = 0,
  charge = 0,
  kills = 0,
  shield = new T.Mesh(
    new T.SphereGeometry(1.95),
    new T.MeshBasicMaterial({ color: ice, transparent: true, opacity: 0.24 }),
  ),
  lock: any,
  freeze = 0,
  camo = 0,
  damage = 1;
hero.add(shield);
function spawn(n: number, size = 1) {
  for (let i = 0; i < n; i++) {
    let g = new T.Group();
    g.position
      .copy(p)
      .add(V((rand() - 0.5) * 160, rand() * 40, -80 - rand() * 100));
    g.scale.setScalar(size);
    part(g, 0x15121f, 0, 0, 0, 4, 3, 3, true);
    part(g, 0xff1833, 0, 0, 1.55, 3, 0.55, 0.2);
    for (let s of [-1, 1]) {
      part(g, steel, 3 * s, 0, 0, 1.6, size > 1 ? 5 : 1, 3, true);
      if (size > 1) part(g, steel, s, -3, 0, 1.4, 4, 2);
    }
    world.add(g);
    foes.push({ g, life: 60 * size, fire: 2 + i * 0.3 });
  }
}
function ray(a: T.Vector3, b: T.Vector3, c = ice, w = 0.12) {
  let m = part(world, c, 0, 0, 0, w, w, a.distanceTo(b));
  m.position.lerpVectors(a, b, 0.5);
  m.lookAt(b);
  setTimeout(() => {
    world.remove(m);
    m.material.dispose();
  }, 120);
}
function hit(f: any, n: number) {
  if ((f.life -= n * damage) <= 0) {
    world.remove(f.g);
    foes.splice(foes.indexOf(f), 1);
    kills++;
    ray(f.g.position, f.g.position.clone().add(V(0, 6, 0)), 0xff8522, 5);
  }
}
function combat(dt: number) {
  cool -= dt;
  freeze -= dt;
  camo -= dt;
  heat = Math.max(0, heat - dt * 16);
  shield.visible = !!keys.KeyF && heat < 97;
  lock = null;
  let best = 0.79;
  for (let f of [...foes]) {
    let q = f.g.position,
      d = q.distanceTo(p),
      dot = p.clone().sub(q).normalize().dot(dir) * -1;
    if (dot > best && d < 700) {
      lock = f;
      best = dot;
    }
    if (freeze > 0 || camo > 0) continue;
    q.lerp(p, dt * (d > 46 ? 0.43 : 0));
    q.x += Math.sin(t + f.fire) * dt * 6;
    q.y += Math.cos(t) * dt * 3;
    q && f.g.lookAt(p);
    if ((f.fire -= dt) < 0 && d < 300) {
      f.fire = 2.4;
      ray(q, p, 0xff2244);
      if (shield.visible) {
        heat += 9;
        hit(f, 15);
      } else hp -= 6;
    }
  }
  if (keys.KeyE) charge = Math.min(2, charge + dt);
  if (
    cool <= 0 &&
    heat < 92 &&
    (keys.Fire || keys.KeyR || keys.KeyQ || (charge && !keys.KeyE))
  ) {
    let beam = charge && !keys.KeyE,
      rocket = keys.KeyR,
      punch = keys.KeyQ,
      n = beam ? charge * 100 : rocket ? 80 : punch ? 125 : 18;
    cool = beam || rocket ? 0.85 : 0.16;
    heat += beam || rocket ? 30 : 6;
    let end = lock?.g.position || p.clone().addScaledVector(dir, 300);
    if (!punch || end.distanceTo(p) < 24) {
      ray(
        p.clone().addScaledVector(right, beam ? 0 : 0.78),
        end,
        rocket ? 0xff9121 : ice,
        beam ? 1 : rocket ? 0.46 : 0.13,
      );
      if (lock && foes.includes(lock)) hit(lock, n);
    }
    tone(beam ? 90 : rocket ? 150 : 480);
    charge = 0;
  }
}
let save = JSON.parse(
    localStorage.ironclad ||
      '{"xp":0,"cash":0,"up":[0,0,0,0],"s":0,"paint":{},"story":0,"scores":[],"cfg":{}}',
  ),
  persist = () => (localStorage.ironclad = JSON.stringify(save));
let names =
    "Prototype,Interceptor,Juggernaut,Phantom,Leviathan,Horizon,Glacier,Swarm,Overwatch,Helios,Siege Breaker,Ironclad Prime".split(
      ",",
    ),
  marks = "I II III IV V VI VII VIII IX X XI XII".split(" "),
  colors = [
    0xff762c, 0xe6f3ff, 0xaac034, 0x60429d, 0x11bbb0, 0xf3eeee, 0x549aff,
    0x9147cf, 0x238055, 0xffbe28, 0xa63336, 0x1452bd,
  ],
  s = save.s,
  armor = new T.Group(),
  assembly = 0,
  special = 0,
  maxHP = 100;
hero.add(armor);
function equip(i: number) {
  s = save.s = i;
  persist();
  assembly = 1;
  armor.clear();
  let paint = save.paint[s] ?? colors[s],
    heavy = [0, 2, 10].includes(s);
  speed =
    [90, 208, 98, 142, 120, 155, 130, 145, 122, 140, 100, 190][s] +
    save.up[0] * 10;
  maxHP =
    [110, 72, 220, 102, 140, 115, 150, 130, 140, 160, 240, 260][s] +
    save.up[2] * 18;
  hp = maxHP;
  damage = 1 + s * 0.04 + save.up[1] * 0.14;
  function plate(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    let m = part(armor, c, x, y, z, w, h, d, true);
    m.rotation.z = a;
    m.userData.base = m.position.clone();
    return m;
  }
  plate(steel, 0, 0.2, 0, 0.84, 1.28, 0.59);
  plate(paint, 0, 1.13, 0, 0.63, 0.73, 0.64);
  plate(steel, 0, 1.12, -0.24, 0.66, 0.39, 0.3);
  plate(ice, 0, 1.16, -0.399, 0.52, 0.055, 0.04);
  plate(0x495467, 0, 0.93, -0.31, 0.31, 0.23, 0.2);
  for (let j = 0; j < 3; j++)
    plate(0x596377, 0, 0.17 - j * 0.21, -0.27, 0.7 - j * 0.06, 0.16, 0.18);
  for (let a of [-1, 1]) {
    plate(paint, a * 0.31, 0.5, -0.24, 0.61, 0.45, 0.44, a * 0.23);
    plate(ice, a * 0.22, 0.45, -0.472, 0.4, 0.055, 0.04, a * 0.42);
    plate(steel, a * 0.71, 0.08, 0, 0.33, 0.96, 0.4, a * 0.19);
    plate(paint, a * 0.72, 0.54, 0, heavy ? 0.59 : 0.44, 0.46, 0.65, a * 0.2);
    plate(paint, a * 0.87, -0.29, -0.08, 0.39, 0.59, 0.46, a * 0.17);
    plate(steel, a * 0.94, -0.69, -0.14, 0.31, 0.35, 0.36);
    plate(ice, a * 0.93, -0.58, -0.33, 0.19, 0.06, 0.03);
    plate(steel, a * 0.27, -0.84, 0, 0.42, 1.27, 0.45, a * 0.08);
    plate(paint, a * 0.26, -0.61, -0.08, 0.41, 0.54, 0.47, a * 0.09);
    plate(paint, a * 0.33, -1.24, 0.02, 0.39, 0.68, 0.5);
    plate(steel, a * 0.34, -1.59, -0.1, 0.43, 0.26, 0.72);
    plate(ice, a * 0.34, -1.74, 0, 0.28, 0.08, 0.35);
    plate(steel, a * 0.37, 0.46, 0.36, 0.34, 0.95, 0.44, -a * 0.22);
    plate(ice, a * 0.36, 0.39, 0.59, 0.12, 0.57, 0.06, -a * 0.22);
    plate(paint, a * 0.36, 1.1, 0, 0.12, 0.39, 0.33);
  }
}
function animateSuit(dt: number) {
  assembly = Math.max(0, assembly - dt);
  armor.children.forEach((m: any, i) => {
    m.position
      .copy(m.userData.base)
      .multiplyScalar(1 + assembly ** 3 * (3 + (i % 5)));
    m.visible = camo <= 0 || i % 4 === 0;
  });
}
equip(s);
function garage() {
  mode = -1;
  ui.className = "panel garage";
  ui.innerHTML =
    names
      .map(
        (n, i) =>
          "<button " +
          (save.xp < i * 150 ? "disabled" : "") +
          ' onclick="swap(' +
          i +
          ')">' +
          marks[i] +
          " / " +
          n +
          " " +
          (save.xp < i * 150 ? i * 150 + " XP" : "") +
          "</button>",
      )
      .join("") +
    "<p>" +
    speed +
    " M/S • " +
    maxHP +
    " HP • " +
    save.cash +
    " CR</p>" +
    ["Thrusters", "Weapons", "Armor", "Core"]
      .map(
        (n, i) =>
          '<button onclick="upgrade(' +
          i +
          ')">' +
          n +
          " +" +
          save.up[i] +
          " / 100 CR</button>",
      )
      .join("") +
    '<p>Paint <input type=color onchange="paint(this.value)"></p><button onclick="home()">Back</button>';
}
Object.assign(window, {
  swap: (i: number) => {
    equip(i);
    garage();
  },
  upgrade: (i: number) => {
    if (save.cash >= 100) {
      save.cash -= 100;
      save.up[i]++;
      equip(s);
      garage();
    }
  },
  paint: (c: string) => {
    save.paint[s] = parseInt(c.slice(1), 16);
    equip(s);
  },
});
let modes = [
    "",
    "Free roam",
    "Campaign",
    "Time trial",
    "Survival",
    "Rescue ops",
    "Dogfight",
    "Photo mode",
    "Flight school",
  ],
  story = [
    "First contact",
    "East River blockade",
    "Black convoy",
    "Signal lost",
    "Harbor watch",
    "Tower defense",
    "Siege of Midtown",
    "Hale at Liberty",
  ],
  lines = [
    "Rex • ORA, what hit our tower?",
    "ORA • Obsidian. Apparently bridges are optional.",
    "Hale • Your city runs on my machines, Calder.",
    "Rex • Then let’s pull the plug.",
    "ORA • Incoming. They brought friends.",
    "Rex • Keep them off the pad.",
    "ORA • That robot needs its own ZIP code.",
    "Hale • No more proxies, Calder.",
  ],
  ring = new T.Mesh(
    new T.TorusGeometry(24, 1.15, 10, 64),
    new T.MeshBasicMaterial({ color: 0xffbe50 }),
  ),
  step = 0,
  time = 0,
  note = "",
  until = 0,
  wave = 0,
  paused = false,
  finished = false,
  route: T.Vector3[] = [],
  trace: number[][] = [],
  ghost = part(world, ice, 0, 0, 0, 1, 3, 1),
  photo = V(),
  filter = 0;
world.add(ring);
function say(str: string) {
  note = str;
  until = t + 4;
}
function reward(n: number) {
  save.cash += n;
  save.xp += n;
  let day = new Date().toDateString();
  if (save.day !== day) {
    save.day = day;
    save.cash += 100;
    say("Daily sortie complete • +100 CR");
  }
  persist();
}
function start(i: number) {
  mode = i;
  paused = finished = false;
  keys = {};
  step =
    time =
    kills =
    wave =
    heat =
    charge =
    special =
    camo =
    freeze =
    roll =
    cool =
      0;
  trace = [];
  hp = maxHP;
  foes.forEach((f) => world.remove(f.g));
  foes = [];
  ring.visible = ghost.visible = false;
  p.set(0, 300, 310);
  v.set(0,0,i===1?-28:0);
  front.clear();
  yaw = pitch = 0;
  hero.rotation.set(0, 0, 0);
  r.domElement.style.filter = "";
  if (i === 6 || (i === 2 && save.story === 7)) p.set(-870, 190, 5120);
  if (i === 4) p.set(-300, 295, -120);
  if (i === 2) {
    say(lines[save.story]);
    spawn(
      save.story >= 6 ? 1 : 2 + save.story,
      save.story === 6 ? 8 : save.story === 7 ? 6 : 1,
    );
  }
  if (i === 6) spawn(1, 4);
  if ([1, 3, 5, 8].includes(i)) {
    route = [
      V(0, 300, 180),
      V(0, 290, 50),
      V(80, 355, -140),
      V(160, 320, -550),
      V(80, 165, -930),
      V(-90, 110, -1480),
      V(-250, 275, -2100),
      V(-920, 220, -1800),
      V(-1040, 80, -900),
      V(-1090, 65, 120),
    ];
    if (i === 5) route = [V(0, 380, 10), V(320, 430, -305), V(-180, 470, -395)];
    if (i === 1)
      route = [
        V(0, 377, 0),
        V(790, 160, 2100),
        V(1370, 160, 3400),
        V(-870, -25, 4750),
      ];
    ring.visible = true;
    ring.position.copy(route[0]);
    say(
      i === 8
        ? "W to fly • Mouse to steer • X to brake"
        : i === 1
          ? "ORA • Retrieve the rooftop cache. Mind the antenna."
          : "ORA • Follow the gold markers.",
    );
  }
  if (i === 7) {
    p.set(-180, 456.6, -395);
    photo.copy(p).add(V(0, 1, 6));
  }
  ui.className = "hud";
  ui.innerHTML = "";
  if (!touch) r.domElement.requestPointerLock()?.catch(() => {});
}
function end(str: string) {
  finished = true;
  paused = true;
  document.exitPointerLock();
  panel(
    "<h2>" +
      str +
      "</h2><p>" +
      save.xp +
      " XP / " +
      save.cash +
      ' CR</p><button onclick="start(' +
      mode +
      ')">Continue</button>',
  );
}
function mission(dt: number) {
  time += dt;
  special -= dt;
  if (hp <= 0) {
    end("Armor offline");
    return;
  }
  if (mode === 4 && !foes.length) {
    if (wave) reward(80);
    spawn(++wave + 1, wave % 4 === 0 ? 3 : 1);
    save.scores = [...save.scores, wave].sort((a, b) => b - a).slice(0, 5);
    persist();
    say("Wave " + wave + " • Best " + save.scores.join(" / "));
  }
  if ([2, 6].includes(mode) && !foes.length) {
    reward(175);
    if (mode === 2) {
      save.story = (save.story + 1) % 8;
      persist();
    }
    end(mode === 2 && !save.story ? "Hale defeated" : "Airspace clear");
    return;
  }
  if (mode === 5 && time > 65) {
    end("Rescue timed out");
    return;
  }
  if (mode === 3 && trace.length <= time * 10) {
    trace.push(p.toArray());
    if (save.trace?.[trace.length - 1]) {
      ghost.visible = true;
      ghost.position.fromArray(save.trace[trace.length - 1]);
    }
  }
  if (ring.visible) {
    ring.lookAt(p);
    if (p.distanceTo(ring.position) < 26) {
      reward(50);
      step++;
      if (mode === 1) {
        say(
          [
            "",
            "ORA • Bridge distress signal.",
            "ORA • Ferry in trouble.",
            "ORA • Submerged lab detected.",
            "ORA • Another cache, another climb.",
          ][step],
        );
        spawn(2);
        step %= route.length;
      }
      if (step === route.length) {
        reward(125);
        if (mode === 3) {
          if (!save.best || time < save.best) {
            save.best = time;
            save.trace = trace;
            persist();
          }
          end(
            (time < 45 ? "Gold" : time < 75 ? "Silver" : "Bronze") +
              " / " +
              time.toFixed(1) +
              "s",
          );
        } else end("Mission complete");
        return;
      }
      ring.position.copy(route[step]);
      if (mode === 8)
        say(
          step < 3
            ? "Space ascends • C dives • Shift boosts"
            : "Z rolls • F shields • Click fires",
        );
    }
  }
  if (keys.KeyG && special <= 0) {
    special = 10;
    if (s === 3) camo = 7;
    else if (s === 6) freeze = 6;
    else if (s === 7) hp = Math.min(maxHP, hp + 65);
    else if (s === 1 || s === 5) v.addScaledVector(dir, 590);
    else
      for (let f of [...foes])
        if (f.g.position.distanceTo(p) < (s === 0 ? 75 : 450))
          hit(f, s === 10 ? 230 : 85);
    say(names[s] + " • System active");
  }
  heat = Math.max(0, heat - dt * (save.up[3] * 3 + (s === 9 ? 18 : 0)));
}
let touch = navigator.maxTouchPoints > 0;
let audio: AudioContext,
  volume = save.cfg.vol ?? 0.25;
function tone(hz: number) {
  if (!audio) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(hz * 0.21, audio.currentTime + 0.19);
  g.gain.value = volume * 0.28;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.22);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 0.23);
}
function panel(str: string) {
  ui.className = "panel";
  ui.innerHTML = str + '<button onclick="home()">Main menu</button>';
}
function home() {
  (world.fog as T.FogExp2).density = 0.00061;
  world.fog!.color.set(0xfba58c);
  sky.material.uniforms.day.value = 1;
  sun.intensity = 3;
  ambient.intensity = 2;
  mode = 0;
  paused = false;
  document.exitPointerLock();
  hero.visible = true;
  ring.visible = ghost.visible = shield.visible = false;
  foes.forEach((f) => world.remove(f.g));
  foes = [];
  p.set(0, 252, 670);
  r.domElement.style.filter = "";
  ui.className = "panel";
  ui.innerHTML = `<small>◢◢ &nbsp; CALDER AEROSPACE &nbsp; / &nbsp; NYC</small><h1>IRONCLAD</h1><div class="tag">M A N H A T T A N &nbsp; / &nbsp; 2 0 4 9</div><div style="height:7vh"></div><button onclick="start(1)">▶ &nbsp; Launch free roam</button><button onclick="start(2)">Campaign &nbsp; / &nbsp; 0${save.story + 1}</button><button onclick="choose()">Game modes</button><button onclick="garage()">Armor garage</button><button onclick="settings()">Settings & controls</button><button onclick="credits()">Credits</button><p>REX CALDER &nbsp; / &nbsp; MK ${marks[s]} • ${names[s]}<br><b>${save.xp} XP &nbsp; + &nbsp; ${save.cash} CR</b></p>`;
}
function choose() {
  panel(
    "<h2>Select sortie</h2>" +
      modes
        .slice(1)
        .map(
          (n, i) =>
            '<button onclick="start(' + (i + 1) + ')">' + n + "</button>",
        )
        .join(""),
  );
}
function settings() {
  panel(
    `<h2>Flight systems</h2><p>WASD move • Mouse steer • Space / C climb or dive • Shift boost • Z roll • X brake • B reverse • Esc pause<br>Click fire • Hold E then release for beam • R missile • Q punch • F parry • G suit ability<br>Photo • P filter / O pose / K capture</p><label>Volume <input type=range value=${volume * 100} oninput="config('vol',value/100)"></label><label>Sensitivity <input type=range min=10 max=200 value=${(save.cfg.sens || 1) * 100} oninput="config('sens',value/100)"></label><label>Invert Y <input type=checkbox ${save.cfg.inv ? "checked" : ""} onchange="config('inv',checked)"></label><label>Resolution <input type=range min=50 max=150 value=${(save.cfg.res || 1) * 100} onchange="config('res',value/100)"></label><button onclick="bind()">Remap boost</button>`,
  );
}
let binding = false,
  pose = false;
Object.assign(window, {
  start,
  home,
  choose,
  garage,
  settings,
  credits:()=>panel(creditsBody),
  bind: () => {
    binding = true;
    ui.querySelector("button")!.innerText = "Press a key";
  },
  config: (k: string, n: number) => {
    save.cfg[k] = n;
    persist();
    volume = save.cfg.vol ?? 0.25;
    r.setPixelRatio(save.cfg.res || 1);
  },
});
function pause() {
  if (finished || mode <= 0) return;
  paused = !paused;
  if (paused) {
    document.exitPointerLock();
    panel('<h2>Paused</h2><button onclick="resume()">Resume</button>');
  } else {
    ui.className = "hud";
    ui.innerHTML = "";
    if (!touch) r.domElement.requestPointerLock();
  }
}
Object.assign(window, { resume: pause });
onkeydown = (e) => {
  if (binding) {
    save.cfg.boost = e.code;
    binding = false;
    persist();
    settings();
    return;
  }
  keys[e.code === save.cfg.boost ? "ShiftLeft" : e.code] = 1;
  if (e.repeat) return;
  if (!mode && e.code === "Enter") start(1);
  else if (e.code === "Escape") mode > 0 ? pause() : home();
  else if (e.code === "KeyZ") roll = 6.28;
  else if (e.code === "KeyB") {
    yaw += Math.PI;
    v.multiplyScalar(-0.25);
  } else if (mode === 7) {
    if (e.code === "KeyP")
      r.domElement.style.filter = [
        "",
        "sepia(1)",
        "grayscale(1)",
        "saturate(2)",
      ][++filter % 4];
    if (e.code === "KeyO") pose = !pose;
    if (e.code === "KeyK") {
      r.render(world, cam);
      let a = document.createElement("a");
      a.download = "IRONCLAD.png";
      a.href = r.domElement.toDataURL();
      a.click();
      reward(10);
    }
  }
};
onkeyup = (e) => (keys[e.code === save.cfg.boost ? "ShiftLeft" : e.code] = 0);
onpointerdown = (e) => {
  audio ??= new AudioContext();
  if (mode > 0 && !paused && e.target === r.domElement && !touch) {
    keys.Fire = 1;
    if (!document.pointerLockElement) r.domElement.requestPointerLock();
  }
};
onpointerup = () => (keys.Fire = 0);
onblur = () => {
  keys = {};
  if (mode > 0 && !paused) pause();
};
let lastTouch: any;
window.ontouchstart = (e) => {
  let k = (e.target as HTMLElement).dataset.k;
  if (k) {
    keys[k] = 1;
    if (k === "pause") pause();
  } else lastTouch = e.changedTouches[0];
};
window.ontouchmove = (e) => {
  let a = e.changedTouches[0];
  if (lastTouch && a.identifier === lastTouch.identifier) {
    yaw -= (a.clientX - lastTouch.clientX) * 0.007;
    pitch = T.MathUtils.clamp(
      pitch - (a.clientY - lastTouch.clientY) * 0.007,
      -1.4,
      1.4,
    );
    lastTouch = a;
  }
};
window.ontouchend = (e) => {
  let k = (e.target as HTMLElement).dataset.k;
  if (k) keys[k] = 0;
};
function hud() {
  const {speed:kmh,altitude,status}=instruments(v,p.y)
  const {speaker,text}=dialogue(note)
  let target = lock?.g.position || (ring.visible ? ring.position : null),
    q = target?.clone().project(cam) || V(),
    cl = (a: number) => Math.max(6, Math.min(94, a)),
    x = cl(50 + 50 * q.x),
    y = cl(50 - 50 * q.y);
  ui.style.boxShadow = hp < 35 ? "inset 0 0 110px crimson" : "";
  ui.innerHTML = `<section><b>◢ IRONCLAD / MK ${marks[s]}</b><br>${mode === 2 ? story[save.story] : modes[mode]} • ${time.toFixed(1)} s ${mode === 5 ? "/ 65" : ""}</section><aside>ALT ${altitude} M<br><span id="speed">${kmh} KM/H</span> · ${status}<br>HP &nbsp; <meter value="${hp}" max="${maxHP}"></meter><br>HEAT <meter value="${heat}" max="100"></meter><br>${charge ? "BEAM " + Math.round(charge * 50) + "%" : special > 0 ? "G / " + special.toFixed(1) : "G / READY"}</aside><footer><svg width="136" height="111" viewBox="0 0 136 111"><path fill="#437181" d="M50 0H70V94H50ZM85 0H136V105H85ZM0 90H38V111H0Z"/><g fill="white" font-size="9"><text x="29" y="42">Manhattan</text><text x="88" y="28">Queens</text><text x="88" y="80">Brooklyn</text><text x="48" y="10">Bronx</text><text y="102">Staten</text></g><circle cx="${60 + p.x / 57}" cy="${46 + p.z / 104}" r="4" fill="cyan"/></svg></footer><div class=aim style="left:${x}%;top:${y}%;color:${lock ? "#ff5262" : target ? "#ffcf68" : "white"}">+</div>${target ? '<div style="position:absolute;left:' + x + "%;top:" + (y + 4) + '%">' + (q.z > 1 ? "TURN • " : "") + Math.round(target.distanceTo(p)) + " m</div>" : ""}${until > t ? "<div class=talk><b>"+speaker+" / </b>" + text + "</div>" : ""}${touch ? "<div class=touch>" + ["KeyW", "Space", "KeyC", "ShiftLeft", "Fire", "KeyF", "pause"].map((k, i) => '<span data-k="' + k + '">' + ["▲", "↑", "↓", "»", "◎", "◇", "II"][i] + "</span>").join("") + "</div>" : ""}`;
}
let boom = false,
  next = 0;
for (let a of [-1, 1]) {
  let m = part(hero, ice, a * 0.34, -2, 0, 0.095, 0.7, 0.1);
  m.name = "jet";
}
function update(dt: number) {
  if (paused) return;
  animateSuit(dt);
  if (mode <= 0) {
    hero.rotation.set(
      mode ? 0 : -0.28,
      mode ? t * 0.72 : Math.PI - 0.56,
      mode ? 0 : -0.26,
    );
    armor.position.y = Math.sin(t * 2) * 0.07;
    cam.fov = 47;
    cam.updateProjectionMatrix();
    cam.position
      .copy(p)
      .add(V(-Math.min(2, cam.aspect * 1.08), 0.15, mode ? 5.3 : 5.8));
    cam.lookAt(cam.position.clone().add(V(0, -0.12, -5)));
    return;
  }
  let pad = navigator.getGamepads()[0];
  if (pad) {
    let a = pad.axes;
    keys.KeyW = +(a[1] < -0.2);
    keys.KeyS = +(a[1] > 0.2);
    keys.KeyA = +(a[0] < -0.2);
    keys.KeyD = +(a[0] > 0.2);
    if (Math.abs(a[2]) > 0.1) yaw -= a[2] * dt * 2;
    if (Math.abs(a[3]) > 0.1)
      pitch = T.MathUtils.clamp(pitch - a[3] * dt * 2, -1.4, 1.4);
    [
      "Space",
      "KeyC",
      "KeyG",
      "KeyR",
      "KeyF",
      "ShiftLeft",
      "KeyE",
      "Fire",
    ].forEach((k, i) => (keys[k] = +pad.buttons[i]?.pressed));
  }
  if (mode === 7) {
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    cam.position.copy(photo);
    cam.translateZ(((keys.KeyS || 0) - (keys.KeyW || 0)) * dt * 6);
    cam.translateX(((keys.KeyD || 0) - (keys.KeyA || 0)) * dt * 6);
    photo.copy(cam.position);
    hero.rotation.y = pose ? 2 : 3.14;
    return;
  }
  fly(dt);
  combat(dt);
  mission(dt);
  if (paused) return;
  let day = 0.57 + 0.43 * Math.cos(time * 0.025);
  sky.material.uniforms.day.value = day;
  ambient.intensity = 0.5 + day * 1.5;
  sun.intensity = day * 3;
  let fog = world.fog as T.FogExp2;
  fog.color.set(p.y < 0 ? 0x075271 : 0xfba58c).multiplyScalar(day);
  fog.density = p.y < 0 ? 0.028 : 0.0006 + 0.00036 * Math.sin(time * 0.04);
  front.move(dt,p,dir);
  if (v.length() > 340 && !boom) {
    front.start(ice);
    tone(64);
    say("ORA • There goes the sound barrier.");
  }
  boom = v.length() > 340;
  hero.children
    .filter((m) => m.name === "jet")
    .forEach((m) => {
      m.scale.y = 0.45 + v.length() * 0.007;
      m.position.y = -1.74 - m.scale.y / 2;
    });
  if (t > next) {
    hud();
    next = t + 0.08;
  }
}
r.setPixelRatio(save.cfg.res || 1);
home();
const traffic = new T.InstancedMesh(
  cube,
  new T.MeshLambertMaterial({ color: 0xffbd18 }),
  340,
);
world.add(traffic);
let boats = Array.from({ length: 9 }, (_, i) => {
  let g = new T.Group();
  part(g, 0xddeeff, 0, 2, 0, 12, 5, 38);
  part(g, steel, 0, 6, 0, 9, 6, 17);
  g.position.x = i % 2 ? -1240 : 978;
  world.add(g);
  return g;
});
let rain = new T.BufferGeometry(),
  drops = new Float32Array(3600);
for (let i = 0; i < drops.length; i++) drops[i] = rand() * 160 - 80;
rain.setAttribute("position", new T.BufferAttribute(drops, 3));
let storm = new T.Points(
  rain,
  new T.PointsMaterial({ color: 0xdbeaff, size: 0.24 }),
);
world.add(storm);
function life() {
  for (let i = 0; i < 340; i++) {
    obj.position.set(
      -770 + (i % 16) * 100,
      1.5,
      ((i * 137 + t * 18) % 8200) - 4100,
    );
    obj.scale.set(3, 2, 6);
    obj.updateMatrix();
    traffic.setMatrixAt(i, obj.matrix);
  }
  traffic.instanceMatrix.needsUpdate = true;
  boats.forEach((g, i) => (g.position.z = ((i * 977 + t * 13) % 8000) - 4000));
  storm.visible = mode > 0 && time % 130 > 85 && p.y > 0 && p.y < 600;
  if (storm.visible) {
    storm.position.copy(p);
    for (let i = 1; i < drops.length; i += 3)
      drops[i] = drops[i] < -80 ? 80 : drops[i] - (time % 130 > 110 ? 0.13 : 1);
    rain.attributes.position.needsUpdate = true;
  }
}
