import { GameObject } from './GameObject.js';
import { Bullet } from './Bullet.js';
import {
    gameCanvasWidth, gameCanvasHeight, playerMaxHealth, setPlayerMaxHealth, shieldDuration, beamDuration,
    ALL_PRIDE_FLAGS, PAN_COLORS, playerBulletCooldown, screenFlashDuration
} from '../constants.js';
import { statsManager } from '../stats.js';
import { keys, analogMove, analogAim } from '../input.js';
import { emit } from '../events.js';
import { debugFlags } from '../debug.js';
import { drawPlayerShip } from '../render/playerArt.js';
import { getQualityConfig } from '../render/quality.js';
import { BALANCE } from '../balance.js';
import { heckState } from '../systems/grazeBomb.js';
import { getActiveModCount, hasMod, modsState } from '../systems/mods.js';
import {
    playerShotTimer, setPlayerShotTimer, playerBullets, 
    currentPrideFlagColors, setCurrentPrideFlagColors,
    nextPrideBulletColorIndex, setNextPrideBulletColorIndex,
    updatePowerUpStatusDisplay, updateHealthDisplay,
    spawnPooledParticle, createHitParticles, screenFlashTimer, setScreenFlashTimer,
    consecutiveKills, setConsecutiveKills,
    currentScoreMultiplier, setCurrentScoreMultiplier, calculateScoreMultiplier,
    score, setScore,
    updateScoreDisplay, gameOver, setGameOver, gameRunning, setGameRunning, 
    showGameOverScreen, shieldPulseAngle, setShieldPulseAngle, nextThrusterColorIndex, setNextThrusterColorIndex
} from '../game.js';


export class Player extends GameObject {
    constructor(x, y) {
        const baseSize = 30;
        super(x, y, baseSize, baseSize, '#34D399');
        this.speed = BALANCE.player.accel; // Acceleration
        this.vx = 0;
        this.vy = 0;
        this.maxSpeed = BALANCE.player.maxSpeed;
        this.friction = BALANCE.player.friction;
        this.health = playerMaxHealth;
        this.isExploding = false;
        this.explosionTimer = 0;
        this.explosionDuration = 60;
        this.initialX = x;
        this.initialY = y;
        this.hasCurtainPowerUp = false;
        this.powerUpTimer = 0;
        this.powerUpDuration = 600;
        this.hasOmniFire = false;
        this.omniFireTimer = 0;
        this.omniFireInterval = 30;
        this.hasShield = false;
        this.shieldTimer = 0;
        this.shieldRadius = 40;
        this.hasBeamPowerUp = false;
        this.beamTimer = 0;
        this.beamActive = false;
        this.beamAngle = 0;

        this.thrusterParticleTimer = 0;
        this.thrusterParticleInterval = 3;
        this.isMoving = false;
        this.invincibilityTimer = 0;
        this.invincibilityDuration = BALANCE.player.iframes; // 60 frames = 1 second at 60fps
        this.aimAngle = -Math.PI / 2;
        this.muzzleFlashTimer = 0;
        this.renderTick = 0;
    }

    move() {
        if (this.isExploding) return;
        let movedX = false;
        let movedY = false;

        if (analogMove.active) {
            const steer = BALANCE.player.analogSteer ?? 0.25;
            const targetVx = analogMove.x * this.maxSpeed;
            const targetVy = analogMove.y * this.maxSpeed;
            this.vx += (targetVx - this.vx) * steer;
            this.vy += (targetVy - this.vy) * steer;
            movedX = Math.abs(analogMove.x) > 0.01;
            movedY = Math.abs(analogMove.y) > 0.01;
        } else {
            if (keys['w'] || keys['W']) { this.vy -= this.speed; movedY = true; }
            if (keys['s'] || keys['S']) { this.vy += this.speed; movedY = true; }
            if (keys['a'] || keys['A']) { this.vx -= this.speed; movedX = true; }
            if (keys['d'] || keys['D']) { this.vx += this.speed; movedX = true; }

            // Apply friction
            this.vx *= this.friction;
            this.vy *= this.friction;
        }

        this.isMoving = (movedX || movedY) || (Math.abs(this.vx) > 0.1 || Math.abs(this.vy) > 0.1);

        // Limit speed
        const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (currentSpeed > this.maxSpeed) {
            const ratio = this.maxSpeed / currentSpeed;
            this.vx *= ratio;
            this.vy *= ratio;
        }

        // Apply movement
        this.x += this.vx;
        this.y += this.vy;

        this.x = Math.max(0, Math.min(this.x, gameCanvasWidth - this.width));
        this.y = Math.max(0, Math.min(this.y, gameCanvasHeight - this.height));
    }

