import * as THREE from 'three';
import { createBlockyAvatar } from './avatar.js';

const BROKERS = [
  'wss://mqtt.eclipseprojects.io:443/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
];
const TOPIC_PREFIX = 'soom-rooftop-ssblnr/v1/room';
const HEARTBEAT_MS = 5000;
const STALE_TIMEOUT_MS = 16000;

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Fast, firewall-friendly real-time multiplayer over Secure WebSockets (MQTT WSS).
 * Works across different PCs, mobile LTE/5G, office Wi-Fi, and static GitHub Pages
 * with zero WebRTC NAT/STUN issues and automatic broker failover.
 */
export function createMultiplayerManager({
  scene,
  smokeSystem,
  getLocalState,
  onShowBubble,
  onPeerCountChange,
  onToast,
  onGreetReceived,
  onChatReceived,
  onRemoteToss,
  onGuestbookReceived,
}) {
  const myId = `u_${Math.random().toString(36).slice(2, 10)}`;

  let client = null;
  let currentRoomId = 'public';
  let status = 'connecting'; // 'connecting' | 'online' | 'offline'
  let brokerIndex = 0;
  let connectGuardTimer = null;
  let heartbeatTimer = null;
  let lastBroadcastAt = 0;

  const peers = new Map(); // peerId -> remote peer object
  const interactiveRoots = [];
  const tmpPos = new THREE.Vector3();

  function roomTopic(roomId) {
    return `${TOPIC_PREFIX}/${roomId}`;
  }

  function myTopic() {
    return `${roomTopic(currentRoomId)}/${myId}`;
  }

  function rebuildInteractiveRoots() {
    interactiveRoots.length = 0;
    for (const p of peers.values()) {
      interactiveRoots.push(p.avatar.root);
    }
  }

  function removePeer(peerId, silent = false) {
    const p = peers.get(peerId);
    if (!p) return;
    scene.remove(p.avatar.root);
    peers.delete(peerId);
    rebuildInteractiveRoots();
    onPeerCountChange(peers.size, status);
    if (!silent) {
      onToast(`${p.nickname || '동행'}님이 옥상을 내려갔어요`, 2200);
    }
  }

  function upsertPeer(peerId, data) {
    if (!peerId || peerId === myId || !data) return;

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
      const startX = typeof data.x === 'number' ? data.x : (Math.random() - 0.5) * 3.2;
      const startZ = typeof data.z === 'number' ? data.z : -0.8;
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
        lastSeen: Date.now(),
      };
      peers.set(peerId, p);
      rebuildInteractiveRoots();
      onPeerCountChange(peers.size, status);
      onToast(`👋 ${p.nickname}님이 옥상에 올라왔어요`, 2600);
      onShowBubble(`peer:${peerId}`, `${p.nickname} 입장`, 2600);
    }

    p.lastSeen = Date.now();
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
    p.lastSeen = Date.now();

    if (ev.targetId && ev.targetId !== myId) return;

    if (ev.type === 'exhale') {
      const charge = ev.charge || 0.8;
      const style = ev.style || p.item || 'classic';
      p.isPuffing = false;
      p.avatar.triggerExhaleTilt(1.1 + charge * 0.75);
      smokeSystem.startExhaleStream(
        (out) => p.avatar.getMouthWorldPos(out),
        (out) =>
          out
            .set(0, 0.38, -1)
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), p.avatar.root.rotation.y),
        charge,
        style
      );
    } else if (ev.type === 'lighter') {
      p.avatar.triggerLighterFlame();
      p.avatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitAshSparks(tmpPos, 5);
    } else if (ev.type === 'ash') {
      p.avatar.triggerAshFlick();
      p.avatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitAshSparks(tmpPos, 6);
    } else if (ev.type === 'capsule') {
      p.avatar.triggerAshFlick();
      p.avatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitMintBurst(tmpPos, 10);
    } else if (ev.type === 'sparkle') {
      p.avatar.getEmberWorldPos(tmpPos);
      smokeSystem.emitSweetSparkles(tmpPos, 8);
    } else if (ev.type === 'bubble' && ev.text) {
      p.avatar.triggerNod();
      const txt = String(ev.text);
      onShowBubble(`peer:${peerId}`, txt.slice(0, 22), 4500);
      if (onChatReceived) onChatReceived(p.nickname, txt);
    } else if (ev.type === 'lighterShare') {
      p.avatar.triggerLighterFlame();
      p.avatar.triggerNod();
      onShowBubble(`peer:${peerId}`, '불 여기요 🔥', 3600);
      if (onGreetReceived) onGreetReceived('lighterShare', p.nickname);
    } else if (ev.type === 'cheers') {
      p.avatar.triggerNod();
      p.avatar.getMugTopWorldPos(tmpPos);
      smokeSystem.emitSweetSparkles(tmpPos, 7);
      onShowBubble(`peer:${peerId}`, '짠! ☕', 3600);
      if (onGreetReceived) onGreetReceived('cheers', p.nickname);
    } else if (ev.type === 'toss') {
      p.avatar.triggerAshFlick();
      if (onRemoteToss) onRemoteToss(p, ev);
    } else if (ev.type === 'guestbook' && ev.note) {
      if (onGuestbookReceived) onGuestbookReceived(ev.note);
    } else if (ev.type === 'greet') {
      p.avatar.triggerNod();
      onShowBubble(`peer:${peerId}`, `${p.nickname}: 안녕하세요 :)`, 3500);
      if (onGreetReceived) onGreetReceived('greet', p.nickname);
    }
  }

  function publish(payload) {
    if (!client || !client.connected) return;
    try {
      client.publish(myTopic(), JSON.stringify(payload), { qos: 0 });
    } catch {
      // ignore transient network errors
    }
  }

  function cleanupConnection() {
    clearTimeout(connectGuardTimer);
    clearInterval(heartbeatTimer);
    connectGuardTimer = null;
    heartbeatTimer = null;

    if (client) {
      try {
        if (client.connected) {
          client.publish(myTopic(), JSON.stringify({ kind: 'leave', id: myId }), { qos: 0 });
        }
        client.end(true);
      } catch {
        // ignore
      }
      client = null;
    }

    for (const peerId of Array.from(peers.keys())) {
      removePeer(peerId, true);
    }
  }

  function connectBroker(index) {
    if (!window.mqtt || typeof window.mqtt.connect !== 'function') {
      status = 'offline';
      onPeerCountChange(0, status);
      return;
    }

    const brokerUrl = BROKERS[index];
    if (!brokerUrl) {
      status = 'offline';
      onPeerCountChange(0, status);
      return;
    }

    const activeRoom = currentRoomId;
    const subTopic = `${roomTopic(activeRoom)}/+`;
    const willPayload = JSON.stringify({ kind: 'leave', id: myId });

    const c = window.mqtt.connect(brokerUrl, {
      clientId: `soom_${myId}_${Math.random().toString(16).slice(2, 6)}`,
      clean: true,
      keepalive: 30,
      reconnectPeriod: 3000,
      connectTimeout: 6000,
      will: {
        topic: `${roomTopic(activeRoom)}/${myId}`,
        payload: willPayload,
        qos: 0,
        retain: false,
      },
    });
    client = c;

    // If this broker doesn't connect within 5s, fail over to next public broker
    clearTimeout(connectGuardTimer);
    connectGuardTimer = setTimeout(() => {
      if (client === c && !c.connected) {
        try {
          c.end(true);
        } catch {
          // ignore
        }
        brokerIndex = index + 1;
        if (brokerIndex < BROKERS.length) {
          connectBroker(brokerIndex);
        } else {
          status = 'offline';
          onPeerCountChange(0, status);
        }
      }
    }, 5500);

    c.on('connect', () => {
      if (client !== c) return;
      clearTimeout(connectGuardTimer);
      status = 'online';
      onPeerCountChange(peers.size, status);

      c.subscribe(subTopic, { qos: 0 }, (err) => {
        if (err || client !== c) return;
        // Announce arrival so existing players in this room reply immediately
        publish({ kind: 'hello', id: myId, state: getLocalState() });
      });

      clearInterval(heartbeatTimer);
      heartbeatTimer = setInterval(() => {
        if (client !== c || !c.connected) return;
        publish({ kind: 'state', id: myId, state: getLocalState() });
        const now = Date.now();
        for (const [pid, p] of peers.entries()) {
          if (now - p.lastSeen > STALE_TIMEOUT_MS) {
            removePeer(pid, false);
          }
        }
      }, HEARTBEAT_MS);
    });

    c.on('message', (_topic, payloadBuf) => {
      if (client !== c) return;
      try {
        const msg = JSON.parse(payloadBuf.toString());
        if (!msg || msg.id === myId) return;

        if (msg.kind === 'hello') {
          upsertPeer(msg.id, msg.state);
          // Immediately reply with our state so the newcomer sees us right away!
          publish({ kind: 'state', id: myId, state: getLocalState() });
        } else if (msg.kind === 'state') {
          upsertPeer(msg.id, msg.state);
        } else if (msg.kind === 'event') {
          handlePeerEvent(msg.id, msg.ev);
        } else if (msg.kind === 'leave') {
          removePeer(msg.id, false);
        }
      } catch {
        // ignore malformed packets
      }
    });

    c.on('offline', () => {
      if (client !== c) return;
      status = 'connecting';
      onPeerCountChange(peers.size, status);
    });
  }

  function join(roomId = 'public') {
    cleanupConnection();
    currentRoomId = roomId || 'public';
    status = 'connecting';
    brokerIndex = 0;
    onPeerCountChange(0, status);
    connectBroker(0);
  }

  window.addEventListener('beforeunload', () => {
    if (client && client.connected) {
      publish({ kind: 'leave', id: myId });
    }
  });

  function broadcastState(force = false) {
    if (!client || !client.connected) return;
    const now = performance.now();
    if (!force && now - lastBroadcastAt < 75) return;
    lastBroadcastAt = now;
    publish({ kind: 'state', id: myId, state: getLocalState() });
  }

  function broadcastEvent(ev, targetPeerId) {
    if (!client || !client.connected) return;
    const payloadEv = targetPeerId ? { ...ev, targetId: targetPeerId } : ev;
    publish({ kind: 'event', id: myId, ev: payloadEv });
  }

  function interactWithPeer(peerId, myItem = 'classic') {
    const p = peers.get(peerId);
    if (!p) return null;
    p.avatar.triggerNod();

    if (myItem === 'coffee') {
      broadcastEvent({ type: 'cheers' }, peerId);
      p.avatar.getMugTopWorldPos(tmpPos);
      smokeSystem.emitSweetSparkles(tmpPos, 6);
      onShowBubble(`peer:${peerId}`, `${p.nickname}님과 건배! ☕`, 3000);
      return { action: 'cheers', nickname: p.nickname };
    }
    if (myItem === 'classic' || myItem === 'menthol' || myItem === 'cigar') {
      p.avatar.triggerLighterFlame();
      broadcastEvent({ type: 'lighterShare' }, peerId);
      onShowBubble(`peer:${peerId}`, `${p.nickname}님께 불 빌려드림 🔥`, 3000);
      return { action: 'lighterShare', nickname: p.nickname };
    }
    broadcastEvent({ type: 'greet' }, peerId);
    onShowBubble(`peer:${peerId}`, `${p.nickname}님께 인사했어요 👋`, 2800);
    return { action: 'greet', nickname: p.nickname };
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
        if (p.item === 'classic' || p.item === 'cigarette' || p.item === 'menthol' || p.item === 'cigar') {
          p.avatar.getEmberWorldPos(tmpPos);
          smokeSystem.emitIdleWisp(tmpPos, p.item === 'menthol' ? '#d8fff4' : '#f4f2fa');
          p.wispTimer = p.isPuffing ? 0.22 : 0.52;
        } else if (p.item === 'coffee') {
          p.avatar.getMugTopWorldPos(tmpPos);
          smokeSystem.emitSteam(tmpPos);
          p.wispTimer = 0.72;
        } else {
          p.wispTimer = 0.8;
        }
      }
    }
  }

  return {
    join,
    broadcastState,
    broadcastEvent,
    interactWithPeer,
    getBubbleAnchor,
    interactiveRoots,
    getPeersList: () => Array.from(peers.values()),
    getPeerCount: () => peers.size,
    getRoomId: () => currentRoomId,
    getStatus: () => status,
    update,
  };
}
