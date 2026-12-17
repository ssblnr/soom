import * as THREE from 'three';
import {
  PALETTE,
  PANTS_PALETTE,
  ITEM_SKILLS,
  RADIO_CHANNELS,
  isSmokeItem,
  normalizeItemId,
  PUFFS_PER_CIG,
  PRICE_PER_CIG,
  HEALTH_MILESTONES,
  appState,
  isFeatureUnlocked,
  getUnlockRequirement,
  saveState,
  resetStats,
} from './state.js';
import { createRooftopWorld, getMoodLabel } from './scene.js';
import { createBlockyAvatar, createFirstPersonRig } from './avatar.js';
import { createSmokeSystem } from './smoke.js';
import { createCompanionsManager } from './companions.js';
import { createMultiplayerManager } from './multiplayer.js';
import { createTossGame } from './toss.js';
import { createAudioEngine } from './audio.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function getItemMeta(itemId) {
  const norm = normalizeItemId(itemId);
  return ITEM_SKILLS.find((i) => i.id === norm) || ITEM_SKILLS[0];
}

// --- Renderer & Scene Setup ---
const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.08, 160);
scene.add(camera);

function updateResponsiveCameraFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.aspect = aspect;
  // Widen vertical FOV on portrait phones so the rooftop & panoramic vista feel spacious!
  camera.fov = aspect < 1 ? THREE.MathUtils.clamp(45 / Math.pow(aspect, 0.42), 54, 68) : 45;
  camera.updateProjectionMatrix();
}
updateResponsiveCameraFov();

// --- Core Systems ---
const world = createRooftopWorld(scene, appState.mood);
const smokeSystem = createSmokeSystem(scene);
const tossGame = createTossGame(scene, smokeSystem, world.ashtrayTopWorldPos);
const audio = createAudioEngine(appState.audio);

// Player Avatar
const playerAvatar = createBlockyAvatar(appState.avatar);
const initialSpawnX = (Math.random() - 0.5) * 1.6;
playerAvatar.root.position.set(initialSpawnX, 0.03, -1.08);
scene.add(playerAvatar.root);

// Subtle mint ground ring under the local player's feet
const playerFootRing = new THREE.Mesh(
  new THREE.RingGeometry(0.35, 0.4, 32),
  new THREE.MeshBasicMaterial({
    color: '#8ee0b5',
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
playerFootRing.rotation.x = -Math.PI / 2;
playerFootRing.position.set(initialSpawnX, 0.042, -1.08);
scene.add(playerFootRing);

// Player Movement State
const playerMove = {
  target: null,
  isWalking: false,
  speed: 2.15,
  joyX: 0,
  joyZ: 0,
};
const keysDown = new Set();

// --- Mobile Virtual Thumb Joystick ---
const joystickEl = document.getElementById('mobile-joystick');
const joystickKnobEl = document.getElementById('joystick-knob');
const JOY_MAX_RADIUS = 22;
let joyPointerId = null;

function updateJoystickFromEvent(e) {
  const rect = joystickEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > JOY_MAX_RADIUS) {
    dx = (dx / dist) * JOY_MAX_RADIUS;
    dy = (dy / dist) * JOY_MAX_RADIUS;
  }
  joystickKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  const normX = dx / JOY_MAX_RADIUS;
  const normZ = dy / JOY_MAX_RADIUS;
  if (Math.hypot(normX, normZ) < 0.16) {
    playerMove.joyX = 0;
    playerMove.joyZ = 0;
  } else {
    playerMove.joyX = normX;
    playerMove.joyZ = normZ;
    playerMove.target = null;
  }
}

function resetJoystick() {
  joyPointerId = null;
  playerMove.joyX = 0;
  playerMove.joyZ = 0;
  joystickKnobEl.style.transform = 'translate(0px, 0px)';
}

joystickEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudioOnce();
  joyPointerId = e.pointerId;
  joystickEl.setPointerCapture(e.pointerId);
  updateJoystickFromEvent(e);
});
joystickEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  e.preventDefault();
  updateJoystickFromEvent(e);
});
joystickEl.addEventListener('pointerup', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});
joystickEl.addEventListener('pointercancel', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});

// 1st-person hand rig
const firstPersonRig = createFirstPersonRig();
firstPersonRig.setAppearance(appState.avatar);
firstPersonRig.group.visible = appState.cameraMode === 'first';
camera.add(firstPersonRig.group);

// --- 2D Floating Nameplates & Speech Bubbles ---
const nameplatesLayer = document.getElementById('nameplates-layer');
const nameplateEls = new Map();
const bubblesLayer = document.getElementById('bubbles-layer');
const activeBubbles = new Map();

function ensureNameplate(ownerId, label, isMe = false) {
  let el = nameplateEls.get(ownerId);
  if (!el) {
    el = document.createElement('div');
    el.className = isMe ? 'nameplate me' : 'nameplate';
    nameplatesLayer.appendChild(el);
    nameplateEls.set(ownerId, el);
  }
  const desired = isMe ? `나 · ${label}` : label;
  if (el.dataset.label !== desired) {
    el.dataset.label = desired;
    el.innerHTML = isMe
      ? `<span class="nameplate-dot"></span><span></span>`
      : `<span></span>`;
    el.querySelector('span:last-child').textContent = desired;
  }
  return el;
}

function showSpeechBubble(ownerId, text, durationMs = 4000) {
  const clean = text.trim().slice(0, 24);
  if (!clean) return;

  const existing = activeBubbles.get(ownerId);
  if (existing) {
    existing.el.remove();
    activeBubbles.delete(ownerId);
  }

  const el = document.createElement('div');
  el.className = 'speech-bubble';
  el.textContent = clean;
  bubblesLayer.appendChild(el);

  activeBubbles.set(ownerId, {
    el,
    expiresAt: performance.now() + durationMs,
    fading: false,
  });
}

// --- Toast Notification ---
const toastEl = document.getElementById('toast');
let toastTimeout = null;
function showToast(message, durationMs = 2800) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, durationMs);
}

// --- Corner Bench Cat & Real-Time Multiplayer ---
const companions = createCompanionsManager(scene, smokeSystem, showSpeechBubble);
companions.setVisible(appState.profile.showAiCompanions);

const btnRoom = document.getElementById('btn-room');
const presenceTextEl = document.getElementById('presence-text');
const roomNameLabelEl = document.getElementById('room-name-label');
const roomStatusSubEl = document.getElementById('room-status-sub');
const btnJoinPublic = document.getElementById('btn-join-public');

function getLocalMultiplayerState() {
  return {
    x: Number(playerAvatar.root.position.x.toFixed(3)),
    z: Number(playerAvatar.root.position.z.toFixed(3)),
    rotY: Number(playerAvatar.root.rotation.y.toFixed(3)),
    isWalking: playerMove.isWalking,
    isPuffing: breath.phase === 'inhale',
    avatar: { ...appState.avatar },
    nickname: appState.profile.nickname || '노을손님',
  };
}

function updatePresenceUI(peerCount, status) {
  const realTotal = peerCount + 1;
  const dot = btnRoom.querySelector('.presence-dot');
  if (dot) {
    dot.classList.toggle('connecting', status === 'connecting');
    dot.classList.toggle('offline', status === 'offline');
  }

  if (status === 'connecting') {
    presenceTextEl.textContent = '연결 중...';
  } else if (status === 'offline') {
    presenceTextEl.textContent = '오프라인';
  } else if (peerCount > 0) {
    presenceTextEl.textContent = `${realTotal}명 동행 중`;
  } else {
    presenceTextEl.textContent = '실시간 1명';
  }

  const roomId = multiplayer.getRoomId();
  const isPublic = roomId === 'public';
  roomNameLabelEl.textContent = isPublic ? '공개 옥상' : `비공개 방 (${roomId})`;
  roomStatusSubEl.textContent =
    status === 'offline'
      ? '네트워크 연결 후 실시간 동행이 활성화됩니다'
      : `현재 실시간 접속 ${realTotal}명 · 링크 공유 시 바로 입장`;
  btnJoinPublic.classList.toggle('hidden', isPublic);
}

