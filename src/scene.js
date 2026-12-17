import * as THREE from 'three';

const MOOD_PRESETS = {
  sunset: {
    label: '한강 노을',
    bgUrl: './assets/bg_sunset.jpg',
    skyTop: new THREE.Color('#3b4266'),
    skyMid: new THREE.Color('#a07a8f'),
    skyBottom: new THREE.Color('#e5aa85'),
    hemiSky: new THREE.Color('#ffe0c8'),
    hemiGround: new THREE.Color('#5a5870'),
    hemiIntensity: 1.0,
    dirColor: new THREE.Color('#ffba82'),
    dirIntensity: 1.35,
    dirPos: new THREE.Vector3(8, 8, -10),
    lampIntensity: 2.3,
    tileRoughness: 0.8,
    rainOpacity: 0.0,
    snowOpacity: 0.0,
    backdropExposure: 1.0,
  },
  night: {
    label: '심야 야경',
    bgUrl: './assets/bg_night.jpg',
    skyTop: new THREE.Color('#090e1c'),
    skyMid: new THREE.Color('#131b30'),
    skyBottom: new THREE.Color('#232c45'),
    hemiSky: new THREE.Color('#6b83bd'),
    hemiGround: new THREE.Color('#1d2133'),
    hemiIntensity: 0.6,
    dirColor: new THREE.Color('#8db0f5'),
    dirIntensity: 0.55,
    dirPos: new THREE.Vector3(-8, 12, -10),
    lampIntensity: 4.8,
    tileRoughness: 0.76,
    rainOpacity: 0.0,
    snowOpacity: 0.0,
    backdropExposure: 1.04,
  },
  rainy: {
    label: '비 오는 밤',
    bgUrl: './assets/bg_rainy.jpg',
    skyTop: new THREE.Color('#1e2938'),
    skyMid: new THREE.Color('#303f52'),
    skyBottom: new THREE.Color('#47586c'),
    hemiSky: new THREE.Color('#8ea5be'),
    hemiGround: new THREE.Color('#262d38'),
    hemiIntensity: 0.7,
    dirColor: new THREE.Color('#a4bdd6'),
    dirIntensity: 0.45,
    dirPos: new THREE.Vector3(4, 14, -6),
    lampIntensity: 4.5,
    tileRoughness: 0.28,
    rainOpacity: 0.46,
    snowOpacity: 0.0,
    backdropExposure: 1.02,
  },
  ocean: {
    label: '새벽 바다',
    bgUrl: './assets/bg_ocean.jpg',
    skyTop: new THREE.Color('#6874a8'),
    skyMid: new THREE.Color('#d2a8b8'),
    skyBottom: new THREE.Color('#f7cca8'),
    hemiSky: new THREE.Color('#ffead9'),
    hemiGround: new THREE.Color('#5a6782'),
    hemiIntensity: 1.05,
    dirColor: new THREE.Color('#ffc799'),
    dirIntensity: 1.2,
    dirPos: new THREE.Vector3(-8, 7, -10),
    lampIntensity: 1.6,
    tileRoughness: 0.78,
    rainOpacity: 0.0,
    snowOpacity: 0.0,
    backdropExposure: 1.0,
  },
  snow: {
    label: '겨울 눈',
    bgUrl: './assets/bg_snow.jpg',
    skyTop: new THREE.Color('#162138'),
    skyMid: new THREE.Color('#273654'),
    skyBottom: new THREE.Color('#42516e'),
    hemiSky: new THREE.Color('#b6cce8'),
    hemiGround: new THREE.Color('#343d52'),
    hemiIntensity: 0.78,
    dirColor: new THREE.Color('#c8ddf7'),
    dirIntensity: 0.62,
    dirPos: new THREE.Vector3(6, 12, -8),
    lampIntensity: 4.8,
    tileRoughness: 0.62,
    rainOpacity: 0.0,
    snowOpacity: 0.88,
    backdropExposure: 1.02,
  },
};

