import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function darkenHex(hex, amount = 0.14) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0.02, -amount);
  return c;
}

function normalizeItem(id) {
  if (!id || id === 'cigarette') return 'classic';
  return id;
}

/**
 * Original Clean Minimalist Block-Toy Human Avatar (matching the concept art),
 * upgraded with walk animation, 3 outfits, 6 item skills, and fixed smoking orientation.
 */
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

  // --- Original Chunky Blocky Legs & Sneakers (articulated for walk cycle) ---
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

  // --- Original Chunky Hoodie Torso + Outfit Styles ---
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.62, 0.46, 4, 0.14), hoodieMat);
  torso.position.set(0, 0.78, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Outfit 1: Original Sculpted Hood resting on upper back (+Z)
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

  // Outfit 2: Cozy Scarf
  const scarfStyleGroup = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 10, 22), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 1.09, 0.01);
  scarfRing.castShadow = true;
  const scarfTail = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.34, 0.09, 3, 0.04), scarfMat);
  scarfTail.position.set(0.11, 0.89, 0.24);
  scarfTail.rotation.set(0.12, 0, -0.12);
  scarfTail.castShadow = true;
  scarfStyleGroup.add(scarfRing, scarfTail);
  scarfStyleGroup.visible = false;
  bodyGroup.add(scarfStyleGroup);

  // Outfit 3: Varsity Jacket
  const jacketStyleGroup = new THREE.Group();
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), soleMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.set(0, 1.09, 0);
  const hemTrim = new THREE.Mesh(new RoundedBoxGeometry(0.69, 0.08, 0.47, 3, 0.03), soleMat);
  hemTrim.position.set(0, 0.51, 0);
  jacketStyleGroup.add(collarTrim, hemTrim);
  jacketStyleGroup.visible = false;
  bodyGroup.add(jacketStyleGroup);

  // --- Original Clean Minimalist Blocky Head ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.14, 0);
  bodyGroup.add(headPivot);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.52, 0.52, 4, 0.16), skinMat);
  head.position.y = 0.24;
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  const earGeo = new THREE.SphereGeometry(0.065, 10, 10);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.28, 0.22, 0.02);
    headPivot.add(ear);
  }

  // Minimal simple dot eyes on front (-Z)
  const eyeMat = matte('#2a2835', 0.4);
  const eyeGeo = new THREE.SphereGeometry(0.036, 10, 10);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.11, 0.24, -0.255);
    headPivot.add(eye);
  }

  // --- Original Hats ---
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

  const catEarsGroup = new THREE.Group();
  const innerEarMat = matte('#f4b6c2', 0.7);
  for (const side of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), hoodieMat);
    earOuter.position.set(side * 0.2, 0.62, 0.02);
    earOuter.rotation.set(0, Math.PI / 4, -side * 0.22);
    earOuter.castShadow = true;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), innerEarMat);
    earInner.position.set(side * 0.2, 0.61, 0.04);
    earInner.rotation.set(0, Math.PI / 4, -side * 0.22);
    catEarsGroup.add(earOuter, earInner);
  }
  catEarsGroup.visible = false;
  headPivot.add(catEarsGroup);

  // --- Original Blocky Left Arm ---
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.37, 0.96, 0.0);
  bodyGroup.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.42, 0.2, 3, 0.07), sleeveMat);
  leftSleeve.position.set(-0.02, -0.14, -0.14);
  leftSleeve.rotation.set(0.72, 0, 0.12);
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), skinMat);
  leftHand.position.set(-0.04, -0.28, -0.28);
  leftHand.castShadow = true;
  leftArmPivot.add(leftHand);

  // --- Original Blocky Right Arm ---
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.37, 0.96, 0.0);
  bodyGroup.add(rightArmPivot);

  const rightUpper = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.34, 0.2, 3, 0.07), sleeveMat);
  rightUpper.position.set(0.04, -0.12, -0.06);
  rightUpper.rotation.set(0.4, 0, -0.26);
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

  // =========================================================================
  // 6 HELD ITEM SKILLS
  // =========================================================================
  const itemMount = new THREE.Group();
  itemMount.position.set(0.01, 0.25, -0.15);
  forearmPivot.add(itemMount);

  // 1 & 2. Stick Cigarette (Classic & Menthol — filter at y=0, ember at +Y pointing forward -Z)
  const cigGroup = new THREE.Group();
  cigGroup.rotation.set(-0.9, 0.08, -0.45);
  itemMount.add(cigGroup);

  const filterMat = matte('#dfb07a', 0.8);
  const filterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.065, 10), filterMat);
  filterMesh.position.y = 0.03;
  cigGroup.add(filterMesh);

  const mintRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0168, 0.0168, 0.014, 10),
    matte('#6ee6c8', 0.5)
  );
  mintRing.position.y = 0.052;
  mintRing.visible = false;
  cigGroup.add(mintRing);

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

  // 3D Lighter Flame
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

  // 3. Vape Pod
  const vapeGroup = new THREE.Group();
  vapeGroup.rotation.set(-0.55, 0.1, -0.25);
  vapeGroup.visible = false;
  itemMount.add(vapeGroup);

  const vapeBody = new THREE.Mesh(
    new RoundedBoxGeometry(0.068, 0.19, 0.036, 3, 0.014),
    matte('#363b4d', 0.35)
  );
  vapeBody.position.y = 0.06;
  const vapeMouthpiece = new THREE.Mesh(
    new RoundedBoxGeometry(0.048, 0.045, 0.028, 2, 0.008),
    matte('#1d202b', 0.3)
  );
  vapeMouthpiece.position.y = -0.045;
  const vapeLedMat = new THREE.MeshStandardMaterial({
    color: '#6ce8ff',
    emissive: new THREE.Color('#42d4ff'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const vapeLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.06, 0.038), vapeLedMat);
  vapeLed.position.set(0, 0.07, 0);
  const vapeLight = new THREE.PointLight('#52d9ff', 0.2, 2.0, 2);
  vapeLight.position.set(0, 0.07, -0.04);
  vapeGroup.add(vapeBody, vapeMouthpiece, vapeLed, vapeLight);

  // 4. Cigar
  const cigarGroup = new THREE.Group();
  cigarGroup.rotation.set(-0.9, 0.08, -0.45);
  cigarGroup.visible = false;
  itemMount.add(cigarGroup);

  const cigarBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.026, 0.23, 12),
    matte('#6e4429', 0.82)
  );
  cigarBody.position.y = 0.115;
  const cigarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0295, 0.0295, 0.026, 12),
    new THREE.MeshStandardMaterial({ color: '#e3b856', roughness: 0.35, metalness: 0.45 })
  );
  cigarBand.position.y = 0.06;
  const cigarEmberMat = new THREE.MeshStandardMaterial({
    color: '#ff4818',
    emissive: new THREE.Color('#ff3b10'),
    emissiveIntensity: 1.4,
    roughness: 0.45,
  });
  const cigarEmber = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), cigarEmberMat);
  cigarEmber.position.y = 0.238;
  const cigarLight = new THREE.PointLight('#ff4d1a', 0.3, 2.6, 1.8);
  cigarLight.position.set(0, 0.26, 0);
  cigarGroup.add(cigarBody, cigarBand, cigarEmber, cigarLight);

  // 5. Lollipop
  const lollipopGroup = new THREE.Group();
  lollipopGroup.rotation.set(-0.45, 0, -0.2);
  lollipopGroup.visible = false;
  itemMount.add(lollipopGroup);

  const lolliStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8),
    matte('#f8f6f2', 0.6)
  );
  lolliStick.position.y = 0.06;
  const lolliCandy = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), matte('#ff8fb1', 0.28));
  lolliCandy.position.y = 0.17;
  const lolliRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 8, 18),
    matte('#fff3b8', 0.38)
  );
  lolliRing.rotation.x = Math.PI / 2;
  lolliRing.position.y = 0.17;
  lollipopGroup.add(lolliStick, lolliCandy, lolliRing);

  // 6. Coffee Mug
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-0.02, 0.01, -0.06);
  coffeeGroup.visible = false;
  itemMount.add(coffeeGroup);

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

  // --- Animation State ---
  let currentItem = normalizeItem(config.item);
  let currentOutfit = config.outfitType || 'hoodie';
  let currentTopHex = config.hoodieColor || '#84b7df';
  let puffProgress = 0;
  let walkBlend = 0;
  let walkPhase = 0;
  let exhaleTimer = 0;
  let exhaleDuration = 1.6;
  let ashFlickTimer = 0;
  let nodTimer = 0;
  let flameTimer = 0;
  const idleOffset = Math.random() * Math.PI * 2;

  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, 0.16, -0.34);
  headPivot.add(mouthAnchor);

  const headTopAnchor = new THREE.Object3D();
  headTopAnchor.position.set(0, 0.85, 0);
  headPivot.add(headTopAnchor);

  function syncOutfitMaterials() {
    hoodStyleGroup.visible = currentOutfit === 'hoodie';
    scarfStyleGroup.visible = currentOutfit === 'scarf';
    jacketStyleGroup.visible = currentOutfit === 'jacket';
    sleeveMat.color.set(currentOutfit === 'jacket' ? '#f4f1ea' : currentTopHex);
  }

  function syncItemVisibility() {
    const isStick = currentItem === 'classic' || currentItem === 'menthol';
    cigGroup.visible = isStick;
    vapeGroup.visible = currentItem === 'vape';
    cigarGroup.visible = currentItem === 'cigar';
    lollipopGroup.visible = currentItem === 'lollipop';
    coffeeGroup.visible = currentItem === 'coffee';
    filterMat.color.set(currentItem === 'menthol' ? '#f2f7f5' : '#dfb07a');
    mintRing.visible = currentItem === 'menthol';
  }

  function setAppearance(opts) {
    if (opts.hoodieColor) {
      currentTopHex = opts.hoodieColor;
      hoodieMat.color.set(opts.hoodieColor);
      hoodieShadowMat.color.copy(darkenHex(opts.hoodieColor, 0.08));
    }
    if (opts.outfitType) currentOutfit = opts.outfitType;
    syncOutfitMaterials();

    if (opts.pantsColor) pantsMat.color.set(opts.pantsColor);
    if (opts.hatColor) hatMat.color.set(opts.hatColor);
    if (opts.hatType) {
      capGroup.visible = opts.hatType === 'cap';
      beanieGroup.visible = opts.hatType === 'beanie';
      hairGroup.visible = opts.hatType === 'none';
    }
    if (opts.item) {
      currentItem = normalizeItem(opts.item);
      syncItemVisibility();
    }
    if (opts.accessory !== undefined) {
      headphonesGroup.visible = opts.accessory === 'headphones';
      sunglassesGroup.visible = opts.accessory === 'sunglasses';
      catEarsGroup.visible = opts.accessory === 'catEars';
    }
  }

  function setCigRemaining(ratio) {
    const r = THREE.MathUtils.clamp(ratio, 0.26, 1.0);
    const len = 0.16 * r;
    paperMesh.scale.y = r;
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
    if (currentItem === 'cigar') return cigarEmber.getWorldPosition(target);
    if (currentItem === 'vape') return vapeLed.getWorldPosition(target);
    if (currentItem === 'lollipop') return lolliCandy.getWorldPosition(target);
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
    const isStickOrCigar =
      currentItem === 'classic' || currentItem === 'menthol' || currentItem === 'cigar';
    const isLighting = flameTimer > 0 && isStickOrCigar;
    const targetPuff = isPuffing || isLighting ? 1 : 0;
    const armRate = targetPuff > puffProgress ? 5.2 : 4.2;
    puffProgress = THREE.MathUtils.lerp(puffProgress, targetPuff, Math.min(1, dt * armRate));
    const easePuff = puffProgress * puffProgress * (3 - 2 * puffProgress);

    walkBlend = THREE.MathUtils.lerp(walkBlend, isWalking ? 1 : 0, Math.min(1, dt * 10));
    if (walkBlend > 0.01) walkPhase += dt * 11.5;

    exhaleTimer = Math.max(0, exhaleTimer - dt);
    ashFlickTimer = Math.max(0, ashFlickTimer - dt);
    nodTimer = Math.max(0, nodTimer - dt);

    // Breathing + inhale lift + bouncy toy walk hop
    const breath = Math.sin(elapsed * 1.65 + idleOffset) * 0.012;
    const inhaleLift = isPuffing ? easePuff * 0.022 : 0;
    const walkHop = Math.abs(Math.sin(walkPhase)) * 0.065 * walkBlend;
    bodyGroup.position.y = breath * (1 - walkBlend) + inhaleLift + walkHop;
    bodyGroup.rotation.z = Math.sin(walkPhase) * 0.055 * walkBlend;
    const targetLeanX = isLighting ? -0.07 : isPuffing ? -0.04 * easePuff : 0;
    bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, targetLeanX, Math.min(1, dt * 6));

    // Legs
    const legSwing = Math.sin(walkPhase) * 0.58 * walkBlend;
    legPivots[0].rotation.x = legSwing;
    legPivots[1].rotation.x = -legSwing;

    // Left arm (wind-shield when lighting, swing when walking, resting when still)
    const lightBlend = isLighting ? Math.sin((flameTimer / 0.92) * Math.PI) : 0;
    const leftBaseX = THREE.MathUtils.lerp(0, -0.55 - legSwing * 0.65, walkBlend);
    leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftBaseX, 0.78, lightBlend);
    leftArmPivot.rotation.z = THREE.MathUtils.lerp(0, -0.45, lightBlend);

    // Head
    const gentleLook = Math.sin(elapsed * 0.42 + idleOffset) * 0.1 * (1 - walkBlend);
    const exhaleProgress = exhaleTimer > 0 ? 1 - exhaleTimer / exhaleDuration : 0;
    const exhalePitch =
      exhaleTimer > 0 ? Math.sin(Math.pow(exhaleProgress, 0.72) * Math.PI) * 0.26 : 0;
    const nodPitch = nodTimer > 0 ? -Math.sin((nodTimer / 0.65) * Math.PI) * 0.28 : 0;
    const drawDip = isLighting ? -0.14 * lightBlend : -0.08 * easePuff;

    headPivot.rotation.y = THREE.MathUtils.lerp(gentleLook, -0.06, easePuff);
    headPivot.rotation.x = exhalePitch + nodPitch + drawDip;

    // Right arm + wrist flick
    const ashFlick =
      ashFlickTimer > 0 ? Math.sin((ashFlickTimer / 0.48) * Math.PI * 4) * 0.28 : 0;

    rightArmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.52, easePuff);
    rightArmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.26, easePuff);
    rightArmPivot.rotation.y = THREE.MathUtils.lerp(0, 0.28, easePuff);
    forearmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.25, easePuff) + ashFlick;
    forearmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.46, easePuff) + ashFlick * 0.5;

    if (isStickOrCigar) {
      const targetCig = currentItem === 'cigar' ? cigarGroup : cigGroup;
      targetCig.rotation.x = THREE.MathUtils.lerp(-0.9, -2.18, easePuff);
      targetCig.rotation.z = THREE.MathUtils.lerp(-0.45, -0.68, easePuff);
    }

    // Lighter flame
    if (flameTimer > 0 && isStickOrCigar) {
      flameTimer = Math.max(0, flameTimer - dt);
      const life = Math.sin((flameTimer / 0.92) * Math.PI);
      const dance = 0.85 + Math.sin(elapsed * 42) * 0.18;
      if (currentItem === 'cigar' && flameGroup.parent !== cigarGroup) {
        cigarGroup.add(flameGroup);
        flameGroup.position.y = 0.26;
      } else if (currentItem !== 'cigar' && flameGroup.parent !== cigGroup) {
        cigGroup.add(flameGroup);
        flameGroup.position.y = emberMesh.position.y + 0.025;
      }
      flameGroup.visible = true;
      flameGroup.scale.set(life * dance, life * (0.9 + Math.cos(elapsed * 36) * 0.22), life * dance);
      flameLight.intensity = 3.1 * life * dance;
    } else {
      flameTimer = 0;
      flameGroup.visible = false;
      flameLight.intensity = 0;
    }

    // Ember / LED glow
    const flicker = 0.9 + Math.sin(elapsed * 20 + idleOffset) * 0.1;
    const drawIntensity = isPuffing ? 5.6 * flicker : isLighting ? 3.5 * flicker : 1.05 * flicker;
    emberMat.emissiveIntensity = THREE.MathUtils.lerp(
      emberMat.emissiveIntensity,
      drawIntensity,
      Math.min(1, dt * 8)
    );
    const activeEmberColor =
      currentItem === 'menthol'
        ? isPuffing
          ? new THREE.Color('#66f5d5')
          : new THREE.Color('#ff6a33')
        : isPuffing
          ? new THREE.Color('#ff7b29')
          : new THREE.Color('#ff4a12');
    emberMat.emissive.lerp(activeEmberColor, Math.min(1, dt * 6));
    emberLight.color.copy(emberMat.emissive);
    emberLight.intensity = isPuffing ? 1.55 * flicker : 0.22;

    cigarEmberMat.emissiveIntensity = THREE.MathUtils.lerp(
      cigarEmberMat.emissiveIntensity,
      isPuffing ? 6.2 * flicker : 1.3 * flicker,
      Math.min(1, dt * 8)
    );
    cigarLight.intensity = isPuffing ? 1.8 * flicker : 0.3;

    vapeLedMat.emissiveIntensity = isPuffing ? 5.2 : 1.2 + Math.sin(elapsed * 3) * 0.25;
    vapeLight.intensity = isPuffing ? 1.6 : 0.18;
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
 * Matching 1st-person blocky toy hand + 6 item skills attached to camera space.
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
  sleeve.rotation.set(0.2, 0.25, 0);
  handPivot.add(sleeve);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), skinMat);
  hand.position.set(0.02, -0.02, 0.02);
  handPivot.add(hand);

  // Classic / Menthol stick (filter near +Z, ember forward -Z!)
  const cigGroup = new THREE.Group();
  cigGroup.position.set(-0.04, 0.045, -0.05);
  cigGroup.rotation.set(-1.12, 0.12, 0.24);
  handPivot.add(cigGroup);

  const filterMat = matte('#dfb07a', 0.8);
  const filterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 10), filterMat);
  filterMesh.position.y = 0.03;
  cigGroup.add(filterMesh);

  const mintRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0158, 0.0158, 0.014, 10),
    matte('#6ee6c8', 0.5)
  );
  mintRing.position.y = 0.05;
  mintRing.visible = false;
  cigGroup.add(mintRing);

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
    roughness: 0.45,
  });
  const emberMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.024, 10), emberMat);
  emberMesh.position.y = 0.228;
  cigGroup.add(emberMesh);

  const emberLight = new THREE.PointLight('#ff6a22', 0.35, 1.8, 2);
  emberLight.position.set(0, 0.24, 0);
  cigGroup.add(emberLight);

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

  // Vape
  const vapeGroup = new THREE.Group();
  vapeGroup.position.set(-0.04, 0.03, -0.06);
  vapeGroup.rotation.set(-0.35, 0.15, 0.18);
  vapeGroup.visible = false;
  handPivot.add(vapeGroup);

  const vapeBody = new THREE.Mesh(
    new RoundedBoxGeometry(0.068, 0.19, 0.036, 3, 0.014),
    matte('#363b4d', 0.35)
  );
  const vapeLedMat = new THREE.MeshStandardMaterial({
    color: '#6ce8ff',
    emissive: new THREE.Color('#42d4ff'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const vapeLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.06, 0.038), vapeLedMat);
  vapeGroup.add(vapeBody, vapeLed);

  // Cigar
  const cigarGroup = new THREE.Group();
  cigarGroup.position.set(-0.04, 0.045, -0.05);
  cigarGroup.rotation.set(-1.12, 0.12, 0.24);
  cigarGroup.visible = false;
  handPivot.add(cigarGroup);

  const cigarBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.024, 0.22, 12),
    matte('#6e4429', 0.82)
  );
  cigarBody.position.y = 0.11;
  const cigarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0275, 0.0275, 0.024, 12),
    new THREE.MeshStandardMaterial({ color: '#e3b856', roughness: 0.35, metalness: 0.45 })
  );
  cigarBand.position.y = 0.06;
  const cigarEmberMat = new THREE.MeshStandardMaterial({
    color: '#ff4818',
    emissive: new THREE.Color('#ff3b10'),
    emissiveIntensity: 1.4,
    roughness: 0.45,
  });
  const cigarEmber = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 12), cigarEmberMat);
  cigarEmber.position.y = 0.23;
  cigarGroup.add(cigarBody, cigarBand, cigarEmber);

  // Lollipop
  const lollipopGroup = new THREE.Group();
  lollipopGroup.position.set(-0.04, 0.03, -0.06);
  lollipopGroup.rotation.set(-0.35, 0.1, 0.18);
  lollipopGroup.visible = false;
  handPivot.add(lollipopGroup);

  const lolliStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8),
    matte('#f8f6f2', 0.6)
  );
  lolliStick.position.y = 0.05;
  const lolliCandy = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), matte('#ff8fb1', 0.28));
  lolliCandy.position.y = 0.15;
  lollipopGroup.add(lolliStick, lolliCandy);

  // Coffee Mug
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-0.04, 0.02, -0.07);
  coffeeGroup.visible = false;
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

  let currentItem = 'classic';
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
      currentItem = normalizeItem(opts.item);
      const isStick = currentItem === 'classic' || currentItem === 'menthol';
      cigGroup.visible = isStick;
      vapeGroup.visible = currentItem === 'vape';
      cigarGroup.visible = currentItem === 'cigar';
      lollipopGroup.visible = currentItem === 'lollipop';
      coffeeGroup.visible = currentItem === 'coffee';
      filterMat.color.set(currentItem === 'menthol' ? '#f2f7f5' : '#dfb07a');
      mintRing.visible = currentItem === 'menthol';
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
    if (currentItem === 'cigar') return cigarEmber.getWorldPosition(target);
    if (currentItem === 'vape') return vapeLed.getWorldPosition(target);
    if (currentItem === 'lollipop') return lolliCandy.getWorldPosition(target);
    return emberMesh.getWorldPosition(target);
  }
  function getMugTopWorldPos(target = new THREE.Vector3()) {
    return mugCoffee.getWorldPosition(target);
  }

  function update(dt, elapsed, isPuffing) {
    const isStickOrCigar =
      currentItem === 'classic' || currentItem === 'menthol' || currentItem === 'cigar';
    const isLighting = fpFlameTimer > 0 && isStickOrCigar;
    const target = isPuffing || isLighting ? 1 : 0;
    const rate = target > puffProgress ? 4.8 : 3.8;
    puffProgress = THREE.MathUtils.lerp(puffProgress, target, Math.min(1, dt * rate));
    const ease = puffProgress * puffProgress * (3 - 2 * puffProgress);

    fpAshFlickTimer = Math.max(0, fpAshFlickTimer - dt);
    const ashFlick =
      fpAshFlickTimer > 0 ? Math.sin((fpAshFlickTimer / 0.48) * Math.PI * 4) * 0.22 : 0;

    const bobX = Math.sin(elapsed * 1.3) * 0.008;
    const bobY = Math.cos(elapsed * 1.8) * 0.008;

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
    if (isStickOrCigar) {
      const targetCig = currentItem === 'cigar' ? cigarGroup : cigGroup;
      targetCig.rotation.x = THREE.MathUtils.lerp(-1.12, -1.52, ease);
      targetCig.rotation.z = THREE.MathUtils.lerp(0.24, 0.06, ease);
    }

    const flicker = 0.9 + Math.sin(elapsed * 20) * 0.1;
    emberMat.emissiveIntensity = THREE.MathUtils.lerp(
      emberMat.emissiveIntensity,
      isPuffing ? 5.8 * flicker : isLighting ? 3.5 * flicker : 1.15 * flicker,
      Math.min(1, dt * 8)
    );
    emberMat.emissive.lerp(
      currentItem === 'menthol' && isPuffing
        ? new THREE.Color('#66f5d5')
        : isPuffing
          ? new THREE.Color('#ff7b29')
          : new THREE.Color('#ff4a12'),
      Math.min(1, dt * 6)
    );
    emberLight.intensity = isPuffing ? 1.6 * flicker : 0.28;
    cigarEmberMat.emissiveIntensity = isPuffing ? 6.2 * flicker : 1.4 * flicker;
    vapeLedMat.emissiveIntensity = isPuffing ? 5.2 : 1.3;

    if (fpFlameTimer > 0 && isStickOrCigar) {
      fpFlameTimer = Math.max(0, fpFlameTimer - dt);
      const life = Math.sin((fpFlameTimer / 0.92) * Math.PI);
      const dance = 0.85 + Math.sin(elapsed * 44) * 0.18;
      if (currentItem === 'cigar' && fpFlameGroup.parent !== cigarGroup) {
        cigarGroup.add(fpFlameGroup);
        fpFlameGroup.position.y = 0.245;
      } else if (currentItem !== 'cigar' && fpFlameGroup.parent !== cigGroup) {
        cigGroup.add(fpFlameGroup);
        fpFlameGroup.position.y = emberMesh.position.y + 0.022;
      }
      fpFlameGroup.visible = true;
      fpFlameGroup.scale.set(life * dance, life * (0.92 + Math.cos(elapsed * 38) * 0.2), life * dance);
      fpFlameLight.intensity = 2.9 * life * dance;
    } else {
      fpFlameTimer = 0;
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