const multiplayer = createMultiplayerManager({
  scene,
  smokeSystem,
  getLocalState: getLocalMultiplayerState,
  onShowBubble: showSpeechBubble,
  onPeerCountChange: (count, status) => updatePresenceUI(count, status),
  onToast: showToast,
  onGreetReceived: (kind, fromName) => {
    if (kind === 'lighterShare') {
      audio.playLighter();
      playerAvatar.triggerLighterFlame();
      firstPersonRig.triggerLighterFlame();
      appendChatMessage('', `${fromName}님이 불을 빌려주었어요 🔥`, true);
      showToast(`🔥 ${fromName}님이 라이터 불을 빌려주었어요!`, 2600);
    } else if (kind === 'cheers') {
      audio.playCheersClink();
      appendChatMessage('', `${fromName}님과 건배했어요 ☕`, true);
      showToast(`☕ ${fromName}님과 건배!`, 2400);
    } else {
      audio.playGreetPop();
    }
  },
  onChatReceived: (author, text) => appendChatMessage(author, text, false),
  onRemoteToss: (peer, ev) => {
    const startPos = new THREE.Vector3();
    peer.avatar.getEmberWorldPos(startPos);
    tossGame.launchThrow(startPos, ev.error || 0, Boolean(ev.hit), (hit) => {
      if (hit) {
        audio.playTossGoal(ev.combo || 1);
        showSpeechBubble(`peer:${peer.id}`, `골인! ${ev.combo || 1}콤보 🔥`, 3000);
        appendChatMessage('', `${peer.nickname}님이 재떨이 꽁초 슛 성공! (${ev.combo || 1}콤보)`, true);
      } else {
        audio.playTossMiss();
      }
    });
  },
  onGuestbookReceived: (note) => {
    if (!note || !note.id || !note.text) return;
    if (appState.guestbook.some((n) => n.id === note.id)) return;
    appState.guestbook.unshift(note);
    if (appState.guestbook.length > 30) appState.guestbook.length = 30;
    saveState();
    renderGuestbook();
    showToast(`📝 ${note.author}님이 옥상 방명록에 메모를 남겼어요`, 2400);
  },
});

function getRoomFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('room') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return raw || 'public';
}

function switchRoom(roomId) {
  const url = new URL(window.location.href);
  if (roomId === 'public') {
    url.searchParams.delete('room');
  } else {
    url.searchParams.set('room', roomId);
  }
  window.history.replaceState({}, '', url.toString());
  multiplayer.join(roomId);
}

// --- Raycaster ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function raycastScene(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  if (multiplayer.interactiveRoots.length > 0) {
    const peerHits = raycaster.intersectObjects(multiplayer.interactiveRoots, true);
    if (peerHits.length > 0 && peerHits[0].object.userData.remotePeerId) {
      return { kind: 'peer', id: peerHits[0].object.userData.remotePeerId };
    }
  }

  if (companions.isVisible()) {
    const aiHits = raycaster.intersectObjects(companions.interactiveRoots, true);
    if (aiHits.length > 0 && aiHits[0].object.userData.companionId) {
      return { kind: 'ai', id: aiHits[0].object.userData.companionId };
    }
  }

  // Interactive 3D rooftop props (Standing Ashtray & Guestbook Corkboard!)
  const propHits = raycaster.intersectObjects(world.interactiveProps, true);
  if (propHits.length > 0 && propHits[0].object.userData.interactKind) {
    return { kind: 'prop', prop: propHits[0].object.userData.interactKind };
  }

  const floorHits = raycaster.intersectObjects(world.floorHitMeshes, false);
  if (floorHits.length > 0) {
    return { kind: 'floor', point: floorHits[0].point };
  }

  return null;
}

// --- Camera Control ---
const camState = {
  blend: appState.cameraMode === 'first' ? 1 : 0,
  yawOffset: 0,
  pitchOffset: 0,
  targetYaw: 0,
  targetPitch: 0,
  followX: initialSpawnX,
  followZ: -1.08,
  dragging: false,
  downX: 0,
  downY: 0,
  lastX: 0,
  lastY: 0,
};

canvas.addEventListener('pointerdown', (e) => {
  unlockAudioOnce();
  camState.dragging = true;
  camState.downX = e.clientX;
  camState.downY = e.clientY;
  camState.lastX = e.clientX;
  camState.lastY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (camState.dragging) {
    const dx = e.clientX - camState.lastX;
    const dy = e.clientY - camState.lastY;
    camState.lastX = e.clientX;
    camState.lastY = e.clientY;

    camState.targetYaw = THREE.MathUtils.clamp(camState.targetYaw - dx * 0.0032, -0.2, 0.2);
    camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch - dy * 0.0022, -0.08, 0.12);
    return;
  }

  if (e.target === canvas) {
    const hit = raycastScene(e.clientX, e.clientY);
    canvas.style.cursor = hit ? 'pointer' : 'grab';
  }
});

window.addEventListener('pointerup', (e) => {
  if (!camState.dragging) return;
  camState.dragging = false;

  const moveDist = Math.hypot(e.clientX - camState.downX, e.clientY - camState.downY);
  if (moveDist < 6 && e.target === canvas) {
    const hit = raycastScene(e.clientX, e.clientY);
    if (!hit) return;

    if (hit.kind === 'peer') {
      const res = multiplayer.interactWithPeer(hit.id, normalizeItemId(appState.avatar.item));
      if (res) {
        playerAvatar.triggerNod();
        if (res.action === 'lighterShare') {
          audio.playLighter();
          playerAvatar.triggerLighterFlame();
          firstPersonRig.triggerLighterFlame();
          appendChatMessage('', `${res.nickname}님에게 불을 빌려주었어요 🔥`, true);
        } else if (res.action === 'cheers') {
          audio.playCheersClink();
          appendChatMessage('', `${res.nickname}님과 건배했어요 ☕`, true);
        } else {
          audio.playGreetPop();
        }
      }
    } else if (hit.kind === 'ai') {
      if (companions.greetCompanion(hit.id)) {
        playerAvatar.triggerNod();
        audio.playCatMeow();
      }
    } else if (hit.kind === 'prop') {
      if (hit.prop === 'ashtray') {
        openTossPanel();
      } else if (hit.prop === 'guestbook') {
        openGuestbookModal();
      }
    } else if (hit.kind === 'floor') {
      const clamped = world.clampToRooftop(hit.point.x, hit.point.z);
      playerMove.target = clamped;
      world.showWalkMarker(clamped.x, clamped.z);
    }
  }
});

canvas.addEventListener('dblclick', () => {
  camState.targetYaw = 0;
  camState.targetPitch = 0;
});

// --- Breathing & Puff / Skill State Machine ---
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;
const INHALE_MAX_SEC = 3.0;
const EXHALE_SEC = 2.6;

const breath = {
  phase: 'idle',
  inhaleTime: 0,
  exhaleTime: 0,
  lastCharge: 0,
};

const btnPuff = document.getElementById('btn-puff');
const ringProgress = document.getElementById('ring-progress');
const puffSkillTagEl = document.getElementById('puff-skill-tag');
const puffLabelEl = document.getElementById('puff-label');
const breathHintEl = document.getElementById('breath-hint');
const cigPipsEl = document.getElementById('cig-pips');
const audioPromptEl = document.getElementById('audio-prompt');

function unlockAudioOnce() {
  if (!audio.isUnlocked()) {
    audio.unlock();
    audio.setMood(appState.mood);
    audioPromptEl.style.opacity = '0';
    setTimeout(() => audioPromptEl.classList.add('hidden'), 450);
  }
}

function setRingRatio(ratio) {
  const clamped = THREE.MathUtils.clamp(ratio, 0, 1);
  ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
}

function updateCigLengthVisuals() {
  const remainingRatio = 1 - (appState.stats.currentCigPuffs / PUFFS_PER_CIG) * 0.72;
  playerAvatar.setCigRemaining(remainingRatio);
  firstPersonRig.setCigRemaining(remainingRatio);
}

function renderCigPips() {
  const item = normalizeItemId(appState.avatar.item);
  const showPips = item === 'classic' || item === 'menthol' || item === 'cigar';
  cigPipsEl.innerHTML = '';
  if (!showPips) return;

  for (let i = 0; i < PUFFS_PER_CIG; i++) {
    const pip = document.createElement('span');
    pip.className = 'cig-pip';
    if (i < appState.stats.currentCigPuffs) {
      pip.classList.add('used');
    } else if (i === appState.stats.currentCigPuffs && breath.phase === 'inhale') {
      pip.classList.add('active');
    }
    cigPipsEl.appendChild(pip);
  }
}

function startPuff() {
  unlockAudioOnce();
  if (breath.phase === 'inhale') return;

  const item = normalizeItemId(appState.avatar.item);
  breath.phase = 'inhale';
  breath.inhaleTime = 0;
  breath.exhaleTime = 0;

  btnPuff.classList.add('inhaling');
  btnPuff.classList.remove('exhaling');

  if (item === 'coffee') {
    puffLabelEl.textContent = '마시는 중';
    breathHintEl.textContent = '따뜻한 커피 한 모금...';
  } else if (item === 'lollipop') {
    puffLabelEl.textContent = '달콤하게';
    breathHintEl.textContent = '담배 대신 달콤한 사탕 한 입';
  } else if (item === 'vape') {
    puffLabelEl.textContent = '충전 중';
    breathHintEl.textContent = '길게 누를수록 거대한 구름이 피어올라요';
  } else if (item === 'cigar') {
    puffLabelEl.textContent = '깊게 빨기';
    breathHintEl.textContent = '떼면 도넛 연기 링이 날아가요';
  } else {
    puffLabelEl.textContent = '들이마시기';
    breathHintEl.textContent = '숨을 깊게 들이마셨다가 떼어보세요';
  }

  audio.startInhale(item);
  multiplayer.broadcastState(true);
  renderCigPips();
}

