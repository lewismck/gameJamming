// --- Game Setup ---
import {
    gameCanvasWidth, gameCanvasHeight, setGameCanvasDimensions,
    MIN_ASPECT_RATIO, MAX_ASPECT_RATIO, MAX_PLAYFIELD_WIDTH, MAX_PLAYFIELD_HEIGHT,
    playfieldScale,
    baseEnemySpawnInterval, minEnemySpawnInterval,
    starSpawnInterval, planetSpawnInterval, randomShieldSpawnInterval,
    bossSpawnDifficultyThreshold,
    touchControlsHeight,
    MULTIPLIER_THRESHOLDS, MAX_MULTIPLIER,
    playerMaxHealth, setPlayerMaxHealth,
    baseEnemyBulletSpeed, maxEnemyBulletSpeed,
    baseEnemyHealth, bossHealthMultiplier,
    maxEnemyHealth, bossBaseScore, powerUpSpawnChance,
    enemyHitFlashDuration, heavyEnemySpawnChance, FUN_PLANET_COLORS,
    playerBulletCooldown, screenFlashDuration, PAN_COLORS
} from './constants.js';

export { playerBulletCooldown, screenFlashDuration };

import { Player } from './classes/Player.js';
import { Enemy } from './classes/Enemy.js';
import { Bullet } from './classes/Bullet.js';
import { PowerUp } from './classes/PowerUp.js';
import { Star } from './classes/Star.js';
import { Planet } from './classes/Planet.js';
import { Particle, acquireParticle, releaseParticle } from './classes/Particle.js';
import { statsManager } from './stats.js';
import { on, emit } from './events.js';
import { debugFlags, drawFpsOverlay, drawDirectorOverlay, recordFrameTime, registerGalleryItem } from './debug.js';
import { renderScale, clearSpriteCache } from './render/spriteCache.js';
import { initQualityManager, getQualityConfig } from './render/quality.js';
import { BackgroundManager, SECTOR_NAMES } from './render/background/BackgroundManager.js';
import { PALETTE } from './render/palette.js';
import { renderScoreHud, renderHealthHud, renderPowerUpHud, renderHeckHud, resetHudState } from './ui/hud.js';
import {
    renderTitleScreenOverlay,
    initAttractDrifters, stepAttractDrifters, drawAttractDrifters,
    startAttractMode, stopAttractMode
} from './ui/titleScreen.js';
import {
    renderGameOverMenu, stopScoreTally, syncCrtDom, toggleCrt,
    openSettingsMenu, closeSettingsMenu
} from './ui/menus.js';
import { initFloatingTextEvents, updateFloatingTexts, drawFloatingTexts, spawnFloatingText } from './render/fx/floatingText.js';
import {
    initBossBannerEvents, updateBossBanner, drawBossBanner, triggerBossWarningBanner
} from './render/fx/bossBanner.js';
import { initBossHealthBarEvents, updateBossHealthBar, drawBossHealthBar } from './render/fx/bossHealthBar.js';
import { initVignetteEvents, updateDamageVignette, drawDamageVignette } from './render/fx/vignette.js';
import { BALANCE } from './balance.js';
import { telemetry, initTelemetryEvents, sampleTelemetry } from './systems/telemetry.js';
import {
    dropDirectorState, resetDropDirector, stepDropDirector, initDropDirectorEvents
} from './systems/dropDirector.js';
import {
    pacingState, resetPacingDirector, stepPacingDirector, notifyBossSpawned, initPacingDirectorEvents
} from './systems/pacingDirector.js';
import { heckState, resetHeckState, evaluateGraze, triggerHeckBomb } from './systems/grazeBomb.js';
import { modsState, resetModsState, getActiveModCount, hasMod, getActiveModsList } from './systems/mods.js';
import { openModDraftModal, closeModDraftModal } from './ui/modDraft.js';
import { renderActiveModsHud } from './ui/hud.js';
import { 
    keys, showTouchControls, updateToggleTouchButtonText,
    processTouchInput, drawTouchControlsOnTheirCanvas,
    initTouchControls, toggleShowTouchControls, resetTouchState } from './input.js';

export const gameCanvas = document.getElementById('gameCanvas');
export const ctxGame = gameCanvas.getContext('2d');
export const touchControlsCanvas = document.getElementById('touchControlsCanvas');
export const ctxTouch = touchControlsCanvas.getContext('2d');

initTouchControls();

export const scoreDisplay = document.getElementById('score');
export const multiplierDisplay = document.getElementById('multiplier');
export const healthDisplay = document.getElementById('health');
export const powerUpStatusDisplay = document.getElementById('powerUpStatus');
export const heckDisplay = document.getElementById('heckStatus');
export const modChipsTray = document.getElementById('modChipsTray');

export function updateActiveModsDisplay() {
    renderActiveModsHud(modChipsTray, getActiveModsList());
}

on('mod:selected', () => {
    updateActiveModsDisplay();
});

export const messageOverlay = document.getElementById('messageOverlay');
export const messageTitle = document.getElementById('messageTitle');
export const messageText = document.getElementById('messageText');
export const restartButton = document.getElementById('restartButton');
export const geminiAdviceOutput = document.getElementById('geminiAdviceOutput');
export const loreButton = document.getElementById('loreButton');
export const titleScreenButton = document.getElementById('titleScreenButton');
export const toggleTouchButton = document.getElementById('toggleTouchButton');
export const crtToggleButton = document.getElementById('crtToggleButton');
export const settingsButton = document.getElementById('settingsButton');
export const settingsOverlay = document.getElementById('settingsOverlay');
export const closeSettingsButton = document.getElementById('closeSettingsButton');
export const infoButton = document.getElementById('infoButton');
export const instructionsOverlay = document.getElementById('instructionsOverlay');
export const instructionsText = document.getElementById('instructionsText');
export const closeInstructionsButton = document.getElementById('closeInstructionsButton');

export const statsOverlay = document.getElementById('statsOverlay');
export const statsButton = document.getElementById('statsButton');
export const resetStatsButton = document.getElementById('resetStatsButton');
export const closeStatsButton = document.getElementById('closeStatsButton');

export const resetConfirmationOverlay = document.getElementById('resetConfirmationOverlay');
export const confirmResetButton = document.getElementById('confirmResetButton');
export const cancelResetButton = document.getElementById('cancelResetButton');

// Stats Elements
export const statLastScore = document.getElementById('statLastScore');
export const statLastKills = document.getElementById('statLastKills');
export const statLastBossesKilled = document.getElementById('statLastBossesKilled');
export const statLastDifficulty = document.getElementById('statLastDifficulty');
export const statLastDamageDealt = document.getElementById('statLastDamageDealt');
export const statLastDamageTaken = document.getElementById('statLastDamageTaken');
export const statLastPowerUps = document.getElementById('statLastPowerUps');

