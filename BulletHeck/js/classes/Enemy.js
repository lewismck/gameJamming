import { GameObject } from './GameObject.js';
import { Bullet } from './Bullet.js';
import { Particle } from './Particle.js';
import { PowerUp } from './PowerUp.js';
import {
    gameCanvasWidth, gameCanvasHeight, enemyShapes, baseEnemyHealth, bossHealthMultiplier,
    baseEnemyBulletSpeed, maxEnemyBulletSpeed, maxEnemyHealth, bossBaseScore,
    powerUpSpawnChance, enemyHitFlashDuration, playfieldScale
} from '../constants.js';
import { statsManager } from '../stats.js';
import { emit } from '../events.js';
import {
    difficultyTimer, player, enemyBullets, consecutiveKills, setConsecutiveKills,
    currentScoreMultiplier, setCurrentScoreMultiplier,
    score, setScore, bossActive, setBossActive, canSpawnBoss, setCanSpawnBoss,
    currentBossSpawnDifficultyThreshold, setCurrentBossSpawnDifficultyThreshold,
    enemySpawnInterval, setEnemySpawnInterval,
    originalEnemySpawnInterval, setOriginalEnemySpawnInterval,
    powerUps, particles, calculateScoreMultiplier, updateScoreDisplay
} from '../game.js';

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
            enemyHealth = Math.min(maxEnemyHealth * 2, Math.floor(baseEnemyHealth * 2.5 + difficultyTimer / 900));
            shootInterval = 150 - Math.min(90, difficultyTimer / 700);
            projectileType = 'heavySpecial';
            projectileSize = 16;
            projectileColor = '#F87171';
            projectileShapeProp = 'circle';
            projectileSpeed = baseEnemyBulletSpeed * 0.8 + (difficultyTimer / 4000) * (maxEnemyBulletSpeed - baseEnemyBulletSpeed);
            this.speedX = (Math.random() - 0.5) * 1.2;
            this.speedY = 0.35 + Math.random() * 0.6;
            this.movementPattern = Math.random() < 0.5 ? 'sine' : 'linear';
        } else { // Default
            enemyHealth = Math.min(maxEnemyHealth, Math.floor(baseEnemyHealth + difficultyTimer / 1800));
            shootInterval = 90 - Math.min(60, difficultyTimer / 600);
            projectileType = 'defaultCurtain';
            projectileSize = 10;
            projectileColor = '#FCA5A5';
            projectileShapeProp = 'rect';
            projectileSpeed = baseEnemyBulletSpeed + (difficultyTimer / 3600) * (maxEnemyBulletSpeed - baseEnemyBulletSpeed);
            this.speedX = (Math.random() - 0.5) * 2.4;
            this.speedY = 0.6 + Math.random() * 0.6;
            this.movementPattern = Math.random() < 0.5 ? 'sine' : 'linear';
        }

        this.health = enemyHealth;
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
    }
    shoot() {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        if (this.type === 'boss') {
            const bulletsInSpread = 8;
            const angleIncrement = (Math.PI * 2) / bulletsInSpread;
            for (let i = 0; i < bulletsInSpread; i++) {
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
            const bulletsInCurtain = 3 + Math.floor(difficultyTimer / 1200);
            const angleSpread = Math.PI / (6 + bulletsInCurtain * 0.5);
            let targetX = player.x + player.width / 2;
            let targetY = player.y + player.height / 2;
            let angleToPlayer = Math.atan2(targetY - centerY, targetX - centerX);
            for (let i = 0; i < bulletsInCurtain; i++) {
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
                setCurrentBossSpawnDifficultyThreshold(currentBossSpawnDifficultyThreshold + 3600);
                setEnemySpawnInterval(originalEnemySpawnInterval);
                for (let i = 0; i < 3; i++) {
                    const rand = Math.random();
                    let powerUpType;
                    if (rand < 0.25) powerUpType = 'curtainShot';
                    else if (rand < 0.50) powerUpType = 'healthBoost';
                    else if (rand < 0.75) powerUpType = 'shield';
                    else powerUpType = 'beamWeapon';
                    powerUps.push(new PowerUp(this.x + this.width / 2 + (Math.random() - 0.5) * 50, this.y + this.height / 2 + (Math.random() - 0.5) * 50, powerUpType));
                }
            } else {
                const currentDropChance = Math.min(0.5, powerUpSpawnChance + (difficultyTimer / 15000));
                if (Math.random() < currentDropChance) {
                    const rand = Math.random();
                    let powerUpType;
                    if (rand < 0.40) powerUpType = 'curtainShot';
                    else if (rand < 0.60) powerUpType = 'healthBoost';
                    else if (rand < 0.80) powerUpType = 'shield';
                    else powerUpType = 'beamWeapon';
                    powerUps.push(new PowerUp(this.x + this.width / 2, this.y + this.height / 2, powerUpType));
                }
            }

            const particleCount = this.type === 'boss' ? 100 : (this.type === 'heavy' ? 30 : 20);
            const particleSpeed = this.type === 'boss' ? 10 : (this.type === 'heavy' ? 7 : 5);
            for (let i = 0; i < particleCount; i++) {
                particles.push(new Particle(this.x + this.width / 2, this.y + this.height / 2,
                    (Math.random() - 0.5) * particleSpeed,
                    (Math.random() - 0.5) * particleSpeed,
                    this.originalColor,
                    Math.random() * (this.type === 'boss' ? 4 : (this.type === 'heavy' ? 3 : 2)) + 1,
                    (this.type === 'boss' ? 60 : (this.type === 'heavy' ? 30 : 20)) + Math.random() * 20));
            }
        }
    }
    draw(context) {
        if (!this.active) return;

        context.save();

        // Global Glow
        context.shadowBlur = 5;
        context.shadowColor = this.glowColor;

        context.fillStyle = this.color;

        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        if (this.type === 'boss') {
            context.translate(centerX, centerY);
            // Main body
            context.beginPath();
            context.arc(0, 0, this.width / 2, 0, Math.PI * 2);
            context.fill();

            // Rotating inner detail
            context.rotate(this.rotationAngle);
            context.fillStyle = '#8B0000'; // Darker red for detail
            context.beginPath();
            context.arc(0, 0, this.width / 3, 0, Math.PI * 2);
            context.fill();

            // Counter-rotating ring
            context.save();
            context.rotate(-this.rotationAngle * 2);
            context.strokeStyle = '#FCA5A5';
            context.lineWidth = 2;
            context.setLineDash([5, 5]);
            context.beginPath();
            context.arc(0, 0, this.width / 2.5, 0, Math.PI * 2);
            context.stroke();
            context.restore();

            // More rotating details
            for (let i = 0; i < 4; i++) {
                context.rotate(Math.PI / 2);
                context.fillRect(-this.width / 8, -this.width / 8, this.width / 4, this.width / 4);
            }

        } else if (this.shape === 'triangle') {
            context.beginPath();
            context.moveTo(this.x + this.width / 2, this.y);
            context.lineTo(this.x + this.width, this.y + this.height);
            context.lineTo(this.x, this.y + this.height);
            context.closePath();
            context.fill();
        } else {
            context.fillRect(this.x, this.y, this.width, this.height);
        }

        // Inner Details
        if (this.hitFlashTimer === 0 && this.type !== 'boss') {
            if (this.type === 'heavy') {
                // Pulsing Core
                const pulseScale = 1 + Math.sin(this.pulseTimer * 0.1) * 0.2;
                const coreSize = this.width * 0.2 * pulseScale;

                context.fillStyle = '#7E22CE';
                context.beginPath();
                context.arc(centerX, centerY, coreSize / 2, 0, Math.PI * 2);
                context.fill();
            } else { // Default
                // Scanning Eye
                const eyeOffset = Math.sin(this.pulseTimer * 0.1) * (this.width * 0.2);
                const eyeSize = this.width * 0.2;

                context.fillStyle = '#EC4899';
                context.beginPath();
                context.arc(centerX + eyeOffset, centerY, eyeSize / 2, 0, Math.PI * 2);
                context.fill();
            }
        }

        context.restore();
    }
}
