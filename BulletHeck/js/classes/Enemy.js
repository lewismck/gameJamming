import { GameObject } from './GameObject.js';
import { Bullet } from './Bullet.js';
import { PowerUp } from './PowerUp.js';
import {
    gameCanvasWidth, gameCanvasHeight, enemyShapes, baseEnemyHealth, bossHealthMultiplier,
    baseEnemyBulletSpeed, maxEnemyBulletSpeed, maxEnemyHealth, bossBaseScore,
    powerUpSpawnChance, enemyHitFlashDuration, playfieldScale
} from '../constants.js';
import { statsManager } from '../stats.js';
import { emit } from '../events.js';
import { drawEnemyCharacter } from '../render/enemyArt.js';
import { drawBossCharacter } from '../render/bossArt.js';
import { getQualityConfig } from '../render/quality.js';
import {
    difficultyTimer, player, enemyBullets, consecutiveKills, setConsecutiveKills,
    currentScoreMultiplier, setCurrentScoreMultiplier,
    score, setScore, bossActive, setBossActive, canSpawnBoss, setCanSpawnBoss,
    currentBossSpawnDifficultyThreshold, setCurrentBossSpawnDifficultyThreshold,
    enemySpawnInterval, setEnemySpawnInterval,
    originalEnemySpawnInterval, setOriginalEnemySpawnInterval,
    powerUps, spawnPooledParticle, calculateScoreMultiplier, updateScoreDisplay, spawnPowerUp
} from '../game.js';
import { playerMaxHealth } from '../constants.js';
import { BALANCE } from '../balance.js';
import { evaluateEnemyDrop, computeBossDrops } from '../systems/dropDirector.js';
import { pacingState, canEnemyFire } from '../systems/pacingDirector.js';

