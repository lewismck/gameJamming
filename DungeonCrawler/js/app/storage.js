const STORAGE_KEY = 'dungeon_descender_stats_v1';

const DEFAULT_STATS = {
    bestFloor: 0,
    bestXp: 0,
    victories: 0,
    totalKills: 0,
    runsPlayed: 0,
};

function getSafeStorage(explicitStorage) {
    if (explicitStorage !== undefined) return explicitStorage;
    try {
        return typeof globalThis !== 'undefined' ? globalThis.localStorage : null;
    } catch {
        return null;
    }
}

export function loadStats(explicitStorage) {
    const store = getSafeStorage(explicitStorage);
    if (!store) return { ...DEFAULT_STATS };
    try {
        const raw = store.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_STATS };
        const parsed = JSON.parse(raw);
        return {
            bestFloor: Number(parsed.bestFloor) || 0,
            bestXp: Number(parsed.bestXp) || 0,
            victories: Number(parsed.victories) || 0,
            totalKills: Number(parsed.totalKills) || 0,
            runsPlayed: Number(parsed.runsPlayed) || 0,
        };
    } catch {
        return { ...DEFAULT_STATS };
    }
}

export function recordRunResult(
    { floor = 1, xp = 0, kills = 0, victory = false } = {},
    explicitStorage,
) {
    const prev = loadStats(explicitStorage);
    const isNewBestFloor = floor > prev.bestFloor;
    const isNewBestXp = xp > prev.bestXp;

    const stats = {
        bestFloor: Math.max(prev.bestFloor, floor),
        bestXp: Math.max(prev.bestXp, xp),
        victories: prev.victories + (victory ? 1 : 0),
        totalKills: prev.totalKills + Math.max(0, kills),
        runsPlayed: prev.runsPlayed + 1,
    };

    const store = getSafeStorage(explicitStorage);
    if (store) {
        try {
            store.setItem(STORAGE_KEY, JSON.stringify(stats));
        } catch {
            // ignore quota / sandboxed storage errors
        }
    }

    return { stats, isNewBestFloor, isNewBestXp };
}
