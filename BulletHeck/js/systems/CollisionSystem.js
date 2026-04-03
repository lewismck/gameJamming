import { Particle } from '../classes/Particle.js';
import { PAN_COLORS } from '../constants.js';

export class CollisionSystem {
    constructor(entityManager, statsManager) {
        this.em = entityManager;
        this.statsManager = statsManager;
    }

    checkCollisions(player) {
        this.em.playerBullets.forEach(bullet => {
            this.em.enemies.forEach(enemy => {
                if (bullet.isCollidingWith(enemy)) {
                    bullet.active = false;
                    enemy.takeDamage(bullet.damage);
                    this.statsManager.track('damageDealt', bullet.damage);
                }
            });
        });

        this.em.enemyBullets.forEach(bullet => {
            if (!bullet.active) return;

            if (player && player.active && !player.isExploding) {
                if (player.hasShield) {
                    const dx = (player.x + player.width / 2) - (bullet.x + bullet.width / 2);
                    const dy = (player.y + player.height / 2) - (bullet.y + bullet.height / 2);
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance < player.shieldRadius + bullet.width / 2) {
                        bullet.active = false;
                        for (let i = 0; i < 3; i++) {
                            this.em.particles.push(new Particle(bullet.x, bullet.y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, PAN_COLORS[Math.floor(Math.random() * PAN_COLORS.length)], 2, 10));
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

        if (player && player.active && !player.isExploding) {
            this.em.powerUps.forEach(powerUp => {
                if (player.isCollidingWith(powerUp)) {
                    powerUp.active = false;
                    this.statsManager.track('powerUpsCollected', 1);

                    // Particle Burst
                    for (let i = 0; i < 15; i++) {
                        this.em.particles.push(new Particle(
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
                    } else if (powerUp.type === 'beamWeapon') {
                        player.activateBeamPowerUp();
                    }
                }
            });

            if (player.hasBeamPowerUp && player.beamActive) {
                const startX = player.x + player.width / 2;
                const startY = player.y + player.height / 2;
                const beamLength = 2000;
                const endX = startX + Math.cos(player.beamAngle) * beamLength;
                const endY = startY + Math.sin(player.beamAngle) * beamLength;
                const beamWidth = 20;

                this.em.enemies.forEach(enemy => {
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
                        this.statsManager.track('damageDealt', 0.5);
                    }
                });
            }
        }
    }
}