export function getMoodLabel(mood, customName = '') {
  if (customName) return customName;
  return (MOOD_PRESETS[mood] || MOOD_PRESETS.sunset).label;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createConcreteTileTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#c2c5ce';
  ctx.fillRect(0, 0, size, size);

  // Subtle fine concrete grain
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 175 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 6}, 0.22)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Soft tile bevel edge border
  ctx.strokeStyle = 'rgba(72, 76, 92, 0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowHaloTexture(hexColor = '#ffcf86') {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, `rgba(255, 250, 235, 0.9)`);
  grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.45)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRooftopWorld(scene, initialMood = 'sunset') {
  const initial = MOOD_PRESETS[initialMood] || MOOD_PRESETS.sunset;

  // --- Seamless Fallback Sky Gradient Dome (behind panorama edges) ---
  const skyUniforms = {
    uTopColor: { value: initial.skyTop.clone() },
    uMidColor: { value: initial.skyMid.clone() },
    uBottomColor: { value: initial.skyBottom.clone() },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t1 = smoothstep(-0.1, 0.2, h);
        float t2 = smoothstep(0.18, 0.72, h);
        vec3 col = mix(uBottomColor, uMidColor, t1);
        col = mix(col, uTopColor, t2);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(96, 32, 24), skyMat);
  scene.add(skyDome);

  // --- Curved Panoramic Photographic Backdrop (zero distortion + smooth crossfade) ---
  const textureLoader = new THREE.TextureLoader();
  const textureCache = new Map();

  // Create a 1x1 neutral fallback texture until real image finishes loading
  const fallbackData = new Uint8Array([36, 40, 58, 255]);
  const fallbackTex = new THREE.DataTexture(fallbackData, 1, 1);
  fallbackTex.colorSpace = THREE.SRGBColorSpace;
  fallbackTex.needsUpdate = true;

  const panoRadius = 52;
  const panoThetaLength = 1.68; // ~96 deg arc (~1:1 pixel density with 46 deg vFOV)
  const panoHeight = (panoRadius * panoThetaLength) / (16 / 9); // Exact 16:9 ratio (~49.1)
  const panoThetaStart = Math.PI - panoThetaLength / 2;

  const panoUniforms = {
    uTexA: { value: fallbackTex },
    uTexB: { value: fallbackTex },
    uMix: { value: 1.0 },
    uExposure: { value: initial.backdropExposure },
  };

  const panoMat = new THREE.ShaderMaterial({
    uniforms: panoUniforms,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform float uMix;
      uniform float uExposure;
      varying vec2 vUv;
      void main() {
        // Flip U on inside of cylinder so photo left stays left
        vec2 uv = vec2(1.0 - vUv.x, vUv.y);
        vec4 colA = texture2D(uTexA, uv);
        vec4 colB = texture2D(uTexB, uv);
        vec3 col = mix(colA.rgb, colB.rgb, uMix) * uExposure;

        // Soft feather at very top/bottom/sides so edges melt into the sky dome
        float edgeX = smoothstep(0.0, 0.03, uv.x) * smoothstep(1.0, 0.97, uv.x);
        float edgeY = smoothstep(0.0, 0.04, uv.y) * smoothstep(1.0, 0.94, uv.y);
        float alpha = edgeX * edgeY;

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const panoGeo = new THREE.CylinderGeometry(
    panoRadius,
    panoRadius,
    panoHeight,
    64,
    1,
    true,
    panoThetaStart,
    panoThetaLength
  );
  const panoMesh = new THREE.Mesh(panoGeo, panoMat);
  // Align image horizon (~40% from bottom) right behind the rooftop railing & avatars
  panoMesh.position.set(0, 3.4, 0);
  scene.add(panoMesh);

  let activeTex = fallbackTex;
  let customTexture = null;
  let customObjectUrl = null;
  let crossfade = 1.0;

  function applyBackdropTexture(tex) {
    if (!tex || tex === activeTex) return;
    panoUniforms.uTexA.value = activeTex;
    panoUniforms.uTexB.value = tex;
    panoUniforms.uMix.value = 0.0;
    activeTex = tex;
    crossfade = 0.0;
  }

  function loadPresetTexture(moodKey, applyNow = false) {
    const preset = MOOD_PRESETS[moodKey];
    if (!preset) return;
    if (textureCache.has(moodKey)) {
      if (applyNow && !customTexture) applyBackdropTexture(textureCache.get(moodKey));
      return;
    }
    textureLoader.load(preset.bgUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      textureCache.set(moodKey, tex);
      if (applyNow && !customTexture && targetMoodKey === moodKey) {
        applyBackdropTexture(tex);
      }
    });
  }

  // Preload all 3 mood panoramas so switching feels instant!
  loadPresetTexture(initialMood, true);
  Object.keys(MOOD_PRESETS).forEach((k) => {
    if (k !== initialMood) loadPresetTexture(k, false);
  });

  function setCustomBackdropFile(file) {
    if (!file) return;
    if (customObjectUrl) URL.revokeObjectURL(customObjectUrl);
    customObjectUrl = URL.createObjectURL(file);
    textureLoader.load(customObjectUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      if (customTexture) customTexture.dispose();
      customTexture = tex;
      applyBackdropTexture(tex);
    });
  }

  function clearCustomBackdrop() {
    if (customObjectUrl) {
      URL.revokeObjectURL(customObjectUrl);
      customObjectUrl = null;
    }
    if (customTexture) {
      customTexture.dispose();
      customTexture = null;
    }
    const cached = textureCache.get(targetMoodKey);
    if (cached) applyBackdropTexture(cached);
    else loadPresetTexture(targetMoodKey, true);
  }

  // --- Lights ---
  const hemiLight = new THREE.HemisphereLight(
    initial.hemiSky.clone(),
    initial.hemiGround.clone(),
    initial.hemiIntensity
  );
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(initial.dirColor.clone(), initial.dirIntensity);
  dirLight.position.copy(initial.dirPos);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 34;
  dirLight.shadow.camera.left = -7;
  dirLight.shadow.camera.right = 7;
  dirLight.shadow.camera.top = 6;
  dirLight.shadow.camera.bottom = -4;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  // Soft back/front fill so avatar silhouettes stay friendly & readable
  const fillLight = new THREE.DirectionalLight('#ffd8c9', 0.36);
  fillLight.position.set(-4, 5, 8);
  scene.add(fillLight);

  // --- 3D Rooftop Terrace Foreground ---
  const rooftopGroup = new THREE.Group();
  scene.add(rooftopGroup);

  const floorBaseMat = new THREE.MeshStandardMaterial({
    color: '#888d99',
    roughness: 0.88,
    metalness: 0.05,
  });
  const floorBase = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.7, 6.2), floorBaseMat);
  floorBase.position.set(0, -0.38, 1.3);
  floorBase.receiveShadow = true;
  rooftopGroup.add(floorBase);

  const tileTex = createConcreteTileTexture();
  const tileMat = new THREE.MeshStandardMaterial({
    color: '#d4d7df',
    map: tileTex,
    roughness: initial.tileRoughness,
    metalness: 0.06,
  });
  const tileGeo = new THREE.BoxGeometry(0.94, 0.06, 0.94);
  const floorHitMeshes = [];
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -1; gz <= 3; gz++) {
      const tile = new THREE.Mesh(tileGeo, tileMat);
      tile.position.set(gx * 1.0, 0, gz * 1.0 - 0.1);
      tile.receiveShadow = true;
      tile.userData.isWalkableFloor = true;
      rooftopGroup.add(tile);
      floorHitMeshes.push(tile);
    }
  }

  // Subtle pastel destination ring when clicking/tapping floor to walk
  const walkMarkerMat = new THREE.MeshBasicMaterial({
    color: '#ffe2b8',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const walkMarker = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 28), walkMarkerMat);
  walkMarker.rotation.x = -Math.PI / 2;
  walkMarker.position.set(0, 0.042, 0);
  rooftopGroup.add(walkMarker);
  let walkMarkerTimer = 0;

  function showWalkMarker(x, z) {
    walkMarker.position.set(x, 0.042, z);
    walkMarkerTimer = 0.85;
  }

  // Prop obstacles (circle colliders) & walkable bounds
  const OBSTACLES = [
    { x: 2.55, z: -1.22, r: 0.45 }, // Lamp post
    { x: 3.12, z: -0.92, r: 0.48 }, // Standing ashtray
    { x: 4.1, z: -0.3, r: 0.95 },   // Wooden bench
    { x: -3.35, z: -1.1, r: 0.52 }, // Potted plant
    { x: -3.6, z: -0.42, r: 0.72 }, // Guestbook board
  ];

  function clampToRooftop(x, z) {
    let cx = THREE.MathUtils.clamp(x, -4.6, 4.6);
    let cz = THREE.MathUtils.clamp(z, -1.14, 2.55);
    for (const ob of OBSTACLES) {
      const dx = cx - ob.x;
      const dz = cz - ob.z;
      const dist = Math.hypot(dx, dz);
      if (dist < ob.r && dist > 0.0001) {
        cx = ob.x + (dx / dist) * ob.r;
        cz = ob.z + (dz / dist) * ob.r;
      }
    }
    cx = THREE.MathUtils.clamp(cx, -4.6, 4.6);
    cz = THREE.MathUtils.clamp(cz, -1.14, 2.55);
    return { x: cx, z: cz };
  }

  // Concrete perimeter parapet curb
  const curbMat = new THREE.MeshStandardMaterial({
    color: '#adb2be',
    roughness: 0.84,
    metalness: 0.05,
  });
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.24, 0.34), curbMat);
  frontCurb.position.set(0, 0.12, -1.65);
  frontCurb.castShadow = true;
  frontCurb.receiveShadow = true;
  rooftopGroup.add(frontCurb);

  const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 5.8), curbMat);
  leftCurb.position.set(-5.53, 0.12, 1.15);
  leftCurb.receiveShadow = true;
  rooftopGroup.add(leftCurb);

  const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 5.8), curbMat);
  rightCurb.position.set(5.53, 0.12, 1.15);
  rightCurb.receiveShadow = true;
  rooftopGroup.add(rightCurb);

  // Clean tubular metal railing
  const railMat = new THREE.MeshStandardMaterial({
    color: '#768091',
    roughness: 0.42,
    metalness: 0.4,
  });

  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 11.2, 16), railMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, 1.08, -1.65);
  topRail.castShadow = true;
  rooftopGroup.add(topRail);

  const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 11.2, 12), railMat);
  midRail.rotation.z = Math.PI / 2;
  midRail.position.set(0, 0.62, -1.65);
  rooftopGroup.add(midRail);

  const postGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.9, 12);
  for (let x = -5.4; x <= 5.45; x += 1.35) {
    const post = new THREE.Mesh(postGeo, railMat);
    post.position.set(x, 0.64, -1.65);
    post.castShadow = true;
    rooftopGroup.add(post);
  }

  const sideTopRailGeo = new THREE.CylinderGeometry(0.045, 0.045, 5.4, 16);
  const sideMidRailGeo = new THREE.CylinderGeometry(0.025, 0.025, 5.4, 12);
  for (const sideX of [-5.53, 5.53]) {
    const sTop = new THREE.Mesh(sideTopRailGeo, railMat);
    sTop.rotation.x = Math.PI / 2;
    sTop.position.set(sideX, 1.08, 1.05);
    rooftopGroup.add(sTop);

    const sMid = new THREE.Mesh(sideMidRailGeo, railMat);
    sMid.rotation.x = Math.PI / 2;
    sMid.position.set(sideX, 0.62, 1.05);
    rooftopGroup.add(sMid);

    for (let z = -0.3; z <= 3.6; z += 1.3) {
      const sp = new THREE.Mesh(postGeo, railMat);
      sp.position.set(sideX, 0.64, z);
      rooftopGroup.add(sp);
    }
  }

  // --- Vintage Rooftop Lamp Post (Right) ---
  const lampGroup = new THREE.Group();
  lampGroup.position.set(2.55, 0.03, -1.22);
  rooftopGroup.add(lampGroup);

  const lampMetalMat = new THREE.MeshStandardMaterial({
    color: '#5a606e',
    roughness: 0.5,
    metalness: 0.42,
  });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.12, 16), lampMetalMat);
  lampBase.position.y = 0.06;
  lampBase.castShadow = true;
  lampGroup.add(lampBase);

  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 2.35, 16), lampMetalMat);
  lampPole.position.y = 1.24;
  lampPole.castShadow = true;
  lampGroup.add(lampPole);

  const lampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.1, 16), lampMetalMat);
  lampCollar.position.y = 2.42;
  lampGroup.add(lampCollar);

  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: new THREE.Color('#ffca7a'),
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });
  const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.34, 12), lampGlassMat);
  lampGlass.position.y = 2.63;
  lampGroup.add(lampGlass);

  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 12), lampMetalMat);
  lampCap.position.y = 2.86;
  lampGroup.add(lampCap);

  const lampFinial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), lampMetalMat);
  lampFinial.position.y = 2.95;
  lampGroup.add(lampFinial);

  const lampLight = new THREE.PointLight('#ffbe73', initial.lampIntensity, 10, 1.45);
  lampLight.position.set(2.55, 2.6, -1.05);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(512, 512);
  rooftopGroup.add(lampLight);

  // Soft glowing halo sprite around the lamp lantern
  const lampHaloTex = createGlowHaloTexture('#ffca7a');
  const lampHaloMat = new THREE.SpriteMaterial({
    map: lampHaloTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lampHalo = new THREE.Sprite(lampHaloMat);
  lampHalo.position.set(2.55, 2.64, -1.22);
  lampHalo.scale.setScalar(1.7);
  rooftopGroup.add(lampHalo);

  // --- Cozy Warm Fairy String Lights draped along the front railing! ---
  const bulbGeo = new THREE.SphereGeometry(0.032, 10, 10);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe6b0' });
  const bulbHaloMat = new THREE.SpriteMaterial({
    map: lampHaloTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const bulbSprites = [];
  const wirePoints = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const x = THREE.MathUtils.lerp(-5.3, 5.3, t);
    // Gentle festoon sag between railing posts
    const sag = Math.abs(Math.sin(t * Math.PI * 8)) * 0.14;
    const y = 1.04 - sag;
    const z = -1.61;
    wirePoints.push(new THREE.Vector3(x, y, z));
    if (i % 3 === 1) {
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x, y - 0.025, z);
      rooftopGroup.add(bulb);
      const glow = new THREE.Sprite(bulbHaloMat);
      glow.position.set(x, y - 0.025, z);
      glow.scale.setScalar(0.32);
      rooftopGroup.add(glow);
      bulbSprites.push(glow);
    }
  }
  const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints);
  const wireLine = new THREE.Line(
    wireGeo,
    new THREE.LineBasicMaterial({ color: '#3b3e4a', transparent: true, opacity: 0.7 })
  );
  rooftopGroup.add(wireLine);

  // --- Standing Metal Ashtray (clickable for Toss Mini-Game!) ---
  const ashtrayGroup = new THREE.Group();
  ashtrayGroup.position.set(3.12, 0.03, -0.92);
  rooftopGroup.add(ashtrayGroup);

  const ashtrayMat = new THREE.MeshStandardMaterial({
    color: '#9ca3b0',
    roughness: 0.4,
    metalness: 0.48,
  });
  const ashtrayBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.72, 20), ashtrayMat);
  ashtrayBody.position.y = 0.36;
  ashtrayBody.castShadow = true;
  ashtrayBody.receiveShadow = true;
  ashtrayGroup.add(ashtrayBody);

  const ashtrayTopRim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.02, 10, 24), ashtrayMat);
  ashtrayTopRim.rotation.x = Math.PI / 2;
  ashtrayTopRim.position.y = 0.72;
  ashtrayGroup.add(ashtrayTopRim);

  const ashBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18),
    new THREE.MeshStandardMaterial({ color: '#585b66', roughness: 0.95 })
  );
  ashBed.position.y = 0.71;
  ashtrayGroup.add(ashBed);

  const trashSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: '#2b2e38', roughness: 0.9 })
  );
  trashSlot.position.set(0, 0.48, 0.17);
  ashtrayGroup.add(trashSlot);

  const stubWhiteMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.8 });
  const stubFilterMat = new THREE.MeshStandardMaterial({ color: '#d89b62', roughness: 0.85 });
  for (let i = 0; i < 3; i++) {
    const stub = new THREE.Group();
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.04, 8), stubWhiteMat);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.03, 8), stubFilterMat);
    f.position.y = -0.032;
    stub.add(w, f);
    stub.rotation.z = Math.PI / 2;
    stub.rotation.y = i * 1.1 + 0.3;
    stub.position.set((i - 1) * 0.05, 0.735, (i % 2 === 0 ? 1 : -1) * 0.035);
    ashtrayGroup.add(stub);
  }
  ashtrayGroup.traverse((obj) => {
    obj.userData.interactKind = 'ashtray';
  });

  // Subtle glowing target ring around ashtray top (pulses softly when aiming toss!)
  const ashtrayTargetMat = new THREE.MeshBasicMaterial({
    color: '#ffbe73',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ashtrayTargetRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 24), ashtrayTargetMat);
  ashtrayTargetRing.rotation.x = -Math.PI / 2;
  ashtrayTargetRing.position.set(3.12, 0.77, -0.92);
  rooftopGroup.add(ashtrayTargetRing);

  // --- Cozy 3D Rooftop Guestbook / Post-it Board (Left Side, clickable!) ---
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-3.6, 0.03, -0.42);
  boardGroup.rotation.y = 0.42;
  rooftopGroup.add(boardGroup);

  const boardWoodMat = new THREE.MeshStandardMaterial({ color: '#8f6c52', roughness: 0.8 });
  const corkMat = new THREE.MeshStandardMaterial({ color: '#c9a67c', roughness: 0.92 });
  for (const lx of [-0.42, 0.42]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.06), boardWoodMat);
    leg.position.set(lx, 0.69, 0);
    leg.castShadow = true;
    boardGroup.add(leg);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.74, 0.07), boardWoodMat);
  boardFrame.position.set(0, 1.08, 0);
  boardFrame.castShadow = true;
  boardGroup.add(boardFrame);

  const boardCork = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.62, 0.082), corkMat);
  boardCork.position.set(0, 1.08, 0);
  boardGroup.add(boardCork);

  // Cute pastel post-it notes pinned on the board!
  const noteColors = ['#fff2a6', '#ffd0d8', '#c7f2e3', '#cfe5ff', '#ffe2b8', '#e5d4ff'];
  const noteOffsets = [
    [-0.28, 1.22, 0.08],
    [0.0, 1.24, -0.05],
    [0.27, 1.2, 0.06],
    [-0.24, 0.95, -0.07],
    [0.05, 0.94, 0.05],
    [0.3, 0.97, -0.04],
  ];
  noteOffsets.forEach(([nx, ny, rot], idx) => {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.17, 0.015),
      new THREE.MeshStandardMaterial({ color: noteColors[idx % noteColors.length], roughness: 0.85 })
    );
    note.position.set(nx, ny, 0.045);
    note.rotation.z = rot;
    boardGroup.add(note);
  });
  boardGroup.traverse((obj) => {
    obj.userData.interactKind = 'guestbook';
  });

  // --- Wooden Bench (Right) ---
  const benchGroup = new THREE.Group();
  benchGroup.position.set(4.1, 0.03, -0.3);
  benchGroup.rotation.y = -0.35;
  rooftopGroup.add(benchGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#b99272', roughness: 0.8 });
  const benchLegMat = new THREE.MeshStandardMaterial({ color: '#6b5647', roughness: 0.85 });
  for (const dz of [-0.14, 0.14]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.24), woodMat);
    plank.position.set(0, 0.44, dz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    benchGroup.add(plank);
  }
  for (const lx of [-0.58, 0.58]) {
    for (const lz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), benchLegMat);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      benchGroup.add(leg);
    }
  }

  // --- Cozy Potted Plant (Left) ---
  const potGroup = new THREE.Group();
  potGroup.position.set(-3.35, 0.03, -1.1);
  rooftopGroup.add(potGroup);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.17, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: '#c48165', roughness: 0.85 })
  );
  pot.position.y = 0.17;
  pot.castShadow = true;
  potGroup.add(pot);

  const bushMat = new THREE.MeshStandardMaterial({ color: '#7ea87b', roughness: 0.85, flatShading: true });
  const bush1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), bushMat);
  bush1.position.set(0, 0.5, 0);
  bush1.castShadow = true;
  const bush2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), bushMat);
  bush2.position.set(0.15, 0.38, 0.08);
  potGroup.add(bush1, bush2);

  // --- 3D Rain Streaks (visible in rainy mode) ---
  const rand = mulberry32(4217);
  const rainCount = 460;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainSpeeds = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const rx = (rand() - 0.5) * 18;
    const ry = rand() * 14;
    const rz = -10 + rand() * 15;
    const len = 0.52;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.06;
    rainPositions[i * 6 + 4] = ry - len;
    rainPositions[i * 6 + 5] = rz;
    rainSpeeds[i] = 11 + rand() * 5;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#cfe0f5',
    transparent: true,
    opacity: initial.rainOpacity,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  scene.add(rainLines);

  // --- 3D Drifting Snowflakes (visible in snow mode) ---
  const snowCount = 360;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowMeta = [];
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (rand() - 0.5) * 16;
    snowPositions[i * 3 + 1] = rand() * 10;
    snowPositions[i * 3 + 2] = -9 + rand() * 13;
    snowMeta.push({
      speedY: 0.55 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
      swayAmp: 0.25 + rand() * 0.35,
    });
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    color: '#f5f8ff',
    size: 0.085,
    transparent: true,
    opacity: initial.snowOpacity ?? 0,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // --- Ambient Sky Events: Shooting Star & Distant Blinking Night Airplane ---
  const starTrailGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-2.6, 0.95, 0),
  ]);
  const starTrailMat = new THREE.LineBasicMaterial({
    color: '#fff8dc',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const shootingStar = new THREE.Line(starTrailGeo, starTrailMat);
  shootingStar.visible = false;
  scene.add(shootingStar);

  const skyEvent = {
    starActive: false,
    starAge: 0,
    starDur: 1.3,
    starStart: new THREE.Vector3(),
    starVel: new THREE.Vector3(),
    nextStarIn: 16 + Math.random() * 16,
  };

  // Distant airplane gliding calmly across the skyline with blinking red/white nav lights
  const planeGroup = new THREE.Group();
  const planeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  const planeRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ff4b5c' })
  );
  planeRed.position.x = -0.32;
  planeGroup.add(planeWhite, planeRed);
  planeGroup.position.set(-28, 12.5, -36);
  scene.add(planeGroup);
  let planeDir = 1;
  let ashtrayHighlight = false;

  function setAshtrayHighlight(active) {
    ashtrayHighlight = Boolean(active);
  }

  function spawnShootingStar() {
    const startX = -18 + Math.random() * 34;
    const startY = 12 + Math.random() * 7;
    const dirX = startX > 0 ? -1 : 1;
    skyEvent.starStart.set(startX, startY, -38);
    skyEvent.starVel.set(dirX * (16 + Math.random() * 6), -(5.5 + Math.random() * 2.5), 0);
    // Orient tail opposite velocity
    const tailEnd = skyEvent.starVel.clone().normalize().multiplyScalar(-3.2);
    const posArr = starTrailGeo.getAttribute('position');
    posArr.setXYZ(1, tailEnd.x, tailEnd.y, tailEnd.z);
    posArr.needsUpdate = true;

    shootingStar.position.copy(skyEvent.starStart);
    shootingStar.visible = true;
    skyEvent.starActive = true;
    skyEvent.starAge = 0;
    skyEvent.starDur = 1.15 + Math.random() * 0.45;
  }

  // Mood transition state
  let targetMoodKey = initialMood;
  const current = {
    hemiIntensity: initial.hemiIntensity,
    dirIntensity: initial.dirIntensity,
    lampIntensity: initial.lampIntensity,
    tileRoughness: initial.tileRoughness,
    rainOpacity: initial.rainOpacity,
    snowOpacity: initial.snowOpacity ?? 0,
    backdropExposure: initial.backdropExposure,
  };

  function setMood(moodKey) {
    if (!MOOD_PRESETS[moodKey]) return;
    targetMoodKey = moodKey;
    if (!customTexture) {
      loadPresetTexture(moodKey, true);
    }
  }

  function update(dt, elapsed) {
    const preset = MOOD_PRESETS[targetMoodKey] || MOOD_PRESETS.sunset;
    const lerpRate = Math.min(1, dt * 2.8);

    // Smooth crossfade between panorama textures
    if (crossfade < 1.0) {
      crossfade = Math.min(1.0, crossfade + dt * 1.6);
      // Smoothstep easing
      panoUniforms.uMix.value = crossfade * crossfade * (3 - 2 * crossfade);
    }

    current.backdropExposure = THREE.MathUtils.lerp(
      current.backdropExposure,
      preset.backdropExposure,
      lerpRate
    );
    panoUniforms.uExposure.value = current.backdropExposure;

    skyUniforms.uTopColor.value.lerp(preset.skyTop, lerpRate);
    skyUniforms.uMidColor.value.lerp(preset.skyMid, lerpRate);
    skyUniforms.uBottomColor.value.lerp(preset.skyBottom, lerpRate);

    hemiLight.color.lerp(preset.hemiSky, lerpRate);
    hemiLight.groundColor.lerp(preset.hemiGround, lerpRate);
    current.hemiIntensity = THREE.MathUtils.lerp(current.hemiIntensity, preset.hemiIntensity, lerpRate);
    hemiLight.intensity = current.hemiIntensity;

    dirLight.color.lerp(preset.dirColor, lerpRate);
    dirLight.position.lerp(preset.dirPos, lerpRate);
    current.dirIntensity = THREE.MathUtils.lerp(current.dirIntensity, preset.dirIntensity, lerpRate);
    dirLight.intensity = current.dirIntensity;

    current.lampIntensity = THREE.MathUtils.lerp(current.lampIntensity, preset.lampIntensity, lerpRate);
    lampLight.intensity = current.lampIntensity + Math.sin(elapsed * 2.1) * 0.08;
    const nightBoost = THREE.MathUtils.clamp((current.lampIntensity - 1.5) / 3.2, 0.35, 1.0);
    lampHaloMat.opacity = 0.35 + nightBoost * 0.48 + Math.sin(elapsed * 2.1) * 0.03;
    bulbHaloMat.opacity = 0.25 + nightBoost * 0.55;

    current.tileRoughness = THREE.MathUtils.lerp(current.tileRoughness, preset.tileRoughness, lerpRate);
    tileMat.roughness = current.tileRoughness;

    current.rainOpacity = THREE.MathUtils.lerp(current.rainOpacity, preset.rainOpacity, lerpRate);
    rainMat.opacity = current.rainOpacity;
    rainLines.visible = current.rainOpacity > 0.01;

    if (walkMarkerTimer > 0) {
      walkMarkerTimer = Math.max(0, walkMarkerTimer - dt);
      const t = 1 - walkMarkerTimer / 0.85;
      walkMarker.scale.setScalar(0.8 + t * 0.75);
      walkMarkerMat.opacity = Math.sin(t * Math.PI) * 0.72;
    } else {
      walkMarkerMat.opacity = 0;
    }

    current.snowOpacity = THREE.MathUtils.lerp(current.snowOpacity, preset.snowOpacity ?? 0, lerpRate);
    snowMat.opacity = current.snowOpacity;
    snowPoints.visible = current.snowOpacity > 0.01;

    if (snowPoints.visible) {
      const sAttr = snowGeo.getAttribute('position');
      const sArr = sAttr.array;
      for (let i = 0; i < snowCount; i++) {
        const m = snowMeta[i];
        sArr[i * 3] += Math.sin(elapsed * 0.9 + m.phase) * m.swayAmp * dt;
        sArr[i * 3 + 1] -= m.speedY * dt;
        if (sArr[i * 3 + 1] < 0.05) {
          sArr[i * 3] = (Math.random() - 0.5) * 16;
          sArr[i * 3 + 1] = 8.5 + Math.random() * 2.5;
          sArr[i * 3 + 2] = -9 + Math.random() * 13;
        }
      }
      sAttr.needsUpdate = true;
    }

    // Ashtray subtle target pulse
    ashtrayTargetMat.opacity = ashtrayHighlight
      ? 0.55 + Math.sin(elapsed * 7) * 0.2
      : 0.14 + Math.sin(elapsed * 2) * 0.04;
    ashtrayTargetRing.scale.setScalar(ashtrayHighlight ? 1.15 + Math.sin(elapsed * 7) * 0.08 : 1);

    // Shooting star ambient event
    if (skyEvent.starActive) {
      skyEvent.starAge += dt;
      const t = skyEvent.starAge / skyEvent.starDur;
      if (t >= 1) {
        skyEvent.starActive = false;
        shootingStar.visible = false;
        skyEvent.nextStarIn = 22 + Math.random() * 24;
      } else {
        shootingStar.position.addScaledVector(skyEvent.starVel, dt);
        starTrailMat.opacity = Math.sin(t * Math.PI) * 0.92;
      }
    } else {
      skyEvent.nextStarIn -= dt;
      if (skyEvent.nextStarIn <= 0) {
        spawnShootingStar();
      }
    }

    // Distant night airplane gliding peacefully across the horizon
    planeGroup.position.x += planeDir * 1.15 * dt;
    if (Math.abs(planeGroup.position.x) > 34) {
      planeDir *= -1;
      planeGroup.position.y = 10.5 + Math.random() * 5;
    }
    planeRed.visible = Math.sin(elapsed * 5.2) > 0.35;

    if (rainLines.visible) {
      const posAttr = rainGeo.getAttribute('position');
      const arr = posAttr.array;
      for (let i = 0; i < rainCount; i++) {
        const drop = rainSpeeds[i] * dt;
        arr[i * 6 + 1] -= drop;
        arr[i * 6 + 4] -= drop;
        arr[i * 6] -= drop * 0.09;
        arr[i * 6 + 3] -= drop * 0.09;
        if (arr[i * 6 + 1] < 0) {
          const rx = (Math.random() - 0.5) * 18;
          const ry = 11 + Math.random() * 4;
          const rz = -10 + Math.random() * 15;
          arr[i * 6] = rx;
          arr[i * 6 + 1] = ry;
          arr[i * 6 + 2] = rz;
          arr[i * 6 + 3] = rx - 0.06;
          arr[i * 6 + 4] = ry - 0.52;
          arr[i * 6 + 5] = rz;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  return {
    setMood,
    setCustomBackdropFile,
    clearCustomBackdrop,
    showWalkMarker,
    clampToRooftop,
    setAshtrayHighlight,
    spawnShootingStar,
    floorHitMeshes,
    interactiveProps: [ashtrayGroup, boardGroup],
    update,
    ashtrayTopWorldPos: new THREE.Vector3(3.12, 0.78, -0.92),
  };
}
