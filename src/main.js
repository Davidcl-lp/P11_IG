import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import Ammo from "../libs/ammo";

let previousPinSpeed = new Map();
let scene, camera, renderer, controls;
let physicsWorld, tmpTrans, clock;
let rigidBodies = [];
let pins = [];
let initialPinStates = [];
let ballMesh = null;
let ballBody = null;
let aimX = 0;
let power = 35;
let ballLaunched = false;
let score = 0;
let pinHitSound;


const minPower = 10;
const maxPower = 80;

let AmmoLib;

export async function startBowlingGame(container) {
  pinHitSound = new Audio("../public/sounds/bowling_sound.mp3");
  pinHitSound.volume = 0.4;

  AmmoLib = await Ammo();
  clock = new THREE.Clock();

  initScene(container);
  initPhysics();
  createLane();
  createRoom();
  await createPins();
  createBall();

  window.addEventListener("keydown", onKeyDown);
  document.getElementById("resetBtn").onclick = resetGame;

  updatePowerUI();
  animate();
}

function initScene(container) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);

  camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 200);
  camera.position.set(0, 8, 25);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 1));
  const dir = new THREE.DirectionalLight(0xffffff, 1.2);
  dir.position.set(10, 20, 10);
  dir.castShadow = true;
  scene.add(dir);

  window.addEventListener("resize", () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
}
function checkPinCollisions() {
  if (!ballLaunched) return; 

  for (let pin of pins) {
    const body = pin.userData.physicsBody;
    const v = body.getLinearVelocity();
    const speed = Math.abs(v.x()) + Math.abs(v.y()) + Math.abs(v.z());

    const lastSpeed = previousPinSpeed.get(pin) || 0;

    const impact = speed - lastSpeed;

    if (impact > 3) {
      pinHitSound.currentTime = 0;
      pinHitSound.play();
    }

    previousPinSpeed.set(pin, speed);
  }
}



function initPhysics() {
  const config = new AmmoLib.btDefaultCollisionConfiguration();
  const dispatcher = new AmmoLib.btCollisionDispatcher(config);
  const broadphase = new AmmoLib.btDbvtBroadphase();
  const solver = new AmmoLib.btSequentialImpulseConstraintSolver();

  physicsWorld = new AmmoLib.btDiscreteDynamicsWorld(dispatcher, broadphase, solver, config);
  physicsWorld.setGravity(new AmmoLib.btVector3(0, -9.82, 0));
  tmpTrans = new AmmoLib.btTransform();
}

function createRigidBody(mesh, shape, mass, pos, quat) {
  mesh.position.copy(pos);
  mesh.quaternion.copy(quat);

  const transform = new AmmoLib.btTransform();
  transform.setIdentity();
  transform.setOrigin(new AmmoLib.btVector3(pos.x, pos.y, pos.z));
  transform.setRotation(new AmmoLib.btQuaternion(quat.x, quat.y, quat.z, quat.w));

  const motion = new AmmoLib.btDefaultMotionState(transform);
  const inertia = new AmmoLib.btVector3(0, 0, 0);
  if (mass > 0) shape.calculateLocalInertia(mass, inertia);

  const info = new AmmoLib.btRigidBodyConstructionInfo(mass, motion, shape, inertia);
  const body = new AmmoLib.btRigidBody(info);

  if (mass > 0) {
    rigidBodies.push(mesh);
    body.setActivationState(4);
  }

  mesh.userData.physicsBody = body;
  physicsWorld.addRigidBody(body);

  return body;
}

function createLane() {
  const loader = new THREE.TextureLoader();
  const tex = loader.load("../public/textures/lane_texture.jpg");

  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(100, 1, 100),
    new THREE.MeshPhongMaterial({ map: tex })
  );

  ground.position.y = -0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  createRigidBody(
    ground,
    new AmmoLib.btBoxShape(new AmmoLib.btVector3(50, 0.5, 50)),
    0,
    new THREE.Vector3(0, -0.5, 0),
    new THREE.Quaternion()
  );

  const laneTex = loader.load("../public/textures/lane_texture.jpg");
  laneTex.wrapS = laneTex.wrapT = THREE.RepeatWrapping;
  laneTex.repeat.set(1, 8);

  const lane = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.2, 40),
    new THREE.MeshPhongMaterial({ map: laneTex })
  );
  lane.position.set(0, 0, -5);
  lane.receiveShadow = true;
  scene.add(lane);

  createRigidBody(
    lane,
    new AmmoLib.btBoxShape(new AmmoLib.btVector3(2, 0.1, 20)),
    0,
    lane.position.clone(),
    new THREE.Quaternion()
  );

  const wallGeom = new THREE.BoxGeometry(0.2, 1, 40);
  const wallMat = new THREE.MeshPhongMaterial({ color: 0x555555 });

  const wall = (x) => {
    const mesh = new THREE.Mesh(wallGeom, wallMat);
    mesh.position.set(x, 0.5, -5);
    scene.add(mesh);

    createRigidBody(
      mesh,
      new AmmoLib.btBoxShape(new AmmoLib.btVector3(0.1, 0.5, 20)),
      0,
      mesh.position,
      new THREE.Quaternion()
    );
  };

  wall(2.1);
  wall(-2.1);
}

function createRoom() {
  const geom = new THREE.BoxGeometry(60, 20, 80);
  const mat = new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.BackSide });

  const room = new THREE.Mesh(geom, mat);
  room.position.set(0, 9, -5);
  scene.add(room);
}

