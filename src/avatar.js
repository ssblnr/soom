import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function darkenHex(hex, amount = 0.14) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0.02, -amount);
  return c;
}

export function createBlockyAvatar(config) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const matte = (color, roughness = 0.68) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.02,
    });

  const hoodieMat = matte(config.hoodieColor || '#84b7df', 0.72);
  const hoodieShadowMat = matte(darkenHex(config.hoodieColor || '#84b7df', 0.08), 0.75);
  const sleeveMat = matte(config.hoodieColor || '#84b7df', 0.72);
  const scarfMat = matte('#f4ede3', 0.8);
  const hatMat = matte(config.hatColor || config.hoodieColor || '#7eb2db', 0.7);
  const skinMat = matte('#f2caa8', 0.65);
  const pantsMat = matte(config.pantsColor || '#455168', 0.78);
  const soleMat = matte('#f5f3ef', 0.7);
  const hairMat = matte('#483c38', 0.78);

  // --- Legs & Sneakers (articulated pivots for cute bouncy walk cycle) ---
  const legGeo = new RoundedBoxGeometry(0.24, 0.42, 0.25, 3, 0.06);
  const shoeGeo = new RoundedBoxGeometry(0.25, 0.11, 0.33, 3, 0.04);
  const soleGeo = new RoundedBoxGeometry(0.265, 0.045, 0.345, 2, 0.02);

  const legPivots = [];
  for (const side of [-1, 1]) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.155, 0.52, 0);
    bodyGroup.add(legPivot);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(0, -0.2, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    legPivot.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, hoodieMat);
    shoe.position.set(0, -0.43, -0.04);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.495, -0.04);
    sole.castShadow = true;
    legPivot.add(sole);

    legPivots.push(legPivot);
  }

  // --- Chunky Torso + Outfit Style Details ---
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.62, 0.46, 4, 0.14), hoodieMat);
  torso.position.set(0, 0.78, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Outfit 1: Sculpted hood resting on upper back (+Z)
  const hoodStyleGroup = new THREE.Group();
  const hoodBack = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.24, 0.24, 4, 0.1), hoodieShadowMat);
  hoodBack.position.set(0, 1.02, 0.2);
  hoodBack.rotation.x = 0.28;
  hoodBack.castShadow = true;
  const hoodLip = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.12, 0.16, 3, 0.05), hoodieMat);
  hoodLip.position.set(0, 1.1, 0.13);
  hoodLip.rotation.x = -0.15;
  hoodStyleGroup.add(hoodBack, hoodLip);
  bodyGroup.add(hoodStyleGroup);

  // Outfit 2: Cozy wrapped scarf with hanging tail on back
  const scarfStyleGroup = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 10, 22), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 1.09, 0.01);
  scarfRing.castShadow = true;
  const scarfTail = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.34, 0.09, 3, 0.04), scarfMat);
  scarfTail.position.set(0.11, 0.89, 0.24);
  scarfTail.rotation.z = -0.12;
  scarfTail.rotation.x = 0.12;
  scarfTail.castShadow = true;
  scarfStyleGroup.add(scarfRing, scarfTail);
  scarfStyleGroup.visible = false;
  bodyGroup.add(scarfStyleGroup);

  // Outfit 3: Varsity jacket collar & hem trim (paired with cream sleeves!)
  const jacketStyleGroup = new THREE.Group();
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), soleMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.set(0, 1.09, 0);
  const hemTrim = new THREE.Mesh(new RoundedBoxGeometry(0.69, 0.08, 0.47, 3, 0.03), soleMat);
  hemTrim.position.set(0, 0.51, 0);
  jacketStyleGroup.add(collarTrim, hemTrim);
  jacketStyleGroup.visible = false;
  bodyGroup.add(jacketStyleGroup);

  // --- Head Pivot ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.14, 0);
  bodyGroup.add(headPivot);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.52, 0.52, 4, 0.16), skinMat);
  head.position.y = 0.24;
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Cute tiny ears
  const earGeo = new THREE.SphereGeometry(0.065, 10, 10);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.28, 0.22, 0.02);
    headPivot.add(ear);
  }

  // Minimal cute eyes on front (-Z) in case user orbits around
  const eyeMat = matte('#2a2835', 0.4);
  const eyeGeo = new THREE.SphereGeometry(0.036, 10, 10);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.11, 0.24, -0.255);
    headPivot.add(eye);
  }

  // --- Hats Group ---
  const capGroup = new THREE.Group();
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.315, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hatMat
  );
  capDome.position.set(0, 0.32, 0);
  capDome.scale.set(1.02, 0.92, 1.02);
  capDome.castShadow = true;
  capGroup.add(capDome);

  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.315, 0.07, 18), hatMat);
  capBand.position.set(0, 0.31, 0);
  capGroup.add(capBand);

  // Backwards visor facing +Z (iconic detail from concept art!)
  const capBrim = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.045, 0.26, 3, 0.02), hatMat);
  capBrim.position.set(0, 0.295, 0.32);
  capBrim.rotation.x = 0.08;
  capBrim.castShadow = true;
  capGroup.add(capBrim);

  const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), hatMat);
  capBtn.position.set(0, 0.61, 0);
  capGroup.add(capBtn);
  headPivot.add(capGroup);

  const beanieGroup = new THREE.Group();
  const beanieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hatMat
  );
  beanieDome.position.set(0, 0.33, 0);
  beanieDome.scale.set(1.01, 1.06, 1.01);
  beanieDome.castShadow = true;
  beanieGroup.add(beanieDome);

  const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.072, 12, 24), hatMat);
  beanieCuff.rotation.x = Math.PI / 2;
  beanieCuff.position.set(0, 0.32, 0);
  beanieCuff.castShadow = true;
  beanieGroup.add(beanieCuff);
  headPivot.add(beanieGroup);

  const hairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.22, 0.55, 4, 0.1), hairMat);
  hairTop.position.set(0, 0.44, 0.01);
  hairTop.castShadow = true;
  const hairBack = new THREE.Mesh(new RoundedBoxGeometry(0.57, 0.3, 0.16, 3, 0.07), hairMat);
  hairBack.position.set(0, 0.3, 0.21);
  hairGroup.add(hairTop, hairBack);
  headPivot.add(hairGroup);

  // --- Unlockable 3D Accessories ---
  // 1. Cozy Over-Ear Headphones
  const headphonesGroup = new THREE.Group();
  const hpBandMat = matte('#353946', 0.45);
  const hpPadMat = matte('#e8997a', 0.55);
  const hpBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.335, 0.032, 10, 24, Math.PI * 1.05),
    hpBandMat
  );
  hpBand.position.set(0, 0.28, 0.01);
  hpBand.rotation.z = -0.08;
  headphonesGroup.add(hpBand);
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.085, 16), hpBandMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.33, 0.23, 0.01);
    cup.castShadow = true;
    const accent = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.092, 14), hpPadMat);
    accent.rotation.z = Math.PI / 2;
    accent.position.set(side * 0.33, 0.23, 0.01);
    headphonesGroup.add(cup, accent);
  }
  headphonesGroup.visible = false;
  headPivot.add(headphonesGroup);

  // 2. Cool Chunky Toy Sunglasses
  const sunglassesGroup = new THREE.Group();
  const sgMat = matte('#1f222d', 0.25);
  const sgLeft = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.11, 0.04, 2, 0.02), sgMat);
  sgLeft.position.set(-0.125, 0.245, -0.275);
  const sgRight = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.11, 0.04, 2, 0.02), sgMat);
  sgRight.position.set(0.125, 0.245, -0.275);
  const sgBridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.035), sgMat);
  sgBridge.position.set(0, 0.255, -0.275);
  sunglassesGroup.add(sgLeft, sgRight, sgBridge);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.32), sgMat);
    arm.position.set(side * 0.285, 0.255, -0.12);
    sunglassesGroup.add(arm);
  }
  sunglassesGroup.visible = false;
  headPivot.add(sunglassesGroup);

  // 3. Adorable Cat Ears (matches hoodie color!)
  const catEarsGroup = new THREE.Group();
  const innerEarMat = matte('#f4b6c2', 0.7);
  for (const side of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), hoodieMat);
    earOuter.position.set(side * 0.2, 0.62, 0.02);
    earOuter.rotation.z = -side * 0.22;
    earOuter.rotation.y = Math.PI / 4;
    earOuter.castShadow = true;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), innerEarMat);
    earInner.position.set(side * 0.2, 0.61, 0.04);
    earInner.rotation.z = -side * 0.22;
    earInner.rotation.y = Math.PI / 4;
    catEarsGroup.add(earOuter, earInner);
  }
  catEarsGroup.visible = false;
  headPivot.add(catEarsGroup);

  // --- Left Arm (resting casually toward the railing) ---
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.37, 0.96, 0.0);
  bodyGroup.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.42, 0.2, 3, 0.07), sleeveMat);
  leftSleeve.position.set(-0.02, -0.14, -0.14);
  leftSleeve.rotation.x = 0.72;
  leftSleeve.rotation.z = 0.12;
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), skinMat);
  leftHand.position.set(-0.04, -0.28, -0.28);
  leftHand.castShadow = true;
  leftArmPivot.add(leftHand);

  // --- Right Arm (animated puffing / sipping arm!) ---
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.37, 0.96, 0.0);
  bodyGroup.add(rightArmPivot);

  const rightUpper = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.34, 0.2, 3, 0.07), sleeveMat);
  rightUpper.position.set(0.04, -0.12, -0.06);
  rightUpper.rotation.z = -0.26;
  rightUpper.rotation.x = 0.4;
  rightUpper.castShadow = true;
  rightArmPivot.add(rightUpper);

  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0.11, -0.22, -0.14);
  rightArmPivot.add(forearmPivot);

  const rightForearm = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.28, 0.18, 3, 0.06), sleeveMat);
  rightForearm.position.set(0.01, 0.1, -0.06);
  rightForearm.rotation.x = -0.45;
  rightForearm.castShadow = true;
  forearmPivot.add(rightForearm);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), skinMat);
  rightHand.position.set(0.01, 0.24, -0.13);
  rightHand.castShadow = true;
  forearmPivot.add(rightHand);

  // --- Held Item: Cigarette ---
  // Note: filter is at y=0, glowing ember is at +y (0.23).
  // Negative rotation.x tilts +Y forward (-Z, away from face toward the skyline)!
  const cigGroup = new THREE.Group();
  cigGroup.position.set(0.01, 0.25, -0.15);
  cigGroup.rotation.set(-0.9, 0.08, -0.45);
  forearmPivot.add(cigGroup);

  const filterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.065, 10),
    matte('#dfb07a', 0.8)
  );
  filterMesh.position.y = 0.03;
  cigGroup.add(filterMesh);

  const paperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0155, 0.0155, 0.16, 10),
    matte('#f8f6f2', 0.78)
  );
  paperMesh.position.y = 0.14;
  cigGroup.add(paperMesh);

  const emberMat = new THREE.MeshStandardMaterial({
    color: '#ff6a2b',
    emissive: new THREE.Color('#ff5514'),
    emissiveIntensity: 1.2,
    roughness: 0.45,
  });
  const emberMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.026, 10), emberMat);
  emberMesh.position.y = 0.228;
  cigGroup.add(emberMesh);

  const emberLight = new THREE.PointLight('#ff6a22', 0.25, 2.4, 1.8);
  emberLight.position.set(0, 0.25, 0);
  cigGroup.add(emberLight);

  // 3D Lighter Flame (flares briefly on ignite!)
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.255, 0);
  flameGroup.visible = false;
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.038, 0.11, 10),
    new THREE.MeshBasicMaterial({ color: '#ff8a2b', transparent: true, opacity: 0.9 })
  );
  flameOuter.position.y = 0.045;
  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.02, 0.065, 8),
    new THREE.MeshBasicMaterial({ color: '#fff3ad' })
  );
  flameInner.position.y = 0.03;
  const flameLight = new THREE.PointLight('#ff9a38', 0, 3.2, 1.6);
  flameLight.position.y = 0.06;
  flameGroup.add(flameOuter, flameInner, flameLight);
  cigGroup.add(flameGroup);

  // --- Held Item: Coffee Mug ---
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-0.02, 0.26, -0.21);
  forearmPivot.add(coffeeGroup);

  const mugMat = matte('#ebd896', 0.45);
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.19, 16), mugMat);
  mugBody.castShadow = true;
  coffeeGroup.add(mugBody);

  const mugCoffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.02, 16),
    matte('#4a3126', 0.25)
  );
  mugCoffee.position.y = 0.088;
  coffeeGroup.add(mugCoffee);

  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16, Math.PI * 1.15), mugMat);
  mugHandle.position.set(0.09, 0, 0);
  mugHandle.rotation.z = -Math.PI * 0.55;
  coffeeGroup.add(mugHandle);

  // Animation state
  let currentItem = config.item || 'cigarette';
  let puffProgress = 0;
  let walkBlend = 0;
  let walkPhase = 0;
  let exhaleTimer = 0;
  let exhaleDuration = 1.6;
  let ashFlickTimer = 0;
  let nodTimer = 0;
  let flameTimer = 0;
  let cigRemaining = 1; // 1.0 = full, 0.28 = near filter
  const idleOffset = Math.random() * Math.PI * 2;
  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, 0.16, -0.34);
  headPivot.add(mouthAnchor);

  const headTopAnchor = new THREE.Object3D();
  headTopAnchor.position.set(0, 0.85, 0);
  headPivot.add(headTopAnchor);

  let currentOutfit = config.outfitType || 'hoodie';
  let currentTopHex = config.hoodieColor || '#84b7df';

  function syncOutfitMaterials() {
    hoodStyleGroup.visible = currentOutfit === 'hoodie';
    scarfStyleGroup.visible = currentOutfit === 'scarf';
    jacketStyleGroup.visible = currentOutfit === 'jacket';
    if (currentOutfit === 'jacket') {
      sleeveMat.color.set('#f4f1ea');
    } else {
      sleeveMat.color.set(currentTopHex);
    }
  }

  function setAppearance(opts) {
    if (opts.hoodieColor) {
      currentTopHex = opts.hoodieColor;
      hoodieMat.color.set(opts.hoodieColor);
      hoodieShadowMat.color.copy(darkenHex(opts.hoodieColor, 0.08));
    }
    if (opts.outfitType) {
      currentOutfit = opts.outfitType;
    }
    syncOutfitMaterials();

    if (opts.pantsColor) {
      pantsMat.color.set(opts.pantsColor);
    }
    if (opts.hatColor) {
      hatMat.color.set(opts.hatColor);
    }
    if (opts.hatType) {
      capGroup.visible = opts.hatType === 'cap';
      beanieGroup.visible = opts.hatType === 'beanie';
      hairGroup.visible = opts.hatType === 'none';
    }
    if (opts.item) {
      currentItem = opts.item;
      cigGroup.visible = currentItem === 'cigarette';
      coffeeGroup.visible = currentItem === 'coffee';
    }
    if (opts.accessory !== undefined) {
      headphonesGroup.visible = opts.accessory === 'headphones';
      sunglassesGroup.visible = opts.accessory === 'sunglasses';
      catEarsGroup.visible = opts.accessory === 'catEars';
    }
  }

  function setCigRemaining(ratio) {
    cigRemaining = THREE.MathUtils.clamp(ratio, 0.26, 1.0);
    const len = 0.16 * cigRemaining;
    paperMesh.scale.y = cigRemaining;
    paperMesh.position.y = 0.062 + len / 2;
    emberMesh.position.y = 0.062 + len + 0.01;
    emberLight.position.y = emberMesh.position.y + 0.015;
  }

  setAppearance({
    outfitType: config.outfitType || 'hoodie',
    hoodieColor: config.hoodieColor || '#84b7df',
    pantsColor: config.pantsColor || '#455168',
    hatColor: config.hatColor || config.hoodieColor || '#7eb2db',
    hatType: config.hatType || 'cap',
    item: currentItem,
    accessory: config.accessory || 'none',
  });

  function triggerExhaleTilt(duration = 1.6) {
    exhaleDuration = Math.max(0.9, duration);
    exhaleTimer = exhaleDuration;
  }

  function triggerAshFlick() {
    ashFlickTimer = 0.48;
  }

  function triggerNod() {
    nodTimer = 0.65;
  }

  function triggerLighterFlame() {
    flameTimer = 0.92;
  }

  function getEmberWorldPos(target = new THREE.Vector3()) {
    return emberMesh.getWorldPosition(target);
  }

  function getMugTopWorldPos(target = new THREE.Vector3()) {
    return mugCoffee.getWorldPosition(target);
  }

  function getMouthWorldPos(target = new THREE.Vector3()) {
    return mouthAnchor.getWorldPosition(target);
  }

  function getHeadTopWorldPos(target = new THREE.Vector3()) {
    return headTopAnchor.getWorldPosition(target);
  }

  function update(dt, elapsed, isPuffing = false, isWalking = false) {
    const isLighting = flameTimer > 0;
    const isCig = currentItem === 'cigarette';
    const targetPuff = isPuffing || isLighting ? 1 : 0;
    // Slightly slower raise to mouth (natural deliberate gesture), smooth relaxed drop
    const armRate = targetPuff > puffProgress ? 5.2 : 4.2;
    puffProgress = THREE.MathUtils.lerp(puffProgress, targetPuff, Math.min(1, dt * armRate));
    // Smooth cubic ease for organic motion
    const easePuff = puffProgress * puffProgress * (3 - 2 * puffProgress);

    walkBlend = THREE.MathUtils.lerp(walkBlend, isWalking ? 1 : 0, Math.min(1, dt * 10));
    if (walkBlend > 0.01) {
      walkPhase += dt * 11.5;
    }

    exhaleTimer = Math.max(0, exhaleTimer - dt);
    ashFlickTimer = Math.max(0, ashFlickTimer - dt);
    nodTimer = Math.max(0, nodTimer - dt);

    // Subtle idle breathing + chest rise while inhaling + bouncy toy walk hop
    const breath = Math.sin(elapsed * 1.65 + idleOffset) * 0.012;
    const inhaleLift = isPuffing ? easePuff * 0.022 : 0;
    const walkHop = Math.abs(Math.sin(walkPhase)) * 0.065 * walkBlend;
    bodyGroup.position.y = breath * (1 - walkBlend) + inhaleLift + walkHop;
    bodyGroup.rotation.z = Math.sin(walkPhase) * 0.055 * walkBlend;
    // Slight subtle lean-in when inhaling or lighting up
    const targetLeanX = isLighting ? -0.07 : isPuffing ? -0.04 * easePuff : 0;
    bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, targetLeanX, Math.min(1, dt * 6));

    // Alternating leg swing when walking
    const legSwing = Math.sin(walkPhase) * 0.58 * walkBlend;
    legPivots[0].rotation.x = legSwing;
    legPivots[1].rotation.x = -legSwing;

    // Left arm: shields the lighter flame from wind when lighting, swings when walking, rests on railing otherwise
    const lightBlend = isLighting ? Math.sin((flameTimer / 0.92) * Math.PI) : 0;
    const leftBaseX = THREE.MathUtils.lerp(0, -0.55 - legSwing * 0.65, walkBlend);
    leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftBaseX, 0.78, lightBlend);
    leftArmPivot.rotation.z = THREE.MathUtils.lerp(0, -0.45, lightBlend);

    // Head: dips subtly to meet cigarette when drawing/lighting, tilts calmly skyward while exhaling
    const gentleLook = Math.sin(elapsed * 0.42 + idleOffset) * 0.1 * (1 - walkBlend);
    const exhaleProgress = exhaleTimer > 0 ? 1 - exhaleTimer / exhaleDuration : 0;
    // Smooth arch: lifts up smoothly and holds slightly while blowing smoke skyward
    const exhalePitch =
      exhaleTimer > 0 ? Math.sin(Math.pow(exhaleProgress, 0.72) * Math.PI) * 0.26 : 0;
    const nodPitch = nodTimer > 0 ? -Math.sin((nodTimer / 0.65) * Math.PI) * 0.28 : 0;
    const drawDip = isLighting ? -0.14 * lightBlend : -0.08 * easePuff;

    headPivot.rotation.y = THREE.MathUtils.lerp(gentleLook, -0.06, easePuff);
    headPivot.rotation.x = exhalePitch + nodPitch + drawDip;

    // Right arm & forearm: realistic bring-to-mouth fold + double wrist-flick on ash tap!
    const ashFlick =
      ashFlickTimer > 0 ? Math.sin((ashFlickTimer / 0.48) * Math.PI * 4) * 0.28 : 0;

    if (isCig) {
      // Bring hand inward and up to mouth level while pointing ember FORWARD (-Z, away from face!)
      rightArmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.52, easePuff);
      rightArmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.26, easePuff);
      rightArmPivot.rotation.y = THREE.MathUtils.lerp(0, 0.28, easePuff);

      forearmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.25, easePuff) + ashFlick;
      forearmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.46, easePuff) + ashFlick * 0.5;
      // Counter-rotate cigarette strongly negative on X so filter touches lips (+Z)
      // and the glowing orange ember sticks cleanly FORWARD (-Z) toward the skyline!
      cigGroup.rotation.x = THREE.MathUtils.lerp(-0.9, -2.18, easePuff);
      cigGroup.rotation.z = THREE.MathUtils.lerp(-0.45, -0.68, easePuff);
    } else {
      // Coffee mug gentle sip motion
      rightArmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.48, easePuff);
      rightArmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.3, easePuff);
      rightArmPivot.rotation.y = THREE.MathUtils.lerp(0, 0.28, easePuff);
      forearmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.35, easePuff);
      forearmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.42, easePuff);
    }

    // Lighter flame dance animation
    if (flameTimer > 0) {
      flameTimer = Math.max(0, flameTimer - dt);
      const life = Math.sin((flameTimer / 0.92) * Math.PI);
      const dance = 0.85 + Math.sin(elapsed * 42) * 0.18;
      flameGroup.visible = true;
      flameGroup.position.y = emberMesh.position.y + 0.025;
      flameGroup.scale.set(life * dance, life * (0.9 + Math.cos(elapsed * 36) * 0.22), life * dance);
      flameLight.intensity = 3.1 * life * dance;
    } else {
      flameGroup.visible = false;
      flameLight.intensity = 0;
    }

    // Ember glow: intensifies to a hot orange-white glow while inhaling, softly illuminates face
    const flicker = 0.9 + Math.sin(elapsed * 20 + idleOffset) * 0.1;
    const drawIntensity = isPuffing ? 5.6 * flicker : isLighting ? 3.5 * flicker : 1.05 * flicker;
    emberMat.emissiveIntensity = THREE.MathUtils.lerp(
      emberMat.emissiveIntensity,
      drawIntensity,
      Math.min(1, dt * 8)
    );
    emberMat.emissive.lerp(
      isPuffing ? new THREE.Color('#ff7b29') : new THREE.Color('#ff4a12'),
      Math.min(1, dt * 6)
    );
    emberLight.intensity = isPuffing ? 1.55 * flicker : 0.22;
  }

  return {
    root,
    setAppearance,
    setCigRemaining,
    triggerExhaleTilt,
    triggerAshFlick,
    triggerNod,
    triggerLighterFlame,
    getEmberWorldPos,
    getMugTopWorldPos,
    getMouthWorldPos,
    getHeadTopWorldPos,
    getItem: () => currentItem,
    update,
  };
}