function releasePuff() {
  if (breath.phase !== 'inhale') return;
  audio.stopInhale();

  const item = normalizeItemId(appState.avatar.item);
  const smoke = isSmokeItem(item);
  const charge = THREE.MathUtils.clamp(breath.inhaleTime / INHALE_MAX_SEC, 0.25, 1.0);
  breath.lastCharge = charge;
  breath.phase = 'exhale';
  breath.exhaleTime = 0;

  btnPuff.classList.remove('inhaling');
  btnPuff.classList.add('exhaling');
  puffLabelEl.textContent = smoke ? '내쉬기' : '후—';
  breathHintEl.textContent =
    item === 'coffee'
      ? '마음이 조금 따뜻해졌어요'
      : item === 'lollipop'
        ? '달콤하게 잘 넘겼어요!'
        : '천천히 숨을 내쉬며 풍경을 바라보세요';

  multiplayer.broadcastState(true);

  if (smoke) {
    audio.playExhale(item === 'vape' ? charge * 1.15 : charge);
    playerAvatar.triggerExhaleTilt(1.15 + charge * 0.8);
    multiplayer.broadcastEvent({ type: 'exhale', charge, style: item });

    smokeSystem.startExhaleStream(
      (out) => {
        if (appState.cameraMode === 'first') {
          const fwd = new THREE.Vector3();
          camera.getWorldPosition(out);
          camera.getWorldDirection(fwd);
          out.addScaledVector(fwd, 0.42);
          out.y -= 0.14;
        } else {
          playerAvatar.getMouthWorldPos(out);
        }
      },
      (out) => {
        if (appState.cameraMode === 'first') {
          camera.getWorldDirection(out);
          out.y += 0.24;
        } else {
          out
            .set(0, 0.4, -1)
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), playerAvatar.root.rotation.y);
        }
      },
      charge,
      item
    );

    appState.stats.totalPuffs += 1;
    appState.stats.currentCigPuffs += 1;

    if (appState.stats.currentCigPuffs >= PUFFS_PER_CIG) {
      appState.stats.resistedCigarettes += 1;
      appState.stats.currentCigPuffs = 0;
      audio.playFinishChime();
      smokeSystem.emitAshSparks(world.ashtrayTopWorldPos, 10);

      const n = appState.stats.resistedCigarettes;
      const saved = n * PRICE_PER_CIG;
      if (n === 1) {
        showToast('1개비 참음! 새 뷰 [새벽 바다] & [헤드폰]이 해금되었어요', 4500);
      } else if (n === 2) {
        showToast('2개비 참음! 새 뷰 [겨울 눈] & [선글라스]가 해금되었어요', 4500);
      } else if (n === 3) {
        showToast('3개비 참음! 스페셜 [고양이 귀]가 해금되었어요', 4500);
      } else {
        showToast(
          `한 개비를 대리만족으로 넘겼어요 (누적 ${n}개비 · ₩${saved.toLocaleString()})`,
          3800
        );
      }
    }

    saveState();
    updateCigLengthVisuals();
    renderStatsUI();
    renderUnlockStates();
    renderCigPips();
  } else if (item === 'lollipop') {
    audio.playSweetSparkle();
    multiplayer.broadcastEvent({ type: 'sparkle' });
    const pos = new THREE.Vector3();
    if (appState.cameraMode === 'first') firstPersonRig.getEmberWorldPos(pos);
    else playerAvatar.getEmberWorldPos(pos);
    smokeSystem.emitSweetSparkles(pos, 9);
  } else {
    audio.playExhale(0.45);
    const mugPos = new THREE.Vector3();
    if (appState.cameraMode === 'first') firstPersonRig.getMugTopWorldPos(mugPos);
    else playerAvatar.getMugTopWorldPos(mugPos);
    smokeSystem.emitSteam(mugPos);
    smokeSystem.emitSteam(mugPos);
  }
}

function finishExhale() {
  const item = normalizeItemId(appState.avatar.item);
  breath.phase = 'idle';
  breath.inhaleTime = 0;
  breath.exhaleTime = 0;
  btnPuff.classList.remove('inhaling', 'exhaling');
  puffLabelEl.textContent = item === 'coffee' ? '한 모금' : item === 'lollipop' ? '한 입' : '꾹 누르기';
  breathHintEl.textContent = 'WASD·바닥 클릭 이동 · Space 한 모금 · 1~6 스킬';
  setRingRatio(0);
}

btnPuff.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnPuff.setPointerCapture(e.pointerId);
  startPuff();
});
btnPuff.addEventListener('pointerup', () => releasePuff());
btnPuff.addEventListener('pointercancel', () => releasePuff());

const MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

window.addEventListener('keydown', (e) => {
  if (document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;

  if (MOVE_KEYS.has(e.code)) {
    unlockAudioOnce();
    keysDown.add(e.code);
    playerMove.target = null;
    return;
  }

  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    if (tossState.open) {
      executeToss();
    } else {
      startPuff();
    }
  } else if (e.key.toLowerCase() === 'v' && !e.repeat) {
    toggleCameraMode();
  } else if (!e.repeat && e.key >= '1' && e.key <= '6') {
    const idx = Number(e.key) - 1;
    if (ITEM_SKILLS[idx]) selectItemSkill(ITEM_SKILLS[idx].id);
  } else if (e.key === 'Escape') {
    quitModalBackdrop.classList.add('hidden');
    guestbookBackdrop.classList.add('hidden');
    drawerEl.classList.add('hidden');
    bubblePopover.classList.add('hidden');
    closeTossPanel();
    roomPopover.classList.add('hidden');
  }
});

window.addEventListener('keyup', (e) => {
  if (MOVE_KEYS.has(e.code)) keysDown.delete(e.code);
  if (e.code === 'Space') {
    e.preventDefault();
    releasePuff();
  }
});

window.addEventListener('blur', () => {
  keysDown.clear();
});

// --- 5-Minute Rooftop Break Timer ---
const btnTimer = document.getElementById('btn-timer');
const timerTextEl = document.getElementById('timer-text');
const BREAK_SECONDS = 5 * 60;
let timerRunning = false;
let timerRemaining = BREAK_SECONDS;
let timerInterval = null;

function formatMMSS(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function stopBreakTimer(reset = true) {
  timerRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  if (reset) timerRemaining = BREAK_SECONDS;
  btnTimer.classList.remove('running');
  timerTextEl.textContent = '5분';
  const dBtn = document.getElementById('btn-drawer-timer');
  if (dBtn) {
    dBtn.classList.remove('active');
    dBtn.textContent = '5분 휴식 시작';
  }
}

function toggleBreakTimer() {
  unlockAudioOnce();
  if (timerRunning) {
    stopBreakTimer(true);
    showToast('5분 휴식 타이머를 종료했어요', 1600);
    return;
  }
  timerRunning = true;
  timerRemaining = BREAK_SECONDS;
  btnTimer.classList.add('running');
  timerTextEl.textContent = formatMMSS(timerRemaining);
  const dBtn = document.getElementById('btn-drawer-timer');
  if (dBtn) {
    dBtn.classList.add('active');
    dBtn.textContent = `휴식 중 (${formatMMSS(timerRemaining)})`;
  }
  showToast('옥상 5분 휴식을 시작할게요', 2000);

  timerInterval = setInterval(() => {
    timerRemaining -= 1;
    if (timerRemaining <= 0) {
      stopBreakTimer(true);
      audio.playTimerBell();
      showToast('5분 잘 쉬었어요! 숨 한 번 고르고 다시 힘내볼까요?', 4500);
      return;
    }
    const fmt = formatMMSS(timerRemaining);
    timerTextEl.textContent = fmt;
    const db = document.getElementById('btn-drawer-timer');
    if (db) db.textContent = `휴식 중 (${fmt})`;
  }, 1000);
}

btnTimer.addEventListener('click', toggleBreakTimer);
document.getElementById('btn-drawer-timer').addEventListener('click', toggleBreakTimer);

// --- Multiplayer Room Popover UI ---
const roomPopover = document.getElementById('room-popover');
const btnCloseRoom = document.getElementById('btn-close-room');
const inputNickname = document.getElementById('input-nickname');
const btnCopyInvite = document.getElementById('btn-copy-invite');
const btnCreatePrivate = document.getElementById('btn-create-private');
const checkAiCompanions = document.getElementById('check-ai-companions');

inputNickname.value = appState.profile.nickname || '노을손님';
checkAiCompanions.checked = appState.profile.showAiCompanions;

btnRoom.addEventListener('click', () => {
  unlockAudioOnce();
  roomPopover.classList.toggle('hidden');
});
btnCloseRoom.addEventListener('click', () => roomPopover.classList.add('hidden'));

inputNickname.addEventListener('change', () => {
  appState.profile.nickname = inputNickname.value.trim().slice(0, 10) || '노을손님';
  inputNickname.value = appState.profile.nickname;
  saveState();
  multiplayer.broadcastState(true);
  showToast(`닉네임을 '${appState.profile.nickname}'으로 바꿨어요`, 1800);
});

checkAiCompanions.addEventListener('change', () => {
  appState.profile.showAiCompanions = checkAiCompanions.checked;
  companions.setVisible(appState.profile.showAiCompanions);
  saveState();
});

async function copyCurrentUrl(msg) {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast(msg, 2800);
  } catch {
    showToast(`링크: ${window.location.href}`, 3800);
  }
}

