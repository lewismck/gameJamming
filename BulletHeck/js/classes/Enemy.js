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
    constructor(x, y, type = 'default', shape = null, behavior = null) {
        let size, color, enemyWidth, enemyHeight;
        let determinedShape = shape;

        if (behavior === 'diver') determinedShape = 'triangle';
        else if (behavior === 'sniper' || behavior === 'minelayer') determinedShape = 'oblongRectangle';
        else if (behavior === 'swarm') determinedShape = 'square';
        else if (behavior === 'tank') {
            type = 'heavy';
            determinedShape = 'square';
        }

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
            if (behavior === 'sniper') {
                // Saucy saucer: wider than tall
                enemyWidth = size * 1.6;
                enemyHeight = size / 1.5;
            } else if (behavior === 'minelayer') {
                // Wormo caterpillar: taller than wide
                enemyWidth = size / 1.5;
                enemyHeight = size * 1.6;
            } else if (Math.random() < 0.5) {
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
        this.behavior = behavior || (type === 'boss' ? 'boss' : (type === 'heavy' ? 'tank' : 'default'));
        this.originalColor = color;
        this.hitFlashTimer = 0;
        this.rotationAngle = 0;

        // Behaviour-specific state fields
        this.diveState = 'approach'; // 'approach' | 'telegraph' | 'dash'
        this.diveTimer = 0;
        this.diveHoverY = Math.min(200, Math.max(70, (gameCanvasHeight || 600) * 0.24));
        this.diveVx = 0;
        this.diveVy = 0;

        this.sniperState = 'enter';  // 'enter' | 'cooldown' | 'aim'
        this.sniperParkY = Math.min(130, Math.max(52, (gameCanvasHeight || 600) * 0.14));
        this.sniperAimTimer = 0;
        this.sniperTargetX = x;
        this.sniperTargetY = (gameCanvasHeight || 600);
        this.sinePhase = Math.random() * Math.PI * 2;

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

        // Apply tactical behaviour overrides
        if (this.behavior === 'swarm') {
            const scale = BALANCE.enemies?.swarmSizeScale ?? 0.72;
            this.width *= scale;
            this.height *= scale;
            this.health = 1;
            this.maxHealth = 1;
            this.movementPattern = 'sine';
            this.speedY = 1.05;
            this.shootInterval = Math.round(this.shootInterval * 1.65);
            this.shootTimer = this.shootInterval;
        } else if (this.behavior === 'diver') {
            this.speedY = 1.35;
            this.speedX = (Math.random() - 0.5) * 1.1;
            this.shootInterval = 999999; // Divers attack by telegraphed dash + burst on launch
            this.shootTimer = 999999;
        } else if (this.behavior === 'sniper') {
            this.speedY = 1.25;
            this.speedX = (Math.random() < 0.5 ? 1 : -1) * 0.9;
            this.shootInterval = Math.round(Math.max(55, 115 - effIntensity * 40) * calmMult);
            this.shootTimer = 45;
        } else if (this.behavior === 'minelayer') {
            this.shootInterval = Math.round(Math.max(42, 78 - effIntensity * 28) * calmMult);
            this.shootTimer = 30;
        }

        // Visual enhancements
        this.pulseTimer = Math.random() * 100;
        this.glowColor = color; // Use base color for glow
        this.squashTimer = 0;
        this.bossVariant = type === 'boss' ? (statsManager.currentStats.bossesKilled % 3) : 0;
    }
    update() {
        this.age++;
        this.pulseTimer++;
        const scaleY = playfieldScale ? playfieldScale.speedY : 1;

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
        } else if (this.behavior === 'diver') {
            // Squiddo Diver: approach hover height -> flash telegraph -> high-speed dash at locked target
            if (this.diveState === 'approach') {
                this.x += Math.sin(this.age * 0.06 + this.sinePhase) * 1.4 + this.speedX;
                this.y += this.speedY * scaleY;
                if (this.y >= this.diveHoverY) {
                    this.diveState = 'telegraph';
                    this.diveTimer = BALANCE.enemies?.diverTelegraphFrames ?? 36;
                    const cx = this.x + this.width / 2;
                    const cy = this.y + this.height / 2;
                    const tx = player && player.active ? (player.x + player.width / 2) : cx;
                    const ty = player && player.active ? (player.y + player.height / 2) : (gameCanvasHeight + 40);
                    const ang = Math.atan2(ty - cy, tx - cx);
                    const dashSpd = BALANCE.enemies?.diverDashSpeed ?? 6.2;
                    this.diveVx = Math.cos(ang) * dashSpd;
                    this.diveVy = Math.max(2.2, Math.sin(ang) * dashSpd);
                }
            } else if (this.diveState === 'telegraph') {
                this.diveTimer--;
                // Keep tracking player during the first half of the telegraph, lock during the final half
                if (this.diveTimer > (BALANCE.enemies?.diverTelegraphFrames ?? 36) * 0.45 && player && player.active) {
                    const cx = this.x + this.width / 2;
                    const cy = this.y + this.height / 2;
                    const tx = player.x + player.width / 2;
                    const ty = player.y + player.height / 2;
                    const ang = Math.atan2(ty - cy, tx - cx);
                    const dashSpd = BALANCE.enemies?.diverDashSpeed ?? 6.2;
                    this.diveVx = Math.cos(ang) * dashSpd;
                    this.diveVy = Math.max(2.2, Math.sin(ang) * dashSpd);
                }
                if (this.diveTimer <= 0) {
                    this.diveState = 'dash';
                    this.shoot(); // Fire a pair of side-sparks as the dive begins
                }
            } else {
                this.x += this.diveVx;
                this.y += this.diveVy * scaleY;
            }
        } else if (this.behavior === 'sniper') {
            // Saucy Sniper: descend to park height -> strafe -> lock 0.6s aim line -> fire fast precision bolt
            if (this.y < this.sniperParkY) {
                this.y += this.speedY * scaleY;
            } else {
                this.x += this.speedX;
                if (this.x < 16 || this.x + this.width > gameCanvasWidth - 16) {
                    this.speedX *= -1;
                    this.x = Math.max(16, Math.min(this.x, gameCanvasWidth - this.width - 16));
                }
            }
            if (this.sniperAimTimer > 0) {
                // Track player during early aim, lock sight in final 10 frames so player can dodge
                if (this.sniperAimTimer > 10 && player && player.active) {
                    this.sniperTargetX = player.x + player.width / 2;
                    this.sniperTargetY = player.y + player.height / 2;
                }
                this.sniperAimTimer--;
                if (this.sniperAimTimer === 0 && player && player.active) {
                    this.fireSniperShot();
                    this.shootTimer = this.shootInterval;
                }
            } else if (this.y >= this.sniperParkY) {
                this.shootTimer--;
                if (this.shootTimer <= 0 && player && player.active) {
                    this.sniperAimTimer = BALANCE.enemies?.sniperAimFrames ?? 36;
                    this.sniperTargetX = player.x + player.width / 2;
                    this.sniperTargetY = player.y + player.height / 2;
                }
            }
        } else {
            if (this.movementPattern === 'sine') {
                const freq = this.behavior === 'swarm' ? 0.08 : 0.035;
                const amp = this.behavior === 'swarm' ? 2.6 : (this.type === 'heavy' ? 1.5 : 2);
                this.x += Math.sin(this.age * freq + this.sinePhase) * amp + this.speedX;
            } else {
                this.x += this.speedX;
            }
            this.y += this.speedY * scaleY;
        }

        if (this.y > gameCanvasHeight + 50 || this.x < -this.width - 60 || this.x > gameCanvasWidth + 60) {
            this.active = false;
        }

        if (this.behavior !== 'sniper' && this.behavior !== 'diver') {
            this.shootTimer--;
            if (this.shootTimer <= 0 && player && player.active) {
                this.shoot();
                this.shootTimer = this.shootInterval;
            }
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

    fireSniperShot() {
        if (!canEnemyFire(enemyBullets.length, 1, pacingState.intensity)) return;
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        const ang = Math.atan2(this.sniperTargetY - centerY, this.sniperTargetX - centerX);
        const spd = BALANCE.enemies?.sniperBulletSpeed ?? 6.5;
        enemyBullets.push(new Bullet(
            centerX - 6,
            centerY - 6,
            Math.cos(ang),
            Math.sin(ang),
            false,
            '#FF3B3B',
            12,
            spd,
            'rect'
        ));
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
        } else if (this.behavior === 'minelayer') {
            // Wormo Mine-Layer: drops slow-drifting hazard mines with gentle horizontal drift
            const mineSpd = BALANCE.enemies?.mineSpeedY ?? 0.55;
            const driftX = (Math.random() - 0.5) * 0.35;
            enemyBullets.push(new Bullet(
                centerX - 8,
                centerY - 8,
                driftX,
                1,
                false,
                '#FACC15',
                16,
                mineSpd,
                'circle'
            ));
        } else if (this.behavior === 'diver') {
            // Diver launch sparks: 2 flank shards angled slightly outward from the dive vector
            const baseAng = Math.atan2(this.diveVy || 1, this.diveVx || 0);
            [-0.38, 0.38].forEach(offset => {
                if (enemyBullets.length >= pacingState.bulletCap) return;
                const a = baseAng + offset;
                enemyBullets.push(new Bullet(
                    centerX - 5,
                    centerY - 5,
                    Math.cos(a),
                    Math.sin(a),
                    false,
                    '#FF8A3D',
                    10,
                    this.projectileSpeed,
                    'rect'
                ));
            });
        } else if (this.behavior === 'swarm') {
            // Swarm Cubert: single aimed shard so a 6-unit snake doesn't flood the screen
            const targetX = player.x + player.width / 2;
            const targetY = player.y + player.height / 2;
            const ang = Math.atan2(targetY - centerY, targetX - centerX);
            enemyBullets.push(new Bullet(
                centerX - 4,
                centerY - 4,
                Math.cos(ang),
                Math.sin(ang),
                false,
                this.projectileColor,
                9,
                this.projectileSpeed * 0.9,
                'rect'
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
