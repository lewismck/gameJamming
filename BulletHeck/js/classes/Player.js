import { GameObject } from './GameObject.js';
import { Bullet } from './Bullet.js';
import { Particle } from './Particle.js';
import {
    gameCanvasWidth, gameCanvasHeight, playerMaxHealth, setPlayerMaxHealth, shieldDuration, beamDuration,
    ALL_PRIDE_FLAGS, PAN_COLORS, playerBulletCooldown, screenFlashDuration
} from '../constants.js';
import { statsManager } from '../stats.js';
import { keys } from '../input.js';
import { emit } from '../events.js';
import { debugFlags } from '../debug.js';
import {
    playerShotTimer, setPlayerShotTimer, playerBullets, 
    currentPrideFlagColors, setCurrentPrideFlagColors,
    nextPrideBulletColorIndex, setNextPrideBulletColorIndex,
    updatePowerUpStatusDisplay, updateHealthDisplay,
    particles, createHitParticles, screenFlashTimer, setScreenFlashTimer,
    consecutiveKills, setConsecutiveKills,
    currentScoreMultiplier, setCurrentScoreMultiplier, calculateScoreMultiplier,
    updateScoreDisplay, gameOver, setGameOver, gameRunning, setGameRunning, 
    showGameOverScreen, shieldPulseAngle, setShieldPulseAngle, nextThrusterColorIndex, setNextThrusterColorIndex
} from '../game.js';


export class Player extends GameObject {
    constructor(x, y) {
        const baseSize = 30;
        super(x, y, baseSize, baseSize, '#34D399');
        this.speed = 0.6; // Acceleration
        this.vx = 0;
        this.vy = 0;
        this.maxSpeed = 6;
        this.friction = 0.92;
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
        this.invincibilityDuration = 60; // 60 frames = 1 second at 60fps
    }

    move() {
        if (this.isExploding) return;
        let movedX = false;
        let movedY = false;

        if (keys['w'] || keys['W']) { this.vy -= this.speed; movedY = true; }
        if (keys['s'] || keys['S']) { this.vy += this.speed; movedY = true; }
        if (keys['a'] || keys['A']) { this.vx -= this.speed; movedX = true; }
        if (keys['d'] || keys['D']) { this.vx += this.speed; movedX = true; }

        this.isMoving = (movedX || movedY) || (Math.abs(this.vx) > 0.1 || Math.abs(this.vy) > 0.1);

        // Apply friction
        this.vx *= this.friction;
        this.vy *= this.friction;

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

    shoot() {
        if (this.isExploding || playerShotTimer > 0) return;

        let shootDirectionDx = 0, shootDirectionDy = 0;
        if (keys['ArrowUp']) shootDirectionDy = -1;
        if (keys['ArrowDown']) shootDirectionDy = 1;
        if (keys['ArrowLeft']) shootDirectionDx = -1;
        if (keys['ArrowRight']) shootDirectionDx = 1;

        if (shootDirectionDx === 0 && shootDirectionDy === 0) return;

        if (this.hasBeamPowerUp) {
            let baseAngle = Math.atan2(shootDirectionDy, shootDirectionDx);
            if (shootDirectionDx === 0 && shootDirectionDy === 0) {
                baseAngle = -Math.PI / 2;
            }
            this.beamActive = true;
            this.beamAngle = baseAngle;
            return;
        }

        if (this.hasCurtainPowerUp) {
            const bulletsInCurtain = 5;
            const angleSpread = Math.PI / 6;
            let baseAngle = Math.atan2(shootDirectionDy, shootDirectionDx);
            if (shootDirectionDx === 0 && shootDirectionDy === 0) {
                baseAngle = -Math.PI / 2;
            }
            for (let i = 0; i < bulletsInCurtain; i++) {
                let angle = baseAngle - (angleSpread * (bulletsInCurtain - 1) / 2) + (i * angleSpread);
                let dx = Math.cos(angle);
                let dy = Math.sin(angle);
                const bulletColor = currentPrideFlagColors[nextPrideBulletColorIndex];
                setNextPrideBulletColorIndex((nextPrideBulletColorIndex + 1) % currentPrideFlagColors.length);
                playerBullets.push(new Bullet(this.x + this.width / 2 - 3, this.y + this.height / 2 - 3, dx, dy, true, bulletColor, 6, 8, 'rect'));
            }
            setPlayerShotTimer(playerBulletCooldown * 1.5);
        } else {
            const magnitude = Math.sqrt(shootDirectionDx * shootDirectionDx + shootDirectionDy * shootDirectionDy);
            const normDx = magnitude > 0 ? shootDirectionDx / magnitude : 0;
            const normDy = magnitude > 0 ? shootDirectionDy / magnitude : 0;
            playerBullets.push(new Bullet(this.x + this.width / 2 - 4, this.y + this.height / 2 - 4, normDx, normDy, true, '#22D3EE', 8, 7, 'rect'));
            setPlayerShotTimer(playerBulletCooldown);
        }
    }

    performOmniFire() {
        const directions = 8;
        const startAngle = 0;
        const angleStep = (Math.PI * 2) / directions;

        for (let i = 0; i < directions; i++) {
            const angle = startAngle + i * angleStep;
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);

            // Use same color logic as main weapon
            const bulletColor = currentPrideFlagColors[nextPrideBulletColorIndex];
            setNextPrideBulletColorIndex((nextPrideBulletColorIndex + 1) % currentPrideFlagColors.length);

            playerBullets.push(new Bullet(
                this.x + this.width / 2 - 3,
                this.y + this.height / 2 - 3,
                dx, dy,
                true, // isPlayerBullet
                bulletColor,
                6, // size matches curtain shot
                8, // speed matches curtain shot
                'rect'
            ));
        }
    }

