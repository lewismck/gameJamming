import { Enemy } from '../classes/Enemy.js';
import { PowerUp } from '../classes/PowerUp.js';
import { Star } from '../classes/Star.js';
import { Planet } from '../classes/Planet.js';
import { Particle } from '../classes/Particle.js';
import { 
    gameCanvasWidth, 
    gameCanvasHeight,
    heavyEnemySpawnChance, 
    FUN_PLANET_COLORS 
} from '../constants.js';

import { 
    enemies, playerBullets, enemyBullets, powerUps, particles, stars, planets 
} from '../game.js';

export class EntityManager {
    constructor() {
        // Use the shared arrays from game.js
        this.enemies = enemies;
        this.playerBullets = playerBullets;
        this.enemyBullets = enemyBullets;
        this.powerUps = powerUps;
        this.particles = particles;
        this.stars = stars;
        this.planets = planets;
    }

    reset() {
        // Clear the shared arrays
        this.enemies.length = 0;
        this.playerBullets.length = 0;
        this.enemyBullets.length = 0;
        this.powerUps.length = 0;
        this.particles.length = 0;
        this.stars.length = 0;
        this.planets.length = 0;
    }

    addPlayerBullet(bullet) { this.playerBullets.push(bullet); }
    addEnemyBullet(bullet) { this.enemyBullets.push(bullet); }
    addParticle(particle) { this.particles.push(particle); }
    
    spawnBoss() {
        const x = gameCanvasWidth / 2 - 40;
        const y = -80;
        this.enemies.push(new Enemy(x, y, 'boss'));
    }

    spawnEnemy(bossActive) {
        if (bossActive) return;
        const x = Math.random() * (gameCanvasWidth - 40);
        const y = -40;
        const enemyType = Math.random() < heavyEnemySpawnChance ? 'heavy' : 'default';
        this.enemies.push(new Enemy(x, y, enemyType));
    }

    spawnRandomShieldPowerUp(player) {
        const existingShieldPowerUp = this.powerUps.find(p => p.type === 'shield');
        if (player && !player.hasShield && !existingShieldPowerUp) {
            const x = Math.random() * (gameCanvasWidth - 20) + 10;
            const y = Math.random() * (gameCanvasHeight / 2) + 50;
            this.powerUps.push(new PowerUp(x, y, 'shield'));
        }
    }

    spawnStar() {
        const x = Math.random() * gameCanvasWidth;
        const y = -10;
        const size = Math.random() * 2 + 0.5;
        const speed = Math.random() * 1 + 0.5;
        const color = Math.random() < 0.7 ? 'white' : '#FFD700';
        this.stars.push(new Star(x, y, size, speed, color));
    }

    spawnPlanet() {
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

        this.planets.push(new Planet(x - radius, y, radius, speed, color, hasRings, finalRingColor));
    }

    updateAll(player) {
        if (player && (player.active || player.isExploding)) player.update();

        [this.stars, this.planets, this.playerBullets, this.enemyBullets, this.enemies, this.particles, this.powerUps].forEach(arr => {
            arr.forEach(obj => obj.update());
            for (let i = arr.length - 1; i >= 0; i--) {
                if (!arr[i].active) {
                    arr.splice(i, 1);
                }
            }
        });
    }

    drawAll(ctx, player) {
        this.stars.forEach(star => star.draw(ctx));
        this.planets.forEach(planet => planet.draw(ctx));

        if (player && (player.active || player.isExploding)) player.draw(ctx);
        this.enemies.forEach(enemy => enemy.draw(ctx));
        this.playerBullets.forEach(bullet => bullet.draw(ctx));
        this.enemyBullets.forEach(bullet => bullet.draw(ctx));
        this.particles.forEach(particle => particle.draw(ctx));
        this.powerUps.forEach(powerUp => powerUp.draw(ctx));
    }
}