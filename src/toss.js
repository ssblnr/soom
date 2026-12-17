import * as THREE from 'three';

/**
 * 3D Ashtray Butt-Toss Mini-Game!
 * Throws a spinning 3D cigarette stub in a parabolic arc toward the rooftop standing ashtray.
 * Supports both local throws and synced multiplayer throws so friends watch each other's arcs!
 */
export function createTossGame(scene, smokeSystem, ashtrayTopPos) {
  const activeThrows = [];

  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f3ee', roughness: 0.75 });
  const filterMat = new THREE.MeshStandardMaterial({ color: '#dfb07a', roughness: 0.8 });
  const emberMat = new THREE.MeshBasicMaterial({ color: '#ff6a2b' });

  function createStubMesh() {
    const g = new THREE.Group();
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.075, 8), whiteMat);
    paper.position.y = 0.035;
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.045, 8), filterMat);
    filter.position.y = -0.025;
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), emberMat);
    ember.position.y = 0.075;
    g.add(paper, filter, ember);
    return g;
  }

  /**
   * Launch a parabolic throw from `startPos` toward the standing ashtray.
   * @param {THREE.Vector3} startPos
   * @param {number} accuracyError - 0 = dead center bullseye, negative = short, positive = long
   * @param {boolean} isHit
   * @param {function} onLand
   */
  function launchThrow(startPos, accuracyError, isHit, onLand) {
    const mesh = createStubMesh();
    mesh.position.copy(startPos);
    scene.add(mesh);

    const endPos = ashtrayTopPos.clone();
    if (!isHit) {
      // Overshoot or fall short beside the ashtray rim
      const toAsh = ashtrayTopPos.clone().sub(startPos);
      toAsh.y = 0;
      const dist = Math.max(0.5, toAsh.length());
      toAsh.normalize();
      const missOffset = accuracyError * Math.min(1.4, dist * 0.45);
      endPos.addScaledVector(toAsh, missOffset);
      endPos.x += (Math.random() - 0.5) * 0.25;
      endPos.y = 0.07;
    }

    const dist = startPos.distanceTo(endPos);
    const duration = THREE.MathUtils.clamp(0.55 + dist * 0.11, 0.6, 1.15);
    const arcHeight = Math.max(startPos.y, endPos.y) + 0.95 + dist * 0.18;

    activeThrows.push({
      mesh,
      start: startPos.clone(),
      end: endPos,
      arcHeight,
      duration,
      elapsed: 0,
      isHit,
      landed: false,
      bounceAge: 0,
      bounceVel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.8,
        0.9,
        (Math.random() - 0.5) * 0.8
      ),
      onLand,
    });
  }

  function update(dt) {
    for (let i = activeThrows.length - 1; i >= 0; i--) {
      const th = activeThrows[i];
      if (!th.landed) {
        th.elapsed += dt;
        const t = Math.min(1, th.elapsed / th.duration);

        // Parabolic interpolation
        const x = THREE.MathUtils.lerp(th.start.x, th.end.x, t);
        const z = THREE.MathUtils.lerp(th.start.z, th.end.z, t);
        const linearY = THREE.MathUtils.lerp(th.start.y, th.end.y, t);
        const peakBonus = (th.arcHeight - Math.max(th.start.y, th.end.y)) * 4 * t * (1 - t);
        th.mesh.position.set(x, linearY + peakBonus, z);

        // Crisp tumbling spin in mid-air
        th.mesh.rotation.x += dt * 14;
        th.mesh.rotation.z += dt * 9;

        if (t >= 1) {
          th.landed = true;
          if (th.isHit) {
            smokeSystem.emitSweetSparkles(ashtrayTopPos, 10);
            smokeSystem.emitAshSparks(ashtrayTopPos, 8);
            scene.remove(th.mesh);
            activeThrows.splice(i, 1);
          } else {
            smokeSystem.emitAshSparks(th.mesh.position, 4);
          }
          if (th.onLand) th.onLand(th.isHit);
        }
      } else {
        // Missed stub bounces briefly on the rooftop tiles and fades out
        th.bounceAge += dt;
        th.bounceVel.y -= 6.5 * dt;
        th.mesh.position.addScaledVector(th.bounceVel, dt);
        if (th.mesh.position.y < 0.05) {
          th.mesh.position.y = 0.05;
          th.bounceVel.y = Math.abs(th.bounceVel.y) * 0.35;
          th.bounceVel.x *= 0.65;
          th.bounceVel.z *= 0.65;
        }
        th.mesh.rotation.x += dt * 5;
        if (th.bounceAge > 1.35) {
          scene.remove(th.mesh);
          activeThrows.splice(i, 1);
        }
      }
    }
  }

  return {
    launchThrow,
    update,
  };
}