btnCopyInvite.addEventListener('click', () => {
  copyCurrentUrl('현재 옥상 링크를 복사했어요! 친구에게 보내보세요');
});

btnCreatePrivate.addEventListener('click', () => {
  const code = `soom-${Math.random().toString(36).slice(2, 6)}`;
  switchRoom(code);
  copyCurrentUrl(`비공개 방(${code}) 생성 & 링크 복사 완료!`);
  roomPopover.classList.add('hidden');
});

btnJoinPublic.addEventListener('click', () => {
  switchRoom('public');
  showToast('공개 옥상으로 이동했어요', 2000);
  roomPopover.classList.add('hidden');
});

// --- UI Bindings ---
const moodLabelEl = document.getElementById('mood-label');
const statsPillEl = document.getElementById('stats-pill');
const statsTextEl = document.getElementById('stats-text');
const btnOpenDashboard = document.getElementById('btn-open-dashboard');
const btnOpenDashboardDrawer = document.getElementById('btn-open-dashboard-drawer');
const btnToggleStats = document.getElementById('btn-toggle-stats');
const btnShowStatsCollapsed = document.getElementById('btn-show-stats-collapsed');
const btnBgm = document.getElementById('btn-bgm');
const btnAudio = document.getElementById('btn-audio');
const btnHudFocus = document.getElementById('btn-hud-focus');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const btnCustomize = document.getElementById('btn-customize');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const drawerEl = document.getElementById('drawer');
const btnCamera = document.getElementById('btn-camera');
const cameraLabelEl = document.getElementById('camera-label');
const skillHotbarEl = document.getElementById('skill-hotbar');
const btnSecondaryAction = document.getElementById('btn-secondary-action');
const btnNewCig = document.getElementById('btn-new-cig');
const btnBubbleMenu = document.getElementById('btn-bubble-menu');
const chatUnreadDotEl = document.getElementById('chat-unread-dot');
const btnCloseChat = document.getElementById('btn-close-chat');
const chatLogEl = document.getElementById('chat-log');
const bubblePopover = document.getElementById('bubble-popover');
const bubbleCustomForm = document.getElementById('bubble-custom-form');
const bubbleCustomInput = document.getElementById('bubble-custom-input');

// Toss Mini-Game Elements
const btnOpenToss = document.getElementById('btn-open-toss');
const tossPanelEl = document.getElementById('toss-panel');
const btnCloseToss = document.getElementById('btn-close-toss');
const tossScoreTextEl = document.getElementById('toss-score-text');
const tossSweetZoneEl = document.getElementById('toss-sweet-zone');
const tossNeedleEl = document.getElementById('toss-needle');
const btnTossThrow = document.getElementById('btn-toss-throw');

// Guestbook Modal Elements
const btnOpenGuestbook = document.getElementById('btn-open-guestbook');
const guestbookBackdrop = document.getElementById('guestbook-backdrop');
const btnCloseGuestbook = document.getElementById('btn-close-guestbook');
const guestbookForm = document.getElementById('guestbook-form');
const guestbookInput = document.getElementById('guestbook-input');
const guestbookGrid = document.getElementById('guestbook-grid');
const drawerResistedEl = document.getElementById('drawer-resisted');
const drawerSavedEl = document.getElementById('drawer-saved');
const btnResetStats = document.getElementById('btn-reset-stats');
const sliderAmbient = document.getElementById('slider-ambient');
const sliderSfx = document.getElementById('slider-sfx');
const sliderBgm = document.getElementById('slider-bgm');
const inputCustomBg = document.getElementById('input-custom-bg');
const btnClearCustomBg = document.getElementById('btn-clear-custom-bg');

// Quit Dashboard Modal Elements
const quitModalBackdrop = document.getElementById('quit-modal-backdrop');
const btnCloseModal = document.getElementById('btn-close-modal');
const inputQuitDate = document.getElementById('input-quit-date');
const selectDailyCigs = document.getElementById('select-daily-cigs');
const dashElapsedEl = document.getElementById('dash-elapsed');
const dashResistedSubEl = document.getElementById('dash-resisted-sub');
const dashTotalSavedEl = document.getElementById('dash-total-saved');
const dashSavedSubEl = document.getElementById('dash-saved-sub');
const milestonesListEl = document.getElementById('milestones-list');
const unlocksListEl = document.getElementById('unlocks-list');
const btnPreviewUnlocks = document.getElementById('btn-preview-unlocks');

let customBgActive = false;

function selectItemSkill(itemId) {
  unlockAudioOnce();
  const norm = normalizeItemId(itemId);
  appState.avatar.item = norm;
  playerAvatar.setAppearance(appState.avatar);
  firstPersonRig.setAppearance(appState.avatar);
  multiplayer.broadcastState(true);

  if (norm === 'classic' || norm === 'menthol' || norm === 'cigar') {
    audio.playLighter();
    playerAvatar.triggerLighterFlame();
    firstPersonRig.triggerLighterFlame();
    multiplayer.broadcastEvent({ type: 'lighter' });
  } else if (norm === 'lollipop') {
    audio.playSweetSparkle();
  }

  saveState();
  renderItemUI();
  const meta = getItemMeta(norm);
  showToast(`${meta.label} 선택 — ${meta.skill}`, 2000);
}

function buildSkillHotbar() {
  skillHotbarEl.innerHTML = '';
  ITEM_SKILLS.forEach((sk, idx) => {
    const btn = document.createElement('button');
    btn.className = 'hotbar-slot';
    btn.dataset.skillId = sk.id;
    btn.title = `${sk.label} (${sk.skill})`;
    btn.innerHTML = `<span class="hotbar-key">${idx + 1}</span><span>${sk.short}</span>`;
    btn.addEventListener('click', () => selectItemSkill(sk.id));
    skillHotbarEl.appendChild(btn);
  });
}

function renderStatsUI() {
  const count = appState.stats.resistedCigarettes;
  const saved = count * PRICE_PER_CIG;
  statsTextEl.textContent = `참음 ${count} · ₩${saved.toLocaleString()}`;
  drawerResistedEl.textContent = `${count}개비`;
  drawerSavedEl.textContent = `₩${saved.toLocaleString()}`;

  if (appState.stats.showStats) {
    statsPillEl.classList.remove('hidden');
    btnShowStatsCollapsed.classList.add('hidden');
  } else {
    statsPillEl.classList.add('hidden');
    btnShowStatsCollapsed.classList.remove('hidden');
  }
}

function renderUnlockStates() {
  const moodLabels = {
    sunset: '노을',
    night: '심야',
    rainy: '비',
    ocean: '바다',
    snow: '눈',
  };
  document.querySelectorAll('[data-mood]').forEach((btn) => {
    const key = btn.dataset.mood;
    const unlocked = isFeatureUnlocked('mood', key);
    btn.classList.toggle('locked', !unlocked);
    btn.textContent = unlocked ? moodLabels[key] : `${moodLabels[key]} 🔒`;
  });

  const accLabels = {
    none: '없음',
    headphones: '헤드폰',
    sunglasses: '선글라스',
    catEars: '고양이 귀',
  };
  document.querySelectorAll('[data-accessory]').forEach((btn) => {
    const key = btn.dataset.accessory;
    const unlocked = isFeatureUnlocked('accessory', key);
    btn.classList.toggle('locked', !unlocked);
    btn.classList.toggle('active', appState.avatar.accessory === key);
    btn.textContent = unlocked ? accLabels[key] : `${accLabels[key]} 🔒`;
  });
}

