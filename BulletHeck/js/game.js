// --- Game Setup ---
const gameCanvas = document.getElementById('gameCanvas');
const ctxGame = gameCanvas.getContext('2d');
const touchControlsCanvas = document.getElementById('touchControlsCanvas');
const ctxTouch = touchControlsCanvas.getContext('2d');

const scoreDisplay = document.getElementById('score');
const multiplierDisplay = document.getElementById('multiplier');
const healthDisplay = document.getElementById('health');
const powerUpStatusDisplay = document.getElementById('powerUpStatus');

const messageOverlay = document.getElementById('messageOverlay');
const messageTitle = document.getElementById('messageTitle');
const messageText = document.getElementById('messageText');
const restartButton = document.getElementById('restartButton');
const geminiAdviceOutput = document.getElementById('geminiAdviceOutput');
const loreButton = document.getElementById('loreButton');
const titleScreenButton = document.getElementById('titleScreenButton');
const toggleTouchButton = document.getElementById('toggleTouchButton');
const infoButton = document.getElementById('infoButton');
const instructionsOverlay = document.getElementById('instructionsOverlay');
const instructionsText = document.getElementById('instructionsText');
const closeInstructionsButton = document.getElementById('closeInstructionsButton');

const statsOverlay = document.getElementById('statsOverlay');
const statsButton = document.getElementById('statsButton');
const resetStatsButton = document.getElementById('resetStatsButton');
const closeStatsButton = document.getElementById('closeStatsButton');

const resetConfirmationOverlay = document.getElementById('resetConfirmationOverlay');
const confirmResetButton = document.getElementById('confirmResetButton');
const cancelResetButton = document.getElementById('cancelResetButton');

// Stats Elements
const statLastScore = document.getElementById('statLastScore');
const statLastKills = document.getElementById('statLastKills');
const statLastBossesKilled = document.getElementById('statLastBossesKilled');
const statLastDifficulty = document.getElementById('statLastDifficulty');
const statLastDamageDealt = document.getElementById('statLastDamageDealt');
const statLastDamageTaken = document.getElementById('statLastDamageTaken');
const statLastPowerUps = document.getElementById('statLastPowerUps');

const statAllTimeHighScore = document.getElementById('statAllTimeHighScore');
const statAllTimeGamesPlayed = document.getElementById('statAllTimeGamesPlayed');
const statAllTimeKills = document.getElementById('statAllTimeKills');
const statAllTimeBossesKilled = document.getElementById('statAllTimeBossesKilled');
const statAllTimeMaxDifficulty = document.getElementById('statAllTimeMaxDifficulty');
const statAllTimeDamageDealt = document.getElementById('statAllTimeDamageDealt');
const statAllTimeDamageTaken = document.getElementById('statAllTimeDamageTaken');
const statAllTimePowerUps = document.getElementById('statAllTimePowerUps');

gameCanvas.width = gameCanvasWidth;
gameCanvas.height = gameCanvasHeight;
touchControlsCanvas.height = touchControlsHeight;

// --- Game State ---
let player;
let enemies = [];
let playerBullets = [];
let enemyBullets = [];
let powerUps = [];
let particles = [];
let stars = [];
let planets = [];
let score = 0;
let consecutiveKills = 0;
let currentScoreMultiplier = 1;
let gameOver = false;
let gameRunning = false;
let enemySpawnTimer = 0;
let enemySpawnInterval = 180;
let originalEnemySpawnInterval = 180;
let difficultyTimer = 0;
let playerShotTimer = 0;
let isFetchingGemini = false;

let currentPrideFlagColors = [];
let nextPrideBulletColorIndex = 0;

let nextThrusterColorIndex = 0;
let starSpawnTimer = 0;
let planetSpawnTimer = 0;
let screenFlashTimer = 0;
let shieldPulseAngle = 0;
let randomShieldSpawnTimer = 0;

let bossActive = false;
let canSpawnBoss = true;
let bossSpawnDifficultyThreshold = 3600;

// --- Game Logic ---

