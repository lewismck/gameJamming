import { PALETTE } from '../render/palette.js';
import { shieldDuration, beamDuration } from '../constants.js';
import { statsManager } from '../stats.js';
import { pacingState } from '../systems/pacingDirector.js';

let prevHealthValue = null;
let prevMaxHealthValue = null;
let prevMultiplierValue = 1;
let lastPowerUpSignature = '';
let lastHeckSignature = '';
let lastModsSignature = '';

export function formatArcadeScore(value) {
    const clamped = Math.max(0, Math.floor(Number(value) || 0));
    return String(clamped).padStart(7, '0');
}

export function resetHudState() {
    prevHealthValue = null;
    prevMaxHealthValue = null;
    prevMultiplierValue = 1;
    lastPowerUpSignature = '';
    lastHeckSignature = '';
    lastModsSignature = '';
}

export function renderScoreHud(scoreEl, multiplierEl, score, multiplier = 1) {
    if (scoreEl) {
        const allTimeHigh = statsManager?.getStats?.()?.allTime?.highestScore || 0;
        const hiScore = Math.max(score, allTimeHigh);
        const scoreStr = formatArcadeScore(score);
        const hiStr = formatArcadeScore(hiScore);
        const secNum = Math.max(1, pacingState?.sector || 1);

        scoreEl.innerHTML =
            `<span class="hud-tag hud-1up">1UP</span>` +
            `<span class="hud-digits" data-score="${score}">${scoreStr}</span>` +
            `<span class="hud-hi-wrap"><span class="hud-tag hud-hi-tag">HI</span><span class="hud-digits hud-hi-digits">${hiStr}</span><span class="hud-tag hud-sec-tag">SEC ${secNum}</span></span>`;
    }

    if (multiplierEl) {
        if (multiplier > 1) {
            const isMax = multiplier >= 5;
            const bounced = multiplier > prevMultiplierValue;
            multiplierEl.className = `multiplier-text combo-badge${isMax ? ' combo-max' : ''}${bounced ? ' combo-bounce' : ''}`;
            multiplierEl.textContent = isMax ? `x${multiplier} MAX!` : `x${multiplier}`;
        } else {
            multiplierEl.className = 'multiplier-text';
            multiplierEl.textContent = '';
        }
        prevMultiplierValue = multiplier;
    }
}

export function renderHealthHud(healthEl, currentHealth, maxHealth) {
    if (!healthEl) return;
    const hp = Math.max(0, Math.floor(currentHealth));
    const maxHp = Math.max(1, Math.floor(maxHealth));
    const ratio = hp / maxHp;

    let tierClass = 'energy-high';
    if (hp <= 1 || ratio <= 0.34) {
        tierClass = 'energy-critical';
    } else if (ratio <= 0.67) {
        tierClass = 'energy-mid';
    }

    const tookDamage = prevHealthValue !== null && hp < prevHealthValue;
    const gainedMax = prevMaxHealthValue !== null && maxHp > prevMaxHealthValue;
    const isCompact = maxHp > 8;
    const isDanger = hp === 1;

    const classes = [
        'hud-energy-box',
        tierClass,
        isCompact ? 'segments-compact' : '',
        isDanger ? 'energy-danger' : '',
        tookDamage ? 'hud-shake' : '',
    ].filter(Boolean).join(' ');

    let segmentsHtml = '';
    for (let i = 0; i < maxHp; i++) {
        const isFilled = i < hp;
        const isShattering = tookDamage && i >= hp && i < prevHealthValue;
        const isPopIn = gainedMax && i === maxHp - 1;
        const segClasses = [
            'energy-segment',
            isFilled ? 'filled' : 'empty',
            isShattering ? 'segment-shatter' : '',
            isPopIn ? 'segment-pop-in' : '',
        ].filter(Boolean).join(' ');
        segmentsHtml += `<span class="${segClasses}" data-seg="${i}"></span>`;
    }

    const dangerBadge = isDanger
        ? `<span class="energy-danger-tag">DANGER!</span>`
        : `<span class="hud-tag energy-label">NRG</span>`;

    healthEl.className = classes;
    healthEl.innerHTML =
        `${dangerBadge}` +
        `<div class="energy-segments" role="meter" aria-valuenow="${hp}" aria-valuemin="0" aria-valuemax="${maxHp}">${segmentsHtml}</div>`;

    prevHealthValue = hp;
    prevMaxHealthValue = maxHp;
}