async function createPins() {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync("../public/models/bowling_pin.glb");
  const base = gltf.scene;

  base.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });

  const pinShape = new AmmoLib.btCylinderShape(new AmmoLib.btVector3(0.25, 0.6, 0.25));
  const startZ = -20;
  const s = 0.7;

  const positions = [
    { x: 0, z: startZ },
    { x: -s/2, z: startZ - s }, { x: s/2, z: startZ - s },
    { x: -s, z: startZ - s*2 }, { x: 0, z: startZ - s*2 }, { x: s, z: startZ - s*2 },
    { x: -1.5*s, z: startZ - s*3 }, { x: -0.5*s, z: startZ - s*3 },
    { x: 0.5*s, z: startZ - s*3 }, { x: 1.5*s, z: startZ - s*3 }
  ];

  for (const p of positions) {
    const pin = base.clone();
    pin.scale.set(0.2, 0.2, 0.2);
    scene.add(pin);

    const pos = new THREE.Vector3(p.x, 0.6, p.z);
    const q = new THREE.Quaternion();

    createRigidBody(pin, pinShape, 1, pos, q);

    pins.push(pin);
    initialPinStates.push({ pos: pos.clone(), quat: q.clone() });
  }
}

async function createBall() {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync("../public/models/ball.glb");
  const model = gltf.scene;

  model.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });

  model.scale.set(1, 1, 1);
  scene.add(model);

  const radius = 0.35;
  const shape = new AmmoLib.btSphereShape(radius);

  const pos = new THREE.Vector3(0, radius + 0.1, 10);
  const q = new THREE.Quaternion();

  ballMesh = model;
  ballBody = createRigidBody(model, shape, 2.5, pos, q);
}

function onKeyDown(e) {
  if (!ballBody) return;

  if (!ballLaunched) {
    if (e.code === "ArrowLeft") {
      aimX = Math.max(-1.2, aimX - 0.1);
      moveBall();
    }
    if (e.code === "ArrowRight") {
      aimX = Math.min(1.2, aimX + 0.1);
      moveBall();
    }
    if (e.code === "ArrowUp") {
      power = Math.min(maxPower, power + 2);
      updatePowerUI();
    }
    if (e.code === "ArrowDown") {
      power = Math.max(minPower, power - 2);
      updatePowerUI();
    }
  }

  if (e.code === "Space" && !ballLaunched) launchBall();
}

function moveBall() {
  const t = ballBody.getWorldTransform();
  const o = t.getOrigin();
  t.setOrigin(new AmmoLib.btVector3(aimX, o.y(), o.z()));
  ballBody.setWorldTransform(t);
  ballMesh.position.x = aimX;
}

function launchBall() {
  ballLaunched = true;

  ballBody.setLinearVelocity(new AmmoLib.btVector3(0, 0, -power));
  ballBody.setAngularVelocity(new AmmoLib.btVector3(1, 0, 0.5));

  const from = {
    x: camera.position.x, y: camera.position.y, z: camera.position.z,
    tx: controls.target.x, ty: controls.target.y, tz: controls.target.z
  };

  const to = {
    x: ballMesh.position.x,
    y: 3,
    z: ballMesh.position.z + 8,
    tx: ballMesh.position.x,
    ty: ballMesh.position.y,
    tz: ballMesh.position.z
  };


}

function updatePowerUI() {
  const fill = document.getElementById("powerFill");
  fill.style.width = ((power - minPower) / (maxPower - minPower)) * 100 + "%";
}

function updateScore() {
  let fallen = 0;
  for (const p of pins) {
    const tilt = Math.abs(p.rotation.x) + Math.abs(p.rotation.z);
    if (tilt > 0.5) fallen++;
  }
  score = fallen;
  document.getElementById("score").innerText = "Puntuación: " + score;
}

function resetGame() {
  score = 0;
  ballLaunched = false;
  aimX = 0;
  power = 35;

  updatePowerUI();
  document.getElementById("score").innerText = "Puntuación: 0";

  const pos = new THREE.Vector3(0, 0.45, 10);
  const q = new THREE.Quaternion();

  ballBody.setLinearVelocity(new AmmoLib.btVector3(0, 0, 0));
  ballBody.setAngularVelocity(new AmmoLib.btVector3(0, 0, 0));

  const t = new AmmoLib.btTransform();
  t.setIdentity();
  t.setOrigin(new AmmoLib.btVector3(pos.x, pos.y, pos.z));
  t.setRotation(new AmmoLib.btQuaternion(0, 0, 0, 1));

  ballBody.setWorldTransform(t);
  ballMesh.position.copy(pos);
  ballMesh.quaternion.copy(q);

  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i];
    const st = initialPinStates[i];

    const tr = new AmmoLib.btTransform();
    tr.setIdentity();
    tr.setOrigin(new AmmoLib.btVector3(st.pos.x, st.pos.y, st.pos.z));
    tr.setRotation(new AmmoLib.btQuaternion(st.quat.x, st.quat.y, st.quat.z, st.quat.w));

    const body = pin.userData.physicsBody;

    body.setLinearVelocity(new AmmoLib.btVector3(0, 0, 0));
    body.setAngularVelocity(new AmmoLib.btVector3(0, 0, 0));
    body.setWorldTransform(tr);

    pin.position.copy(st.pos);
    pin.quaternion.copy(st.quat);
  }
}

function animate() {
  const dt = clock.getDelta();
  requestAnimationFrame(animate);

  physicsWorld.stepSimulation(dt, 10);

  for (const obj of rigidBodies) {
    const body = obj.userData.physicsBody;
    const ms = body.getMotionState();
    if (ms) {
      ms.getWorldTransform(tmpTrans);
      const p = tmpTrans.getOrigin();
      const q = tmpTrans.getRotation();
      obj.position.set(p.x(), p.y(), p.z());
      obj.quaternion.set(q.x(), q.y(), q.z(), q.w());
    }
  }

  if (ballLaunched) {
     updateScore();
     checkPinCollisions();
  }

  controls.update();
  renderer.render(scene, camera);
}