export const statAllTimeHighScore = document.getElementById('statAllTimeHighScore');
export const statAllTimeGamesPlayed = document.getElementById('statAllTimeGamesPlayed');
export const statAllTimeKills = document.getElementById('statAllTimeKills');
export const statAllTimeBossesKilled = document.getElementById('statAllTimeBossesKilled');
export const statAllTimeMaxDifficulty = document.getElementById('statAllTimeMaxDifficulty');
export const statAllTimeDamageDealt = document.getElementById('statAllTimeDamageDealt');
export const statAllTimeDamageTaken = document.getElementById('statAllTimeDamageTaken');
export const statAllTimePowerUps = document.getElementById('statAllTimePowerUps');

gameCanvas.width = gameCanvasWidth;
gameCanvas.height = gameCanvasHeight;
touchControlsCanvas.height = touchControlsHeight;

// --- Game State ---
export let player;
export let enemies = [];
export let playerBullets = [];
export let enemyBullets = [];
export let powerUps = [];
export let particles = [];
export let stars = [];
export let planets = [];
export let score = 0;
export let consecutiveKills = 0;
export let currentScoreMultiplier = 1;
export let gameOver = false;
export let gameRunning = false;
export let enemySpawnTimer = 0;
export let enemySpawnInterval = 180;
export let originalEnemySpawnInterval = 180;
export let difficultyTimer = 0;
export let playerShotTimer = 0;
export let isFetchingGemini = false;

export let currentPrideFlagColors = [];
export let nextPrideBulletColorIndex = 0;

export let nextThrusterColorIndex = 0;
export let starSpawnTimer = 0;
export let planetSpawnTimer = 0;
export let screenFlashTimer = 0;
export let shieldPulseAngle = 0;
export let randomShieldSpawnTimer = 0;

export let bossActive = false;
export let canSpawnBoss = true;
// Initialized in initGame or here from constants.
export let currentBossSpawnDifficultyThreshold = bossSpawnDifficultyThreshold;
export const background = new BackgroundManager();

export let postBossDraftTimer = 0;

on('boss:killed', () => {
    background.nextSector(true);
    postBossDraftTimer = 90;
});

initFloatingTextEvents();
initBossBannerEvents();
initBossHealthBarEvents();
initVignetteEvents();
initTelemetryEvents();
initDropDirectorEvents();
initPacingDirectorEvents();

on('sector:started', () => {
    updateScoreDisplay();
    if (hasMod('shield_capacitor') && player && player.active) {
        player.activateShield(240);
    }
});

export function setNextPrideBulletColorIndex(value) { nextPrideBulletColorIndex = value; }
export function setNextThrusterColorIndex(value) { nextThrusterColorIndex = value; }
export function setConsecutiveKills(value) { consecutiveKills = value; }
export function setCurrentScoreMultiplier(value) {
    const prev = currentScoreMultiplier;
    currentScoreMultiplier = value;
    if (value !== prev) {
        emit('combo:changed', { multiplier: currentScoreMultiplier, kills: consecutiveKills });
    }
}
export function setScore(value) { score = value; }
export function setPlayerShotTimer(value) { playerShotTimer = value; }
export function addParticle(particle) {
    const maxP = getQualityConfig().maxParticles || 260;
    if (particles.length >= maxP) {
        const dropped = particles.pop();
        releaseParticle(dropped);
    }
    particles.push(particle);
}
export function spawnPooledParticle(x, y, dx, dy, color, size, lifespan) {
    addParticle(acquireParticle(x, y, dx, dy, color, size, lifespan));
}
export function setBossActive(value) { bossActive = value; }
export function setCanSpawnBoss(value) { canSpawnBoss = true; }
export function setCurrentBossSpawnDifficultyThreshold(value) { currentBossSpawnDifficultyThreshold = value; }
export function setEnemySpawnInterval(value) { enemySpawnInterval = value; }
export function setScreenFlashTimer(value) { screenFlashTimer = value; }

export function setShieldPulseAngle(value) { shieldPulseAngle = value; }
export function setGameOver(value) { gameOver = value; }
export function setGameRunning(value) { gameRunning = value; }
export function setCurrentPrideFlagColors(colors) { currentPrideFlagColors = colors; }
export function setOriginalEnemySpawnInterval(value) { originalEnemySpawnInterval = value; }
export function setDifficultyTimer(value) { difficultyTimer = value; }

// --- Game Logic ---

export function initGame(options = {}) {
    stopAttractMode();
    stopScoreTally();
    gameOver = false;
    gameRunning = true;
    score = 0;
    consecutiveKills = 0;
    currentScoreMultiplier = 1;
    // playerMaxHealth is const in constants.js? No, it was let in original.
    // I defined it as const in constants.js. I should change it to let in constants.js or here.
    // Wait, I defined it as const in constants.js. That's a bug if it needs to change.
    // "collectHealthPowerUp" increments it.
    // I need to fix constants.js.
    // For now I'll shadow it or assume I'll fix it.
    // I will fix constants.js in a moment.

    // Re-initialize playerMaxHealth if it was mutable.
    // In original: let playerMaxHealth = 3;
    // In my constants.js: const playerMaxHealth = 3;
    // I need to change constants.js.

    player = new Player(gameCanvasWidth / 2 - 15, gameCanvasHeight - 50);
    // Reset max health every run (retrying from Game Over previously kept any
    // max-HP gained in the last run).
    setPlayerMaxHealth(BALANCE.player.baseHp);
    player.health = playerMaxHealth;

    enemies.length = 0;
    playerBullets.length = 0;
    enemyBullets.length = 0;
    powerUps.length = 0;
    particles.length = 0;
    stars.length = 0;
    planets.length = 0;
    resetTouchState();
    enemySpawnTimer = 0;
    difficultyTimer = 0;
    playerShotTimer = 0;
    shieldPulseAngle = 0;
    enemySpawnInterval = BALANCE.spawn.baseInterval;
    originalEnemySpawnInterval = BALANCE.spawn.baseInterval;
    nextPrideBulletColorIndex = 0;
    nextThrusterColorIndex = 0;
    starSpawnTimer = 0;
    planetSpawnTimer = 0;
    screenFlashTimer = 0;
    randomShieldSpawnTimer = 0;
    resetDropDirector();
    resetPacingDirector(1);
    resetHeckState();
    bossActive = false;
    canSpawnBoss = true;
    currentBossSpawnDifficultyThreshold = BALANCE.boss.firstAt;
    background.reset();

    statsManager.resetCurrentStats(); // Reset stats for new game

    gameCanvas.classList.remove('rainbow-border-active');
    gameCanvas.classList.remove('pan-shield-border-active');

    resetHudState();
    resetModsState();
    postBossDraftTimer = 0;
    closeModDraftModal();
    updateScoreDisplay();
    updateHealthDisplay();
    updatePowerUpStatusDisplay();
    updateHeckDisplay();
    updateActiveModsDisplay();
    messageOverlay.style.display = 'none';
    titleScreenButton.style.display = 'none';
    if (settingsButton) settingsButton.style.display = 'none';
    if (settingsOverlay) settingsOverlay.style.display = 'none';
    infoButton.style.display = 'none';
    loreButton.style.display = 'none';
    instructionsOverlay.style.display = 'none';
    // geminiAdviceOutput.innerHTML = '';
    emit('game:start', { score, difficulty: difficultyTimer });
    if (debugFlags.boss) {
        spawnBoss();
    }
    if (!options.headless) gameLoop();
}