    activateCurtainPowerUp() {
        this.hasCurtainPowerUp = true;
        this.powerUpTimer = this.powerUpDuration;
        this.hasBeamPowerUp = false;
        this.beamActive = false;

        // 30% Chance to activate Omni-Fire
        if (Math.random() < 0.30) {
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

    activateShield() {
        this.hasShield = true;
        this.shieldTimer = shieldDuration;
        const gameCanvas = document.getElementById('gameCanvas');
        gameCanvas.classList.add('pan-shield-border-active');
        gameCanvas.classList.remove('rainbow-border-active');
        updatePowerUpStatusDisplay();
    }

    activateBeamPowerUp() {
        this.hasBeamPowerUp = true;
        this.beamTimer = beamDuration;
        this.hasCurtainPowerUp = false;
        this.hasOmniFire = false;
        const gameCanvas = document.getElementById('gameCanvas');
        gameCanvas.classList.remove('rainbow-border-active');
        // Optionally add a class list border here if we want, or just rely on the UI update
        updatePowerUpStatusDisplay();
    }

    collectHealthPowerUp() {
        setPlayerMaxHealth(playerMaxHealth + 1);
        this.health = playerMaxHealth;
        updateHealthDisplay();
        for (let i = 0; i < 15; i++) {
            particles.push(new Particle(this.x + this.width / 2, this.y + this.height / 2,
                (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3,
                '#4ADE80',
                Math.random() * 2 + 1, 20 + Math.random() * 10));
        }
    }


    takeDamage(amount) {
        if (this.isExploding || this.hasShield || this.invincibilityTimer > 0 || debugFlags.god) return;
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
        for (let i = 0; i < 50; i++) {
            particles.push(new Particle(this.x + this.width / 2, this.y + this.height / 2,
                (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8,
                '#F87171', Math.random() * 3 + 1, 30 + Math.random() * 30));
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
                    particles.push(new Particle(
                        this.x + this.width / 2,
                        this.y + this.height,
                        (Math.random() - 0.5) * 1,
                        Math.random() * 2 + 1,
                        thrusterColor,
                        Math.random() * 2 + 3,
                        10 + Math.random() * 10
                    ));
                }
            } else {
                this.thrusterParticleTimer = 0;
            }


        }
        if (playerShotTimer > 0) setPlayerShotTimer(playerShotTimer - 1);
        if (this.invincibilityTimer > 0) this.invincibilityTimer--;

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

        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        if (this.hasShield) {
            setShieldPulseAngle(shieldPulseAngle + 0.05);
            const colorIndex = Math.floor((shieldPulseAngle / (Math.PI * 2)) * PAN_COLORS.length) % PAN_COLORS.length; // Changed to PAN_COLORS

            context.beginPath();
            context.arc(centerX, centerY, this.shieldRadius, 0, Math.PI * 2);
            context.strokeStyle = PAN_COLORS[colorIndex];
            context.lineWidth = 3 + Math.sin(shieldPulseAngle * 2) * 1.5;
            context.globalAlpha = 0.5 + Math.sin(shieldPulseAngle) * 0.2;
            context.stroke();
            context.globalAlpha = 1;
        }

        context.save();
        context.translate(centerX, centerY);

        if (this.invincibilityTimer > 0 && Math.floor(this.invincibilityTimer / 5) % 2 === 0) {
            context.globalAlpha = 0.5;
        }

        if (this.isExploding) {
            const scale = 1 + Math.sin((this.explosionDuration - this.explosionTimer) * Math.PI / this.explosionDuration) * 0.5;
            context.scale(scale, scale);
            context.fillStyle = `rgba(248, 113, 113, ${Math.max(0, this.explosionTimer / this.explosionDuration)})`;
        } else {
            context.fillStyle = this.color;
        }

        context.beginPath();
        context.moveTo(0, -this.height / 2);
        context.lineTo(this.width / 2, this.height / 2);
        context.lineTo(-this.width / 2, this.height / 2);
        context.closePath();
        context.fill();

        if (!this.isExploding) {
            context.fillStyle = '#A5F3FC';
            context.beginPath();
            context.moveTo(0, -this.height / 2 + 5);
            context.lineTo(this.width / 4, this.height / 2 - 10);
            context.lineTo(-this.width / 4, this.height / 2 - 10);
            context.closePath();
            context.fill();
            
            if (this.hasBeamPowerUp && this.beamActive) {
                context.save();
                context.rotate(this.beamAngle);

                const beamLength = 2000;
                const startWidth = 4;
                const endWidth = 40;

                // Outer Glow
                context.shadowBlur = 20;
                context.shadowColor = '#22d3ee';
                context.fillStyle = 'rgba(6, 182, 212, 0.6)'; // Cyan with alpha

                context.beginPath();
                context.moveTo(0, -startWidth / 2);
                context.lineTo(beamLength, -endWidth / 2);
                context.lineTo(beamLength, endWidth / 2);
                context.lineTo(0, startWidth / 2);
                context.closePath();
                context.fill();

                // Core (Hotter)
                context.shadowBlur = 5;
                context.fillStyle = '#A5F3FC'; // Very light cyan/white
                context.beginPath();
                context.moveTo(0, -startWidth / 4);
                context.lineTo(beamLength, -endWidth / 8);
                context.lineTo(beamLength, endWidth / 8);
                context.lineTo(0, startWidth / 4);
                context.closePath();
                context.fill();

                context.restore();
            }
        }
        context.restore();
    }
}