function renderQuitDashboard() {
  const n = appState.stats.resistedCigarettes;
  const puffSaved = n * PRICE_PER_CIG;
  dashResistedSubEl.textContent = `옥상 대리만족 ${n}개비`;

  inputQuitDate.value = appState.stats.quitStartDate || '';
  selectDailyCigs.value = String(appState.stats.dailyCigs || 10);

  let elapsedHours = 0;
  let timeSavedMoney = 0;
  if (appState.stats.quitStartDate) {
    const startMs = new Date(appState.stats.quitStartDate).getTime();
    if (!Number.isNaN(startMs)) {
      const diffMs = Math.max(0, Date.now() - startMs);
      elapsedHours = diffMs / (1000 * 60 * 60);
      const days = Math.floor(elapsedHours / 24);
      const hours = Math.floor(elapsedHours % 24);
      const mins = Math.floor((diffMs / (1000 * 60)) % 60);
      dashElapsedEl.textContent =
        days > 0 ? `D+${days}일 ${hours}시간` : `${hours}시간 ${mins}분`;
      const estCigsAvoided = Math.floor((elapsedHours / 24) * (appState.stats.dailyCigs || 10));
      timeSavedMoney = estCigsAvoided * PRICE_PER_CIG;
    }
  } else {
    dashElapsedEl.textContent = '시작일을 설정해 보세요';
  }

  const totalSaved = Math.max(puffSaved, timeSavedMoney);
  dashTotalSavedEl.textContent = `₩${totalSaved.toLocaleString()}`;
  dashSavedSubEl.textContent = appState.stats.quitStartDate
    ? `하루 ${appState.stats.dailyCigs}개비 기준 추정`
    : '옥상 참은 개비 기준 (개비당 225원)';

  milestonesListEl.innerHTML = '';
  for (const m of HEALTH_MILESTONES) {
    const pct = appState.stats.quitStartDate
      ? Math.min(100, Math.round((elapsedHours / m.hours) * 100))
      : 0;
    const item = document.createElement('div');
    item.className = 'milestone-item';
    item.innerHTML = `
      <div class="milestone-top">
        <strong>${m.title}</strong>
        <span>${pct >= 100 ? '달성' : `${pct}%`}</span>
      </div>
      <div class="milestone-desc">${m.desc}</div>
      <div class="milestone-bar"><div class="milestone-fill" style="width:${pct}%"></div></div>
    `;
    milestonesListEl.appendChild(item);
  }

  const tiers = [
    { req: 1, label: '새벽 바다 뷰 + 헤드폰' },
    { req: 2, label: '겨울 눈 뷰 + 선글라스' },
    { req: 3, label: '고양이 귀 액세서리' },
  ];
  unlocksListEl.innerHTML = '';
  for (const t of tiers) {
    const done = n >= t.req || appState.stats.previewAllUnlocks;
    const row = document.createElement('div');
    row.className = 'unlock-row';
    row.innerHTML = `
      <span>${t.label}</span>
      <span class="unlock-badge ${done ? 'done' : ''}">
        ${done ? '해금 완료' : `${n}/${t.req} 개비`}
      </span>
    `;
    unlocksListEl.appendChild(row);
  }

  btnPreviewUnlocks.classList.toggle('active', appState.stats.previewAllUnlocks);
  btnPreviewUnlocks.textContent = appState.stats.previewAllUnlocks
    ? '전체 미리보기 ON'
    : '전체 미리보기 OFF';
}

function openQuitDashboard() {
  unlockAudioOnce();
  drawerEl.classList.add('hidden');
  renderQuitDashboard();
  quitModalBackdrop.classList.remove('hidden');
}

btnOpenDashboard.addEventListener('click', openQuitDashboard);
btnOpenDashboardDrawer.addEventListener('click', openQuitDashboard);
btnCloseModal.addEventListener('click', () => quitModalBackdrop.classList.add('hidden'));
quitModalBackdrop.addEventListener('click', (e) => {
  if (e.target === quitModalBackdrop) quitModalBackdrop.classList.add('hidden');
});

inputQuitDate.addEventListener('change', () => {
  appState.stats.quitStartDate = inputQuitDate.value;
  saveState();
  renderQuitDashboard();
});

selectDailyCigs.addEventListener('change', () => {
  appState.stats.dailyCigs = Number(selectDailyCigs.value) || 10;
  saveState();
  renderQuitDashboard();
});

btnPreviewUnlocks.addEventListener('click', () => {
  appState.stats.previewAllUnlocks = !appState.stats.previewAllUnlocks;
  if (!isFeatureUnlocked('mood', appState.mood)) {
    appState.mood = 'sunset';
    world.setMood('sunset');
    audio.setMood('sunset');
  }
  if (!isFeatureUnlocked('accessory', appState.avatar.accessory)) {
    appState.avatar.accessory = 'none';
    playerAvatar.setAppearance(appState.avatar);
    multiplayer.broadcastState(true);
  }
  saveState();
  renderMoodUI();
  renderUnlockStates();
  renderQuitDashboard();
  showToast(
    appState.stats.previewAllUnlocks
      ? '모든 뷰와 액세서리를 미리 체험해 볼 수 있어요'
      : '기본 해금 모드로 돌아왔어요',
    2200
  );
});

function renderItemUI() {
  const item = normalizeItemId(appState.avatar.item);
  const meta = getItemMeta(item);
  const isStickOrCigar = item === 'classic' || item === 'menthol' || item === 'cigar';

  puffSkillTagEl.textContent = meta.short;
  if (breath.phase === 'idle') {
    puffLabelEl.textContent = item === 'coffee' ? '한 모금' : item === 'lollipop' ? '한 입' : '꾹 누르기';
  }

  btnSecondaryAction.classList.toggle('invisible', !isStickOrCigar);
  btnSecondaryAction.textContent = item === 'menthol' ? '캡슐 톡!' : '재 털기';
  btnNewCig.classList.toggle('invisible', !isStickOrCigar);

  renderCigPips();

  document.querySelectorAll('[data-skill-id]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.skillId === item);
  });
}

function renderMoodUI() {
  moodLabelEl.textContent = getMoodLabel(appState.mood, customBgActive ? '내 사진 뷰' : '');
  document.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mood === appState.mood);
  });
}

function renderCameraUI() {
  cameraLabelEl.textContent = appState.cameraMode === 'first' ? '1인칭' : '3인칭';
}

function toggleCameraMode() {
  unlockAudioOnce();
  appState.cameraMode = appState.cameraMode === 'third' ? 'first' : 'third';
  camState.targetYaw = 0;
  camState.targetPitch = 0;
  saveState();
  renderCameraUI();
}

document.querySelectorAll('[data-mood]').forEach((btn) => {
  btn.addEventListener('click', () => {
    unlockAudioOnce();
    const key = btn.dataset.mood;
    if (!isFeatureUnlocked('mood', key)) {
      const req = getUnlockRequirement('mood', key);
      showToast(`참은 개비 ${req}개비 달성 시 해금돼요 (리포트에서 미리보기 가능)`, 2800);
      return;
    }
    appState.mood = key;
    if (customBgActive) {
      customBgActive = false;
      world.clearCustomBackdrop();
      btnClearCustomBg.classList.add('hidden');
    }
    world.setMood(appState.mood);
    audio.setMood(appState.mood);
    saveState();
    renderMoodUI();
  });
});

inputCustomBg.addEventListener('change', () => {
  const file = inputCustomBg.files && inputCustomBg.files[0];
  if (!file) return;
  unlockAudioOnce();
  world.setCustomBackdropFile(file);
  customBgActive = true;
  btnClearCustomBg.classList.remove('hidden');
  renderMoodUI();
  showToast('나만의 배경 뷰를 적용했어요', 2200);
  inputCustomBg.value = '';
});

btnClearCustomBg.addEventListener('click', () => {
  customBgActive = false;
  world.clearCustomBackdrop();
  btnClearCustomBg.classList.add('hidden');
  renderMoodUI();
  showToast('기본 야경 뷰로 돌아왔어요', 1800);
});

btnCamera.addEventListener('click', toggleCameraMode);

btnSecondaryAction.addEventListener('click', () => {
  unlockAudioOnce();
  const item = normalizeItemId(appState.avatar.item);
  const pos = new THREE.Vector3();
  if (appState.cameraMode === 'first') firstPersonRig.getEmberWorldPos(pos);
  else playerAvatar.getEmberWorldPos(pos);

  playerAvatar.triggerAshFlick();
  firstPersonRig.triggerAshFlick();

  if (item === 'menthol') {
    audio.playCapsulePop();
    smokeSystem.emitMintBurst(pos, 12);
    multiplayer.broadcastEvent({ type: 'capsule' });
    showToast('톡! 멘솔 캡슐이 터졌어요', 1600);
  } else {
    audio.playAshTap();
    smokeSystem.emitAshSparks(pos, 7);
    multiplayer.broadcastEvent({ type: 'ash' });
    showToast('재 털기', 1300);
  }
});

btnNewCig.addEventListener('click', () => {
  unlockAudioOnce();
  audio.playLighter();
  playerAvatar.triggerLighterFlame();
  firstPersonRig.triggerLighterFlame();
  multiplayer.broadcastEvent({ type: 'lighter' });
  appState.stats.currentCigPuffs = 0;
  saveState();
  updateCigLengthVisuals();
  renderCigPips();

  const pos = new THREE.Vector3();
  if (appState.cameraMode === 'first') firstPersonRig.getEmberWorldPos(pos);
  else playerAvatar.getEmberWorldPos(pos);
  smokeSystem.emitAshSparks(pos, 6);
  smokeSystem.emitIdleWisp(pos);
  showToast('찰칵 — 새 개비에 불을 붙였어요', 1800);
});