export function updateScoreDisplay() {
    renderScoreHud(scoreDisplay, multiplierDisplay, score, currentScoreMultiplier);
    emit('score:changed', { score, multiplier: currentScoreMultiplier });
}

export function updateHealthDisplay() {
    const currentHealth = player ? player.health : 0;
    renderHealthHud(healthDisplay, currentHealth, playerMaxHealth);
    emit('player:healthChanged', { health: currentHealth, maxHealth: playerMaxHealth });
}

export function updatePowerUpStatusDisplay() {
    renderPowerUpHud(powerUpStatusDisplay, player, currentPrideFlagColors);
}

export function updateHeckDisplay() {
    renderHeckHud(heckDisplay, heckState);
}

export function useHeckBomb() {
    const res = triggerHeckBomb({
        player,
        enemies,
        enemyBullets,
        scoreMultiplier: currentScoreMultiplier,
        spawnParticle: spawnPooledParticle,
        createHitFx: createHitParticles,
    });
    if (res.success) {
        if (res.bonusScore > 0) {
            setScore(score + res.bonusScore);
            updateScoreDisplay();
        }
        setScreenFlashTimer(screenFlashDuration);
        spawnFloatingText({
            text: 'HECK BOMB!!',
            x: player.x + player.width / 2,
            y: Math.max(60, player.y - 18),
            color: PALETTE.hotPink,
            fontSize: 16,
            rainbow: true,
            kind: 'combo',
        });
        updateHeckDisplay();
    }
    return res;
}

export function showGameOverScreen() {
    stopAttractMode();
    updateToggleTouchButtonText();
    restartButton.textContent = '1P RETRY';
    restartButton.style.display = 'inline-block';
    titleScreenButton.style.display = 'inline-block';
    toggleTouchButton.style.display = 'inline-block';
    if (crtToggleButton) crtToggleButton.style.display = 'inline-block';
    if (settingsButton) settingsButton.style.display = 'inline-block';
    if (settingsOverlay) settingsOverlay.style.display = 'none';
    infoButton.style.display = 'inline-block';
    geminiAdviceOutput.style.display = 'none';
    messageOverlay.style.display = 'flex';
    gameCanvas.classList.remove('rainbow-border-active');
    gameCanvas.classList.remove('pan-shield-border-active');

    closeModDraftModal();
    const saveResult = statsManager.saveGame(score, difficultyTimer); // Save stats
    emit('game:over', { score, difficulty: difficultyTimer });
    const showNewHigh = Boolean(saveResult.newHighScore && saveResult.gamesPlayed > 1);
    const newHighEl = document.getElementById('newHighScoreMessage');
    renderGameOverMenu(messageTitle, messageText, newHighEl, score, difficultyTimer, showNewHigh, getActiveModsList());

    statsButton.style.display = 'inline-block'; // Show stats button
}

export function showStartScreen() {
    stopAttractMode();
    stopScoreTally();
    closeModDraftModal();
    resetModsState();
    postBossDraftTimer = 0;
    gameRunning = false;
    gameOver = false;
    restartButton.textContent = '1P START';
    restartButton.style.display = 'inline-block';
    titleScreenButton.style.display = 'none';
    toggleTouchButton.style.display = 'inline-block';
    if (crtToggleButton) crtToggleButton.style.display = 'inline-block';
    if (settingsButton) settingsButton.style.display = 'inline-block';
    if (settingsOverlay) settingsOverlay.style.display = 'none';
    infoButton.style.display = 'inline-block';
    statsButton.style.display = 'inline-block'; // Show stats button
    geminiAdviceOutput.style.display = 'none';
    messageOverlay.style.display = 'flex';
    document.getElementById('newHighScoreMessage').style.display = 'none';
    instructionsOverlay.style.display = 'none';
    statsOverlay.style.display = 'none';
    syncCrtDom(crtToggleButton);

    consecutiveKills = 0;
    currentScoreMultiplier = 1;
    setPlayerMaxHealth(3); // Resetting mutable global
    if (player) player.health = playerMaxHealth;
    resetHudState();
    updateScoreDisplay();
    updateHealthDisplay();
    updatePowerUpStatusDisplay();
    updateActiveModsDisplay();
    gameCanvas.classList.remove('rainbow-border-active');
    gameCanvas.classList.remove('pan-shield-border-active');
    updateToggleTouchButtonText();

    const hiScore = statsManager?.getStats?.()?.allTime?.highestScore || 0;
    renderTitleScreenOverlay(messageTitle, messageText, {
        highScore: hiScore,
        isTouch: showTouchControls,
        newFlag: true,
    });

    enemies.length = 0;
    playerBullets.length = 0;
    enemyBullets.length = 0;
    powerUps.length = 0;
    particles.length = 0;
    stars.length = 0;
    planets.length = 0;
    if (player) player.active = false;
    initAttractDrifters(gameCanvasWidth, gameCanvasHeight);
    drawGameElements();
    if (showTouchControls) drawTouchControlsOnTheirCanvas();

    if (!debugFlags.gallery) {
        startAttractMode({
            isAllowed: () => !gameRunning && !gameOver && !debugFlags.gallery,
            updateAndDraw: () => {
                background.update(0.65);
                stepAttractDrifters(gameCanvasWidth, gameCanvasHeight);
                drawGameElements();
            },
        });
    }
}

function spawnBoss() {
    const x = gameCanvasWidth / 2 - 40;
    const y = -80;
    const boss = new Enemy(x, y, 'boss');
    enemies.push(boss);
    bossActive = true;
    canSpawnBoss = false;
    originalEnemySpawnInterval = enemySpawnInterval;
    enemySpawnInterval = 999999;
    notifyBossSpawned();
    emit('boss:spawned', { boss, index: statsManager.currentStats.bossesKilled });
}

