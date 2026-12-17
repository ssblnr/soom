import * as THREE from 'three';

function createSoftCloudTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Layer several soft radial puffs so each sprite looks organic & painterly
  const blobs = [
    [64, 64, 56, 0.52],
    [48, 56, 38, 0.34],
    [80, 62, 36, 0.32],
    [62, 48, 34, 0.3],
    [58, 76, 34, 0.25],
  ];
  for (const [x, y, r, alpha] of blobs) {
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(248, 246, 255, ${alpha * 0.42})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkleTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = 32;
  const cy = 32;
  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 28);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Cute 4-point star highlight
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.moveTo(cx, 6);
  ctx.quadraticCurveTo(cx + 3, cy - 3, 58, cy);
  ctx.quadraticCurveTo(cx + 3, cy + 3, cx, 58);
  ctx.quadraticCurveTo(cx - 3, cy + 3, 6, cy);
  ctx.quadraticCurveTo(cx - 3, cy - 3, cx, 6);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokeSystem(scene) {
  const cloudTex = createSoftCloudTexture();
  const sparkleTex = createSparkleTexture();
  const sparkGeo = new THREE.BoxGeometry(0.024, 0.024, 0.024);
  const ringGeo = new THREE.TorusGeometry(0.085, 0.016, 10, 28);

  const particles = [];
  const activeStreams = [];
  const MAX_PARTICLES = 280;

  function pushParticle(p) {
    if (particles.length >= MAX_PARTICLES) {
      const oldest = particles.shift();
      scene.remove(oldest.obj);
      oldest.mat.dispose();
    }
    scene.add(p.obj);
    particles.push(p);
  }

  function spawnCloud(opts) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: opts.color || '#f4f2fa',
      transparent: true,
      opacity: opts.opacity ?? 0.5,
      depthWrite: false,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(opts.position);
    const baseScale = opts.scale ?? 0.35;
    sprite.scale.setScalar(baseScale);

    pushParticle({
      obj: sprite,
      mat,
      kind: 'cloud',
      velocity: opts.velocity.clone(),
      age: 0,
      maxAge: opts.maxAge ?? 2.6,
      baseScale,
      maxScale: opts.maxScale ?? baseScale * 3.2,
      baseOpacity: opts.opacity ?? 0.5,
      swirlPhase: Math.random() * Math.PI * 2,
      swirlAmp: opts.swirlAmp ?? 0.16,
      spin: (Math.random() - 0.5) * 0.65,
    });
  }

  function spawnSparkle(opts) {
    const mat = new THREE.SpriteMaterial({
      map: sparkleTex,
      color: opts.color || '#a6ffea',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(opts.position);
    const baseScale = opts.scale ?? 0.18;
    sprite.scale.setScalar(baseScale);

    pushParticle({
      obj: sprite,
      mat,
      kind: 'sparkle',
      velocity: opts.velocity.clone(),
      age: 0,
      maxAge: opts.maxAge ?? 1.1,
      baseScale,
      maxScale: opts.maxScale ?? baseScale * 0.25,
      baseOpacity: 0.95,
      swirlPhase: Math.random() * Math.PI * 2,
      swirlAmp: 0.22,
    });
  }

  function spawnAshSpark(opts) {
    const mat = new THREE.MeshBasicMaterial({
      color: opts.color || '#ff8844',
      transparent: true,
      opacity: 1,
    });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.position.copy(opts.position);
    const baseScale = opts.scale ?? 0.85;
    mesh.scale.setScalar(baseScale);

    pushParticle({
      obj: mesh,
      mat,
      kind: 'spark',
      velocity: opts.velocity.clone(),
      age: 0,
      maxAge: opts.maxAge ?? 0.8,
      baseScale,
      maxScale: 0.2,
      gravity: -2.6,
    });
  }

  // Skill: Delicate translucent 3D Smoke Ring drifting up into the sky (never blocks skyline)
  function emitSmokeRing(origin, dir = new THREE.Vector3(0, 0.45, -1)) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#f2ece6',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, mat);
    ring.position.copy(origin);
    const lookTarget = origin.clone().add(dir);
    ring.lookAt(lookTarget);
    ring.scale.setScalar(0.5);

    const vel = dir.clone().normalize().multiplyScalar(0.65);
    vel.y += 0.46;

    pushParticle({
      obj: ring,
      mat,
      kind: 'ring',
      velocity: vel,
      age: 0,
      maxAge: 2.6,
      baseScale: 0.5,
      maxScale: 1.95,
      baseOpacity: 0.28,
      swirlPhase: Math.random() * Math.PI * 2,
      swirlAmp: 0.1,
    });
  }

  function emitIdleWisp(worldPos, tint = '#f4f2fa') {
    spawnCloud({
      position: worldPos.clone().add(new THREE.Vector3(0, 0.03, 0)),
      velocity: new THREE.Vector3(
        0.04 + (Math.random() - 0.4) * 0.06,
        0.38 + Math.random() * 0.12,
        -0.05 + (Math.random() - 0.5) * 0.05
      ),
      color: tint,
      scale: 0.12 + Math.random() * 0.05,
      maxScale: 0.56 + Math.random() * 0.22,
      opacity: 0.24,
      maxAge: 2.0 + Math.random() * 0.6,
      swirlAmp: 0.12,
    });
  }

  function emitSteam(worldPos) {
    spawnCloud({
      position: worldPos.clone().add(new THREE.Vector3(0, 0.08, 0)),
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.05,
        0.26 + Math.random() * 0.09,
        (Math.random() - 0.5) * 0.05
      ),
      color: '#fffbf5',
      scale: 0.16 + Math.random() * 0.07,
      maxScale: 0.68 + Math.random() * 0.25,
      opacity: 0.28,
      maxAge: 1.9 + Math.random() * 0.6,
      swirlAmp: 0.1,
    });
  }

  // Skill: Subtle Menthol Capsule Sparkles
  function emitMintBurst(worldPos, count = 5) {
    const colors = ['#7fffe3', '#a6f4ff', '#ffffff'];
    const n = Math.min(count, 6);
    for (let i = 0; i < n; i++) {
      spawnSparkle({
        position: worldPos.clone(),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.55,
          0.28 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.55
        ),
        color: colors[i % colors.length],
        scale: 0.11 + Math.random() * 0.06,
        maxAge: 0.75 + Math.random() * 0.3,
      });
    }
  }

  // Skill: Lollipop Sweet Sparkles!
  function emitSweetSparkles(worldPos, count = 8) {
    const colors = ['#ffb3d1', '#ffe88a', '#b8f2ff', '#ffffff'];
    for (let i = 0; i < count; i++) {
      spawnSparkle({
        position: worldPos.clone().add(new THREE.Vector3(0, 0.05, 0)),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.65,
          0.35 + Math.random() * 0.45,
          (Math.random() - 0.5) * 0.65
        ),
        color: colors[i % colors.length],
        scale: 0.18 + Math.random() * 0.12,
        maxAge: 1.15 + Math.random() * 0.5,
      });
    }
  }

  // Skill-aware Continuous Velvety Exhale Stream ('classic' | 'menthol' | 'vape' | 'cigar')
  function startExhaleStream(getOrigin, getDir, intensity = 0.85, style = 'classic') {
    const isVape = style === 'vape';
    const isCigar = style === 'cigar';
    const isMenthol = style === 'menthol';

    const duration = isVape ? 1.05 + intensity * 0.55 : 0.85 + intensity * 0.55;
    activeStreams.push({
      getOrigin,
      getDir,
      intensity,
      style,
      delay: 0.16,
      elapsed: 0,
      duration,
      emitAccum: 0,
      ringCount: isCigar ? (intensity > 0.7 ? 2 : 1) : 0,
      ringsEmitted: 0,
      mintPopped: !isMenthol,
    });
  }

  function emitAshSparks(worldPos, count = 7) {
    for (let i = 0; i < count; i++) {
      const isEmber = i < Math.ceil(count * 0.45);
      spawnAshSpark({
        position: worldPos.clone(),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.45,
          0.12 + Math.random() * 0.22,
          (Math.random() - 0.5) * 0.45
        ),
        color: isEmber ? '#ff7c3a' : '#8e929e',
        scale: isEmber ? 0.85 : 0.75,
        maxAge: 0.65 + Math.random() * 0.4,
      });
    }
  }

  const streamOrigin = new THREE.Vector3();
  const streamDir = new THREE.Vector3();

  function update(dt, elapsed) {
    for (let i = activeStreams.length - 1; i >= 0; i--) {
      const s = activeStreams[i];
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      s.elapsed += dt;
      if (s.elapsed >= s.duration) {
        activeStreams.splice(i, 1);
        continue;
      }

      const progress = s.elapsed / s.duration;
      const isVape = s.style === 'vape';
      const isMenthol = s.style === 'menthol';
      const isCigar = s.style === 'cigar';

      // Subtle menthol sparkle right as exhale starts
      if (!s.mintPopped) {
        s.mintPopped = true;
        s.getOrigin(streamOrigin);
        emitMintBurst(streamOrigin, 4);
      }

      // Cigar floating 3D smoke rings rising gently into open sky
      if (isCigar && s.ringsEmitted < s.ringCount) {
        const threshold = (s.ringsEmitted + 0.35) / (s.ringCount + 0.5);
        if (progress >= threshold) {
          s.ringsEmitted += 1;
          s.getOrigin(streamOrigin);
          s.getDir(streamDir);
          emitSmokeRing(streamOrigin, streamDir);
        }
      }

      s.emitAccum += dt;
      const interval = isVape ? 0.075 : 0.095;
      while (s.emitAccum >= interval) {
        s.emitAccum -= interval;
        const flow = Math.sin((1 - progress * 0.72) * Math.PI * 0.5);
        s.getOrigin(streamOrigin);
        s.getDir(streamDir);
        streamDir.normalize();

        // Rise gracefully upward into the upper sky so the city skyline & river stay crystal clear!
        const vel = streamDir.clone().multiplyScalar(0.38 + flow * 0.5 * s.intensity);
        vel.y += (isVape ? 0.5 : 0.46) + (1 - flow) * 0.2 + Math.random() * 0.12;
        vel.x += 0.1 + (Math.random() - 0.45) * 0.15;

        const color = isMenthol
          ? '#d6fff4'
          : isVape
            ? '#eef4ff'
            : isCigar
              ? '#ede6de'
              : '#f6f3fa';

        spawnCloud({
          position: streamOrigin.clone().add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.05,
              (Math.random() - 0.5) * 0.04,
              (Math.random() - 0.5) * 0.05
            )
          ),
          velocity: vel,
          color,
          scale: (isVape ? 0.22 : 0.15) + (1 - flow) * 0.08 + Math.random() * 0.06,
          maxScale: (isVape ? 1.32 : 0.92) + s.intensity * (isVape ? 0.52 : 0.4) + Math.random() * 0.25,
          opacity: (isVape ? 0.32 : 0.26) * (0.45 + flow * 0.55),
          maxAge: (isVape ? 2.4 : 2.1) + Math.random() * 0.8,
          swirlAmp: 0.18,
        });
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      const t = p.age / p.maxAge;

      if (t >= 1) {
        scene.remove(p.obj);
        p.mat.dispose();
        particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'spark') {
        p.velocity.y += p.gravity * dt;
        p.obj.position.addScaledVector(p.velocity, dt);
        p.obj.scale.setScalar(THREE.MathUtils.lerp(p.baseScale, p.maxScale, t));
        p.mat.opacity = 1 - t;
      } else if (p.kind === 'sparkle') {
        p.obj.position.addScaledVector(p.velocity, dt);
        p.velocity.multiplyScalar(1 - Math.min(0.9, dt * 1.5));
        const pulse = Math.sin(t * Math.PI);
        p.obj.scale.setScalar(THREE.MathUtils.lerp(p.baseScale, p.maxScale, t) * (0.7 + pulse * 0.5));
        p.mat.opacity = p.baseOpacity * pulse;
      } else if (p.kind === 'ring') {
        const breezeX = Math.sin(elapsed * 1.1 + p.swirlPhase) * p.swirlAmp + 0.06;
        p.obj.position.x += (p.velocity.x + breezeX) * dt;
        p.obj.position.y += p.velocity.y * dt;
        p.obj.position.z += p.velocity.z * dt;
        p.velocity.multiplyScalar(1 - Math.min(0.9, dt * 0.55));
        p.velocity.y = Math.max(0.18, p.velocity.y);
        const easeOut = 1 - Math.pow(1 - t, 1.9);
        p.obj.scale.setScalar(THREE.MathUtils.lerp(p.baseScale, p.maxScale, easeOut));
        p.obj.rotation.z += dt * 0.4;
        const fadeIn = Math.min(1, t * 6);
        const fadeOut = 1 - Math.pow(t, 1.45);
        p.mat.opacity = p.baseOpacity * fadeIn * fadeOut;
      } else {
        const breezeX = Math.sin(elapsed * 1.2 + p.swirlPhase) * p.swirlAmp + 0.08;
        p.obj.position.x += (p.velocity.x + breezeX) * dt;
        p.obj.position.y += p.velocity.y * dt;
        p.obj.position.z += p.velocity.z * dt;
        p.velocity.multiplyScalar(1 - Math.min(0.9, dt * 0.65));
        p.velocity.y = Math.max(0.16, p.velocity.y);
        const easeOut = 1 - Math.pow(1 - t, 2.1);
        p.obj.scale.setScalar(THREE.MathUtils.lerp(p.baseScale, p.maxScale, easeOut));
        p.mat.rotation += p.spin * dt;
        const fadeIn = Math.min(1, t * 5.5);
        const fadeOut = 1 - Math.pow(t, 1.6);
        p.mat.opacity = p.baseOpacity * fadeIn * fadeOut;
      }
    }
  }

  return {
    emitIdleWisp,
    emitSteam,
    emitMintBurst,
    emitSweetSparkles,
    emitSmokeRing,
    startExhaleStream,
    emitAshSparks,
    update,
  };
}