export class Enemy extends GameObject {
    constructor(x, y, type = 'default', shape = null) {
        let size, color, enemyWidth, enemyHeight;
        let determinedShape = shape;

        if (type === 'boss') {
            determinedShape = 'circle';
            size = 80;
            color = '#B91C1C';
        } else if (type === 'heavy') {
            determinedShape = determinedShape || enemyShapes[Math.floor(Math.random() * enemyShapes.length)];
            size = 45 + Math.random() * 10;
            color = '#A78BFA';
        } else { // Default
            determinedShape = determinedShape || enemyShapes[Math.floor(Math.random() * enemyShapes.length)];
            size = 35 + Math.random() * 15;
            color = '#F472B6';
        }

        if (determinedShape === 'oblongRectangle' && type !== 'boss') {
            if (Math.random() < 0.5) {
                enemyWidth = size * (1.5 + Math.random() * 0.5);
                enemyHeight = size / (1.5 + Math.random() * 0.5);
            } else {
                enemyWidth = size / (1.5 + Math.random() * 0.5);
                enemyHeight = size * (1.5 + Math.random() * 0.5);
            }
        } else {
            enemyWidth = size;
            enemyHeight = size;
        }

        super(x, y, enemyWidth, enemyHeight, color);

        this.type = type;
        this.shape = determinedShape;
        this.originalColor = color;
        this.hitFlashTimer = 0;
        this.rotationAngle = 0;

        let enemyHealth, shootInterval, projectileType, projectileSize, projectileColor, projectileShapeProp, projectileSpeed;
        const effIntensity = Math.max(0.1, pacingState.intensity || 0.18);
        const calmMult = pacingState.wavePhase === 'lull' ? 1.25 : 1.0;

        if (type === 'boss') {
            const bossesKilled = statsManager.currentStats.bossesKilled;
            enemyHealth = (baseEnemyHealth + bossesKilled * 2 + difficultyTimer / 1800) * bossHealthMultiplier;
            shootInterval = 100 - Math.min(40, difficultyTimer / 800);
            projectileType = 'bossSpread';
            projectileSize = 20;
            projectileColor = '#FACC15';
            projectileShapeProp = 'circle';
            projectileSpeed = baseEnemyBulletSpeed * 1.2;
            this.speedX = 0.5 + Math.random() * 0.5;
            this.speedY = 0.2 + Math.random() * 0.2;
            this.movementPattern = 'bossPatrol';
        } else if (type === 'heavy') {
            enemyHealth = Math.min(maxEnemyHealth * 2, Math.floor(baseEnemyHealth * 2.5 + effIntensity * 4));
            shootInterval = Math.round(Math.max(60, 155 - effIntensity * 75) * calmMult);
            projectileType = 'heavySpecial';
            projectileSize = 16;
            projectileColor = '#F87171';
            projectileShapeProp = 'circle';
            projectileSpeed = baseEnemyBulletSpeed * 0.8 + Math.min(1, effIntensity * 0.85) * (maxEnemyBulletSpeed - baseEnemyBulletSpeed);
            this.speedX = (Math.random() - 0.5) * 1.2;
            this.speedY = 0.35 + Math.random() * 0.6;
            this.movementPattern = Math.random() < 0.5 ? 'sine' : 'linear';
        } else { // Default
            enemyHealth = Math.min(maxEnemyHealth, Math.floor(baseEnemyHealth + effIntensity * 2.4));
            shootInterval = Math.round(Math.max(36, 98 - effIntensity * 52) * calmMult);
            projectileType = 'defaultCurtain';
            projectileSize = 10;
            projectileColor = '#FCA5A5';
            projectileShapeProp = 'rect';
            projectileSpeed = baseEnemyBulletSpeed + Math.min(1, effIntensity * 0.9) * (maxEnemyBulletSpeed - baseEnemyBulletSpeed);
            this.speedX = (Math.random() - 0.5) * 2.4;
            this.speedY = 0.6 + Math.random() * 0.6;
            this.movementPattern = Math.random() < 0.5 ? 'sine' : 'linear';
        }

        this.health = enemyHealth;
        this.maxHealth = enemyHealth;
        this.shootTimer = Math.random() * shootInterval + shootInterval / 2;
        this.shootInterval = shootInterval;
        this.age = 0;

        this.projectileType = projectileType;
        this.projectileSize = projectileSize;
        this.projectileColor = projectileColor;
        this.projectileShape = projectileShapeProp;
        this.projectileSpeed = projectileSpeed;

        // Visual enhancements
        this.pulseTimer = Math.random() * 100;
        this.glowColor = color; // Use base color for glow
        this.squashTimer = 0;
        this.bossVariant = type === 'boss' ? (statsManager.currentStats.bossesKilled % 3) : 0;
    }
    update() {
        this.age++;
        this.pulseTimer++;

        if (this.type === 'boss') {
            this.rotationAngle += 0.01;
            this.x += this.speedX;
            if (this.x < 0 || this.x + this.width > gameCanvasWidth) {
                this.speedX *= -1;
                this.x = Math.max(0, Math.min(this.x, gameCanvasWidth - this.width));
            }
            if (this.y < gameCanvasHeight / 6) {
                this.y += this.speedY;
            }
        } else if (this.movementPattern === 'sine') {
            this.x += Math.sin(this.age * (Math.random() * 0.05 + 0.01)) * (this.type === 'heavy' ? 1.5 : 2) + this.speedX;
        } else {
            this.x += this.speedX;
        }
        if (this.type !== 'boss') {
            this.y += this.speedY * (playfieldScale ? playfieldScale.speedY : 1);
        }

        if (this.y > gameCanvasHeight || this.x < -this.width || this.x > gameCanvasWidth) this.active = false;

        this.shootTimer--;
        if (this.shootTimer <= 0 && player.active) {
            this.shoot();
            this.shootTimer = this.shootInterval;
        }

        if (this.hitFlashTimer > 0) {
            this.hitFlashTimer--;
            if (this.hitFlashTimer === 0) {
                this.color = this.originalColor;
            }
        }
        if (this.squashTimer > 0) {
            this.squashTimer--;
        }
    }
    shoot() {
        // Enforce soft cap on active enemy bullets: hold fire when cap is reached
        if (!canEnemyFire(enemyBullets.length, 1, pacingState.intensity)) {
            return;
        }
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        if (this.type === 'boss') {
            const bulletsInSpread = 8;
            const angleIncrement = (Math.PI * 2) / bulletsInSpread;
            for (let i = 0; i < bulletsInSpread; i++) {
                if (enemyBullets.length >= pacingState.bulletCap) break;
                const angle = i * angleIncrement + this.rotationAngle / 2;
                const dx = Math.cos(angle);
                const dy = Math.sin(angle);
                enemyBullets.push(new Bullet(
                    centerX - this.projectileSize / 2,
                    centerY - this.projectileSize / 2,
                    dx, dy, false, this.projectileColor, this.projectileSize, this.projectileSpeed, this.projectileShape
                ));
            }
        } else if (this.type === 'heavy') {
            let targetX = player.x + player.width / 2;
            let targetY = player.y + player.height / 2;
            let angleToPlayer = Math.atan2(targetY - centerY, targetX - centerX);
            let dx = Math.cos(angleToPlayer);
            let dy = Math.sin(angleToPlayer);
            enemyBullets.push(new Bullet(
                centerX - this.projectileSize / 2,
                centerY - this.projectileSize / 2,
                dx, dy, false, this.projectileColor, this.projectileSize, this.projectileSpeed, this.projectileShape
            ));
        } else {
            const effInt = Math.max(0.1, pacingState.intensity || 0.18);
            const bulletsInCurtain = Math.min(6, 2 + Math.floor(effInt * 3.2));
            const angleSpread = Math.PI / (6 + bulletsInCurtain * 0.5);
            let targetX = player.x + player.width / 2;
            let targetY = player.y + player.height / 2;
            let angleToPlayer = Math.atan2(targetY - centerY, targetX - centerX);
            for (let i = 0; i < bulletsInCurtain; i++) {
                if (enemyBullets.length >= pacingState.bulletCap) break;
                let angle = angleToPlayer - (angleSpread * (bulletsInCurtain - 1) / 2) + (i * angleSpread);
                if (bulletsInCurtain === 1 && player.active) angle = angleToPlayer;
                else if (bulletsInCurtain === 1) angle = Math.PI / 2;
                let dx = Math.cos(angle);
                let dy = Math.sin(angle);
                enemyBullets.push(new Bullet(
                    centerX - this.projectileSize / 2,
                    this.y + this.height - this.projectileSize / 2,
                    dx, dy, false, this.projectileColor, this.projectileSize, this.projectileSpeed, this.projectileShape
                ));
            }
        }
    }
    takeDamage(amount) {
        this.health -= amount;
        this.color = 'white';
        this.hitFlashTimer = enemyHitFlashDuration;
        this.squashTimer = 8;
        emit('enemy:hit', { enemy: this });

        if (this.health <= 0) {
            this.active = false;
            statsManager.track('enemiesKilled', 1);
            if (this.type === 'boss') {
                statsManager.track('bossesKilled', 1);
            }
            setConsecutiveKills(consecutiveKills + 1);
            setCurrentScoreMultiplier(calculateScoreMultiplier());
            let basePoints = (this.type === 'default' ? 100 : (this.type === 'heavy' ? 300 : bossBaseScore));
            const awardedPoints = (basePoints + Math.floor(difficultyTimer / 600) * 10) * currentScoreMultiplier;
            setScore(score + awardedPoints);
            updateScoreDisplay();
            emit('enemy:killed', {
                x: this.x + this.width / 2,
                y: this.y + this.height / 2,
                type: this.type,
                points: awardedPoints,
                color: this.originalColor,
            });

            if (this.type === 'boss') {
                emit('boss:killed', { boss: this, index: statsManager.currentStats.bossesKilled });
                setBossActive(false);
                setCanSpawnBoss(true);
                setCurrentBossSpawnDifficultyThreshold(currentBossSpawnDifficultyThreshold + BALANCE.boss.interval);
                setEnemySpawnInterval(originalEnemySpawnInterval);
                const bossLoot = computeBossDrops({
                    playerHealth: player ? player.health : 3,
                    playerMaxHealth,
                    hasShield: Boolean(player && player.hasShield),
                    hasCurtainPowerUp: Boolean(player && player.hasCurtainPowerUp),
                    hasBeamPowerUp: Boolean(player && player.hasBeamPowerUp),
                });
                for (let i = 0; i < bossLoot.length; i++) {
                    spawnPowerUp(
                        this.x + this.width / 2 + (Math.random() - 0.5) * 50,
                        this.y + this.height / 2 + (Math.random() - 0.5) * 50,
                        bossLoot[i],
                        'boss'
                    );
                }
            } else {
                const decision = evaluateEnemyDrop({
                    enemyType: this.type,
                    playerHealth: player ? player.health : 3,
                    playerMaxHealth,
                    hasShield: Boolean(player && player.hasShield),
                    hasCurtainPowerUp: Boolean(player && player.hasCurtainPowerUp),
                    hasBeamPowerUp: Boolean(player && player.hasBeamPowerUp),
                    enemyBulletCount: enemyBullets.length,
                    bossActive,
                    activePowerUps: powerUps,
                });
                if (decision.shouldDrop && decision.type) {
                    const cx = this.x + this.width / 2;
                    const cy = this.y + this.height / 2;
                    spawnPowerUp(cx, cy, decision.type, decision.emergency ? 'emergency' : 'drop');
                    if (decision.emergency) {
                        emit('drop:emergency', { x: cx, y: cy, type: decision.type });
                    }
                }
            }

            const baseParticleCount = this.type === 'boss' ? 100 : (this.type === 'heavy' ? 30 : 20);
            const particleCount = Math.max(5, Math.round(baseParticleCount * getQualityConfig().particleMultiplier));
            const particleSpeed = this.type === 'boss' ? 10 : (this.type === 'heavy' ? 7 : 5);
            for (let i = 0; i < particleCount; i++) {
                spawnPooledParticle(this.x + this.width / 2, this.y + this.height / 2,
                    (Math.random() - 0.5) * particleSpeed,
                    (Math.random() - 0.5) * particleSpeed,
                    this.originalColor,
                    Math.random() * (this.type === 'boss' ? 4 : (this.type === 'heavy' ? 3 : 2)) + 1,
                    (this.type === 'boss' ? 60 : (this.type === 'heavy' ? 30 : 20)) + Math.random() * 20);
            }
        }
    }
    draw(context) {
        if (!this.active) return;
        if (this.type === 'boss') {
            drawBossCharacter(context, this, player, this.bossVariant || 0);
        } else {
            drawEnemyCharacter(context, this, player);
        }
    }
}