export function spawnEnemyFromSpec(spec = {}) {
    if (bossActive && !spec.isMinion) return;

    const isHorizontal = Boolean(spec.horizontal);
    const isBurst = Boolean(spec.isBurst);
    const spawnCount = spec.count || (isBurst ? 3 : 1);
    const enemyType = spec.type || 'default';
    const enemyShape = spec.shape || null;
    const enemyBehavior = spec.behavior || null;
    const formation = spec.formation || null;

    if (formation === 'v_formation') {
        const centerX = Math.random() * (gameCanvasWidth - 160) + 80;
        for (let i = 0; i < spawnCount; i++) {
            const offset = i - (spawnCount - 1) / 2;
            const x = centerX + offset * 45;
            const y = -40 - Math.abs(offset) * 35;
            const enemy = new Enemy(x, y, enemyType, enemyShape, enemyBehavior);
            enemy.speedX = 0;
            enemy.speedY = 1.2;
            enemies.push(enemy);
        }
        return;
    }

    if (formation === 'line_sweep') {
        const step = (gameCanvasWidth - 80) / (spawnCount + 1);
        for (let i = 0; i < spawnCount; i++) {
            const x = 40 + (i + 1) * step;
            const y = -40;
            const enemy = new Enemy(x, y, enemyType, enemyShape, enemyBehavior);
            enemy.speedX = 0;
            enemy.speedY = 1.3;
            enemies.push(enemy);
        }
        return;
    }

    if (formation === 'pincer') {
        for (let i = 0; i < spawnCount; i++) {
            const fromLeft = (i % 2 === 0);
            const x = fromLeft ? -40 : gameCanvasWidth;
            const y = Math.random() * (gameCanvasHeight * 0.35) + 30;
            const enemy = new Enemy(x, y, enemyType, enemyShape, enemyBehavior);
            enemy.speedX = fromLeft ? (2.5 + Math.random()) : -(2.5 + Math.random());
            enemy.speedY = (Math.random() - 0.5) * 0.4;
            enemies.push(enemy);
        }
        return;
    }

    if (formation === 'swarm_snake') {
        const baseX = Math.random() * (gameCanvasWidth - 100) + 50;
        for (let i = 0; i < spawnCount; i++) {
            const x = baseX;
            const y = -40 - i * 32;
            const enemy = new Enemy(x, y, enemyType, enemyShape, 'swarm');
            enemy.sinePhase = i * 0.45;
            enemies.push(enemy);
        }
        return;
    }

    if (formation === 'ring_drop') {
        const centerX = gameCanvasWidth / 2;
        const ringRadius = 130;
        for (let i = 0; i < spawnCount; i++) {
            const angle = Math.PI * 0.15 + (i / Math.max(1, spawnCount - 1)) * Math.PI * 0.7;
            const x = centerX + Math.cos(angle) * ringRadius;
            const y = -50 - Math.sin(angle) * (ringRadius * 0.5);
            const enemy = new Enemy(x, y, enemyType, enemyShape, enemyBehavior);
            enemy.speedX = (Math.random() - 0.5) * 0.5;
            enemy.speedY = 1.1;
            enemies.push(enemy);
        }
        return;
    }

    let baseX, baseY, baseSpeedX, baseSpeedY;

    if (isHorizontal) {
        const fromLeft = Math.random() < 0.5;
        baseX = fromLeft ? -40 : gameCanvasWidth;
        baseY = Math.random() * (gameCanvasHeight / 2);
        baseSpeedX = fromLeft ? (2 + Math.random() * 2) : -(2 + Math.random() * 2);
        baseSpeedY = Math.random() * 0.5 - 0.25;
    } else {
        baseX = Math.random() * (gameCanvasWidth - 80) + 40; // keep away from very edge
        baseY = -40;
    }

    for (let i = 0; i < spawnCount; i++) {
        const x = baseX + (isBurst ? (Math.random() - 0.5) * 80 : 0);
        const y = baseY + (isBurst ? (Math.random() - 0.5) * 80 : 0);

        const enemy = new Enemy(x, y, enemyType, enemyShape, enemyBehavior);

        if (isHorizontal) {
            enemy.speedX = baseSpeedX + (isBurst ? (Math.random() - 0.5) * 0.5 : 0);
            enemy.speedY = baseSpeedY + (isBurst ? (Math.random() - 0.5) * 0.5 : 0);
        }

        if (isBurst) {
            // Burst enemies are weaker and slightly smaller
            enemy.health = Math.max(1, Math.floor(enemy.health * 0.5));
            enemy.width *= 0.8;
            enemy.height *= 0.8;
            enemy.shootInterval *= 1.5;
        }

        enemies.push(enemy);
    }
}

function spawnEnemy() {
    if (bossActive) return;
    const isHorizontal = Math.random() < BALANCE.spawn.horizontalChance;
    const isBurst = Math.random() < BALANCE.spawn.burstChance;
    const enemyType = Math.random() < BALANCE.spawn.heavyChance ? 'heavy' : 'default';
    spawnEnemyFromSpec({
        type: enemyType,
        horizontal: isHorizontal,
        isBurst,
        count: isBurst ? Math.floor(Math.random() * 3) + 3 : 1,
    });
}

/**
 * Single entry point for putting a power-up into the world. All drops go
 * through here so the (upcoming) Drop Director and telemetry see every spawn.
 */
export function spawnPowerUp(x, y, type, source = 'drop') {
    const powerUp = new PowerUp(x, y, type);
    powerUps.push(powerUp);
    emit('powerup:spawned', {
        type,
        source,
        x,
        y,
        playerHealth: player ? player.health : 0,
        playerMaxHealth,
    });
    return powerUp;
}

function spawnRandomShieldPowerUp() {
    const existingShieldPowerUp = powerUps.find(p => p.type === 'shield');
    if (player && !player.hasShield && !existingShieldPowerUp) {
        const x = Math.random() * (gameCanvasWidth - 20) + 10;
        const y = Math.random() * (gameCanvasHeight / 2) + 50;
        spawnPowerUp(x, y, 'shield', 'timer');
    }
}

function spawnStar() {
    const x = Math.random() * gameCanvasWidth;
    const y = -10;
    const size = Math.random() * 2 + 0.5;
    const speed = Math.random() * 1 + 0.5;
    const color = Math.random() < 0.7 ? 'white' : '#FFD700';
    stars.push(new Star(x, y, size, speed, color));
}

function spawnPlanet() {
    const radius = Math.random() * 40 + 20;
    const x = Math.random() * (gameCanvasWidth - radius * 2) + radius;
    const y = -radius * 2;
    const speed = Math.random() * 0.5 + 0.2;
    const color = FUN_PLANET_COLORS[Math.floor(Math.random() * FUN_PLANET_COLORS.length)];
    const hasRings = Math.random() < 0.4;
    const ringColor = FUN_PLANET_COLORS[Math.floor(Math.random() * FUN_PLANET_COLORS.length)];

    let finalRingColor = ringColor;
    while (finalRingColor === color && FUN_PLANET_COLORS.length > 1) {
        finalRingColor = FUN_PLANET_COLORS[Math.floor(Math.random() * FUN_PLANET_COLORS.length)];
    }

    planets.push(new Planet(x - radius, y, radius, speed, color, hasRings, finalRingColor));
}