// --- Live Rooftop Chat Log ---
function appendChatMessage(author, text, isSystem = false) {
  const row = document.createElement('div');
  row.className = isSystem ? 'chat-line sys' : 'chat-line';
  if (isSystem) {
    row.textContent = text;
  } else {
    const strong = document.createElement('strong');
    strong.textContent = author;
    const span = document.createElement('span');
    span.textContent = text;
    row.append(strong, span);
  }
  chatLogEl.appendChild(row);
  while (chatLogEl.children.length > 30) {
    chatLogEl.firstChild.remove();
  }
  chatLogEl.scrollTop = chatLogEl.scrollHeight;

  if (bubblePopover.classList.contains('hidden')) {
    chatUnreadDotEl.classList.remove('hidden');
  }
}

appendChatMessage('', '옥상에 올라왔어요. 옆 친구 클릭으로 불 빌려주기·건배 가능!', true);

function sendChat(msg) {
  const clean = msg.trim().slice(0, 48);
  if (!clean) return;
  showSpeechBubble('player', clean.slice(0, 22), 4500);
  appendChatMessage(appState.profile.nickname || '나', clean, false);
  playerAvatar.triggerNod();
  multiplayer.broadcastEvent({ type: 'bubble', text: clean });
}

btnBubbleMenu.addEventListener('click', () => {
  unlockAudioOnce();
  closeTossPanel();
  bubblePopover.classList.toggle('hidden');
  if (!bubblePopover.classList.contains('hidden')) {
    chatUnreadDotEl.classList.add('hidden');
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
  }
});

btnCloseChat.addEventListener('click', () => bubblePopover.classList.add('hidden'));

document.querySelectorAll('.bubble-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    sendChat(chip.dataset.msg);
  });
});

bubbleCustomForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendChat(bubbleCustomInput.value);
  bubbleCustomInput.value = '';
});

// --- Ashtray Toss Mini-Game ---
const tossState = {
  open: false,
  needle: 0,
  dir: 1,
  combo: 0,
  cooldown: 0,
};

function getTossSweetHalfWidth() {
  // Slightly tighter sweet spot at higher streaks for arcade tension!
  return Math.max(0.055, 0.115 - tossState.combo * 0.009);
}

function updateTossUI() {
  const best = appState.stats.bestTossCombo || 0;
  tossScoreTextEl.textContent = `재떨이 꽁초 슛 · ${tossState.combo}콤보 (최고 ${best})`;
  const hw = getTossSweetHalfWidth();
  tossSweetZoneEl.style.left = `${(0.5 - hw) * 100}%`;
  tossSweetZoneEl.style.width = `${hw * 2 * 100}%`;
}

function openTossPanel() {
  unlockAudioOnce();
  bubblePopover.classList.add('hidden');
  tossState.open = true;
  tossPanelEl.classList.remove('hidden');
  world.setAshtrayHighlight(true);
  updateTossUI();
}

function closeTossPanel() {
  tossState.open = false;
  tossPanelEl.classList.add('hidden');
  world.setAshtrayHighlight(false);
}

function executeToss() {
  if (!tossState.open || tossState.cooldown > 0) return;
  unlockAudioOnce();
  tossState.cooldown = 0.65;

  const error = (tossState.needle - 0.5) * 2; // -1..+1
  const isHit = Math.abs(tossState.needle - 0.5) <= getTossSweetHalfWidth();
  const nextCombo = isHit ? tossState.combo + 1 : 0;

  playerAvatar.triggerAshFlick();
  firstPersonRig.triggerAshFlick();
  const startPos = new THREE.Vector3();
  if (appState.cameraMode === 'first') firstPersonRig.getEmberWorldPos(startPos);
  else playerAvatar.getEmberWorldPos(startPos);

  multiplayer.broadcastEvent({ type: 'toss', hit: isHit, error, combo: nextCombo });

  tossGame.launchThrow(startPos, error, isHit, (hit) => {
    if (hit) {
      tossState.combo = nextCombo;
      if (tossState.combo > (appState.stats.bestTossCombo || 0)) {
        appState.stats.bestTossCombo = tossState.combo;
        saveState();
      }
      audio.playTossGoal(tossState.combo);
      showSpeechBubble('player', `골인! ${tossState.combo}콤보 🔥`, 2800);
      if (tossState.combo >= 3) {
        appendChatMessage('', `🔥 재떨이 꽁초 슛 ${tossState.combo}연속 성공!`, true);
      }
      showToast(`🎯 나이스 슛! 연속 ${tossState.combo}콤보`, 1800);
    } else {
      tossState.combo = 0;
      audio.playTossMiss();
      showSpeechBubble('player', '아깝다...', 2000);
    }
    updateTossUI();
  });
}

btnOpenToss.addEventListener('click', () => {
  if (tossState.open) closeTossPanel();
  else openTossPanel();
});
btnCloseToss.addEventListener('click', closeTossPanel);
btnTossThrow.addEventListener('click', executeToss);

// --- Rooftop Anonymous Guestbook ---
const NOTE_COLORS = ['#fff2a6', '#c7f2e3', '#cfe5ff', '#ffd0d8', '#ffe2b8', '#e5d4ff'];
const likedNotes = new Set();

function renderGuestbook() {
  guestbookGrid.innerHTML = '';
  for (const note of appState.guestbook) {
    const card = document.createElement('div');
    card.className = 'note-card';
    card.style.background = note.color || '#fff2a6';

    const textEl = document.createElement('div');
    textEl.className = 'note-text';
    textEl.textContent = note.text;

    const foot = document.createElement('div');
    foot.className = 'note-foot';
    const authorSpan = document.createElement('span');
    authorSpan.textContent = note.author || '익명';

    const likeBtn = document.createElement('button');
    likeBtn.className = 'note-like-btn';
    likeBtn.textContent = `${likedNotes.has(note.id) ? '♥' : '♡'} ${note.likes || 0}`;
    likeBtn.addEventListener('click', () => {
      if (likedNotes.has(note.id)) return;
      likedNotes.add(note.id);
      note.likes = (note.likes || 0) + 1;
      saveState();
      renderGuestbook();
      audio.playGreetPop();
    });

    foot.append(authorSpan, likeBtn);
    card.append(textEl, foot);
    guestbookGrid.appendChild(card);
  }
}

function openGuestbookModal() {
  unlockAudioOnce();
  drawerEl.classList.add('hidden');
  renderGuestbook();
  guestbookBackdrop.classList.remove('hidden');
}

btnOpenGuestbook.addEventListener('click', openGuestbookModal);
btnCloseGuestbook.addEventListener('click', () => guestbookBackdrop.classList.add('hidden'));
guestbookBackdrop.addEventListener('click', (e) => {
  if (e.target === guestbookBackdrop) guestbookBackdrop.classList.add('hidden');
});

guestbookForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const txt = guestbookInput.value.trim().slice(0, 60);
  if (!txt) return;
  const note = {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    author: appState.profile.nickname || '익명',
    text: txt,
    likes: 1,
    color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
    ts: Date.now(),
  };
  appState.guestbook.unshift(note);
  if (appState.guestbook.length > 30) appState.guestbook.length = 30;
  saveState();
  renderGuestbook();
  multiplayer.broadcastEvent({ type: 'guestbook', note });
  guestbookInput.value = '';
  audio.playGreetPop();
  showToast('옥상 게시판에 메모를 붙였어요 📝', 2000);
});

btnToggleStats.addEventListener('click', () => {
  appState.stats.showStats = false;
  saveState();
  renderStatsUI();
});
btnShowStatsCollapsed.addEventListener('click', () => {
  appState.stats.showStats = true;
  saveState();
  renderStatsUI();
});
btnResetStats.addEventListener('click', () => {
  resetStats();
  world.setMood(appState.mood);
  audio.setMood(appState.mood);
  playerAvatar.setAppearance(appState.avatar);
  multiplayer.broadcastState(true);
  updateCigLengthVisuals();
  renderMoodUI();
  renderStatsUI();
  renderUnlockStates();
  renderCigPips();
  showToast('금연 기록을 초기화했어요', 1800);
});

function getRadioChannelLabel(id) {
  const found = RADIO_CHANNELS.find((c) => c.id === id);
  return found ? found.label : '노을 재즈';
}

function renderAudioUI() {
  iconSoundOn.classList.toggle('hidden', appState.audio.muted);
  iconSoundOff.classList.toggle('hidden', !appState.audio.muted);
  btnBgm.classList.toggle('active', appState.audio.bgmEnabled);
  const chLabel = getRadioChannelLabel(appState.audio.bgmChannel);
  btnBgm.title = appState.audio.bgmEnabled ? `Lo-fi 라디오: ${chLabel} (클릭해 채널 변경)` : 'Lo-fi 라디오 켜기';
  const dBgm = document.getElementById('btn-drawer-bgm');
  if (dBgm) {
    dBgm.classList.toggle('active', appState.audio.bgmEnabled);
    dBgm.textContent = appState.audio.bgmEnabled ? `라디오: ${chLabel}` : '라디오 OFF';
  }
  document.querySelectorAll('[data-radio]').forEach((b) => {
    b.classList.toggle('active', b.dataset.radio === appState.audio.bgmChannel);
  });
  sliderAmbient.value = String(appState.audio.ambientVolume);
  sliderSfx.value = String(appState.audio.sfxVolume);
  sliderBgm.value = String(appState.audio.bgmVolume);
}

