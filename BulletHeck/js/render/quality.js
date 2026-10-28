// Automatic & URL-configurable rendering quality tiers (Step 8)
// Query parameter override: ?quality=low|med|high

export const QUALITY_TIERS = {
    high: {
        name: 'high',
        maxDpr: 2,
        particleMultiplier: 1.0,
        maxParticles: 260,
        crtFlicker: true,
    },
    med: {
        name: 'med',
        maxDpr: 1.5,
        particleMultiplier: 0.65,
        maxParticles: 160,
        crtFlicker: true,
    },
    low: {
        name: 'low',
        maxDpr: 1.0,
        particleMultiplier: 0.35,
        maxParticles: 90,
        crtFlicker: false,
    },
};

const TIER_ORDER = ['high', 'med', 'low'];
const SAMPLE_WINDOW = 120; // ~2 seconds at 60fps
const STEP_DOWN_THRESHOLD_MS = 18.0;

let currentTier = 'high';
let forcedTier = null;
let frameSamples = [];
let onTierChangeCallback = null;

export function parseQualityParam(search = typeof window !== 'undefined' ? window.location.search : '') {
    const params = new URLSearchParams(search);
    const raw = (params.get('quality') || '').toLowerCase().trim();
    if (raw === 'low' || raw === 'med' || raw === 'high') {
        return raw;
    }
    return null;
}

function applyQualityDomClass(tierName) {
    if (typeof document !== 'undefined') {
        const container = document.getElementById('gameContainer');
        if (container) {
            container.classList.toggle('quality-low', tierName === 'low');
        }
    }
}

export function initQualityManager(search, onChange = null) {
    onTierChangeCallback = onChange;
    forcedTier = parseQualityParam(search);
    currentTier = forcedTier || 'high';
    frameSamples = [];
    applyQualityDomClass(currentTier);
    return QUALITY_TIERS[currentTier];
}

export function getQualityTier() {
    return currentTier;
}

export function getQualityConfig() {
    return QUALITY_TIERS[currentTier] || QUALITY_TIERS.high;
}

export function setQualityTier(tierName, lock = false) {
    if (!QUALITY_TIERS[tierName]) return getQualityConfig();
    const changed = currentTier !== tierName;
    currentTier = tierName;
    if (lock) {
        forcedTier = tierName;
    }
    frameSamples = [];
    applyQualityDomClass(currentTier);
    if (changed && typeof onTierChangeCallback === 'function') {
        onTierChangeCallback(QUALITY_TIERS[currentTier]);
    }
    return QUALITY_TIERS[currentTier];
}

export function resetQualityMonitor() {
    forcedTier = parseQualityParam();
    currentTier = forcedTier || 'high';
    frameSamples = [];
    applyQualityDomClass(currentTier);
}

export function recordFrameForQuality(dtMs) {
    if (forcedTier) return currentTier;
    if (typeof dtMs !== 'number' || !Number.isFinite(dtMs) || dtMs <= 0 || dtMs > 250) {
        return currentTier;
    }
    frameSamples.push(dtMs);
    if (frameSamples.length < SAMPLE_WINDOW) {
        return currentTier;
    }

    let sum = 0;
    for (let i = 0; i < frameSamples.length; i++) {
        sum += frameSamples[i];
    }
    const avg = sum / frameSamples.length;
    frameSamples.length = 0;

    if (avg > STEP_DOWN_THRESHOLD_MS) {
        const idx = TIER_ORDER.indexOf(currentTier);
        if (idx >= 0 && idx < TIER_ORDER.length - 1) {
            const nextTier = TIER_ORDER[idx + 1];
            setQualityTier(nextTier, false);
        }
    }
    return currentTier;
}

// Initialize from window.location.search on module load
initQualityManager();
