import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const SPECIES_COLORS = {
  bear: { fur: '#d9a474', muzzle: '#f5dfc8', innerEar: '#c2885c', nose: '#3b2b24' },
  cat: { fur: '#ebb176', muzzle: '#faecd9', innerEar: '#f3acb6', nose: '#e88b96' },
  bunny: { fur: '#f4f0eb', muzzle: '#ffffff', innerEar: '#f5b8c5', nose: '#ee8f9f' },
  shiba: { fur: '#dfa15c', muzzle: '#faf1e1', innerEar: '#c98849', nose: '#2d2522' },
  duck: { fur: '#f7dc79', muzzle: '#f79c4c', innerEar: '#f7dc79', nose: '#f79c4c' },
  ghost: { fur: '#f3f6ff', muzzle: '#ffffff', innerEar: '#e3eaff', nose: '#2d2b38' },
};

function darkenHex(hex, amount = 0.1) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0.03, -amount);
  return c;
}

function normalizeItem(id) {
  if (!id || id === 'cigarette') return 'classic';
  return id;
}

/**
 * Adorable Stylized 3D Mascot Avatar (Bear, Cat, Bunny, Shiba, Duck, Ghost)
 * with bouncy species ears/tails, cozy oversized outfits, and 6 item skills!
 */
export function createBlockyAvatar(config) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const vinyl = (color, roughness = 0.56, metalness = 0.02) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const initialSpecies = SPECIES_COLORS[config.species] ? config.species : 'bear';
  const spPalette = SPECIES_COLORS[initialSpecies];

  const furMat = vinyl(spPalette.fur, 0.62);
  const muzzleMat = vinyl(spPalette.muzzle, 0.64);
  const innerEarMat = vinyl(spPalette.innerEar, 0.68);
  const noseMat = vinyl(spPalette.nose, 0.35);
  const hoodieMat = vinyl(config.hoodieColor || '#84b7df', 0.62);
  const hoodieShadowMat = vinyl(darkenHex(config.hoodieColor || '#84b7df', 0.09), 0.66);
  const sleeveMat = vinyl(config.hoodieColor || '#84b7df', 0.62);
  const cuffMat = vinyl('#f3efe8', 0.68);
  const scarfMat = vinyl('#f4ece0', 0.72);
  const hatMat = vinyl(config.hatColor || config.hoodieColor || '#7eb2db', 0.6);
  const blushMat = vinyl('#f49a9e', 0.65);
  const pantsMat = vinyl(config.pantsColor || '#455168', 0.7);
  const soleMat = vinyl('#f8f6f2', 0.6);
  const eyeMat = vinyl('#211e2b', 0.18, 0.08);
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  // --- Standard Mascot Lower Body (Legs + Sneakers) ---
  const legsGroup = new THREE.Group();
  bodyGroup.add(legsGroup);

  const legPivots = [];
  const legGeo = new THREE.CapsuleGeometry(0.115, 0.18, 8, 14);
  const shoeUpperGeo = new RoundedBoxGeometry(0.24, 0.11, 0.33, 4, 0.05);
  const soleGeo = new RoundedBoxGeometry(0.255, 0.05, 0.35, 3, 0.025);
  const toeCapGeo = new THREE.SphereGeometry(0.102, 12, 10);

  for (const side of [-1, 1]) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.15, 0.48, 0);
    legsGroup.add(legPivot);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(0, -0.18, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    legPivot.add(leg);

    const shoe = new THREE.Mesh(shoeUpperGeo, hoodieMat);
    shoe.position.set(0, -0.39, -0.045);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const toeCap = new THREE.Mesh(toeCapGeo, soleMat);
    toeCap.scale.set(1.02, 0.52, 0.75);
    toeCap.position.set(0, -0.4, -0.165);
    legPivot.add(toeCap);

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.45, -0.045);
    sole.castShadow = true;
    legPivot.add(sole);

    legPivots.push(legPivot);
  }

  // --- Ghost Floating Cloak Skirt (visible only when species === 'ghost') ---
  const ghostSkirtGroup = new THREE.Group();
  const ghostMat = new THREE.MeshStandardMaterial({
    color: '#f3f6ff',
    emissive: new THREE.Color('#9ab6ff'),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    transparent: true,
    opacity: 0.94,
  });
  const ghostBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.84, 22), ghostMat);
  ghostBody.position.set(0, 0.64, 0);
  ghostBody.castShadow = true;
  ghostSkirtGroup.add(ghostBody);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const scallop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), ghostMat);
    scallop.position.set(Math.cos(a) * 0.29, 0.22, Math.sin(a) * 0.29);
    ghostSkirtGroup.add(scallop);
  }
  ghostSkirtGroup.visible = false;
  bodyGroup.add(ghostSkirtGroup);

  // --- Cozy Chubby Mascot Torso & Outfits ---
  const clothingGroup = new THREE.Group();
  bodyGroup.add(clothingGroup);

  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.56, 0.48, 5, 0.19), hoodieMat);
  torso.position.set(0, 0.74, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  clothingGroup.add(torso);

  const lowerHem = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.1, 0.49, 4, 0.05), hoodieShadowMat);
  lowerHem.position.set(0, 0.5, 0);
  clothingGroup.add(lowerHem);

  const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.16, 0.08, 3, 0.035), hoodieShadowMat);
  pocket.position.set(0, 0.63, -0.22);
  clothingGroup.add(pocket);

  // Outfit 1: Plump Hood
  const hoodStyleGroup = new THREE.Group();
  const hoodBack = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.23, 0.24, 5, 0.11), hoodieShadowMat);
  hoodBack.position.set(0, 0.94, 0.21);
  hoodBack.rotation.x = 0.28;
  hoodBack.castShadow = true;
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 10, 22), hoodieMat);
  hoodCollar.rotation.x = Math.PI / 2;
  hoodCollar.position.set(0, 1.01, 0.02);
  hoodStyleGroup.add(hoodBack, hoodCollar);
  clothingGroup.add(hoodStyleGroup);

  // Outfit 2: Cozy Scarf
  const scarfStyleGroup = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.085, 12, 24), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 1.02, 0.01);
  scarfRing.castShadow = true;
  const scarfTail = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.34, 0.09, 4, 0.045), scarfMat);
  scarfTail.position.set(0.11, 0.83, 0.25);
  scarfTail.rotation.set(0.14, 0, -0.1);
  scarfTail.castShadow = true;
  scarfStyleGroup.add(scarfRing, scarfTail);
  scarfStyleGroup.visible = false;
  clothingGroup.add(scarfStyleGroup);

  // Outfit 3: Varsity Jacket
  const jacketStyleGroup = new THREE.Group();
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 10, 22), cuffMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.set(0, 1.02, 0);
  const hemTrim = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.085, 0.5, 3, 0.04), cuffMat);
  hemTrim.position.set(0, 0.5, 0);
  jacketStyleGroup.add(collarTrim, hemTrim);
  jacketStyleGroup.visible = false;
  clothingGroup.add(jacketStyleGroup);

  // --- Species Animated Tails (on lower back +Z — huge charm in 3rd-person back view!) ---
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.52, 0.25);
  bodyGroup.add(tailPivot);

  // Round pom tail (Bear / Bunny)
  const roundTail = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), furMat);
  roundTail.position.set(0, 0.02, 0.05);
  roundTail.castShadow = true;
  tailPivot.add(roundTail);

  // Long curved cat tail
  const catTailGroup = new THREE.Group();
  const ct1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.22, 6, 12), furMat);
  ct1.position.set(0, 0.07, 0.12);
  ct1.rotation.x = 0.82;
  ct1.castShadow = true;
  const ct2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.16, 6, 12), muzzleMat);
  ct2.position.set(0, 0.21, 0.22);
  ct2.rotation.x = 0.2;
  catTailGroup.add(ct1, ct2);
  tailPivot.add(catTailGroup);

  // Curled fluffy Shiba tail
  const shibaTail = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.055, 10, 18, Math.PI * 1.4), furMat);
  shibaTail.position.set(0, 0.12, 0.08);
  shibaTail.rotation.set(0.2, Math.PI / 2, 0.5);
  shibaTail.castShadow = true;
  tailPivot.add(shibaTail);

  // Cheeky Duck tail feathers
  const duckTail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 10), furMat);
  duckTail.position.set(0, 0.06, 0.08);
  duckTail.rotation.x = 1.05;
  tailPivot.add(duckTail);

  // --- Adorable Chubby Mascot Head ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.05, 0);
  bodyGroup.add(headPivot);

  // Soft plush rounded mascot head (big, round, lovable!)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), furMat);
  head.scale.set(1.08, 0.94, 0.98);
  head.position.y = 0.3;
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Cute glossy eyes + shine + blush cheeks (-Z front)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), eyeMat);
    eye.scale.set(0.88, 1.12, 0.65);
    eye.position.set(side * 0.13, 0.31, -0.305);
    headPivot.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), shineMat);
    shine.position.set(side * 0.13 - 0.012, 0.326, -0.328);
    headPivot.add(shine);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), blushMat);
    blush.scale.set(1.3, 0.62, 0.35);
    blush.position.set(side * 0.205, 0.245, -0.285);
    headPivot.add(blush);
  }

  // --- Species Snouts / Bills (Front -Z) ---
  const mammalMuzzleGroup = new THREE.Group();
  const muzzleOval = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), muzzleMat);
  muzzleOval.scale.set(1.25, 0.82, 0.72);
  muzzleOval.position.set(0, 0.225, -0.31);
  const buttonNose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), noseMat);
  buttonNose.scale.set(1.2, 0.85, 0.75);
  buttonNose.position.set(0, 0.255, -0.382);
  mammalMuzzleGroup.add(muzzleOval, buttonNose);
  headPivot.add(mammalMuzzleGroup);

  const duckBillGroup = new THREE.Group();
  const bill = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.085, 0.16, 4, 0.04), muzzleMat);
  bill.position.set(0, 0.225, -0.355);
  bill.castShadow = true;
  duckBillGroup.add(bill);
  headPivot.add(duckBillGroup);

  // --- Species Ears (Animated gently!) ---
  const earsPivot = new THREE.Group();
  headPivot.add(earsPivot);

  // 1. Bear Round Ears
  const bearEarsGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), furMat);
    outer.scale.set(1, 1, 0.65);
    outer.position.set(side * 0.255, 0.565, 0.0);
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), innerEarMat);
    inner.scale.set(1, 1, 0.55);
    inner.position.set(side * 0.255, 0.56, -0.042);
    bearEarsGroup.add(outer, inner);
  }
  earsPivot.add(bearEarsGroup);

  // 2. Cat Pointy Ears
  const catEarsSpeciesGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.22, 4), furMat);
    outer.position.set(side * 0.215, 0.6, 0.01);
    outer.rotation.set(0, Math.PI / 4, -side * 0.24);
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.13, 4), innerEarMat);
    inner.position.set(side * 0.215, 0.59, -0.02);
    inner.rotation.set(0, Math.PI / 4, -side * 0.24);
    catEarsSpeciesGroup.add(outer, inner);
  }
  earsPivot.add(catEarsSpeciesGroup);

  // 3. Tall Bouncy Bunny Ears!
  const bunnyEarsGroup = new THREE.Group();
  const bunnyEarPivots = [];
  for (const side of [-1, 1]) {
    const ep = new THREE.Group();
    ep.position.set(side * 0.14, 0.58, 0.02);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 8, 14), furMat);
    ear.scale.set(1.0, 1.0, 0.65);
    ear.position.set(0, 0.18, 0);
    ear.rotation.z = -side * 0.14;
    ear.castShadow = true;
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.2, 6, 10), innerEarMat);
    inner.scale.set(1.0, 1.0, 0.5);
    inner.position.set(0, 0.17, -0.03);
    inner.rotation.z = -side * 0.14;
    ep.add(ear, inner);
    bunnyEarsGroup.add(ep);
    bunnyEarPivots.push(ep);
  }
  earsPivot.add(bunnyEarsGroup);

  // 4. Shiba Dog Ears + Fluffy Cheeks
  const shibaEarsGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), furMat);
    outer.position.set(side * 0.23, 0.585, 0.02);
    outer.rotation.set(0.12, Math.PI / 4, -side * 0.34);
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), muzzleMat);
    inner.position.set(side * 0.23, 0.575, -0.015);
    inner.rotation.set(0.12, Math.PI / 4, -side * 0.34);
    shibaEarsGroup.add(outer, inner);
  }
  earsPivot.add(shibaEarsGroup);

  // 5. Duck Cute Feather Tuft on top of head
  const duckTuftGroup = new THREE.Group();
  const tuft1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.1, 6, 10), furMat);
  tuft1.position.set(-0.02, 0.64, 0.0);
  tuft1.rotation.z = 0.25;
  const tuft2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.08, 6, 10), furMat);
  tuft2.position.set(0.05, 0.62, 0.02);
  tuft2.rotation.z = -0.35;
  duckTuftGroup.add(tuft1, tuft2);
  earsPivot.add(duckTuftGroup);

  // --- Hats (sit snugly on top of the mascot head!) ---
  const capGroup = new THREE.Group();
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hatMat
  );
  capDome.position.set(0, 0.42, 0);
  capDome.scale.set(1.06, 0.82, 1.02);
  capDome.castShadow = true;
  const capBrim = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.042, 0.24, 4, 0.02), hatMat);
  capBrim.position.set(0, 0.41, 0.29);
  capBrim.rotation.x = 0.08;
  capBrim.castShadow = true;
  const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), hatMat);
  capBtn.position.set(0, 0.66, 0);
  capGroup.add(capDome, capBrim, capBtn);
  headPivot.add(capGroup);

  const beanieGroup = new THREE.Group();
  const beanieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hatMat
  );
  beanieDome.position.set(0, 0.42, 0);
  beanieDome.scale.set(1.05, 0.96, 1.02);
  beanieDome.castShadow = true;
  const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.068, 12, 24), hatMat);
  beanieCuff.rotation.x = Math.PI / 2;
  beanieCuff.position.set(0, 0.42, 0);
  beanieCuff.castShadow = true;
  const beaniePom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), cuffMat);
  beaniePom.position.set(0, 0.72, 0);
  beanieGroup.add(beanieDome, beanieCuff, beaniePom);
  headPivot.add(beanieGroup);

  // --- Unlockable 3D Accessories ---
  const headphonesGroup = new THREE.Group();
  const hpBandMat = vinyl('#353946', 0.42);
  const hpPadMat = vinyl('#e8997a', 0.52);
  const hpBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.375, 0.032, 10, 26, Math.PI * 1.05),
    hpBandMat
  );
  hpBand.position.set(0, 0.33, 0.01);
  hpBand.rotation.z = -0.08;
  headphonesGroup.add(hpBand);
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.085, 16), hpBandMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.37, 0.28, 0.01);
    cup.castShadow = true;
    const accent = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.092, 14), hpPadMat);
    accent.rotation.z = Math.PI / 2;
    accent.position.set(side * 0.37, 0.28, 0.01);
    headphonesGroup.add(cup, accent);
  }
  headphonesGroup.visible = false;
  headPivot.add(headphonesGroup);

  const sunglassesGroup = new THREE.Group();
  const sgMat = vinyl('#1c1f29', 0.2, 0.15);
  const sgLeft = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.11, 0.04, 3, 0.02), sgMat);
  sgLeft.position.set(-0.135, 0.31, -0.335);
  const sgRight = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.11, 0.04, 3, 0.02), sgMat);
  sgRight.position.set(0.135, 0.31, -0.335);
  const sgBridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.035), sgMat);
  sgBridge.position.set(0, 0.32, -0.335);
  sunglassesGroup.add(sgLeft, sgRight, sgBridge);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.35), sgMat);
    arm.position.set(side * 0.335, 0.32, -0.14);
    sunglassesGroup.add(arm);
  }
  sunglassesGroup.visible = false;
  headPivot.add(sunglassesGroup);

  // Unlockable Cat-Ears Headband Accessory (golden crown/ears accent!)
  const catEarsAccGroup = new THREE.Group();
  const crownMat = vinyl('#f5cf64', 0.32, 0.35);
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.1, 8), crownMat);
  crownBase.position.set(0, 0.67, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.085, 4), crownMat);
    tip.position.set(Math.cos(a) * 0.11, 0.74, Math.sin(a) * 0.11);
    catEarsAccGroup.add(tip);
  }
  catEarsAccGroup.add(crownBase);
  catEarsAccGroup.visible = false;
  headPivot.add(catEarsAccGroup);

  // --- Seamless Chubby Mascot Arms (Rounded Paws!) ---
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.33, 0.9, 0.0);
  bodyGroup.add(leftArmPivot);

  const shoulderGeo = new THREE.SphereGeometry(0.115, 14, 12);
  const leftShoulder = new THREE.Mesh(shoulderGeo, sleeveMat);
  leftShoulder.castShadow = true;
  leftArmPivot.add(leftShoulder);

  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 8, 14), sleeveMat);
  leftSleeve.position.set(-0.02, -0.13, -0.12);
  leftSleeve.rotation.set(0.68, 0, 0.12);
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);

  const leftPaw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), furMat);
  leftPaw.position.set(-0.04, -0.25, -0.25);
  leftPaw.castShadow = true;
  leftArmPivot.add(leftPaw);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.33, 0.9, 0.0);
  bodyGroup.add(rightArmPivot);

  const rightShoulder = new THREE.Mesh(shoulderGeo, sleeveMat);
  rightShoulder.castShadow = true;
  rightArmPivot.add(rightShoulder);

  const rightUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 8, 14), sleeveMat);
  rightUpper.position.set(0.05, -0.1, -0.06);
  rightUpper.rotation.set(0.42, 0, -0.24);
  rightUpper.castShadow = true;
  rightArmPivot.add(rightUpper);

  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0.1, -0.19, -0.12);
  rightArmPivot.add(forearmPivot);

  const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 12), sleeveMat);
  forearmPivot.add(elbowSphere);

  const rightForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.15, 8, 14), sleeveMat);
  rightForearm.position.set(0.0, 0.08, -0.06);
  rightForearm.rotation.x = -0.52;
  rightForearm.castShadow = true;
  forearmPivot.add(rightForearm);

  const rightPaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), furMat);
  rightPaw.position.set(0.0, 0.2, -0.14);
  rightPaw.castShadow = true;
  forearmPivot.add(rightPaw);

  // =========================================================================
  // 6 HELD ITEM SKILLS
  // =========================================================================
  const itemMount = new THREE.Group();
  itemMount.position.set(0.0, 0.23, -0.15);
  forearmPivot.add(itemMount);

  // 1 & 2. Stick Cigarette (Classic & Menthol)
  const cigGroup = new THREE.Group();
  cigGroup.rotation.set(-0.92, 0.08, -0.42);
  itemMount.add(cigGroup);

  const filterMat = vinyl('#dfb07a', 0.78);
  const filterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.065, 10), filterMat);
  filterMesh.position.y = 0.03;
  cigGroup.add(filterMesh);

  const mintRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0168, 0.0168, 0.014, 10),
    vinyl('#6ee6c8', 0.5)
  );
  mintRing.position.y = 0.052;
  mintRing.visible = false;
  cigGroup.add(mintRing);

  const paperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0155, 0.0155, 0.16, 10),
    vinyl('#f8f6f2', 0.75)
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

  const emberLight = new THREE.PointLight('#ff6a22', 0.25, 2.5, 1.8);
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
    vinyl('#363b4d', 0.35, 0.25)
  );
  vapeBody.position.y = 0.06;
  const vapeMouthpiece = new THREE.Mesh(
    new RoundedBoxGeometry(0.048, 0.045, 0.028, 2, 0.008),
    vinyl('#1d202b', 0.3)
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
  cigarGroup.rotation.set(-0.92, 0.08, -0.42);
  cigarGroup.visible = false;
  itemMount.add(cigarGroup);

  const cigarBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.026, 0.23, 12),
    vinyl('#6e4429', 0.82)
  );
  cigarBody.position.y = 0.115;
  const cigarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0295, 0.0295, 0.026, 12),
    vinyl('#e3b856', 0.35, 0.45)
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
    vinyl('#f8f6f2', 0.6)
  );
  lolliStick.position.y = 0.06;
  const lolliCandy = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), vinyl('#ff8fb1', 0.25));
  lolliCandy.position.y = 0.17;
  const lolliRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 8, 18),
    vinyl('#fff3b8', 0.35)
  );
  lolliRing.rotation.x = Math.PI / 2;
  lolliRing.position.y = 0.17;
  lollipopGroup.add(lolliStick, lolliCandy, lolliRing);

  // 6. Coffee Mug
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-0.02, 0.02, -0.06);
  coffeeGroup.visible = false;
  itemMount.add(coffeeGroup);

  const mugMat = vinyl('#ebd896', 0.42);
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.19, 16), mugMat);
  mugBody.castShadow = true;
  coffeeGroup.add(mugBody);
  const mugCoffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.02, 16),
    vinyl('#4a3126', 0.22)
  );
  mugCoffee.position.y = 0.088;
  coffeeGroup.add(mugCoffee);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16, Math.PI * 1.15), mugMat);
  mugHandle.position.set(0.09, 0, 0);
  mugHandle.rotation.z = -Math.PI * 0.55;
  coffeeGroup.add(mugHandle);

  // --- State ---
  let currentSpecies = initialSpecies;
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
  mouthAnchor.position.set(0, 0.23, -0.38);
  headPivot.add(mouthAnchor);

  const headTopAnchor = new THREE.Object3D();
  headTopAnchor.position.set(0, 0.96, 0);
  headPivot.add(headTopAnchor);

  function syncSpecies() {
    const pal = SPECIES_COLORS[currentSpecies] || SPECIES_COLORS.bear;
    furMat.color.set(pal.fur);
    muzzleMat.color.set(pal.muzzle);
    innerEarMat.color.set(pal.innerEar);
    noseMat.color.set(pal.nose);

    const isGhost = currentSpecies === 'ghost';
    legsGroup.visible = !isGhost;
    clothingGroup.visible = !isGhost;
    ghostSkirtGroup.visible = isGhost;

    // Ears
    bearEarsGroup.visible = currentSpecies === 'bear';
    catEarsSpeciesGroup.visible = currentSpecies === 'cat';
    bunnyEarsGroup.visible = currentSpecies === 'bunny';
    shibaEarsGroup.visible = currentSpecies === 'shiba';
    duckTuftGroup.visible = currentSpecies === 'duck';

    // Muzzle / bill
    mammalMuzzleGroup.visible =
      currentSpecies === 'bear' ||
      currentSpecies === 'cat' ||
      currentSpecies === 'bunny' ||
      currentSpecies === 'shiba';
    duckBillGroup.visible = currentSpecies === 'duck';

    // Tails
    tailPivot.visible = !isGhost;
    roundTail.visible = currentSpecies === 'bear' || currentSpecies === 'bunny';
    catTailGroup.visible = currentSpecies === 'cat';
    shibaTail.visible = currentSpecies === 'shiba';
    duckTail.visible = currentSpecies === 'duck';

    // Ghost sleeves match luminous white
    if (isGhost) {
      sleeveMat.color.set('#f3f6ff');
    } else {
      syncOutfitMaterials();
    }

    // Bunny ears sit taller so raise nameplate anchor slightly
    headTopAnchor.position.y = currentSpecies === 'bunny' ? 1.12 : 0.95;
  }

  function syncOutfitMaterials() {
    hoodStyleGroup.visible = currentOutfit === 'hoodie';
    scarfStyleGroup.visible = currentOutfit === 'scarf';
    jacketStyleGroup.visible = currentOutfit === 'jacket';
    if (currentSpecies === 'ghost') {
      sleeveMat.color.set('#f3f6ff');
    } else {
      sleeveMat.color.set(currentOutfit === 'jacket' ? '#f4f1ea' : currentTopHex);
    }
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
    if (opts.species && SPECIES_COLORS[opts.species]) {
      currentSpecies = opts.species;
    }
    if (opts.hoodieColor) {
      currentTopHex = opts.hoodieColor;
      hoodieMat.color.set(opts.hoodieColor);
      hoodieShadowMat.color.copy(darkenHex(opts.hoodieColor, 0.09));
    }
    if (opts.outfitType) currentOutfit = opts.outfitType;
    syncOutfitMaterials();
    syncSpecies();

    if (opts.pantsColor) pantsMat.color.set(opts.pantsColor);
    if (opts.hatColor) hatMat.color.set(opts.hatColor);
    if (opts.hatType) {
      capGroup.visible = opts.hatType === 'cap';
      beanieGroup.visible = opts.hatType === 'beanie';
    }
    if (opts.item) {
      currentItem = normalizeItem(opts.item);
      syncItemVisibility();
    }
    if (opts.accessory !== undefined) {
      headphonesGroup.visible = opts.accessory === 'headphones';
      sunglassesGroup.visible = opts.accessory === 'sunglasses';
      catEarsAccGroup.visible = opts.accessory === 'catEars';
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
    species: initialSpecies,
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
    const isGhost = currentSpecies === 'ghost';

    const targetPuff = isPuffing || isLighting ? 1 : 0;
    const armRate = targetPuff > puffProgress ? 5.2 : 4.2;
    puffProgress = THREE.MathUtils.lerp(puffProgress, targetPuff, Math.min(1, dt * armRate));
    const easePuff = puffProgress * puffProgress * (3 - 2 * puffProgress);

    walkBlend = THREE.MathUtils.lerp(walkBlend, isWalking ? 1 : 0, Math.min(1, dt * 10));
    if (walkBlend > 0.01) walkPhase += dt * 11.5;

    exhaleTimer = Math.max(0, exhaleTimer - dt);
    ashFlickTimer = Math.max(0, ashFlickTimer - dt);
    nodTimer = Math.max(0, nodTimer - dt);

    // Breathing / Ghost floating bob / Bouncy mascot walk hop
    const breath = Math.sin(elapsed * 1.65 + idleOffset) * 0.012;
    const ghostFloat = isGhost ? 0.08 + Math.sin(elapsed * 2.2 + idleOffset) * 0.055 : 0;
    const inhaleLift = isPuffing ? easePuff * 0.022 : 0;
    const walkHop = !isGhost ? Math.abs(Math.sin(walkPhase)) * 0.065 * walkBlend : 0;
    bodyGroup.position.y = (isGhost ? ghostFloat : breath * (1 - walkBlend)) + inhaleLift + walkHop;
    bodyGroup.rotation.z = Math.sin(walkPhase) * 0.05 * walkBlend;
    const targetLeanX = isLighting ? -0.07 : isPuffing ? -0.04 * easePuff : isGhost && isWalking ? -0.1 : 0;
    bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, targetLeanX, Math.min(1, dt * 6));

    // Legs
    const legSwing = Math.sin(walkPhase) * 0.56 * walkBlend;
    legPivots[0].rotation.x = legSwing;
    legPivots[1].rotation.x = -legSwing;

    // Animated species tail wag & bouncy bunny ears!
    const tailSpeed = isWalking ? 8.5 : 2.8;
    const tailAmp = isWalking ? 0.36 : 0.18;
    tailPivot.rotation.y = Math.sin(elapsed * tailSpeed + idleOffset) * tailAmp;
    if (currentSpecies === 'bunny') {
      const earBounce = Math.sin(walkPhase) * 0.16 * walkBlend + Math.sin(elapsed * 1.8 + idleOffset) * 0.04;
      bunnyEarPivots[0].rotation.x = earBounce;
      bunnyEarPivots[1].rotation.x = -earBounce * 0.7;
    }

    // Left arm
    const lightBlend = isLighting ? Math.sin((flameTimer / 0.92) * Math.PI) : 0;
    const leftBaseX = THREE.MathUtils.lerp(0, -0.52 - legSwing * 0.62, walkBlend);
    leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftBaseX, 0.78, lightBlend);
    leftArmPivot.rotation.z = THREE.MathUtils.lerp(0, -0.42, lightBlend);

    // Head
    const gentleLook = Math.sin(elapsed * 0.42 + idleOffset) * 0.09 * (1 - walkBlend);
    const exhaleProgress = exhaleTimer > 0 ? 1 - exhaleTimer / exhaleDuration : 0;
    const exhalePitch =
      exhaleTimer > 0 ? Math.sin(Math.pow(exhaleProgress, 0.72) * Math.PI) * 0.25 : 0;
    const nodPitch = nodTimer > 0 ? -Math.sin((nodTimer / 0.65) * Math.PI) * 0.28 : 0;
    const drawDip = isLighting ? -0.13 * lightBlend : -0.07 * easePuff;

    headPivot.rotation.y = THREE.MathUtils.lerp(gentleLook, -0.05, easePuff);
    headPivot.rotation.x = exhalePitch + nodPitch + drawDip;

    // Right arm + wrist flick
    const ashFlick =
      ashFlickTimer > 0 ? Math.sin((ashFlickTimer / 0.48) * Math.PI * 4) * 0.26 : 0;

    rightArmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.54, easePuff);
    rightArmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.25, easePuff);
    rightArmPivot.rotation.y = THREE.MathUtils.lerp(0, 0.28, easePuff);
    forearmPivot.rotation.x = THREE.MathUtils.lerp(0, 0.24, easePuff) + ashFlick;
    forearmPivot.rotation.z = THREE.MathUtils.lerp(0, 0.44, easePuff) + ashFlick * 0.5;

    if (isStickOrCigar) {
      const targetCig = currentItem === 'cigar' ? cigarGroup : cigGroup;
      targetCig.rotation.x = THREE.MathUtils.lerp(-0.92, -2.18, easePuff);
      targetCig.rotation.z = THREE.MathUtils.lerp(-0.42, -0.66, easePuff);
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
 * Matching 1st-person mascot paw + 6 item skills attached to camera space.
 */
export function createFirstPersonRig() {
  const group = new THREE.Group();
  const handPivot = new THREE.Group();
  group.add(handPivot);

  const vinyl = (color, roughness = 0.56, metalness = 0.02) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const sleeveMat = vinyl('#84b7df', 0.62);
  const pawMat = vinyl('#d9a474', 0.62);

  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.24, 8, 14), sleeveMat);
  sleeve.position.set(0.08, -0.07, 0.2);
  sleeve.rotation.set(Math.PI / 2 - 0.2, 0, -0.25);
  handPivot.add(sleeve);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 14), pawMat);
  hand.position.set(0.02, -0.02, 0.02);
  handPivot.add(hand);

  // Classic / Menthol stick (filter near +Z, ember forward -Z!)
  const cigGroup = new THREE.Group();
  cigGroup.position.set(-0.04, 0.045, -0.05);
  cigGroup.rotation.set(-1.12, 0.12, 0.24);
  handPivot.add(cigGroup);

  const filterMat = vinyl('#dfb07a', 0.78);
  const filterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 10), filterMat);
  filterMesh.position.y = 0.03;
  cigGroup.add(filterMesh);

  const mintRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0158, 0.0158, 0.014, 10),
    vinyl('#6ee6c8', 0.5)
  );
  mintRing.position.y = 0.05;
  mintRing.visible = false;
  cigGroup.add(mintRing);

  const paperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0145, 0.0145, 0.16, 10),
    vinyl('#f8f6f2', 0.75)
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
    vinyl('#363b4d', 0.35, 0.25)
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
    vinyl('#6e4429', 0.82)
  );
  cigarBody.position.y = 0.11;
  const cigarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0275, 0.0275, 0.024, 12),
    vinyl('#e3b856', 0.35, 0.45)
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
    vinyl('#f8f6f2', 0.6)
  );
  lolliStick.position.y = 0.05;
  const lolliCandy = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), vinyl('#ff8fb1', 0.25));
  lolliCandy.position.y = 0.15;
  lollipopGroup.add(lolliStick, lolliCandy);

  // Coffee Mug
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-0.04, 0.02, -0.07);
  coffeeGroup.visible = false;
  handPivot.add(coffeeGroup);

  const mugMat = vinyl('#ebd896', 0.42);
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.082, 0.18, 16), mugMat);
  coffeeGroup.add(mugBody);
  const mugCoffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.02, 16),
    vinyl('#4a3126', 0.22)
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
    if (opts.species && SPECIES_COLORS[opts.species]) {
      pawMat.color.set(SPECIES_COLORS[opts.species].fur);
    }
    if (opts.species === 'ghost') {
      sleeveMat.color.set('#f3f6ff');
    } else if (opts.outfitType === 'jacket') {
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
