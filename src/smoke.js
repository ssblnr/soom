import * as THREE from 'three';

export function createSmokeSystem(scene) {
  const puffGeo = new THREE.IcosahedronGeometry(0.14, 1);
  const sparkGeo = new THREE.BoxGeometry(0.025, 0.025, 0.025);

  const particles = [];
  const activeStreams = [];
  const MAX_PARTICLES = 240;

  function spawnParticle(opts) {
    if (particles.length >= MAX_PARTICLES) {
      const oldest = particles.shift();
      scene.remove(oldest.mesh);
      oldest.mesh.material.dispose();
    }

    const isSpark = opts.kind === 'spark';
    const mat = isSpark
      ? new THREE.MeshBasicMaterial({
          color: opts.color || '#ff8844',
          transparent: true,
          opacity: 1,
        })
      : new THREE.MeshStandardMaterial({
          color: opts.color || '#f4f2f7',
          roughness: 0.92,
          metalness: 0.0,
          transparent: true,
          opacity: opts.opacity ?? 0.62,
          depthWrite: false,
        });

    const mesh = new THREE.Mesh(isSpark ? sparkGeo : puffGeo, mat);
    mesh.position.copy(opts.position);
    const baseScale = opts.scale ?? 0.5;
    mesh.scale.setScalar(baseScale);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scene.add(mesh);

    particles.push({
      mesh,
      kind: opts.kind || 'smoke',
      velocity: opts.velocity.clone(),
      age: 0,
      maxAge: opts.maxAge ?? 2.6,
      baseScale,
      maxScale: opts.maxScale ?? baseScale * 2.5,
      baseOpacity: opts.opacity ?? 0.62,
      swirlPhase: Math.random() * Math.PI * 2,
      swirlAmp: opts.swirlAmp ?? 0.16,
      gravity: opts.gravity ?? 0,
    });
  }

  // Delicate idle wisp rising from cigarette tip
  function emitIdleWisp(worldPos) {
    spawnParticle({
      kind: 'smoke',
      position: worldPos.clone().add(new THREE.Vector3(0, 0.03, 0)),
      velocity: new THREE.Vector3(
        (Math.random() - 0.45) * 0.08,
        0.34 + Math.random() * 0.12,
        -0.06 + (Math.random() - 0.5) * 0.06
      ),
      scale: 0.22 + Math.random() * 0.1,
      maxScale: 0.95 + Math.random() * 0.35,
      opacity: 0.44,
      maxAge: 2.3 + Math.random() * 0.8,
      swirlAmp: 0.14,
    });
  }

  // Soft warm steam rising from a coffee cup
  function emitSteam(worldPos) {
    spawnParticle({
      kind: 'steam',
      position: worldPos.clone().add(new THREE.Vector3(0, 0.08, 0)),
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.06,
        0.26 + Math.random() * 0.1,
        (Math.random() - 0.5) * 0.06
      ),
      color: '#fffbf5',
      scale: 0.18 + Math.random() * 0.08,
      maxScale: 0.72 + Math.random() * 0.25,
      opacity: 0.34,
      maxAge: 1.9 + Math.random() * 0.6,
      swirlAmp: 0.1,
    });
  }

  // Lush puffy low-poly exhale cloud (like the concept art!)
  function emitExhaleCloud(worldPos, dir = new THREE.Vector3(0, 0.25, -1), intensity = 1) {
    const count = Math.round(7 + intensity * 6);
    for (let i = 0; i < count; i++) {
      const spread = 0.12 + i * 0.025;
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * spread,
        (Math.random() - 0.2) * spread,
        (Math.random() - 0.5) * spread
      );
      const vel = dir
        .clone()
        .normalize()
        .multiplyScalar(0.35 + Math.random() * 0.42 * intensity);
      vel.y += 0.38 + Math.random() * 0.25;
      vel.x += (Math.random() - 0.42) * 0.26;

      spawnParticle({
        kind: 'smoke',
        position: worldPos.clone().add(offset),
        velocity: vel,
        color: '#f7f4fa',
        scale: 0.32 + Math.random() * 0.22,
        maxScale: 1.55 + Math.random() * 0.85 * intensity,
        opacity: 0.66,
        maxAge: 2.8 + Math.random() * 1.4,
        swirlAmp: 0.24,
      });
    }
  }

  // Continuous velvety exhale stream over ~1.0–1.55s (feels like real breathing out!)
  function startExhaleStream(getOrigin, getDir, intensity = 0.85) {
    const duration = 0.9 + intensity * 0.65;
    activeStreams.push({
      getOrigin,
      getDir,
      intensity,
      delay: 0.16, // tiny natural beat as hand lowers & head tilts up
      elapsed: 0,
      duration,
      emitAccum: 0,
    });
  }

  // Tiny falling ash & ember sparks when tapping ash or finishing
  function emitAshSparks(worldPos, count = 7) {
    for (let i = 0; i < count; i++) {
      const isEmber = i < Math.ceil(count * 0.45);
      spawnParticle({
        kind: 'spark',
        position: worldPos.clone(),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.45,
          0.12 + Math.random() * 0.22,
          (Math.random() - 0.5) * 0.45
        ),
        color: isEmber ? '#ff7c3a' : '#8e929e',
        scale: isEmber ? 0.85 : 0.75,
        maxScale: 0.25,
        opacity: 0.95,
        maxAge: 0.65 + Math.random() * 0.4,
        gravity: -2.6,
      });
    }
  }

  const streamOrigin = new THREE.Vector3();
  const streamDir = new THREE.Vector3();

  function update(dt, elapsed) {
    // Advance active continuous exhale streams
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
      s.emitAccum += dt;
      const interval = 0.068;
      while (s.emitAccum >= interval) {
        s.emitAccum -= interval;
        const progress = s.elapsed / s.duration;
        // Strong focused stream early, softer lingering curl at the tail
        const flow = Math.sin((1 - progress * 0.72) * Math.PI * 0.5);
        s.getOrigin(streamOrigin);
        s.getDir(streamDir);
        streamDir.normalize();

        const vel = streamDir.clone().multiplyScalar(0.55 + flow * 0.75 * s.intensity);
        vel.y += 0.28 + (1 - flow) * 0.22 + Math.random() * 0.14;
        vel.x += (Math.random() - 0.44) * 0.16;

        spawnParticle({
          kind: 'smoke',
          position: streamOrigin.clone().add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.05,
              (Math.random() - 0.5) * 0.04,
              (Math.random() - 0.5) * 0.05
            )
          ),
          velocity: vel,
          color: '#f6f3fa',
          scale: 0.18 + (1 - flow) * 0.12 + Math.random() * 0.08,
          maxScale: 1.25 + s.intensity * 0.7 + Math.random() * 0.45,
          opacity: 0.56 * (0.45 + flow * 0.55),
          maxAge: 2.4 + Math.random() * 1.1,
          swirlAmp: 0.22,
        });
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      const t = p.age / p.maxAge;

      if (t >= 1) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'spark') {
        p.velocity.y += p.gravity * dt;
        p.mesh.position.addScaledVector(p.velocity, dt);
        p.mesh.scale.setScalar(THREE.MathUtils.lerp(p.baseScale, p.maxScale, t));
        p.mesh.material.opacity = 1 - t;
      } else {
        // Gentle rooftop breeze drift toward +X and upward
        const breezeX = Math.sin(elapsed * 1.2 + p.swirlPhase) * p.swirlAmp + 0.08;
        p.mesh.position.x += (p.velocity.x + breezeX) * dt;
        p.mesh.position.y += p.velocity.y * dt;
        p.mesh.position.z += p.velocity.z * dt;

        // Soft drag
        p.velocity.multiplyScalar(1 - Math.min(0.9, dt * 0.65));
        p.velocity.y = Math.max(0.18, p.velocity.y);

        // Smooth puff expansion & fade
        const easeOut = 1 - Math.pow(1 - t, 2.2);
        p.mesh.scale.setScalar(THREE.MathUtils.lerp(p.baseScale, p.maxScale, easeOut));
        p.mesh.rotation.y += dt * 0.45;
        p.mesh.rotation.x += dt * 0.28;

        const fadeIn = Math.min(1, t * 5);
        const fadeOut = 1 - Math.pow(t, 1.7);
        p.mesh.material.opacity = p.baseOpacity * fadeIn * fadeOut;
      }
    }
  }

  return {
    emitIdleWisp,
    emitSteam,
    emitExhaleCloud,
    startExhaleStream,
    emitAshSparks,
    update,
  };
}
