import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CAT_IDLE_BUBBLES = [
  '냐옹... 🐾',
  '바람 좋다냥',
  '노을 예쁘다냥',
  '잠깐 쉬다 가라냥',
  '잘 참고 있다냥 🌿',
  '그르릉...',
];

const CAT_PET_REPLIES = [
  '냐옹~ 💛',
  '쓰다듬어 줘서 고맙다냥 🐾',
  '오늘도 수고 많았다냥',
  '한 개비 잘 넘겼다냥 🌿',
  '그르릉... 기분 좋다냥',
];

function createBlockyRooftopCat() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const matte = (color, roughness = 0.72) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

  const furMat = matte('#e8a96d', 0.76);
  const creamMat = matte('#f8ecdb', 0.78);
  const innerEarMat = matte('#f3b0b8', 0.72);
  const eyeMat = matte('#25232e', 0.35);
  const collarMat = matte('#e26d65', 0.65);
  const bellMat = matte('#f5cf64', 0.32);

  // Chubby sitting body
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.36, 0.5, 4, 0.13), furMat);
  body.position.set(0, 0.19, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyPivot.add(body);

  // Cream chest patch
  const chest = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.24, 0.1, 3, 0.05), creamMat);
  chest.position.set(0, 0.17, -0.22);
  bodyPivot.add(chest);

  // Tiny tucked front paws
  const pawGeo = new RoundedBoxGeometry(0.11, 0.09, 0.14, 3, 0.04);
  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(pawGeo, creamMat);
    paw.position.set(side * 0.1, 0.05, -0.22);
    paw.castShadow = true;
    bodyPivot.add(paw);
  }

  // Cute collar & tiny golden bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 20), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.36, -0.1);
  bodyPivot.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), bellMat);
  bell.position.set(0, 0.33, -0.26);
  bodyPivot.add(bell);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.37, -0.11);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.32, 0.34, 4, 0.12), furMat);
  head.position.set(0, 0.15, 0);
  head.castShadow = true;
  headPivot.add(head);

  // Pointy cat ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 4), furMat);
    ear.position.set(side * 0.13, 0.35, 0.01);
    ear.rotation.z = -side * 0.18;
    ear.rotation.y = Math.PI / 4;
    ear.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.09, 4), innerEarMat);
    inner.position.set(side * 0.13, 0.34, -0.01);
    inner.rotation.z = -side * 0.18;
    inner.rotation.y = Math.PI / 4;
    headPivot.add(ear, inner);
  }

  // Cute face (facing -Z)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeMat);
    eye.position.set(side * 0.085, 0.16, -0.168);
    headPivot.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), innerEarMat);
  nose.position.set(0, 0.12, -0.172);
  headPivot.add(nose);

  // Articulated swaying tail (+Z back)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.14, 0.24);
  bodyPivot.add(tailPivot);

  const tail1 = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.08, 0.24, 3, 0.03), furMat);
  tail1.position.set(0, 0.04, 0.11);
  tail1.rotation.x = 0.45;
  tail1.castShadow = true;
  const tailTip = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.18, 0.075, 3, 0.03), creamMat);
  tailTip.position.set(0, 0.16, 0.21);
  tailTip.rotation.x = -0.15;
  tailPivot.add(tail1, tailTip);

  const headTopAnchor = new THREE.Object3D();
  headTopAnchor.position.set(0, 0.56, 0);
  headPivot.add(headTopAnchor);

  let happyTimer = 0;

  function triggerHappy() {
    happyTimer = 0.7;
  }

  function getHeadTopWorldPos(target = new THREE.Vector3()) {
    return headTopAnchor.getWorldPosition(target);
  }

  function update(dt, elapsed) {
    happyTimer = Math.max(0, happyTimer - dt);
    const hop = happyTimer > 0 ? Math.sin((happyTimer / 0.7) * Math.PI) * 0.14 : 0;
    const breath = Math.sin(elapsed * 2.1) * 0.008;
    bodyPivot.position.y = breath + hop;

    // Lazy curious head sway + affectionate nod when petted
    headPivot.rotation.y = Math.sin(elapsed * 0.55) * 0.28;
    headPivot.rotation.x = happyTimer > 0 ? -Math.sin((happyTimer / 0.7) * Math.PI) * 0.25 : 0;

    // Gentle tail wag (faster when happy!)
    const wagSpeed = happyTimer > 0 ? 11 : 2.6;
    const wagAmp = happyTimer > 0 ? 0.55 : 0.26;
    tailPivot.rotation.y = Math.sin(elapsed * wagSpeed) * wagAmp;
  }

  return { root, triggerHappy, getHeadTopWorldPos, update };
}

/**
 * Corner Rooftop Mascot (Cute Blocky Bench Cat).
 * Keeps the main railing 100% clear for real multiplayer visitors so there is
 * zero confusion between AI and real humans, while keeping solo visits cozy.
 */
export function createCompanionsManager(scene, _smokeSystem, onShowBubble) {
  const catId = 'rooftop-cat';
  const cat = createBlockyRooftopCat();
  // Perched peacefully on the right-side wooden bench overlooking the rooftop & sunset
  cat.root.position.set(3.92, 0.51, -0.34);
  cat.root.rotation.y = 0.48;
  cat.root.traverse((obj) => {
    obj.userData.companionId = catId;
  });
  scene.add(cat.root);

  const interactiveRoots = [cat.root];
  let visible = true;
  let nextBubbleIn = 12 + Math.random() * 8;
  let lastPetAt = 0;

  function setVisible(isVisible) {
    visible = Boolean(isVisible);
    cat.root.visible = visible;
  }

  function greetCompanion(id) {
    if (!visible || id !== catId) return false;
    const now = performance.now();
    if (now - lastPetAt < 750) return false;
    lastPetAt = now;

    cat.triggerHappy();
    const reply = CAT_PET_REPLIES[Math.floor(Math.random() * CAT_PET_REPLIES.length)];
    onShowBubble(catId, reply, 3600);
    return true;
  }

  function update(dt, elapsed) {
    if (!visible) return;
    cat.update(dt, elapsed);

    nextBubbleIn -= dt;
    if (nextBubbleIn <= 0) {
      const msg = CAT_IDLE_BUBBLES[Math.floor(Math.random() * CAT_IDLE_BUBBLES.length)];
      onShowBubble(catId, msg, 4000);
      nextBubbleIn = 22 + Math.random() * 16;
    }
  }

  function getBubbleAnchor(id, target = new THREE.Vector3()) {
    if (!visible || id !== catId) return null;
    return cat.getHeadTopWorldPos(target);
  }

  return {
    interactiveRoots,
    greetCompanion,
    setVisible,
    isVisible: () => visible,
    update,
    getBubbleAnchor,
    getCount: () => (visible ? 1 : 0),
  };
}
