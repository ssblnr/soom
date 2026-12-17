import * as THREE from 'three';
import { createBlockyAvatar } from './avatar.js';

const QUIET_BUBBLES = [
  '바람 시원하다',
  '오늘도 수고했어',
  '노을 예쁘네',
  '잠깐 멍 때리는 중',
  '한 개비 참았다 🌿',
  '커피 향 좋다 ☕',
  '야경 좋네...',
  '조용해서 좋다',
  '5분만 쉬자',
];

const GREET_REPLIES = {
  cigarette: [
    '안녕하세요 :)',
    '불 필요하시면 여기요 🔥',
    '오늘도 잘 버티고 계시네요 🌿',
    '바람 참 좋죠?',
    '잠깐 쉬다 가요!',
  ],
  coffee: [
    '안녕하세요 ☕',
    '오늘도 수고 많으셨어요',
    '따뜻한 커피 한 잔 어때요?',
    '풍경 보니까 숨통 트이네요',
    '금연 파이팅이에요 🌿',
  ],
};

/**
 * Quiet Companions Manager.
 * Structured with a multiplayer-ready CompanionState shape so these local ambient
 * companions can be swapped directly for WebSocket / Supabase Realtime presence later.
 */
export function createCompanionsManager(scene, smokeSystem, onShowBubble) {
  const initialProfiles = [
    {
      id: 'companion-left',
      name: '옥상손님 A',
      slotX: -1.42,
      slotZ: -1.12,
      hoodieColor: '#ee9390',
      hatType: 'cap',
      hatColor: '#ea8785',
      item: 'cigarette',
      accessory: 'none',
    },
    {
      id: 'companion-right',
      name: '옥상손님 B',
      slotX: 1.42,
      slotZ: -1.12,
      hoodieColor: '#8db995',
      hatType: 'beanie',
      hatColor: '#80ad88',
      item: 'coffee',
      accessory: 'headphones',
    },
  ];

  const interactiveRoots = [];

  const companions = initialProfiles.map((profile, idx) => {
    const avatar = createBlockyAvatar(profile);
    avatar.root.position.set(profile.slotX, 0.03, profile.slotZ);
    avatar.root.rotation.y = idx === 0 ? -0.07 : 0.08;
    avatar.root.traverse((obj) => {
      obj.userData.companionId = profile.id;
    });
    scene.add(avatar.root);
    interactiveRoots.push(avatar.root);

    return {
      ...profile,
      avatar,
      isPuffing: false,
      nextActionIn: 2.5 + idx * 3.5 + Math.random() * 2.5,
      puffTimer: 0,
      wispTimer: Math.random() * 0.5,
      nextBubbleIn: 7 + idx * 8 + Math.random() * 6,
      lastGreetAt: 0,
    };
  });

  const tmpPos = new THREE.Vector3();

  function greetCompanion(id) {
    const c = companions.find((item) => item.id === id);
    if (!c) return false;
    const now = performance.now();
    if (now - c.lastGreetAt < 800) return false;
    c.lastGreetAt = now;

    c.avatar.triggerNod();
    const pool = GREET_REPLIES[c.item] || GREET_REPLIES.cigarette;
    const reply = pool[Math.floor(Math.random() * pool.length)];
    onShowBubble(c.id, reply, 3600);

    // Friendly little flame or steam reaction
    if (c.item === 'cigarette' && reply.includes('불')) {
      c.avatar.triggerLighterFlame();
    } else if (c.item === 'coffee') {
      c.avatar.getMugTopWorldPos(tmpPos);
      smokeSystem.emitSteam(tmpPos);
    }
    return true;
  }

  let visible = true;

  function setVisible(isVisible) {
    visible = Boolean(isVisible);
    for (const c of companions) {
      c.avatar.root.visible = visible;
    }
  }

  function update(dt, elapsed) {
    if (!visible) return;
    for (const c of companions) {
      if (c.isPuffing) {
        c.puffTimer -= dt;
        if (c.puffTimer <= 0) {
          c.isPuffing = false;
          c.nextActionIn = 5.5 + Math.random() * 6.5;
          if (c.item === 'cigarette') {
            c.avatar.triggerExhaleTilt();
            c.avatar.getMouthWorldPos(tmpPos);
            smokeSystem.emitExhaleCloud(tmpPos, new THREE.Vector3(0.05, 0.35, -1), 0.72);
          }
        }
      } else {
        c.nextActionIn -= dt;
        if (c.nextActionIn <= 0) {
          c.isPuffing = true;
          c.puffTimer = c.item === 'cigarette' ? 1.8 + Math.random() * 1.1 : 1.4 + Math.random() * 0.7;
        }
      }

      c.wispTimer -= dt;
      if (c.wispTimer <= 0) {
        if (c.item === 'cigarette') {
          c.avatar.getEmberWorldPos(tmpPos);
          smokeSystem.emitIdleWisp(tmpPos);
          c.wispTimer = c.isPuffing ? 0.24 : 0.52 + Math.random() * 0.25;
        } else {
          c.avatar.getMugTopWorldPos(tmpPos);
          smokeSystem.emitSteam(tmpPos);
          c.wispTimer = 0.7 + Math.random() * 0.35;
        }
      }

      c.nextBubbleIn -= dt;
      if (c.nextBubbleIn <= 0) {
        const pool =
          c.item === 'coffee'
            ? QUIET_BUBBLES.filter((m) => !m.includes('개비'))
            : QUIET_BUBBLES.filter((m) => !m.includes('커피'));
        const text = pool[Math.floor(Math.random() * pool.length)];
        onShowBubble(c.id, text, 4200);
        c.nextBubbleIn = 15 + Math.random() * 14;
      }

      c.avatar.update(dt, elapsed, c.isPuffing);
    }
  }

  function getBubbleAnchor(id, target = new THREE.Vector3()) {
    const found = companions.find((c) => c.id === id);
    return found ? found.avatar.getHeadTopWorldPos(target) : null;
  }

  return {
    companions,
    interactiveRoots,
    greetCompanion,
    setVisible,
    isVisible: () => visible,
    update,
    getBubbleAnchor,
    getCount: () => (visible ? companions.length : 0),
  };
}