/**
 * Cute matching 1st-person hand + cigarette/mug rig attached to camera space.
 */
export function createFirstPersonRig() {
  const group = new THREE.Group();
  const handPivot = new THREE.Group();
  group.add(handPivot);

  const matte = (color, roughness = 0.68) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

  const sleeveMat = matte('#84b7df', 0.72);
  const skinMat = matte('#f2caa8', 0.65);

  const sleeve = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.16, 0.36, 3, 0.05), sleeveMat);
  sleeve.position.set(0.08, -0.08, 0.2);
  sleeve.rotation.y = 0.25;
  sleeve.rotation.x = 0.2;
  handPivot.add(sleeve);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), skinMat);
  hand.position.set(0.02, -0.02, 0.02);
  handPivot.add(hand);

  // Cigarette (filter near hand/+Z toward mouth, glowing ember pointing forward -Z toward skyline!)
  const cigGroup = new THREE.Group();
  cigGroup.position.set(-0.04, 0.045, -0.05);
  cigGroup.rotation.set(-1.12, 0.12, 0.24);
  handPivot.add(cigGroup);

  const filterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.06, 10),
    matte('#dfb07a', 0.8)
  );
  filterMesh.position.y = 0.03;
  cigGroup.add(filterMesh);

  const paperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0145, 0.0145, 0.16, 10),
    matte('#f8f6f2', 0.78)
  );
  paperMesh.position.y = 0.14;
  cigGroup.add(paperMesh);

  const emberMat = new THREE.MeshStandardMaterial({
    color: '#ff6a2b',
    emissive: new THREE.Color('#ff5514'),
    emissiveIntensity: 1.2,
    roughness: 0.5,
  });
  const emberMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.024, 10), emberMat);
  emberMesh.position.y = 0.228;
  cigGroup.add(emberMesh);

  const emberLight = new THREE.PointLight('#ff6a22', 0.35, 1.4, 2);
  emberLight.position.set(0, 0.24, 0);
  cigGroup.add(emberLight);

  // 1st-person 3D Lighter Flame
  const fpFlameGroup = new THREE.Group();
  fpFlameGroup.position.set(0, 0.25, 0);
  fpFlameGroup.visible = false;
  const fpFlameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.036, 0.11, 10),
    new THREE.MeshBasicMaterial({ color: '#ff8a2b', transparent: true, opacity: 0.92 })
  );
  fpFlameOuter.position.y = 0.045;
  const fpFlameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.019, 0.06, 8),
    new THREE.MeshBasicMaterial({ color: '#fff3ad' })
  );
  fpFlameInner.position.y = 0.028;
  const fpFlameLight = new THREE.PointLight('#ff9a38', 0, 2.5, 1.6);
  fpFlameLight.position.y = 0.05;
  fpFlameGroup.add(fpFlameOuter, fpFlameInner, fpFlameLight);
  cigGroup.add(fpFlameGroup);

  // Coffee mug
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-0.04, 0.02, -0.07);
  handPivot.add(coffeeGroup);

  const mugMat = matte('#ebd896', 0.45);
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.082, 0.18, 16), mugMat);
  coffeeGroup.add(mugBody);

  const mugCoffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.02, 16),
    matte('#4a3126', 0.25)
  );
  mugCoffee.position.y = 0.084;
  coffeeGroup.add(mugCoffee);

  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16, Math.PI * 1.15), mugMat);
  mugHandle.position.set(0.084, 0, 0);
  mugHandle.rotation.z = -Math.PI * 0.55;
  coffeeGroup.add(mugHandle);

  let puffProgress = 0;
  let fpFlameTimer = 0;
  let fpAshFlickTimer = 0;

  function triggerLighterFlame() {
    fpFlameTimer = 0.92;
  }

  function triggerAshFlick() {
    fpAshFlickTimer = 0.48;
  }

  function setAppearance(opts) {
    if (opts.outfitType === 'jacket') {
      sleeveMat.color.set('#f4f1ea');
    } else if (opts.hoodieColor) {
      sleeveMat.color.set(opts.hoodieColor);
    }
    if (opts.item) {
      cigGroup.visible = opts.item === 'cigarette';
      coffeeGroup.visible = opts.item === 'coffee';
    }
  }

  function setCigRemaining(ratio) {
    const r = THREE.MathUtils.clamp(ratio, 0.26, 1.0);
    const len = 0.16 * r;
    paperMesh.scale.y = r;
    paperMesh.position.y = 0.06 + len / 2;
    emberMesh.position.y = 0.06 + len + 0.01;
    emberLight.position.y = emberMesh.position.y + 0.015;
  }

  function getEmberWorldPos(target = new THREE.Vector3()) {
    return emberMesh.getWorldPosition(target);
  }

  function getMugTopWorldPos(target = new THREE.Vector3()) {
    return mugCoffee.getWorldPosition(target);
  }

  function update(dt, elapsed, isPuffing) {
    const isLighting = fpFlameTimer > 0;
    const target = isPuffing || isLighting ? 1 : 0;
    const rate = target > puffProgress ? 4.8 : 3.8;
    puffProgress = THREE.MathUtils.lerp(puffProgress, target, Math.min(1, dt * rate));
    const ease = puffProgress * puffProgress * (3 - 2 * puffProgress);

    fpAshFlickTimer = Math.max(0, fpAshFlickTimer - dt);
    const ashFlick =
      fpAshFlickTimer > 0 ? Math.sin((fpAshFlickTimer / 0.48) * Math.PI * 4) * 0.22 : 0;

    const bobX = Math.sin(elapsed * 1.3) * 0.008;
    const bobY = Math.cos(elapsed * 1.8) * 0.008;

    // Realistic 1st-person draw: filter approaches mouth (+Z) while glowing ember points forward (-Z)
    handPivot.position.set(
      THREE.MathUtils.lerp(0.32, 0.07, ease) + bobX,
      THREE.MathUtils.lerp(-0.27, -0.16, ease) + bobY + ashFlick * 0.05,
      THREE.MathUtils.lerp(-0.56, -0.3, ease)
    );
    handPivot.rotation.set(
      THREE.MathUtils.lerp(0.05, 0.16, ease) + ashFlick,
      THREE.MathUtils.lerp(-0.18, 0.12, ease),
      THREE.MathUtils.lerp(0, 0.08, ease) + ashFlick * 0.45
    );
    cigGroup.rotation.x = THREE.MathUtils.lerp(-1.12, -1.52, ease);
    cigGroup.rotation.z = THREE.MathUtils.lerp(0.24, 0.06, ease);

    const flicker = 0.9 + Math.sin(elapsed * 20) * 0.1;
    emberMat.emissiveIntensity = THREE.MathUtils.lerp(
      emberMat.emissiveIntensity,
      isPuffing ? 5.8 * flicker : isLighting ? 3.5 * flicker : 1.15 * flicker,
      Math.min(1, dt * 8)
    );
    emberMat.emissive.lerp(
      isPuffing ? new THREE.Color('#ff7b29') : new THREE.Color('#ff4a12'),
      Math.min(1, dt * 6)
    );
    emberLight.intensity = isPuffing ? 1.6 * flicker : 0.28;

    if (fpFlameTimer > 0) {
      fpFlameTimer = Math.max(0, fpFlameTimer - dt);
      const life = Math.sin((fpFlameTimer / 0.92) * Math.PI);
      const dance = 0.85 + Math.sin(elapsed * 44) * 0.18;
      fpFlameGroup.visible = true;
      fpFlameGroup.position.y = emberMesh.position.y + 0.022;
      fpFlameGroup.scale.set(life * dance, life * (0.92 + Math.cos(elapsed * 38) * 0.2), life * dance);
      fpFlameLight.intensity = 2.9 * life * dance;
    } else {
      fpFlameGroup.visible = false;
      fpFlameLight.intensity = 0;
    }
  }

  return {
    group,
    setAppearance,
    setCigRemaining,
    triggerLighterFlame,
    triggerAshFlick,
    getEmberWorldPos,
    getMugTopWorldPos,
    update,
  };
}