function handleCollisions() {
    playerBullets.forEach(bullet => {
        enemies.forEach(enemy => {
            if (bullet.isCollidingWith(enemy)) {
                if (!bullet.hitEnemies) bullet.hitEnemies = new Set();
                if (!bullet.hitEnemies.has(enemy)) {
                    bullet.hitEnemies.add(enemy);
                    enemy.takeDamage(bullet.damage);
                    statsManager.track('damageDealt', bullet.damage);
                    if (bullet.pierceRemaining > 0) {
                        bullet.pierceRemaining--;
                    } else {
                        bullet.active = false;
                    }
                }
            }
        });
    });

    enemyBullets.forEach(bullet => {
        if (!bullet.active) return;

        if (player.active && !player.isExploding) {
            if (player.hasShield) {
                const dx = (player.x + player.width / 2) - (bullet.x + bullet.width / 2);
                const dy = (player.y + player.height / 2) - (bullet.y + bullet.height / 2);
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < player.shieldRadius + bullet.width / 2) {
                    bullet.active = false;
                    const pCount = Math.max(1, Math.round(3 * getQualityConfig().particleMultiplier));
                    for (let i = 0; i < pCount; i++) {
                        spawnPooledParticle(bullet.x, bullet.y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, PAN_COLORS[Math.floor(Math.random() * PAN_COLORS.length)], 2, 10);
                    }
                    return;
                }
            }
            if (bullet.isCollidingWith(player)) {
                bullet.active = false;
                player.takeDamage(bullet.damage);
            } else {
                const grazed = evaluateGraze(player, bullet, currentScoreMultiplier);
                if (grazed) {
                    const pts = (BALANCE.graze?.score ?? 50) * currentScoreMultiplier;
                    setScore(score + pts);
                    updateScoreDisplay();
                    updateHeckDisplay();
                    const bx = bullet.x + bullet.width / 2;
                    const by = bullet.y + bullet.height / 2;
                    spawnPooledParticle(bx, by, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, PALETTE.laserYellow, 2, 12);
                }
            }
        }
    });


    if (player.active && !player.isExploding) {
        powerUps.forEach(powerUp => {
            const collected = typeof powerUp.isCollectedBy === 'function'
                ? powerUp.isCollectedBy(player)
                : player.isCollidingWith(powerUp);
            if (collected) {
                powerUp.active = false;
                statsManager.track('powerUpsCollected', 1);

                // Particle Burst
                const burstCount = Math.max(4, Math.round(15 * getQualityConfig().particleMultiplier));
                for (let i = 0; i < burstCount; i++) {
                    spawnPooledParticle(
                        powerUp.x + powerUp.width / 2,
                        powerUp.y + powerUp.height / 2,
                        (Math.random() - 0.5) * 5,
                        (Math.random() - 0.5) * 5,
                        powerUp.color,
                        Math.random() * 3 + 2,
                        45
                    );
                }
                let overheal = false;
                let overhealScore = 0;
                if (powerUp.type === 'curtainShot') {
                    player.activateCurtainPowerUp();
                } else if (powerUp.type === 'healthBoost') {
                    const res = player.collectHealthPowerUp();
                    overheal = Boolean(res && res.overheal);
                    overhealScore = (res && res.overhealScore) || 0;
                } else if (powerUp.type === 'shield') {
                    player.activateShield();
                } else if (powerUp.type === 'beamWeapon') {
                    player.activateBeamPowerUp();
                }

                emit('powerup:collected', {
                    type: powerUp.type,
                    x: powerUp.x + powerUp.width / 2,
                    y: powerUp.y + powerUp.height / 2,
                    hasOmniFire: Boolean(player.hasOmniFire),
                    overheal,
                    overhealScore,
                });
            }
        });

        if (player.hasBeamPowerUp && player.beamActive) {
            const startX = player.x + player.width / 2;
            const startY = player.y + player.height / 2;
            const beamLength = 2000;
            const endX = startX + Math.cos(player.beamAngle) * beamLength;
            const endY = startY + Math.sin(player.beamAngle) * beamLength;
            const beamWidth = 20;

            enemies.forEach(enemy => {
                const ex = enemy.x + enemy.width / 2;
                const ey = enemy.y + enemy.height / 2;
                
                const dx = endX - startX;
                const dy = endY - startY;
                const lengthSquared = dx * dx + dy * dy;
                
                let t = ((ex - startX) * dx + (ey - startY) * dy) / lengthSquared;
                t = Math.max(0, Math.min(1, t)); 
                
                const closestX = startX + t * dx;
                const closestY = startY + t * dy;
                
                const dist = Math.hypot(ex - closestX, ey - closestY);
                
                if (dist < (enemy.width / 2) + (beamWidth / 2)) {
                    enemy.takeDamage(0.5); 
                    statsManager.track('damageDealt', 0.5);
                }
            });
        }
    }
}

function updateGameObjects() {
    background.update(1);
    if (player && (player.active || player.isExploding)) player.update();

    const entityLists = [stars, planets, playerBullets, enemyBullets, enemies, particles, powerUps];
    for (let l = 0; l < entityLists.length; l++) {
        const arr = entityLists[l];
        const isParticleList = arr === particles;
        for (let i = 0; i < arr.length; i++) {
            arr[i].update();
        }
        // Swap-remove inactive entities in O(1) without array shifting
        for (let i = arr.length - 1; i >= 0; i--) {
            if (!arr[i].active) {
                const removed = arr[i];
                const lastIdx = arr.length - 1;
                if (i !== lastIdx) {
                    arr[i] = arr[lastIdx];
                }
                arr.pop();
                if (isParticleList) {
                    releaseParticle(removed);
                }
            }
        }
    }

    updateFloatingTexts(1);
    updateBossBanner(1);
    updateBossHealthBar(enemies, 1);
    updateDamageVignette(1);

    if (screenFlashTimer > 0) {
        screenFlashTimer--;
    }
    processTouchInput();
}

function drawGameElements() {
    background.draw(ctxGame, gameCanvasWidth, gameCanvasHeight);

    if (!gameRunning && !gameOver && enemies.length === 0) {
        drawAttractDrifters(ctxGame, gameCanvasWidth, gameCanvasHeight);
    }

    stars.forEach(star => star.draw(ctxGame));
    planets.forEach(planet => planet.draw(ctxGame));

    powerUps.forEach(powerUp => powerUp.draw(ctxGame));
    enemies.forEach(enemy => enemy.draw(ctxGame));
    if (player && (player.active || player.isExploding)) player.draw(ctxGame);
    playerBullets.forEach(bullet => bullet.draw(ctxGame));
    enemyBullets.forEach(bullet => bullet.draw(ctxGame));
    particles.forEach(particle => particle.draw(ctxGame));

    drawFloatingTexts(ctxGame);
    drawBossHealthBar(ctxGame, gameCanvasWidth);
    drawBossBanner(ctxGame, gameCanvasWidth, gameCanvasHeight);
    drawDamageVignette(ctxGame, gameCanvasWidth, gameCanvasHeight, screenFlashTimer);

    drawFpsOverlay(ctxGame);
    if (debugFlags.director && gameRunning) {
        drawDirectorOverlay(ctxGame, getDirectorRows(), gameCanvasWidth);
    }
}