export function renderPowerUpHud(powerUpEl, player, prideColors = []) {
    if (!powerUpEl) return;

    let mode = 'none';
    let label = 'NO PWR';
    let icon = '·';
    let timeLeft = 0;
    let progress = 0;
    let color = PALETTE.hotPink;
    let barBackground = '';

    if (player && player.hasShield) {
        mode = 'shield';
        timeLeft = Math.ceil(player.shieldTimer / 60);
        progress = Math.max(0, Math.min(1, player.shieldTimer / shieldDuration));
        label = `SHIELD ${timeLeft}s`;
        icon = '⛨';
        color = '#60A5FA';
        barBackground = 'linear-gradient(90deg, #FF218C, #FFD800, #21B1FF)';
    } else if (player && player.hasBeamPowerUp) {
        mode = 'beam';
        timeLeft = Math.ceil(player.beamTimer / 60);
        progress = Math.max(0, Math.min(1, player.beamTimer / beamDuration));
        label = `BEAM ${timeLeft}s`;
        icon = '⚡';
        color = PALETTE.electricCyan;
        barBackground = PALETTE.electricCyan;
    } else if (player && player.hasCurtainPowerUp) {
        mode = player.hasOmniFire ? 'curtain-omni' : 'curtain';
        const duration = player.powerUpDuration || 600;
        timeLeft = Math.ceil(player.powerUpTimer / 60);
        progress = Math.max(0, Math.min(1, player.powerUpTimer / duration));
        label = `${player.hasOmniFire ? 'PRIDE+OMNI' : 'PRIDE PWR'} ${timeLeft}s`;
        icon = '★';
        color = prideColors.length > 0 ? prideColors[0] : PALETTE.hotPink;
        barBackground = prideColors.length >= 2
            ? `linear-gradient(90deg, ${prideColors.join(', ')})`
            : color;
    }

    // Quantize progress to 25 steps so we don't rewrite DOM every single 60fps tick
    const pctStep = Math.round(progress * 25);
    const sig = `${mode}:${timeLeft}:${pctStep}:${color}`;
    if (sig === lastPowerUpSignature) {
        return;
    }
    lastPowerUpSignature = sig;

    powerUpEl.style.color = color;
    if (mode === 'none') {
        powerUpEl.className = 'power-up-status power-up-idle';
        powerUpEl.innerHTML = `<span class="pwr-label">NO POWER-UP</span>`;
        return;
    }

    const pct = Math.round((pctStep / 25) * 100);
    powerUpEl.className = `power-up-status power-up-active mode-${mode}`;
    powerUpEl.innerHTML =
        `<div class="pwr-row">` +
            `<span class="pwr-icon">${icon}</span>` +
            `<span class="pwr-label">${label}</span>` +
        `</div>` +
        `<div class="powerup-bar-track">` +
            `<div class="powerup-bar-fill" style="width:${pct}%;background:${barBackground};"></div>` +
        `</div>`;
}

export function renderHeckHud(heckEl, state = {}) {
    if (!heckEl) return;
    const meter = Math.max(0, Math.min(100, Math.floor(state.meter || 0)));
    const bombs = Math.max(0, Math.floor(state.bombs || 0));
    const maxBombs = 3;

    const sig = `${meter}:${bombs}`;
    if (sig === lastHeckSignature) return;
    lastHeckSignature = sig;

    let chipsHtml = '';
    for (let i = 0; i < maxBombs; i++) {
        const isFilled = i < bombs;
        chipsHtml += `<span class="heck-chip ${isFilled ? 'filled' : 'empty'}">${isFilled ? '💣' : '·'}</span>`;
    }

    heckEl.className = 'hud-heck-box';
    heckEl.innerHTML =
        `<span class="hud-tag heck-tag">HECK</span>` +
        `<div class="heck-bar-wrap" role="progressbar" aria-valuenow="${meter}" aria-valuemin="0" aria-valuemax="100">` +
            `<div class="heck-bar-fill" style="width: ${meter}%"></div>` +
        `</div>` +
        `<div class="heck-chips">${chipsHtml}</div>`;
}

const MOD_CODES = {
    overclock: 'OVR',
    twin_barrel: 'TWN',
    magnet_coil: 'MAG',
    shield_capacitor: 'SHD',
    graze_battery: 'GRZ',
    piercing_rounds: 'PRC',
    ricochet: 'RIC',
    prism_splitter: 'PRS',
    wingman: 'WNG',
    bounty_hunter: 'BNT',
    glass_cannon: 'GLS',
    second_wind: 'WND',
    chronos_core: 'CHR',
    supercharge: 'SUP',
};

export function renderActiveModsHud(containerEl, activeModsList = []) {
    if (!containerEl) return;
    if (!activeModsList || activeModsList.length === 0) {
        if (containerEl.style.display !== 'none') {
            containerEl.style.display = 'none';
            containerEl.innerHTML = '';
            lastModsSignature = '';
        }
        return;
    }

    const sig = activeModsList.map(m => `${m.chip.id}:${m.stacks}`).join('|');
    if (sig === lastModsSignature) return;

    const prevModIds = new Set(lastModsSignature ? lastModsSignature.split('|').map(s => s.split(':')[0]) : []);
    lastModsSignature = sig;

    containerEl.style.display = 'flex';
    containerEl.className = 'mod-chips-tray';
    let html = '';
    activeModsList.forEach(({ chip, stacks }) => {
        const isNew = !prevModIds.has(chip.id);
        const code = MOD_CODES[chip.id] || chip.name.slice(0, 3).toUpperCase();
        const stackTag = stacks > 1 ? `<span class="mod-chip-pip-stacks">x${stacks}</span>` : '';
        html += `<div class="mod-chip-pip pip-${chip.rarity} ${isNew ? 'mod-chip-pip-new' : ''}" title="${chip.name}: ${chip.description}">` +
            `<span class="mod-chip-pip-led"></span>` +
            `<span class="mod-chip-pip-icon">${chip.icon}</span>` +
            `<span class="mod-chip-pip-code">${code}</span>` +
            stackTag +
        `</div>`;
    });
    containerEl.innerHTML = html;
}
