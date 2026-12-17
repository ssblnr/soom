import * as THREE from 'three';
import { createBlockyAvatar } from './avatar.js';

const APP_ID = 'ssblnr-soom-rooftop-v1';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Zero-backend WebRTC P2P Multiplayer Manager (powered by Trystero over Nostr relays).
 * Works directly on static hosting like GitHub Pages with no server or API keys.
 */
export function createMultiplayerManager({
  scene,
  smokeSystem,
  getLocalState,
  onShowBubble,
  onPeerCountChange,
  onToast,
  onGreetReceived,
}) {
  let trysteroMod = null;
  let room = null;
  let currentRoomId = 'public';
  let sendStateAction = null;
  let sendEventAction = null;
  let status = 'connecting'; // 'connecting' | 'online' | 'offline'

  const peers = new Map(); // peerId -> remote peer object
  const interactiveRoots = [];
  const tmpPos = new THREE.Vector3();
  let lastBroadcastAt = 0;

  function rebuildInteractiveRoots() {
    interactiveRoots.length = 0;
    for (const p of peers.values()) {
      interactiveRoots.push(p.avatar.root);
    }
  }

  function removePeer(peerId) {
    const p = peers.get(peerId);
    if (!p) return;
    scene.remove(p.avatar.root);
    peers.delete(peerId);
    rebuildInteractiveRoots();
    onPeerCountChange(peers.size, status);
    onToast(`${p.nickname || '동행'}님이 옥상을 내려갔어요`, 2200);
  }

  function upsertPeer(peerId, data) {
    let p = peers.get(peerId);
    if (!p) {
      const avConfig = data.avatar || {
        hoodieColor: '#ebd07e',
        hatType: 'cap',
        hatColor: '#ebd07e',
        item: 'cigarette',
        accessory: 'none',
      };
      const avatar = createBlockyAvatar(avConfig);
      const startX = typeof data.x === 'number' ? data.x : (Math.random() - 0.5) * 3.5;
      const startZ = typeof data.z === 'number' ? data.z : 0.4 + Math.random() * 0.8;
      avatar.root.position.set(startX, 0.03, startZ);
      avatar.root.rotation.y = typeof data.rotY === 'number' ? data.rotY : 0;
      avatar.root.traverse((obj) => {
        obj.userData.remotePeerId = peerId;
      });
      scene.add(avatar.root);

      p = {
        id: peerId,
        nickname: (data.nickname || '익명의 동행').slice(0, 12),
        avatar,
        targetX: startX,
        targetZ: startZ,
        targetRotY: avatar.root.rotation.y,
        isPuffing: Boolean(data.isPuffing),
        isWalking: Boolean(data.isWalking),
        item: avConfig.item || 'cigarette',
        wispTimer: Math.random() * 0.5,
      };
      peers.set(peerId, p);
      rebuildInteractiveRoots();
      onPeerCountChange(peers.size, status);
      onToast(`👋 ${p.nickname}님이 옥상에 올라왔어요`, 2600);
      onShowBubble(`peer:${peerId}`, `${p.nickname} 입장`, 2600);
    }

    if (typeof data.x === 'number') p.targetX = data.x;
    if (typeof data.z === 'number') p.targetZ = data.z;
    if (typeof data.rotY === 'number') p.targetRotY = data.rotY;
    if (typeof data.isPuffing === 'boolean') p.isPuffing = data.isPuffing;
    if (typeof data.isWalking === 'boolean') p.isWalking = data.isWalking;
    if (data.nickname) p.nickname = String(data.nickname).slice(0, 12);
    if (data.avatar) {
      p.avatar.setAppearance(data.avatar);
      if (data.avatar.item) p.item = data.avatar.item;
    }
  }

  function handlePeerEvent(peerId, ev) {
    const p = peers.get(peerId);
    if (!p || !ev || !ev.type) return;

    if (ev.type === 'exhale') {
      p.isPuffing = false;
      p.avatar.triggerExhaleTilt();
      p.avatar.getMouthWorldPos(tmpPos);
      const dir = new THREE.Vector3(0, 0.3, -1).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        p.avatar.root.rotation.y
      );
      smokeSystem.emitExhaleCloud(tmpPos, dir, ev.charge || 0.8);
    } else if (ev.type === 'lighter') {
      p.avatar.triggerLighterFlame();
      p.avatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitAshSparks(tmpPos, 5);
    } else if (ev.type === 'ash') {
      p.avatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitAshSparks(tmpPos, 5);
    } else if (ev.type === 'bubble' && ev.text) {
      p.avatar.triggerNod();
      onShowBubble(`peer:${peerId}`, String(ev.text), 4500);
    } else if (ev.type === 'greet') {
      p.avatar.triggerNod();
      onShowBubble(`peer:${peerId}`, `${p.nickname}: 안녕하세요 :)`, 3500);
      if (onGreetReceived) onGreetReceived(p.nickname);
    }
  }

  function leaveCurrentRoom() {
    if (room) {
      try {
        room.leave();
      } catch {
        // ignore
      }
      room = null;
    }
    for (const p of peers.values()) {
      scene.remove(p.avatar.root);
    }
    peers.clear();
    rebuildInteractiveRoots();
    sendStateAction = null;
    sendEventAction = null;
  }

  async function join(roomId = 'public') {
    leaveCurrentRoom();
    currentRoomId = roomId || 'public';
    status = 'connecting';
    onPeerCountChange(0, status);

    try {
      if (!trysteroMod) {
        trysteroMod = await import('https://esm.run/trystero');
      }
      room = trysteroMod.joinRoom({ appId: APP_ID }, `soom-room-${currentRoomId}`);
      const [sendState, getState] = room.makeAction('state');
      const [sendEvent, getEvent] = room.makeAction('event');
      sendStateAction = sendState;
      sendEventAction = sendEvent;

      getState((data, peerId) => upsertPeer(peerId, data));
      getEvent((ev, peerId) => handlePeerEvent(peerId, ev));

      room.onPeerJoin((peerId) => {
        // Send our full current presence immediately to the newcomer
        if (sendStateAction) {
          sendStateAction(getLocalState(), peerId);
        }
      });

      room.onPeerLeave((peerId) => removePeer(peerId));

      status = 'online';
      onPeerCountChange(peers.size, status);
    } catch (err) {
      console.warn('[soom] Multiplayer relay unavailable, running in solo/AI mode:', err);
      status = 'offline';
      onPeerCountChange(0, status);
    }
  }

  function broadcastState(force = false) {
    if (!sendStateAction || peers.size === 0) return;
    const now = performance.now();
    if (!force && now - lastBroadcastAt < 65) return;
    lastBroadcastAt = now;
    try {
      sendStateAction(getLocalState());
    } catch {
      // ignore transient peer disconnect
    }
  }

  function broadcastEvent(ev, targetPeerId) {
    if (!sendEventAction || peers.size === 0) return;
    try {
      if (targetPeerId) {
        sendEventAction(ev, targetPeerId);
      } else {
        sendEventAction(ev);
      }
    } catch {
      // ignore
    }
  }

  function greetPeer(peerId) {
    const p = peers.get(peerId);
    if (!p) return false;
    p.avatar.triggerNod();
    broadcastEvent({ type: 'greet' }, peerId);
    onShowBubble(`peer:${peerId}`, `${p.nickname}님께 인사했어요 👋`, 2800);
    return true;
  }

  function getBubbleAnchor(ownerId, target = new THREE.Vector3()) {
    if (!ownerId.startsWith('peer:')) return null;
    const peerId = ownerId.slice(5);
    const p = peers.get(peerId);
    return p ? p.avatar.getHeadTopWorldPos(target) : null;
  }

  function update(dt, elapsed) {
    const posLerp = Math.min(1, dt * 10);
    for (const p of peers.values()) {
      const dx = p.targetX - p.avatar.root.position.x;
      const dz = p.targetZ - p.avatar.root.position.z;
      const dist = Math.hypot(dx, dz);

      p.avatar.root.position.x += dx * posLerp;
      p.avatar.root.position.z += dz * posLerp;
      p.avatar.root.rotation.y = lerpAngle(p.avatar.root.rotation.y, p.targetRotY, posLerp);

      const moving = p.isWalking || dist > 0.04;
      p.avatar.update(dt, elapsed, p.isPuffing, moving);

      p.wispTimer -= dt;
      if (p.wispTimer <= 0) {
        if (p.item === 'cigarette') {
          p.avatar.getEmberWorldPos(tmpPos);
          smokeSystem.emitIdleWisp(tmpPos);
          p.wispTimer = p.isPuffing ? 0.22 : 0.52;
        } else {
          p.avatar.getMugTopWorldPos(tmpPos);
          smokeSystem.emitSteam(tmpPos);
          p.wispTimer = 0.72;
        }
      }
    }
  }

  return {
    join,
    broadcastState,
    broadcastEvent,
    greetPeer,
    getBubbleAnchor,
    interactiveRoots,
    getPeerCount: () => peers.size,
    getRoomId: () => currentRoomId,
    getStatus: () => status,
    update,
  };
}
