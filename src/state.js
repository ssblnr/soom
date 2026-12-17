export const PALETTE = [
  { id: 'coral', label: '코랄 핑크', hex: '#ee9390' },
  { id: 'sage', label: '세이지 그린', hex: '#8db995' },
  { id: 'sky', label: '스카이 블루', hex: '#84b7df' },
  { id: 'butter', label: '버터 옐로우', hex: '#ebd07e' },
  { id: 'lavender', label: '라벤더', hex: '#b39ddb' },
  { id: 'peach', label: '피치 오렌지', hex: '#f2a97e' },
  { id: 'mint', label: '민트 크림', hex: '#87cfc5' },
  { id: 'charcoal', label: '차콜', hex: '#5b6376' },
];

export const PANTS_PALETTE = [
  { id: 'denim', label: '데님 네이비', hex: '#455168' },
  { id: 'black', label: '차콜 블랙', hex: '#343844' },
  { id: 'beige', label: '베이지 치노', hex: '#bfa98e' },
  { id: 'olive', label: '올리브 카키', hex: '#64705c' },
  { id: 'gray', label: '라이트 그레이', hex: '#8d93a1' },
];

const RANDOM_NICKNAMES = [
  '노을손님',
  '바람산책',
  '별빛휴식',
  '구름멍',
  '새벽커피',
  '달빛옥상',
  '한강바람',
  '잔잔한밤',
  '하늘구경',
  '느린호흡',
];

export const PUFFS_PER_CIG = 8;
export const PRICE_PER_CIG = 225; // KRW (~4,500원 / 20개비)

export const UNLOCK_REQUIREMENTS = {
  mood: {
    sunset: 0,
    night: 0,
    rainy: 0,
    ocean: 1,
    snow: 2,
  },
  accessory: {
    none: 0,
    headphones: 1,
    sunglasses: 2,
    catEars: 3,
  },
};

export const HEALTH_MILESTONES = [
  { id: 'm20m', hours: 20 / 60, title: '20분', desc: '심박수와 혈압이 서서히 안정됩니다' },
  { id: 'm8h', hours: 8, title: '8시간', desc: '혈중 일산화탄소가 줄고 산소가 늘어납니다' },
  { id: 'm24h', hours: 24, title: '24시간', desc: '심장 부담이 줄고 폐 정화가 시작됩니다' },
  { id: 'm72h', hours: 72, title: '72시간', desc: '니코틴이 배출되며 호흡이 한결 편해집니다' },
  { id: 'm14d', hours: 24 * 14, title: '2주', desc: '혈액순환과 폐 기능이 눈에 띄게 개선됩니다' },
];

const STORAGE_KEY = 'rooftop_5min_state_v3';

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function createInitialState() {
  const topColor = pick(PALETTE).hex;
  const hatChoices = ['cap', 'beanie', 'none'];
  const outfitChoices = ['hoodie', 'scarf', 'jacket'];
  return {
    mood: 'sunset',
    cameraMode: 'third',
    avatar: {
      outfitType: pick(outfitChoices), // 'hoodie' | 'scarf' | 'jacket'
      hoodieColor: topColor,
      pantsColor: pick(PANTS_PALETTE).hex,
      hatType: pick(hatChoices), // 'cap' | 'beanie' | 'none'
      hatColor: pick(PALETTE).hex,
      item: 'cigarette',
      accessory: 'none',
    },
    stats: {
      resistedCigarettes: 0,
      totalPuffs: 0,
      currentCigPuffs: 0,
      showStats: true,
      quitStartDate: '',
      dailyCigs: 10,
      previewAllUnlocks: false,
    },
    audio: {
      muted: false,
      ambientVolume: 0.65,
      sfxVolume: 0.8,
      bgmEnabled: false,
      bgmVolume: 0.45,
    },
    profile: {
      nickname: pick(RANDOM_NICKNAMES),
      showAiCompanions: true,
    },
  };
}

function loadSavedState() {
  const fresh = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('rooftop_5min_state_v2');
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    const mergedProfile = { ...fresh.profile, ...(parsed.profile || {}) };
    // Upgrade old generic default nickname to a distinct random one
    if (!mergedProfile.nickname || mergedProfile.nickname === '익명의 동행') {
      mergedProfile.nickname = fresh.profile.nickname;
    }
    return {
      ...fresh,
      ...parsed,
      avatar: { ...fresh.avatar, ...(parsed.avatar || {}) },
      stats: { ...fresh.stats, ...(parsed.stats || {}) },
      audio: { ...fresh.audio, ...(parsed.audio || {}) },
      profile: mergedProfile,
    };
  } catch {
    return fresh;
  }
}

export const appState = loadSavedState();

export function isFeatureUnlocked(category, key) {
  if (appState.stats.previewAllUnlocks) return true;
  const req = UNLOCK_REQUIREMENTS[category]?.[key] ?? 0;
  return appState.stats.resistedCigarettes >= req;
}

export function getUnlockRequirement(category, key) {
  return UNLOCK_REQUIREMENTS[category]?.[key] ?? 0;
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch {
    // ignore storage errors
  }
}

export function resetStats() {
  appState.stats.resistedCigarettes = 0;
  appState.stats.totalPuffs = 0;
  appState.stats.currentCigPuffs = 0;
  appState.stats.quitStartDate = '';
  if (!isFeatureUnlocked('mood', appState.mood)) {
    appState.mood = 'sunset';
  }
  if (!isFeatureUnlocked('accessory', appState.avatar.accessory)) {
    appState.avatar.accessory = 'none';
  }
  saveState();
}