function initGame() {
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
    // Reset health to base?
    player.health = 3; // Hardcoded base health since playerMaxHealth might be modified

    enemies = [];
    playerBullets = [];
    enemyBullets = [];
    powerUps = [];
    particles = [];
    stars = [];
    planets = [];
    // keys is in input.js
    enemySpawnTimer = 0;
    difficultyTimer = 0;
    enemySpawnInterval = baseEnemySpawnInterval;
    originalEnemySpawnInterval = baseEnemySpawnInterval;
    nextPrideBulletColorIndex = 0;
    nextThrusterColorIndex = 0;
    starSpawnTimer = 0;
    planetSpawnTimer = 0;
    screenFlashTimer = 0;
    randomShieldSpawnTimer = 0;
    bossActive = false;
    canSpawnBoss = true;
    bossSpawnDifficultyThreshold = 3600;

    statsManager.resetCurrentStats(); // Reset stats for new game

    gameCanvas.classList.remove('rainbow-border-active');
    gameCanvas.classList.remove('pan-shield-border-active');

    updateScoreDisplay();
    updateHealthDisplay();
    updatePowerUpStatusDisplay();
    messageOverlay.style.display = 'none';
    titleScreenButton.style.display = 'none';
    toggleTouchButton.style.display = 'none';
    infoButton.style.display = 'none';
    loreButton.style.display = 'none';
    instructionsOverlay.style.display = 'none';
    // geminiAdviceOutput.innerHTML = '';
    gameLoop();
}

function updateScoreDisplay() {
    scoreDisplay.textContent = `Score: ${score}`;
    if (currentScoreMultiplier > 1) {
        multiplierDisplay.textContent = `x${currentScoreMultiplier}`;
    } else {
        multiplierDisplay.textContent = '';
    }
}

function updateHealthDisplay() {
    let hearts = '';
    // Using player.health directly
    const maxH = player ? player.health : 3; // Display current health
    // Original code: for (let i = 0; i < playerMaxHealth; i++)
    // If playerMaxHealth increases, we show more hearts.
    // I need playerMaxHealth to be mutable.
    // I'll use a local variable or fix constants.js.
    // I'll assume I fix constants.js to `let playerMaxHealth = 3;`

    for (let i = 0; i < playerMaxHealth; i++) {
        hearts += (player && i < player.health) ? '❤️' : '🖤';
    }
    healthDisplay.textContent = `Health: ${hearts}`;
}

function updatePowerUpStatusDisplay() {
    let statusText = "No Power-Up";
    let statusColor = "#F472B6"; // Default pink for curtain

    if (player && player.hasShield) {
        const timeLeft = Math.ceil(player.shieldTimer / 60);
        statusText = `SHIELD: ${timeLeft}s`;
        statusColor = "#60A5FA"; // Blue for shield status text
    } else if (player && player.hasCurtainPowerUp) {
        const timeLeft = Math.ceil(player.powerUpTimer / 60);
        statusText = `PRIDE POWER${player.hasOmniFire ? ' + OMNI' : ''}: ${timeLeft}s`; // Generic name
        statusColor = currentPrideFlagColors.length > 0 ? currentPrideFlagColors[0] : "#F472B6";
    }
    powerUpStatusDisplay.textContent = statusText;
    powerUpStatusDisplay.style.color = statusColor;
}

function showGameOverScreen() {
    messageTitle.textContent = 'Game Over!';
    updateToggleTouchButtonText();
    messageText.innerHTML = `Your final score: <strong>${score}</strong>. A difficulty of <strong>${difficultyTimer}</strong> reached. The void claims another...`;
    restartButton.textContent = 'Restart Game';
    restartButton.style.display = 'inline-block';
    titleScreenButton.style.display = 'inline-block';
    toggleTouchButton.style.display = 'inline-block';
    infoButton.style.display = 'inline-block';
    geminiAdviceOutput.style.display = 'none';
    // loreButton.style.display = 'inline-block'; 
    messageOverlay.style.display = 'flex';
    gameCanvas.classList.remove('rainbow-border-active');
    gameCanvas.classList.remove('pan-shield-border-active');

    // geminiAdviceOutput.textContent = "Pithy 'Game Over' text here...";

    const saveResult = statsManager.saveGame(score, difficultyTimer); // Save stats
    if (saveResult.newHighScore && saveResult.gamesPlayed > 1) {
        document.getElementById('newHighScoreMessage').style.display = 'block';
    } else {
        document.getElementById('newHighScoreMessage').style.display = 'none';
    }

    statsButton.style.display = 'inline-block'; // Show stats button
    // const prompt = `I just played a bullet hell game and scored ${score} points. The difficulty timer reached ${difficultyTimer}. Give me a short, quirky, encouraging, or philosophical game over message or a playful tip. Keep it under 30 words. Style: like a wise, slightly eccentric space sage.`;
    // callGeminiAPI(prompt, geminiAdviceOutput);
}