    get maxHealth() {
        return playerMaxHealth;
    }

    set maxHealth(amount) {
        setPlayerMaxHealth(amount);
    }

    increaseMaxHealth(amount = 1) {
        setPlayerMaxHealth(playerMaxHealth + amount);
        this.health = Math.min(this.maxHealth, this.health + amount);
        updateHealthDisplay();
    }

    decreaseMaxHealth(amount = 1) {
        setPlayerMaxHealth(Math.max(1, playerMaxHealth - amount));
        this.health = Math.min(this.health, this.maxHealth);
        updateHealthDisplay();
    }

    fireWingmanDrones(stacks = 1) {
        if (!playerBullets) return;
        const count = Math.min(2, stacks);
        for (let i = 0; i < count; i++) {
            const dAngle = (this.wingmanAngle || 0) + (i * Math.PI);
            const dx = this.x + this.width / 2 + Math.cos(dAngle) * 36;
            const dy = this.y + this.height / 2 + Math.sin(dAngle) * 36;
            const aim = this.aimAngle !== null && this.aimAngle !== undefined ? this.aimAngle : -Math.PI / 2;
            const normDx = Math.cos(aim);
            const normDy = Math.sin(aim);
            playerBullets.push(new Bullet(dx - 3, dy - 3, normDx, normDy, true, '#22F0FF', 6, 8, 'rect', {
                pierceRemaining: getActiveModCount('piercing_rounds'),
                bouncesRemaining: getActiveModCount('ricochet'),
            }));
        }
    }

    shoot(customAngle = null) {
        if (this.isExploding || playerShotTimer > 0) return;

        let aimAngle = customAngle;
        if (aimAngle === null) {
            if (analogAim.active) {
                aimAngle = analogAim.angle;
            } else {
                let shootDirectionDx = 0, shootDirectionDy = 0;
                if (keys['ArrowUp']) shootDirectionDy = -1;
                if (keys['ArrowDown']) shootDirectionDy = 1;
                if (keys['ArrowLeft']) shootDirectionDx = -1;
                if (keys['ArrowRight']) shootDirectionDx = 1;
                if (shootDirectionDx !== 0 || shootDirectionDy !== 0) {
                    aimAngle = Math.atan2(shootDirectionDy, shootDirectionDx);
                }
            }
        }

        if (aimAngle === null) return;

        this.aimAngle = aimAngle;

        if (this.hasBeamPowerUp) {
            this.beamActive = true;
            this.beamAngle = aimAngle;
            return;
        }

        this.muzzleFlashTimer = 3;

        const overclockStacks = getActiveModCount('overclock');
        const cooldownMult = Math.pow(0.85, overclockStacks);
        const damageMult = hasMod('glass_cannon') ? 2 : 1;
        const pierceCount = getActiveModCount('piercing_rounds');
        const bounceCount = getActiveModCount('ricochet');
        const twinBarrelStacks = getActiveModCount('twin_barrel');
        const prismStacks = getActiveModCount('prism_splitter');

        if (this.hasCurtainPowerUp) {
            const bulletsInCurtain = 5 + prismStacks * 2;
            const angleSpread = Math.PI / 6;
            let baseAngle = aimAngle;
            for (let i = 0; i < bulletsInCurtain; i++) {
                let angle = baseAngle - (angleSpread * (bulletsInCurtain - 1) / 2) + (i * angleSpread);
                let dx = Math.cos(angle);
                let dy = Math.sin(angle);
                const bulletColor = currentPrideFlagColors[nextPrideBulletColorIndex];
                setNextPrideBulletColorIndex((nextPrideBulletColorIndex + 1) % currentPrideFlagColors.length);
                const bullet = new Bullet(this.x + this.width / 2 - 3, this.y + this.height / 2 - 3, dx, dy, true, bulletColor, 6, 8, 'rect', {
                    pierceRemaining: pierceCount,
                    bouncesRemaining: bounceCount,
                });
                bullet.damage *= damageMult;
                playerBullets.push(bullet);
            }
            setPlayerShotTimer(Math.max(2, Math.round(BALANCE.player.bulletCooldown * 1.5 * cooldownMult)));
        } else {
            if (twinBarrelStacks > 0) {
                const perpX = -Math.sin(aimAngle);
                const perpY = Math.cos(aimAngle);
                const offsets = twinBarrelStacks === 1 ? [-7, 7] : [-10, 0, 10];
                offsets.forEach(offset => {
                    const bx = this.x + this.width / 2 - 4 + perpX * offset;
                    const by = this.y + this.height / 2 - 4 + perpY * offset;
                    const bullet = new Bullet(bx, by, Math.cos(aimAngle), Math.sin(aimAngle), true, '#22D3EE', 8, 7, 'rect', {
                        pierceRemaining: pierceCount,
                        bouncesRemaining: bounceCount,
                    });
                    bullet.damage *= damageMult;
                    playerBullets.push(bullet);
                });
            } else {
                const normDx = Math.cos(aimAngle);
                const normDy = Math.sin(aimAngle);
                const bullet = new Bullet(this.x + this.width / 2 - 4, this.y + this.height / 2 - 4, normDx, normDy, true, '#22D3EE', 8, 7, 'rect', {
                    pierceRemaining: pierceCount,
                    bouncesRemaining: bounceCount,
                });
                bullet.damage *= damageMult;
                playerBullets.push(bullet);
            }
            setPlayerShotTimer(Math.max(2, Math.round(BALANCE.player.bulletCooldown * cooldownMult)));
        }
    }