// Cycles OFF -> 노을 재즈 -> 심야 피아노 -> 새벽 시티팝 -> OFF
function cycleRadio() {
  unlockAudioOnce();
  if (!appState.audio.bgmEnabled) {
    appState.audio.bgmEnabled = true;
    appState.audio.bgmChannel = RADIO_CHANNELS[0].id;
    audio.setBgmChannel(appState.audio.bgmChannel);
    audio.setBgmEnabled(true);
    showToast(`Lo-fi 라디오 ON · ${RADIO_CHANNELS[0].label}`, 1900);
  } else {
    const idx = RADIO_CHANNELS.findIndex((c) => c.id === appState.audio.bgmChannel);
    if (idx >= 0 && idx < RADIO_CHANNELS.length - 1) {
      const next = RADIO_CHANNELS[idx + 1];
      appState.audio.bgmChannel = next.id;
      audio.setBgmChannel(next.id);
      showToast(`라디오 채널 변경 · ${next.label}`, 1900);
    } else {
      appState.audio.bgmEnabled = false;
      audio.setBgmEnabled(false);
      showToast('Lo-fi 라디오를 껐어요', 1600);
    }
  }
  saveState();
  renderAudioUI();
}

btnBgm.addEventListener('click', cycleRadio);
document.getElementById('btn-drawer-bgm').addEventListener('click', cycleRadio);

document.querySelectorAll('[data-radio]').forEach((btn) => {
  btn.addEventListener('click', () => {
    unlockAudioOnce();
    appState.audio.bgmChannel = btn.dataset.radio;
    appState.audio.bgmEnabled = true;
    audio.setBgmChannel(appState.audio.bgmChannel);
    audio.setBgmEnabled(true);
    saveState();
    renderAudioUI();
    showToast(`Lo-fi 라디오 · ${getRadioChannelLabel(appState.audio.bgmChannel)}`, 1800);
  });
});

btnAudio.addEventListener('click', () => {
  unlockAudioOnce();
  appState.audio.muted = !appState.audio.muted;
  audio.setMuted(appState.audio.muted);
  saveState();
  renderAudioUI();
});

btnHudFocus.addEventListener('click', () => {
  const active = document.body.classList.toggle('hud-focus');
  if (active) {
    drawerEl.classList.add('hidden');
    bubblePopover.classList.add('hidden');
    roomPopover.classList.add('hidden');
  }
  showToast(active ? '뷰 집중 모드 (다시 누르면 버튼 표시)' : '버튼을 다시 표시했어요', 1700);
});

sliderAmbient.addEventListener('input', () => {
  unlockAudioOnce();
  appState.audio.ambientVolume = parseFloat(sliderAmbient.value);
  audio.setAmbientVolume(appState.audio.ambientVolume);
  saveState();
});

sliderSfx.addEventListener('input', () => {
  unlockAudioOnce();
  appState.audio.sfxVolume = parseFloat(sliderSfx.value);
  audio.setSfxVolume(appState.audio.sfxVolume);
  saveState();
});

sliderBgm.addEventListener('input', () => {
  unlockAudioOnce();
  appState.audio.bgmVolume = parseFloat(sliderBgm.value);
  audio.setBgmVolume(appState.audio.bgmVolume);
  saveState();
});

btnCustomize.addEventListener('click', () => {
  unlockAudioOnce();
  drawerEl.classList.toggle('hidden');
});
btnCloseDrawer.addEventListener('click', () => drawerEl.classList.add('hidden'));

document.querySelectorAll('[data-outfit]').forEach((btn) => {
  btn.addEventListener('click', () => {
    appState.avatar.outfitType = btn.dataset.outfit;
    playerAvatar.setAppearance(appState.avatar);
    firstPersonRig.setAppearance(appState.avatar);
    multiplayer.broadcastState(true);
    saveState();
    document.querySelectorAll('[data-outfit]').forEach((b) => {
      b.classList.toggle('active', b.dataset.outfit === appState.avatar.outfitType);
    });
  });
});

document.querySelectorAll('[data-hat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    appState.avatar.hatType = btn.dataset.hat;
    playerAvatar.setAppearance(appState.avatar);
    multiplayer.broadcastState(true);
    saveState();
    document.querySelectorAll('[data-hat]').forEach((b) => {
      b.classList.toggle('active', b.dataset.hat === appState.avatar.hatType);
    });
  });
});

document.querySelectorAll('[data-accessory]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.accessory;
    if (!isFeatureUnlocked('accessory', key)) {
      const req = getUnlockRequirement('accessory', key);
      showToast(`참은 개비 ${req}개비 달성 시 해금돼요 (리포트에서 미리보기 가능)`, 2800);
      return;
    }
    appState.avatar.accessory = key;
    playerAvatar.setAppearance(appState.avatar);
    multiplayer.broadcastState(true);
    saveState();
    renderUnlockStates();
  });
});

function buildSwatches(containerId, stateKey, palette = PALETTE) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  for (const sw of palette) {
    const el = document.createElement('button');
    el.className = 'swatch';
    el.style.background = sw.hex;
    el.title = sw.label;
    el.setAttribute('aria-label', sw.label);
    if ((appState.avatar[stateKey] || '').toLowerCase() === sw.hex.toLowerCase()) {
      el.classList.add('active');
    }
    el.addEventListener('click', () => {
      appState.avatar[stateKey] = sw.hex;
      playerAvatar.setAppearance(appState.avatar);
      firstPersonRig.setAppearance(appState.avatar);
      multiplayer.broadcastState(true);
      saveState();
      container.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
      el.classList.add('active');
    });
    container.appendChild(el);
  }
}

buildSkillHotbar();
buildSwatches('hoodie-swatches', 'hoodieColor', PALETTE);
buildSwatches('pants-swatches', 'pantsColor', PANTS_PALETTE);
buildSwatches('hat-swatches', 'hatColor', PALETTE);

document.querySelectorAll('[data-outfit]').forEach((b) => {
  b.classList.toggle('active', b.dataset.outfit === appState.avatar.outfitType);
});
document.querySelectorAll('[data-hat]').forEach((b) => {
  b.classList.toggle('active', b.dataset.hat === appState.avatar.hatType);
});

updateCigLengthVisuals();
renderMoodUI();
renderCameraUI();
renderItemUI();
renderStatsUI();
renderUnlockStates();
renderAudioUI();

// Join multiplayer room automatically
multiplayer.join(getRoomFromUrl());

// --- Resize Handler ---
window.addEventListener('resize', () => {
  updateResponsiveCameraFov();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main Animation Loop ---
const clock = new THREE.Clock();
let playerWispTimer = 0.35;
const tmpPos = new THREE.Vector3();
const tmpAnchor = new THREE.Vector3();
const thirdPos = new THREE.Vector3();
const firstPos = new THREE.Vector3();
const thirdLook = new THREE.Vector3();
const firstLook = new THREE.Vector3();
const finalLook = new THREE.Vector3();

function updatePlayerMovement(dt) {
  let vx = 0;
  let vz = 0;

  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) vz -= 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) vz += 1;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) vx -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) vx += 1;

  if (vx === 0 && vz === 0 && (playerMove.joyX !== 0 || playerMove.joyZ !== 0)) {
    vx = playerMove.joyX;
    vz = playerMove.joyZ;
  }

  const wasWalking = playerMove.isWalking;

  if (vx !== 0 || vz !== 0) {
    const len = Math.hypot(vx, vz);
    vx = (vx / len) * playerMove.speed;
    vz = (vz / len) * playerMove.speed;

    const next = world.clampToRooftop(
      playerAvatar.root.position.x + vx * dt,
      playerAvatar.root.position.z + vz * dt
    );
    playerAvatar.root.position.x = next.x;
    playerAvatar.root.position.z = next.z;

    const targetAngle = Math.atan2(-vx, -vz);
    playerAvatar.root.rotation.y = lerpAngle(playerAvatar.root.rotation.y, targetAngle, Math.min(1, dt * 11));
    playerMove.isWalking = true;
    multiplayer.broadcastState(false);
  } else if (playerMove.target) {
    const dx = playerMove.target.x - playerAvatar.root.position.x;
    const dz = playerMove.target.z - playerAvatar.root.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.08) {
      playerMove.target = null;
      playerMove.isWalking = false;
      multiplayer.broadcastState(true);
    } else {
      const step = Math.min(dist, playerMove.speed * dt);
      const next = world.clampToRooftop(
        playerAvatar.root.position.x + (dx / dist) * step,
        playerAvatar.root.position.z + (dz / dist) * step
      );
      playerAvatar.root.position.x = next.x;
      playerAvatar.root.position.z = next.z;

      const targetAngle = Math.atan2(-dx, -dz);
      playerAvatar.root.rotation.y = lerpAngle(playerAvatar.root.rotation.y, targetAngle, Math.min(1, dt * 11));
      playerMove.isWalking = true;
      multiplayer.broadcastState(false);
    }
  } else {
    playerMove.isWalking = false;
    if (wasWalking) multiplayer.broadcastState(true);
    if (playerAvatar.root.position.z < -0.65) {
      const prevY = playerAvatar.root.rotation.y;
      playerAvatar.root.rotation.y = lerpAngle(prevY, 0, Math.min(1, dt * 4.5));
      if (Math.abs(playerAvatar.root.rotation.y - prevY) > 0.004) {
        multiplayer.broadcastState(false);
      }
    }
  }
}