function showStartScreen() {
    gameRunning = false;
    gameOver = false;
    messageTitle.textContent = 'Bullet Heck';
    restartButton.textContent = 'Start Game';
    restartButton.style.display = 'inline-block';
    titleScreenButton.style.display = 'none';
    toggleTouchButton.style.display = 'inline-block';
    infoButton.style.display = 'inline-block';
    statsButton.style.display = 'inline-block'; // Show stats button
    // loreButton.style.display = 'inline-block'; 
    geminiAdviceOutput.style.display = 'none';
    messageOverlay.style.display = 'flex';
    document.getElementById('newHighScoreMessage').style.display = 'none';
    instructionsOverlay.style.display = 'none';
    statsOverlay.style.display = 'none';

    consecutiveKills = 0;
    currentScoreMultiplier = 1;
    playerMaxHealth = 3; // Resetting mutable global
    if (player) player.health = playerMaxHealth;
    updateScoreDisplay();
    updateHealthDisplay();
    updatePowerUpStatusDisplay();
    gameCanvas.classList.remove('rainbow-border-active');
    gameCanvas.classList.remove('pan-shield-border-active');
    updateToggleTouchButtonText();

    enemies = [];
    playerBullets = [];
    enemyBullets = [];
    powerUps = [];
    particles = [];
    stars = [];
    planets = [];
    if (player) player.active = false;
    drawGameElements();
    if (showTouchControls) drawTouchControlsOnTheirCanvas();
}

function spawnBoss() {
    const x = gameCanvasWidth / 2 - 40;
    const y = -80;
    enemies.push(new Enemy(x, y, 'boss'));
    bossActive = true;
    canSpawnBoss = false;
    originalEnemySpawnInterval = enemySpawnInterval;
    enemySpawnInterval = 999999;
}

function spawnEnemy() {
    if (bossActive) return;

    const x = Math.random() * (gameCanvasWidth - 40);
    const y = -40;
    const enemyType = Math.random() < heavyEnemySpawnChance ? 'heavy' : 'default';
    enemies.push(new Enemy(x, y, enemyType));
}

function spawnRandomShieldPowerUp() {
    const existingShieldPowerUp = powerUps.find(p => p.type === 'shield');
    if (player && !player.hasShield && !existingShieldPowerUp) {
        const x = Math.random() * (gameCanvasWidth - 20) + 10;
        const y = Math.random() * (gameCanvasHeight / 2) + 50;
        powerUps.push(new PowerUp(x, y, 'shield'));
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
                bullet.active = false;
                enemy.takeDamage(bullet.damage);
                statsManager.track('damageDealt', bullet.damage);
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
                    for (let i = 0; i < 3; i++) {
                        particles.push(new Particle(bullet.x, bullet.y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, PAN_COLORS[Math.floor(Math.random() * PAN_COLORS.length)], 2, 10));
                    }
                    return;
                }
            }
            if (bullet.isCollidingWith(player)) {
                bullet.active = false;
                player.takeDamage(bullet.damage);
            }
        }
    });


    if (player.active && !player.isExploding) {
        powerUps.forEach(powerUp => {
            if (player.isCollidingWith(powerUp)) {
                powerUp.active = false;
                statsManager.track('powerUpsCollected', 1);

                // Particle Burst
                for (let i = 0; i < 15; i++) {
                    particles.push(new Particle(
                        powerUp.x + powerUp.width / 2,
                        powerUp.y + powerUp.height / 2,
                        (Math.random() - 0.5) * 5,
                        (Math.random() - 0.5) * 5,
                        powerUp.color,
                        Math.random() * 3 + 2,
                        45
                    ));
                }
                if (powerUp.type === 'curtainShot') {
                    player.activateCurtainPowerUp();
                } else if (powerUp.type === 'healthBoost') {
                    player.collectHealthPowerUp();
                } else if (powerUp.type === 'shield') {
                    player.activateShield();
                }
            }
        });
    }
}

function updateGameObjects() {
    if (player && (player.active || player.isExploding)) player.update();

    [stars, planets, playerBullets, enemyBullets, enemies, particles, powerUps].forEach(arr => {
        arr.forEach(obj => obj.update());
        for (let i = arr.length - 1; i >= 0; i--) {
            if (!arr[i].active) {
                arr.splice(i, 1);
            }
        }
    });

    if (screenFlashTimer > 0) {
        screenFlashTimer--;
    }
    processTouchInput();
}