    performOmniFire() {
        const prismStacks = getActiveModCount('prism_splitter');
        const directions = 8 + prismStacks * 4;
        const damageMult = hasMod('glass_cannon') ? 2 : 1;
        const pierceCount = getActiveModCount('piercing_rounds');
        const bounceCount = getActiveModCount('ricochet');
        const startAngle = 0;
        const angleStep = (Math.PI * 2) / directions;

        for (let i = 0; i < directions; i++) {
            const angle = startAngle + i * angleStep;
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);

            // Use same color logic as main weapon
            const bulletColor = currentPrideFlagColors[nextPrideBulletColorIndex];
            setNextPrideBulletColorIndex((nextPrideBulletColorIndex + 1) % currentPrideFlagColors.length);

            const bullet = new Bullet(
                this.x + this.width / 2 - 3,
                this.y + this.height / 2 - 3,
                dx, dy,
                true, // isPlayerBullet
                bulletColor,
                6, // size matches curtain shot
                8, // speed matches curtain shot
                'rect',
                {
                    pierceRemaining: pierceCount,
                    bouncesRemaining: bounceCount,
                }
            );
            bullet.damage *= damageMult;
            playerBullets.push(bullet);
        }
    }

    activateCurtainPowerUp() {
        this.hasCurtainPowerUp = true;
        const durationMult = 1 + getActiveModCount('long_battery') * 0.4;
        this.powerUpTimer = Math.round(this.powerUpDuration * durationMult);
        this.hasBeamPowerUp = false;
        this.beamActive = false;

        // Base 30% chance + 35% per Prism Splitter stack to activate Omni-Fire
        const omniChance = 0.30 + getActiveModCount('prism_splitter') * 0.35;
        if (Math.random() < omniChance) {
            this.hasOmniFire = true;
        } else {
            this.hasOmniFire = false;
        }

        setCurrentPrideFlagColors(ALL_PRIDE_FLAGS[Math.floor(Math.random() * ALL_PRIDE_FLAGS.length)]);
        setNextPrideBulletColorIndex(0);

        const gameCanvas = document.getElementById('gameCanvas');
        gameCanvas.classList.add('rainbow-border-active');
        gameCanvas.classList.remove('pan-shield-border-active');
        updatePowerUpStatusDisplay();
    }

    activateShield(customDuration = shieldDuration) {
        this.hasShield = true;
        const durationMult = 1 + getActiveModCount('long_battery') * 0.4;
        this.shieldTimer = Math.round(customDuration * durationMult);
        const gameCanvas = document.getElementById('gameCanvas');
        gameCanvas.classList.add('pan-shield-border-active');
        gameCanvas.classList.remove('rainbow-border-active');
        updatePowerUpStatusDisplay();
    }

    activateBeamPowerUp() {
        this.hasBeamPowerUp = true;
        const durationMult = 1 + getActiveModCount('long_battery') * 0.4;
        this.beamTimer = Math.round(beamDuration * durationMult);
        this.hasCurtainPowerUp = false;
        this.hasOmniFire = false;
        const gameCanvas = document.getElementById('gameCanvas');
        gameCanvas.classList.remove('rainbow-border-active');
        // Optionally add a class list border here if we want, or just rely on the UI update
        updatePowerUpStatusDisplay();
    }

    collectHealthPowerUp() {
        let overheal = false;
        const overhealScore = BALANCE.drops.overhealScore ?? 500;
        if (this.health < playerMaxHealth) {
            this.health = Math.min(playerMaxHealth, this.health + 1);
            updateHealthDisplay();
        } else {
            overheal = true;
            setScore(score + overhealScore * currentScoreMultiplier);
            updateScoreDisplay();
        }
        const count = Math.max(4, Math.round(15 * getQualityConfig().particleMultiplier));
        for (let i = 0; i < count; i++) {
            spawnPooledParticle(this.x + this.width / 2, this.y + this.height / 2,
                (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3,
                '#4ADE80',
                Math.random() * 2 + 1, 20 + Math.random() * 10);
        }
        return { overheal, overhealScore: overhealScore * currentScoreMultiplier };
    }


    takeDamage(amount) {
        if (this.isExploding || this.hasShield || this.invincibilityTimer > 0 || debugFlags.god) return;

        // Second Wind Interception
        if (this.health - amount <= 0 && modsState && modsState.secondWindAvailable) {
            modsState.secondWindAvailable = false;
            this.health = 1;
            this.invincibilityTimer = 120; // 2 seconds invulnerability
            emit('player:second_wind');
            emit('floating:text', { text: 'SECOND WIND!', x: this.x + this.width / 2, y: this.y - 12, color: '#FFE45E' });
            updateHealthDisplay();
            setScreenFlashTimer(screenFlashDuration);
            createHitParticles(this.x + this.width / 2, this.y + this.height / 2, '#FFE45E');
            return;
        }

        this.health -= amount;
        statsManager.track('damageTaken', amount);
        emit('player:hit', { health: this.health, maxHealth: playerMaxHealth });
        updateHealthDisplay();
        createHitParticles(this.x + this.width / 2, this.y + this.height / 2, this.color);
        setScreenFlashTimer(screenFlashDuration);

        setConsecutiveKills(0);
        setCurrentScoreMultiplier(calculateScoreMultiplier());
        updateScoreDisplay();

        this.invincibilityTimer = this.invincibilityDuration;

        if (this.health <= 0) {
            this.explode();
        }
    }

    explode() {
        this.isExploding = true;
        this.explosionTimer = this.explosionDuration;
        const gameCanvas = document.getElementById('gameCanvas');
        gameCanvas.classList.remove('rainbow-border-active');
        gameCanvas.classList.remove('pan-shield-border-active');
        gameCanvas.classList.remove('pan-shield-border-active');
        this.hasCurtainPowerUp = false;
        this.hasOmniFire = false;
        this.hasShield = false;
        this.hasBeamPowerUp = false;
        this.beamActive = false;
        updatePowerUpStatusDisplay();
        const count = Math.max(12, Math.round(50 * getQualityConfig().particleMultiplier));
        for (let i = 0; i < count; i++) {
            spawnPooledParticle(this.x + this.width / 2, this.y + this.height / 2,
                (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8,
                '#F87171', Math.random() * 3 + 1, 30 + Math.random() * 30);
        }
    }

    update() {
        if (!this.isExploding) {
            this.move();
            this.beamActive = false; // Reset before shoot
            this.shoot();
            this.initialX = this.x;
            this.initialY = this.y;

            if (this.hasBeamPowerUp) {
                this.beamTimer--;
                if (this.beamTimer <= 0) {
                    this.hasBeamPowerUp = false;
                    this.beamActive = false;
                }
            }

            if (this.hasCurtainPowerUp) {
                this.powerUpTimer--;

                if (this.hasOmniFire) {
                    this.omniFireTimer++;
                    if (this.omniFireTimer >= this.omniFireInterval) {
                        this.performOmniFire();
                        this.omniFireTimer = 0;
                    }
                }

                if (this.powerUpTimer <= 0) {
                    this.hasCurtainPowerUp = false;
                    this.hasOmniFire = false;
                    const gameCanvas = document.getElementById('gameCanvas');
                    gameCanvas.classList.remove('rainbow-border-active');
                }
            }
            if (this.hasShield) {
                this.shieldTimer--;
                if (this.shieldTimer <= 0) {
                    this.hasShield = false;
                    const gameCanvas = document.getElementById('gameCanvas');
                    gameCanvas.classList.remove('pan-shield-border-active');
                }
            }
            updatePowerUpStatusDisplay();

            if (this.isMoving) {
                this.thrusterParticleTimer++;
                if (this.thrusterParticleTimer >= this.thrusterParticleInterval) {
                    this.thrusterParticleTimer = 0;
                    const thrusterColor = PAN_COLORS[nextThrusterColorIndex];
                    setNextThrusterColorIndex((nextThrusterColorIndex + 1) % PAN_COLORS.length);
                    spawnPooledParticle(
                        this.x + this.width / 2,
                        this.y + this.height,
                        (Math.random() - 0.5) * 1,
                        Math.random() * 2 + 1,
                        thrusterColor,
                        Math.random() * 2 + 3,
                        10 + Math.random() * 10
                    );
                }
            } else {
                this.thrusterParticleTimer = 0;
            }

            // At 1 HP, emit periodic smoke & warning spark particles
            if (this.health === 1 && this.renderTick % 9 === 0) {
                spawnPooledParticle(
                    this.x + this.width / 2 + (Math.random() - 0.5) * 12,
                    this.y + this.height / 2,
                    (Math.random() - 0.5) * 1.6,
                    -Math.random() * 1.4 - 0.3,
                    this.renderTick % 18 === 0 ? '#FFE45E' : '#9CA3AF',
                    Math.random() * 2 + 2,
                    16 + Math.random() * 10
                );
            }

            // Wingman Drone update
            const wingmanStacks = getActiveModCount('wingman');
            if (wingmanStacks > 0) {
                this.wingmanAngle = (this.wingmanAngle || 0) + 0.05;
                this.wingmanShotTimer = (this.wingmanShotTimer || 0) + 1;
                if (this.wingmanShotTimer >= 26) {
                    this.wingmanShotTimer = 0;
                    this.fireWingmanDrones(wingmanStacks);
                }
            }
        }
        this.renderTick++;
        if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer--;
        if (playerShotTimer > 0) setPlayerShotTimer(playerShotTimer - 1);
        if (this.invincibilityTimer > 0) this.invincibilityTimer--;
        if (heckState && heckState.grazePulseTimer > 0) heckState.grazePulseTimer--;

        if (this.isExploding) {
            this.explosionTimer--;
            const scale = 1 + Math.sin((this.explosionDuration - this.explosionTimer) * Math.PI / this.explosionDuration) * 0.5;
            const newWidth = this.width * scale;
            const newHeight = this.height * scale;
            this.x = this.initialX + (this.width / 2) - (newWidth / 2);
            this.y = this.initialY + (this.height / 2) - (newHeight / 2);

            if (this.explosionTimer <= 0) {
                this.active = false;
                setGameOver(true);
                setGameRunning(false);
                showGameOverScreen();
            }
        }
    }

    draw(context) {
        if (!this.active && !this.isExploding) return;
        if (this.hasShield) {
            setShieldPulseAngle(shieldPulseAngle + 0.05);
        }
        drawPlayerShip(context, this, currentPrideFlagColors, shieldPulseAngle);

        const wingmanStacks = getActiveModCount('wingman');
        if (wingmanStacks > 0 && !this.isExploding) {
            for (let i = 0; i < wingmanStacks; i++) {
                const dAngle = (this.wingmanAngle || 0) + (i * Math.PI);
                const dx = this.x + this.width / 2 + Math.cos(dAngle) * 36;
                const dy = this.y + this.height / 2 + Math.sin(dAngle) * 36;
                context.save();
                context.fillStyle = '#22F0FF';
                context.beginPath();
                context.arc(dx, dy, 4, 0, Math.PI * 2);
                context.fill();
                context.strokeStyle = '#FFE45E';
                context.lineWidth = 1.2;
                context.stroke();
                context.restore();
            }
        }
    }
}