/** Live gameplay readout for ?debug=director (extended by later director steps). */
export function getDirectorRows() {
    const r = telemetry.run;
    const secs = Math.floor(r.frames / 60);
    const dropRate = r.kills > 0 ? `${Math.round((r.drops.total / r.kills) * 100)}%` : '-';
    const sectorFramesTotal = Math.round((BALANCE.pacing.sectorSeconds ?? 75) * 60);
    const bossCountdown = pacingState.phase === 'waves'
        ? `${Math.max(0, Math.ceil((sectorFramesTotal - pacingState.sectorFrame) / 60))}s`
        : pacingState.phase.toUpperCase();
    return [
        ['TIME', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
        ['SECTOR', `${pacingState.sector} (${pacingState.wavePhase.toUpperCase()})`],
        ['INTENSITY', `${pacingState.intensity.toFixed(2)} (${pacingState.adaptive >= 0 ? '+' : ''}${pacingState.adaptive.toFixed(2)})`],
        ['BUDGET', `${pacingState.budget.toFixed(1)}/${BALANCE.pacing.maxStoredBudget}`],
        ['ENEMIES', `${enemies.length} (pk ${r.peakEnemies})`],
        ['E-BULLETS', `${enemyBullets.length}/${pacingState.bulletCap} (pk ${r.peakEnemyBullets})`],
        ['HP', `${player ? player.health : 0}/${playerMaxHealth}`],
        ['HECK', `${Math.floor(heckState.meter)}% (${heckState.bombs} bomb${heckState.bombs === 1 ? '' : 's'}) (grz ${telemetry.run.grazes})`],
        ['KILLS', r.kills],
        ['DROPS', `${r.drops.total} (${dropRate})`],
        ['PITY', `${dropDirectorState.killsSinceLastDrop}/${BALANCE.drops.pityGuarantee}`],
        ['EMERG', dropDirectorState.emergencyActiveFrames > 0 ? 'ARMED' : (dropDirectorState.emergencyCooldownFrames > 0 ? `CD ${Math.ceil(dropDirectorState.emergencyCooldownFrames / 60)}s` : 'READY')],
        ['HP@FULL', r.dropsAtFullHp.healthBoost],
        ['HITS', r.hits],
        ['BOSS AT', bossActive ? 'ACTIVE' : bossCountdown],
    ];
}

function increaseDifficulty() {
    setDifficultyTimer(difficultyTimer + 1);
}

/**
 * Advance the simulation by exactly one frame (no rendering, no rAF).
 * Used by gameLoop() and by the headless balance simulations in tests.
 * Returns false once the run is no longer active.
 */
export function stepGame() {
    if (!gameRunning || gameOver) return false;

    stepDropDirector();

    const pacingActions = stepPacingDirector({
        playerHealth: player ? player.health : 3,
        playerMaxHealth,
        activeEnemies: enemies.length,
        bossActive,
        playfieldSpawnScale: playfieldScale ? playfieldScale.spawn : 1,
    });

    if (pacingActions.triggerWarning) {
        triggerBossWarningBanner(statsManager.currentStats.bossesKilled, null);
    }
    if (pacingActions.spawnBoss && !bossActive && canSpawnBoss) {
        spawnBoss();
    }
    for (let i = 0; i < pacingActions.spawns.length; i++) {
        spawnEnemyFromSpec(pacingActions.spawns[i]);
    }

    updateGameObjects();
    if (player && player.active) {
        if (keys && (keys[' '] || keys['Spacebar'] || keys['b'] || keys['B'])) {
            if (!keys._bombTriggered) {
                keys._bombTriggered = true;
                useHeckBomb();
            }
        } else if (keys) {
            keys._bombTriggered = false;
        }
        player.shoot();
    }
    handleCollisions();

    if (postBossDraftTimer > 0) {
        postBossDraftTimer--;
        if (postBossDraftTimer === 0) {
            resetTouchState();
            if (keys) keys._bombTriggered = false;
            openModDraftModal(player, () => {
                if (hasMod('shield_capacitor') && player && player.active) {
                    player.activateShield(240);
                }
            });
        }
    }

    increaseDifficulty();
    sampleTelemetry({ enemyBullets: enemyBullets.length, enemies: enemies.length });
    return true;
}

function gameLoop() {
    if (!gameRunning) {
        if (gameOver) { /* Handled by showGameOverScreen */ }
        return;
    }
    recordFrameTime();
    if (gameOver) {
        if (!messageOverlay.style.display || messageOverlay.style.display === 'none') {
            showGameOverScreen();
        }
        setGameRunning(false);
        return;
    }

    if (modsState && modsState.draftActive) {
        drawGameElements();
        requestAnimationFrame(gameLoop);
        return;
    }

    stepGame();
    drawGameElements();
    if (showTouchControls) {
        drawTouchControlsOnTheirCanvas();
    }

    requestAnimationFrame(gameLoop);
}

let lastAppliedDpr = 1;

export function computePlayfieldDimensions(viewportWidth, viewportHeight, hudHeight = 48, touchActive = false) {
    const horizontalMargin = viewportWidth < 640 ? 12 : 32;
    const verticalMargin = viewportWidth < 640 ? 12 : 24;

    let availW = Math.max(240, Math.min(MAX_PLAYFIELD_WIDTH, viewportWidth - horizontalMargin));
    let availH = viewportHeight - hudHeight - verticalMargin;
    if (touchActive) {
        availH -= touchControlsHeight;
    }
    availH = Math.max(260, Math.min(MAX_PLAYFIELD_HEIGHT, availH));

    let width = availW;
    let height = availH;
    const ratio = width / height;

    if (ratio > MAX_ASPECT_RATIO) {
        width = Math.round(height * MAX_ASPECT_RATIO);
    } else if (ratio < MIN_ASPECT_RATIO) {
        height = Math.round(width / MIN_ASPECT_RATIO);
    }

    return {
        width: Math.round(width),
        height: Math.round(height),
    };
}

export function resizeCanvas() {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const viewportWidth = vv ? vv.width : window.innerWidth;
    const viewportHeight = vv ? vv.height : window.innerHeight;

    const hudEl = typeof document !== 'undefined' ? document.querySelector('.game-ui') : null;
    const measuredHud = hudEl && hudEl.offsetHeight > 0 ? hudEl.offsetHeight : (viewportWidth < 640 ? 44 : 52);

    const { width: newGameCanvasWidth, height: newGameCanvasHeight } = computePlayfieldDimensions(
        viewportWidth,
        viewportHeight,
        measuredHud,
        showTouchControls
    );

    const dpr = renderScale();
    if (dpr !== lastAppliedDpr) {
        clearSpriteCache();
        lastAppliedDpr = dpr;
    }

    setGameCanvasDimensions(newGameCanvasWidth, newGameCanvasHeight);
    background.resize(newGameCanvasWidth, newGameCanvasHeight);

    gameCanvas.width = Math.round(newGameCanvasWidth * dpr);
    gameCanvas.height = Math.round(newGameCanvasHeight * dpr);
    gameCanvas.style.width = `${newGameCanvasWidth}px`;
    gameCanvas.style.height = `${newGameCanvasHeight}px`;
    if (typeof ctxGame.setTransform === 'function') {
        ctxGame.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    touchControlsCanvas.width = Math.round(newGameCanvasWidth * dpr);
    touchControlsCanvas.height = Math.round(touchControlsHeight * dpr);
    touchControlsCanvas.style.width = `${newGameCanvasWidth}px`;
    touchControlsCanvas.style.height = `${touchControlsHeight}px`;
    if (typeof ctxTouch.setTransform === 'function') {
        ctxTouch.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (player) {
        player.x = Math.max(0, Math.min(player.x, gameCanvasWidth - player.width));
        player.y = Math.max(0, Math.min(player.y, gameCanvasHeight - player.height));
    }

    if (showTouchControls && !gameRunning) {
        drawTouchControlsOnTheirCanvas();
    }
    if (!gameRunning) {
        drawGameElements();
    }
}

export function calculateScoreMultiplier() {
    const bountyCapBonus = getActiveModCount('bounty_hunter');
    const effectiveCap = MAX_MULTIPLIER + bountyCapBonus;
    for (const threshold of MULTIPLIER_THRESHOLDS) {
        if (consecutiveKills >= threshold.kills) {
            return Math.min(threshold.multiplier + bountyCapBonus, effectiveCap);
        }
    }
    return 1;
}

export function createHitParticles(x, y, color, count = 5) {
    const scaledCount = Math.max(1, Math.round(count * getQualityConfig().particleMultiplier));
    for (let i = 0; i < scaledCount; i++) {
        spawnPooledParticle(
            x,
            y,
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
            color,
            Math.random() * 2 + 1,
            15 + Math.random() * 15
        );
    }
}

initQualityManager(undefined, () => {
    resizeCanvas();
});

// UI Event Listeners
restartButton.addEventListener('click', () => {
    if (!gameRunning || gameOver) {
        initGame();
    }
});

titleScreenButton.addEventListener('click', () => {
    showStartScreen();
});

toggleTouchButton.addEventListener('click', () => {
    toggleShowTouchControls();
    updateToggleTouchButtonText();
});

if (crtToggleButton) {
    syncCrtDom(crtToggleButton);
    crtToggleButton.addEventListener('click', () => {
        toggleCrt(crtToggleButton);
    });
}

if (settingsButton && settingsOverlay) {
    settingsButton.addEventListener('click', () => {
        openSettingsMenu(settingsOverlay, messageOverlay);
    });
}

if (closeSettingsButton && settingsOverlay) {
    closeSettingsButton.addEventListener('click', () => {
        closeSettingsMenu(settingsOverlay, messageOverlay, gameRunning);
    });
}

infoButton.addEventListener('click', () => {
    instructionsOverlay.style.display = 'flex';
    messageOverlay.style.display = 'none';
});

closeInstructionsButton.addEventListener('click', () => {
    instructionsOverlay.style.display = 'none';
    if (!gameRunning) {
        messageOverlay.style.display = 'flex';
    }
});

loreButton.addEventListener('click', () => {
    const prompt = "Generate a short, mysterious piece of lore (2-3 sentences) for a bullet hell space game called 'Voidfall'. The lore should be about the relentless 'bullet curtains', the strange alien enemies, or the nature of the 'Void'. Style: cryptic, ancient text fragment or a log entry from a lost pilot.";
    callGeminiAPI(prompt, geminiAdviceOutput);
});

// Stats UI Functions
function updateStatsUI() {
    const stats = statsManager.getStats();

    // Last Game
    statLastScore.textContent = stats.current.score;
    statLastKills.textContent = stats.current.enemiesKilled;
    statLastBossesKilled.textContent = stats.current.bossesKilled;
    statLastDifficulty.textContent = stats.current.difficultyReached;
    statLastDamageDealt.textContent = stats.current.damageDealt;
    statLastDamageTaken.textContent = stats.current.damageTaken;
    statLastPowerUps.textContent = stats.current.powerUpsCollected;

    // All Time
    statAllTimeHighScore.textContent = stats.allTime.highestScore;
    statAllTimeGamesPlayed.textContent = stats.allTime.gamesPlayed;
    statAllTimeKills.textContent = stats.allTime.enemiesKilled;
    statAllTimeBossesKilled.textContent = stats.allTime.bossesKilled;
    statAllTimeMaxDifficulty.textContent = stats.allTime.maxDifficultyReached;
    statAllTimeDamageDealt.textContent = stats.allTime.damageDealt;
    statAllTimeDamageTaken.textContent = stats.allTime.damageTaken;
    statAllTimePowerUps.textContent = stats.allTime.powerUpsCollected;
}

statsButton.addEventListener('click', () => {
    updateStatsUI();
    statsOverlay.style.display = 'flex';
    messageOverlay.style.display = 'none';
});

resetStatsButton.addEventListener('click', () => {
    resetConfirmationOverlay.style.display = 'flex';
    statsOverlay.style.display = 'none'; // Hide stats overlay temporarily
});

confirmResetButton.addEventListener('click', () => {
    statsManager.resetAllTimeStats();
    updateStatsUI();
    resetConfirmationOverlay.style.display = 'none';
    statsOverlay.style.display = 'flex'; // Show stats overlay again
});

cancelResetButton.addEventListener('click', () => {
    resetConfirmationOverlay.style.display = 'none';
    statsOverlay.style.display = 'flex'; // Show stats overlay again
});

closeStatsButton.addEventListener('click', () => {
    statsOverlay.style.display = 'none';
    if (!gameRunning) {
        messageOverlay.style.display = 'flex';
    }
});

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', resizeCanvas);
if (typeof window !== 'undefined' && window.visualViewport) {
    window.visualViewport.addEventListener('resize', resizeCanvas);
}

/* 
// Start Game
window.addEventListener('load', () => {
    showStartScreen();
    resizeCanvas();
    drawInstructionIcons();
});
*/

export function drawInstructionIcons() {
    const icons = [
        { id: 'iconCurtain', type: 'curtainShot' },
        { id: 'iconBeam', type: 'beamWeapon' },
        { id: 'iconHealth', type: 'healthBoost' },
        { id: 'iconShield', type: 'shield' }
    ];

    icons.forEach(iconData => {
        const canvas = document.getElementById(iconData.id);
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // Create a dummy powerup centered in the canvas
            // Canvas is 40x40, PowerUp size is 20x20
            const p = new PowerUp(canvas.width / 2, canvas.height / 2, iconData.type);
            // Override x/y to be centered properly because constructor takes top-left
            p.x = canvas.width / 2 - p.width / 2;
            p.y = canvas.height / 2 - p.height / 2;
            p.active = true;

            if (p.type === 'curtainShot') {
                p.animationTimer = 20;
                p.update();
            }

            p.draw(ctx);
        }
    });
}

export function registerDefaultGalleryItems() {
    registerGalleryItem('Player: Idle', (ctx, cx, cy, t) => {
        const p = new Player(cx - 15, cy - 15);
        p.renderTick = t;
        p.muzzleFlashTimer = (t % 20 < 4) ? 2 : 0;
        p.draw(ctx);
    });
    registerGalleryItem('Player: Bank L/R', (ctx, cx, cy, t) => {
        const p = new Player(cx - 15, cy - 15);
        p.renderTick = t;
        p.vx = Math.sin(t * 0.06) * 5.5;
        p.aimAngle = -Math.PI / 2 + Math.sin(t * 0.06) * 0.5;
        p.draw(ctx);
    });
    registerGalleryItem('Player: Pride+Omni', (ctx, cx, cy, t) => {
        const p = new Player(cx - 15, cy - 15);
        p.renderTick = t;
        p.hasCurtainPowerUp = true;
        p.hasOmniFire = true;
        p.draw(ctx);
    });
    registerGalleryItem('Player: Shield+LowHP', (ctx, cx, cy, t) => {
        const p = new Player(cx - 15, cy - 15);
        p.renderTick = t;
        p.health = 1;
        p.hasShield = true;
        p.shieldRadius = 28;
        p.draw(ctx);
    });
    registerGalleryItem('Player: I-Frame Flash', (ctx, cx, cy, t) => {
        const p = new Player(cx - 15, cy - 15);
        p.renderTick = t;
        p.invincibilityTimer = 8; // triggers white silhouette flash
        p.draw(ctx);
    });
    registerGalleryItem('Enemy: Cubert', (ctx, cx, cy, t) => {
        const e = new Enemy(cx - 20, cy - 20, 'default', 'square');
        e.width = 42;
        e.height = 42;
        e.pulseTimer = t;
        e.shootTimer = (t % 90 < 18) ? 10 : 50; // periodic telegraph preview
        e.draw(ctx);
    });
    registerGalleryItem('Enemy: Squiddo', (ctx, cx, cy, t) => {
        const e = new Enemy(cx - 20, cy - 20, 'default', 'triangle');
        e.width = 42;
        e.height = 42;
        e.pulseTimer = t;
        e.draw(ctx);
    });
    registerGalleryItem('Enemy: Saucy', (ctx, cx, cy, t) => {
        const e = new Enemy(cx - 28, cy - 16, 'default', 'oblongRectangle');
        e.width = 56;
        e.height = 32;
        e.pulseTimer = t;
        e.draw(ctx);
    });
    registerGalleryItem('Enemy: Wormo', (ctx, cx, cy, t) => {
        const e = new Enemy(cx - 16, cy - 28, 'default', 'oblongRectangle');
        e.width = 32;
        e.height = 56;
        e.pulseTimer = t;
        e.draw(ctx);
    });
    registerGalleryItem('Heavy: Bruiser', (ctx, cx, cy, t) => {
        const e = new Enemy(cx - 24, cy - 24, 'heavy', 'square');
        e.width = 48;
        e.height = 48;
        e.maxHealth = 9;
        e.health = (t % 120 < 40) ? 9 : ((t % 120 < 80) ? 5 : 2); // cycles 3 damage states
        e.pulseTimer = t;
        e.draw(ctx);
    });
    ['RIDLEE', 'WAYLAND-UTANI', 'HYDROGEN SONATA'].forEach((bName, vIdx) => {
        registerGalleryItem(`Boss: ${bName}`, (ctx, cx, cy, t) => {
            const b = new Enemy(cx - 32, cy - 32, 'boss');
            b.width = 64;
            b.height = 64;
            b.bossVariant = vIdx;
            b.rotationAngle = t * 0.02;
            b.shootTimer = (t % 100 < 20) ? 12 : 60;
            b.draw(ctx);
        });
    });
    registerGalleryItem('Bullet: Player', (ctx, cx, cy) => {
        const b = new Bullet(cx - 4, cy - 4, 0, -1, true, '#22D3EE', 8, 7, 'rect');
        b.draw(ctx);
    });
    registerGalleryItem('Bullet: Shard/Saw/Star', (ctx, cx, cy, t) => {
        const shard = new Bullet(cx - 26, cy - 5, 0, 1, false, '#FCA5A5', 10, 3, 'rect');
        shard.angle = t * 0.1;
        shard.draw(ctx);

        const heavySaw = new Bullet(cx - 8, cy - 8, 0, 1, false, '#F87171', 16, 3, 'circle');
        heavySaw.angle = t * 0.08;
        heavySaw.draw(ctx);

        const bossStar = new Bullet(cx + 14, cy - 10, 0, 1, false, '#FACC15', 20, 3, 'circle');
        bossStar.angle = -t * 0.06;
        bossStar.draw(ctx);
    });
    ['curtainShot', 'healthBoost', 'shield', 'beamWeapon'].forEach(type => {
        registerGalleryItem(`PowerUp: ${type}`, (ctx, cx, cy, t) => {
            const p = new PowerUp(cx, cy, type);
            p.animationTimer = t;
            p.update();
            p.x = cx - p.width / 2;
            p.y = cy - p.height / 2;
            p.draw(ctx);
        });
    });
    const previewManagers = SECTOR_NAMES.map((_, idx) => {
        const bm = new BackgroundManager(1337);
        bm.setSector(idx, false);
        return bm;
    });
    SECTOR_NAMES.forEach((name, idx) => {
        registerGalleryItem(`BG ${idx}: ${name}`, (ctx, cx, cy) => {
            const bm = previewManagers[idx];
            bm.update(1);
            const pw = 96;
            const ph = 64;
            ctx.save();
            ctx.translate(cx - pw / 2, cy - ph / 2);
            ctx.beginPath();
            ctx.rect(0, 0, pw, ph);
            ctx.clip();
            bm.draw(ctx, pw, ph);
            ctx.strokeStyle = '#22F0FF';
            ctx.lineWidth = 1;
            ctx.strokeRect(0, 0, pw, ph);
            ctx.restore();
        });
    });
}