function drawGameElements() {
    ctxGame.fillStyle = '#080E1B';
    ctxGame.fillRect(0, 0, gameCanvasWidth, gameCanvasHeight);

    stars.forEach(star => star.draw(ctxGame));
    planets.forEach(planet => planet.draw(ctxGame));

    if (player && (player.active || player.isExploding)) player.draw(ctxGame);
    enemies.forEach(enemy => enemy.draw(ctxGame));
    playerBullets.forEach(bullet => bullet.draw(ctxGame));
    enemyBullets.forEach(bullet => bullet.draw(ctxGame));
    particles.forEach(particle => particle.draw(ctxGame));
    powerUps.forEach(powerUp => powerUp.draw(ctxGame));

    if (screenFlashTimer > 0) {
        const alpha = (screenFlashTimer / screenFlashDuration) * 0.5;
        ctxGame.fillStyle = `rgba(255, 0, 0, ${alpha})`;
        ctxGame.fillRect(0, 0, gameCanvasWidth, gameCanvasHeight);
    }
}

function increaseDifficulty() {
    difficultyTimer++;
    if (!bossActive) {
        enemySpawnInterval = Math.max(minEnemySpawnInterval, baseEnemySpawnInterval - (difficultyTimer / 300));
    }
}

function gameLoop() {
    if (!gameRunning) {
        if (gameOver) { /* Handled by showGameOverScreen */ }
        return;
    }
    if (gameOver) {
        if (!messageOverlay.style.display || messageOverlay.style.display === 'none') {
            showGameOverScreen();
        }
        gameRunning = false;
        return;
    }

    starSpawnTimer++;
    if (starSpawnTimer >= starSpawnInterval) {
        spawnStar();
        starSpawnTimer = 0;
    }
    planetSpawnTimer++;
    if (planetSpawnTimer >= planetSpawnInterval) {
        spawnPlanet();
        planetSpawnTimer = 0;
    }

    randomShieldSpawnTimer++;
    if (randomShieldSpawnTimer >= randomShieldSpawnInterval) {
        spawnRandomShieldPowerUp();
        randomShieldSpawnTimer = 0;
    }

    if (!bossActive && canSpawnBoss && difficultyTimer >= bossSpawnDifficultyThreshold) {
        spawnBoss();
    }


    updateGameObjects();
    handleCollisions();

    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnInterval && !bossActive) {
        spawnEnemy();
        enemySpawnTimer = 0;
    }

    increaseDifficulty();
    drawGameElements();
    if (showTouchControls) {
        drawTouchControlsOnTheirCanvas();
    }

    requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let availableHeight = viewportHeight - 100;
    if (showTouchControls) {
        availableHeight -= touchControlsHeight;
    }

    const aspectRatio = 4 / 3;
    let newGameCanvasWidth = Math.min(800, viewportWidth - 40);
    let newGameCanvasHeight = newGameCanvasWidth / aspectRatio;

    if (newGameCanvasHeight > availableHeight) {
        newGameCanvasHeight = availableHeight;
        newGameCanvasWidth = newGameCanvasHeight * aspectRatio;
    }

    gameCanvas.width = newGameCanvasWidth;
    gameCanvas.height = newGameCanvasHeight;
    gameCanvasWidth = newGameCanvasWidth;
    gameCanvasHeight = newGameCanvasHeight;

    touchControlsCanvas.width = newGameCanvasWidth;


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
    showTouchControls = !showTouchControls;
    updateToggleTouchButtonText();
});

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

// Start Game
window.addEventListener('load', () => {
    showStartScreen();
    resizeCanvas();
    drawInstructionIcons();
});

function drawInstructionIcons() {
    const icons = [
        { id: 'iconCurtain', type: 'curtainShot' },
        { id: 'iconHealth', type: 'healthBoost' },
        { id: 'iconShield', type: 'shield' }
    ];

    icons.forEach(iconData => {
        const canvas = document.getElementById(iconData.id);
        if (canvas) {
            const ctx = canvas.getContext('2d');
            // Create a dummy powerup centered in the canvas
            // Canvas is 40x40, PowerUp size is 20x20
            const p = new PowerUp(canvas.width / 2, canvas.height / 2, iconData.type);
            // Override x/y to be centered properly because constructor takes top-left
            p.x = canvas.width / 2 - p.width / 2;
            p.y = canvas.height / 2 - p.height / 2;
            p.active = true;

            // Manually trigger a few updates to get some color/animation state if needed
            // For curtainShot, we want a nice color, not just the first one
            if (p.type === 'curtainShot') {
                p.animationTimer = 20; // Skip a bit
                p.update();
            }

            p.draw(ctx);
        }
    });
}
