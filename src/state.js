export const SPECIES_LIST = [
  { id: 'bear', label: '곰돌이', fur: '#d9a474', muzzle: '#f5dfc8' },
  { id: 'cat', label: '고양이', fur: '#ebb176', muzzle: '#faecd9' },
  { id: 'bunny', label: '토끼', fur: '#f4f0eb', muzzle: '#ffffff' },
  { id: 'shiba', label: '시바견', fur: '#dfa15c', muzzle: '#faf1e1' },
  { id: 'duck', label: '오리', fur: '#f7dc79', muzzle: '#f79c4c' },
  { id: 'ghost', label: '유령', fur: '#f4f6fc', muzzle: '#ffffff' },
];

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

export const ITEM_SKILLS = [
  { id: 'classic', label: '클래식 연초', short: '연초', skill: '은은한 긴 연기', isSmoke: true },
  { id: 'menthol', label: '멘솔 캡슐', short: '멘솔', skill: '톡! 민트 연기', isSmoke: true },
  { id: 'vape', label: '베이프 전담', short: '베이프', skill: '폭풍 구름 연기', isSmoke: true },
  { id: 'cigar', label: '시가', short: '시가', skill: '도넛 연기 링', isSmoke: true },
  { id: 'lollipop', label: '막대사탕', short: '사탕', skill: '금연 반짝이', isSmoke: false },
  { id: 'coffee', label: '따뜻한 커피', short: '커피', skill: '포근한 김', isSmoke: false },
];

export function isSmokeItem(itemId) {
  const found = ITEM_SKILLS.find((i) => i.id === itemId);
  return found ? found.isSmoke : itemId === 'cigarette';
}

export function normalizeItemId(itemId) {
  if (itemId === 'cigarette') return 'classic';
  return ITEM_SKILLS.some((i) => i.id === itemId) ? itemId : 'classic';
}

export const RADIO_CHANNELS = [
  { id: 'jazz', label: '노을 재즈' },
  { id: 'piano', label: '심야 피아노' },
  { id: 'citypop', label: '새벽 시티팝' },
];

export const DEFAULT_GUESTBOOK = [
  { id: 'seed-1', author: '노을손님', text: '오늘 야근 끝났다... 다들 고생 많으셨어요', likes: 7, color: '#fff2a6', ts: 1 },
  { id: 'seed-2', author: '금연4일차', text: '진짜 한 대 땡겨서 올라왔는데 여기 보며 참았다 🌿', likes: 12, color: '#c7f2e3', ts: 2 },
  { id: 'seed-3', author: '새벽커피', text: '비 오는 밤 틀어놓고 일하니까 분위기 좋네요', likes: 5, color: '#cfe5ff', ts: 3 },
  { id: 'seed-4', author: '구름멍', text: '오른쪽 재떨이 클릭해서 꽁초 슛 5콤보 성공함 ㅋㅋ', likes: 9, color: '#ffd0d8', ts: 4 },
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

const STORAGE_KEY = 'rooftop_5min_state_v4';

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
      species: pick(SPECIES_LIST).id, // 'bear' | 'cat' | 'bunny' | 'shiba' | 'duck' | 'ghost'
      outfitType: pick(outfitChoices),
      hoodieColor: topColor,
      pantsColor: pick(PANTS_PALETTE).hex,
      hatType: pick(hatChoices),
      hatColor: pick(PALETTE).hex,
      item: 'classic',
      accessory: 'none',
    },
    stats: {
      resistedCigarettes: 0,
      totalPuffs: 0,
      currentCigPuffs: 0,
      bestTossCombo: 0,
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
      bgmChannel: 'jazz',
      bgmVolume: 0.45,
    },
    guestbook: structuredClone(DEFAULT_GUESTBOOK),
    profile: {
      nickname: pick(RANDOM_NICKNAMES),
      showAiCompanions: true,
    },
  };
}

function loadSavedState() {
  const fresh = createInitialState();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('rooftop_5min_state_v3') ||
      localStorage.getItem('rooftop_5min_state_v2');
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    const mergedProfile = { ...fresh.profile, ...(parsed.profile || {}) };
    if (!mergedProfile.nickname || mergedProfile.nickname === '익명의 동행') {
      mergedProfile.nickname = fresh.profile.nickname;
    }
    const mergedAvatar = { ...fresh.avatar, ...(parsed.avatar || {}) };
    mergedAvatar.item = normalizeItemId(mergedAvatar.item);
    if (!SPECIES_LIST.some((s) => s.id === mergedAvatar.species)) {
      mergedAvatar.species = fresh.avatar.species;
    }
    return {
      ...fresh,
      ...parsed,
      avatar: mergedAvatar,
      stats: { ...fresh.stats, ...(parsed.stats || {}) },
      audio: { ...fresh.audio, ...(parsed.audio || {}) },
      profile: mergedProfile,
      guestbook: Array.isArray(parsed.guestbook) && parsed.guestbook.length > 0
        ? parsed.guestbook
        : fresh.guestbook,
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