function updateNameplates(isFirstView) {
  const activeIds = new Set();

  if (!isFirstView && !activeBubbles.has('player')) {
    activeIds.add('player');
    const el = ensureNameplate('player', appState.profile.nickname || '나', true);
    playerAvatar.getHeadTopWorldPos(tmpAnchor);
    tmpAnchor.y -= 0.04;
    tmpAnchor.project(camera);
    if (tmpAnchor.z > 1) {
      el.style.display = 'none';
    } else {
      el.style.display = 'inline-flex';
      el.style.left = `${(tmpAnchor.x * 0.5 + 0.5) * window.innerWidth}px`;
      el.style.top = `${(-tmpAnchor.y * 0.5 + 0.5) * window.innerHeight}px`;
    }
  }

  for (const p of multiplayer.getPeersList()) {
    const key = `peer:${p.id}`;
    if (activeBubbles.has(key)) continue;
    activeIds.add(key);
    const el = ensureNameplate(key, p.nickname || '동행', false);
    p.avatar.getHeadTopWorldPos(tmpAnchor);
    tmpAnchor.y -= 0.04;
    tmpAnchor.project(camera);
    if (tmpAnchor.z > 1) {
      el.style.display = 'none';
    } else {
      el.style.display = 'inline-flex';
      el.style.left = `${(tmpAnchor.x * 0.5 + 0.5) * window.innerWidth}px`;
      el.style.top = `${(-tmpAnchor.y * 0.5 + 0.5) * window.innerHeight}px`;
    }
  }

  for (const [id, el] of nameplateEls.entries()) {
    if (!activeIds.has(id)) {
      el.remove();
      nameplateEls.delete(id);
    }
  }
}

function updateSpeechBubbles(nowMs) {
  for (const [ownerId, b] of activeBubbles.entries()) {
    if (nowMs >= b.expiresAt) {
      b.el.remove();
      activeBubbles.delete(ownerId);
      continue;
    }
    if (!b.fading && b.expiresAt - nowMs < 450) {
      b.fading = true;
      b.el.classList.add('fading');
    }

    let anchorOk = false;
    if (ownerId === 'player') {
      if (appState.cameraMode === 'first') {
        b.el.style.left = '50%';
        b.el.style.top = '22%';
        b.el.style.display = 'block';
        continue;
      }
      playerAvatar.getHeadTopWorldPos(tmpAnchor);
      anchorOk = true;
    } else if (ownerId.startsWith('peer:')) {
      anchorOk = Boolean(multiplayer.getBubbleAnchor(ownerId, tmpAnchor));
    } else {
      anchorOk = Boolean(companions.getBubbleAnchor(ownerId, tmpAnchor));
    }

    if (!anchorOk) continue;

    tmpAnchor.project(camera);
    if (tmpAnchor.z > 1) {
      b.el.style.display = 'none';
      continue;
    }
    const sx = (tmpAnchor.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-tmpAnchor.y * 0.5 + 0.5) * window.innerHeight;
    b.el.style.display = 'block';
    b.el.style.left = `${sx}px`;
    b.el.style.top = `${sy}px`;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  updatePlayerMovement(dt);

  if (breath.phase === 'inhale') {
    breath.inhaleTime = Math.min(INHALE_MAX_SEC, breath.inhaleTime + dt);
    setRingRatio(breath.inhaleTime / INHALE_MAX_SEC);
  } else if (breath.phase === 'exhale') {
    breath.exhaleTime += dt;
    const remain = 1 - breath.exhaleTime / EXHALE_SEC;
    setRingRatio(remain * breath.lastCharge);
    if (breath.exhaleTime >= EXHALE_SEC) finishExhale();
  }

  // Cinematic slightly-closer 3rd-person framing
  const targetBlend = appState.cameraMode === 'first' ? 1 : 0;
  camState.blend = THREE.MathUtils.lerp(camState.blend, targetBlend, Math.min(1, dt * 4.5));
  camState.yawOffset = THREE.MathUtils.lerp(camState.yawOffset, camState.targetYaw, Math.min(1, dt * 7));
  camState.pitchOffset = THREE.MathUtils.lerp(camState.pitchOffset, camState.targetPitch, Math.min(1, dt * 7));
  camState.followX = THREE.MathUtils.lerp(camState.followX, playerAvatar.root.position.x, Math.min(1, dt * 5));
  camState.followZ = THREE.MathUtils.lerp(camState.followZ, playerAvatar.root.position.z, Math.min(1, dt * 5));

  const swayX = Math.sin(elapsed * 0.35) * 0.04;
  const swayY = Math.cos(elapsed * 0.28) * 0.02;

  const isPortrait = window.innerWidth < window.innerHeight;
  const orbitRadius = isPortrait ? 4.45 : 3.72;
  const camFocusX = camState.followX * 0.72 + (isPortrait ? 0 : 0.16);
  const camFocusZ = camState.followZ * 0.65 - 0.35;
  thirdPos.set(
    camFocusX + Math.sin(camState.yawOffset) * orbitRadius + swayX,
    (isPortrait ? 2.08 : 1.94) + camState.pitchOffset * 1.3 + swayY,
    camFocusZ + Math.cos(camState.yawOffset) * orbitRadius
  );
  thirdLook.set(camFocusX, 1.32 + camState.pitchOffset * 0.5, -4.5);

  firstPos.set(
    playerAvatar.root.position.x + swayX * 0.2,
    1.54 + swayY * 0.25,
    playerAvatar.root.position.z - 0.12
  );
  firstLook.set(
    playerAvatar.root.position.x + Math.sin(camState.yawOffset * 1.45) * 8,
    1.55 + Math.sin(camState.pitchOffset * 1.3) * 4,
    playerAvatar.root.position.z - 0.12 - Math.cos(camState.yawOffset * 1.45) * 8
  );

  camera.position.lerpVectors(thirdPos, firstPos, camState.blend);
  finalLook.lerpVectors(thirdLook, firstLook, camState.blend);
  camera.lookAt(finalLook);

  const isFirstView = camState.blend > 0.62;
  playerAvatar.root.visible = !isFirstView;
  playerFootRing.visible = !isFirstView;
  playerFootRing.position.set(playerAvatar.root.position.x, 0.042, playerAvatar.root.position.z);
  firstPersonRig.group.visible = isFirstView;

  const isPuffing = breath.phase === 'inhale';
  playerAvatar.update(dt, elapsed, isPuffing, playerMove.isWalking);
  firstPersonRig.update(dt, elapsed, isPuffing);

  const item = normalizeItemId(appState.avatar.item);
  playerWispTimer -= dt;
  if (playerWispTimer <= 0) {
    if (item === 'classic' || item === 'menthol' || item === 'cigar') {
      if (isFirstView) firstPersonRig.getEmberWorldPos(tmpPos);
      else playerAvatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitIdleWisp(tmpPos, item === 'menthol' ? '#d8fff4' : '#f4f2fa');
      playerWispTimer = isPuffing ? 0.16 : 0.45;
    } else if (item === 'coffee') {
      if (isFirstView) firstPersonRig.getMugTopWorldPos(tmpPos);
      else playerAvatar.getMugTopWorldPos(tmpPos);
      smokeSystem.emitSteam(tmpPos);
      playerWispTimer = 0.62;
    } else {
      playerWispTimer = 0.6;
    }
  }

  // Advance Ashtray Toss timing needle when mini-game is open
  if (tossState.open) {
    tossState.cooldown = Math.max(0, tossState.cooldown - dt);
    const speed = 1.15 + Math.min(tossState.combo, 8) * 0.14;
    tossState.needle += tossState.dir * speed * dt;
    if (tossState.needle >= 1) {
      tossState.needle = 1;
      tossState.dir = -1;
    } else if (tossState.needle <= 0) {
      tossState.needle = 0;
      tossState.dir = 1;
    }
    tossNeedleEl.style.left = `${tossState.needle * 100}%`;
  }

  world.update(dt, elapsed);
  companions.update(dt, elapsed);
  multiplayer.update(dt, elapsed);
  tossGame.update(dt);
  smokeSystem.update(dt, elapsed);
  updateSpeechBubbles(performance.now());
  updateNameplates(isFirstView);

  renderer.render(scene, camera);
}

animate();
