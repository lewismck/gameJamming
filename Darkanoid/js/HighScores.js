export const STORAGE_KEY = 'darkanoid_high_scores_v1';
export const LAST_INITIALS_KEY = 'darkanoid_last_initials_v1';
export const MAX_ENTRIES = 10;

export const DEFAULT_HIGH_SCORES = [
    { initials: 'VEX', score: 650, level: 5, difficulty: 'hardcore', date: 0 },
    { initials: 'NYX', score: 480, level: 4, difficulty: 'fast', date: 0 },
    { initials: 'ASH', score: 340, level: 3, difficulty: 'normal', date: 0 },
    { initials: 'KAI', score: 240, level: 3, difficulty: 'normal', date: 0 },
    { initials: 'ZED', score: 175, level: 2, difficulty: 'fast', date: 0 },
    { initials: 'HEX', score: 120, level: 2, difficulty: 'normal', date: 0 },
    { initials: 'LUX', score: 85, level: 2, difficulty: 'normal', date: 0 },
    { initials: 'ORB', score: 55, level: 1, difficulty: 'normal', date: 0 },
    { initials: 'BIT', score: 30, level: 1, difficulty: 'normal', date: 0 },
    { initials: 'DOT', score: 15, level: 1, difficulty: 'normal', date: 0 }
];

export function formatDifficultyTag(difficulty) {
    const norm = String(difficulty || 'normal').toLowerCase();
    if (norm === 'hardcore' || norm === 'hc') return 'HC';
    if (norm === 'fast' || norm === 'fst') return 'FST';
    return 'NRM';
}

export function sanitizeInitials(raw) {
    const cleaned = String(raw || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 3);
    return cleaned.padEnd(3, 'A');
}

export function normalizeEntries(list) {
    if (!Array.isArray(list)) return [...DEFAULT_HIGH_SCORES];
    const valid = list
        .filter(item => item && typeof item.score === 'number' && Number.isFinite(item.score) && item.score >= 0)
        .map(item => ({
            initials: sanitizeInitials(item.initials),
            score: Math.floor(item.score),
            level: Math.max(1, Math.floor(item.level || 1)),
            difficulty: String(item.difficulty || 'normal').toLowerCase(),
            date: Number(item.date) || 0
        }));

    valid.sort((a, b) => b.score - a.score || b.date - a.date);
    return valid.slice(0, MAX_ENTRIES);
}

export function qualifies(entries, score) {
    const numScore = Math.floor(Number(score) || 0);
    if (numScore <= 0) return false;
    const normalized = normalizeEntries(entries);
    if (normalized.length < MAX_ENTRIES) return true;
    return numScore > normalized[normalized.length - 1].score;
}

export function insertScore(entries, newEntry) {
    const normalized = normalizeEntries(entries);
    const candidate = {
        initials: sanitizeInitials(newEntry.initials),
        score: Math.max(0, Math.floor(Number(newEntry.score) || 0)),
        level: Math.max(1, Math.floor(Number(newEntry.level) || 1)),
        difficulty: String(newEntry.difficulty || 'normal').toLowerCase(),
        date: Number(newEntry.date) || Date.now(),
        _isNew: true
    };

    const combined = [...normalized, candidate];
    combined.sort((a, b) => b.score - a.score || (b._isNew ? -1 : 1));

    const trimmed = combined.slice(0, MAX_ENTRIES);
    const idx = trimmed.findIndex(e => e._isNew);
    const cleaned = trimmed.map(({ _isNew, ...rest }) => rest);

    return {
        entries: cleaned,
        rank: idx !== -1 ? idx + 1 : null
    };
}

export class HighScoreStore {
    constructor(storage = null) {
        this.storage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
        this.memoryFallback = null;
        this.lastInitialsFallback = 'AAA';
    }

    load() {
        try {
            if (this.storage) {
                const raw = this.storage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return normalizeEntries(parsed);
                    }
                }
            }
        } catch {
            // Fall through to memory or default
        }
        if (this.memoryFallback) {
            return normalizeEntries(this.memoryFallback);
        }
        return [...DEFAULT_HIGH_SCORES];
    }

    save(entries) {
        const normalized = normalizeEntries(entries);
        this.memoryFallback = normalized;
        try {
            if (this.storage) {
                this.storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
            }
        } catch {
            // Ignore storage quota / privacy errors
        }
        return normalized;
    }

    top(count = MAX_ENTRIES) {
        return this.load().slice(0, count);
    }

    qualifies(score) {
        return qualifies(this.load(), score);
    }

    record(entry) {
        const current = this.load();
        const result = insertScore(current, entry);
        this.save(result.entries);
        this.setLastInitials(entry.initials);
        return result;
    }

    getLastInitials() {
        try {
            if (this.storage) {
                const val = this.storage.getItem(LAST_INITIALS_KEY);
                if (typeof val === 'string' && /^[A-Z0-9]{1,3}$/i.test(val.trim())) {
                    return sanitizeInitials(val.trim());
                }
            }
        } catch {
            // Ignore
        }
        return sanitizeInitials(this.lastInitialsFallback);
    }

    setLastInitials(initials) {
        const clean = sanitizeInitials(initials);
        this.lastInitialsFallback = clean;
        try {
            if (this.storage) {
                this.storage.setItem(LAST_INITIALS_KEY, clean);
            }
        } catch {
            // Ignore
        }
    }
}
