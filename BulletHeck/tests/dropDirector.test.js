/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setupTestEnv } from './helpers/setupDom.js';
import { BALANCE, resetBalance } from '../js/balance.js';
import {
    dropDirectorState,
    resetDropDirector,
    stepDropDirector,
    triggerEmergencyMedkitWindow,
    computeDropWeights,
    evaluateEnemyDrop,
    computeBossDrops,
} from '../js/systems/dropDirector.js';

describe('Step 2 — Drop Director & Health Rework', () => {
    let game;
    let Player;
    let Enemy;
    let floatingText;

    beforeEach(async () => {
        setupTestEnv();
        resetBalance();
        resetDropDirector();
        game = await import('../js/game.js');
        ({ Player } = await import('../js/classes/Player.js'));
        ({ Enemy } = await import('../js/classes/Enemy.js'));
        floatingText = await import('../js/render/fx/floatingText.js');
    });

    afterEach(() => {
        resetBalance();
        resetDropDirector();
    });

    it('never assigns weight to healthBoost when player is at full HP', () => {
        const w = computeDropWeights({
            playerHealth: 3,
            playerMaxHealth: 3,
            hasShield: false,
            hasCurtainPowerUp: false,
            hasBeamPowerUp: false,
        });
        expect(w.healthBoost).toBe(0);
        expect(w.curtainShot).toBeGreaterThan(0);
        expect(w.beamWeapon).toBeGreaterThan(0);
        expect(w.shield).toBeGreaterThan(0);
    });

    it('reduces active weapon weight by x0.3 and sets shield weight to 0 when shielded', () => {
        const unpowered = computeDropWeights({
            playerHealth: 3,
            playerMaxHealth: 3,
            hasShield: false,
            hasCurtainPowerUp: false,
            hasBeamPowerUp: false,
        });
        const curtainActive = computeDropWeights({
            playerHealth: 3,
            playerMaxHealth: 3,
            hasShield: true,
            hasCurtainPowerUp: true,
            hasBeamPowerUp: false,
        });
        expect(curtainActive.shield).toBe(0);
        expect(curtainActive.curtainShot).toBeCloseTo(curtainActive.beamWeapon * 0.3, 5);
        expect(curtainActive.beamWeapon).toBeLessThan(unpowered.beamWeapon);
    });

    it('guarantees a drop by kill #28 (pityGuarantee) even if RNG always rolls 0.999', () => {
        let drops = 0;
        for (let i = 1; i <= 28; i++) {
            const d = evaluateEnemyDrop({
                enemyType: 'default',
                playerHealth: 3,
                playerMaxHealth: 3,
                rng: () => 0.999,
            });
            if (d.shouldDrop) {
                expect(i).toBe(28);
                drops++;
            }
        }
        expect(drops).toBe(1);
        expect(dropDirectorState.killsSinceLastDrop).toBe(0);
    });

    it('respects maxOnScreen pickup cap while still advancing the pity counter', () => {
        const activePowerUps = [{ active: true, type: 'shield' }, { active: true, type: 'curtainShot' }];
        const res = evaluateEnemyDrop({
            enemyType: 'heavy',
            playerHealth: 2,
            playerMaxHealth: 3,
            activePowerUps,
            rng: () => 0.0, // Would normally always succeed
        });
        expect(res.shouldDrop).toBe(false);
        expect(dropDirectorState.killsSinceLastDrop).toBe(1);
    });

    it('triggers an Emergency Medkit on the next kill within 8s after dropping to 1 HP, with a 40s cooldown and MEDKIT INBOUND callout', () => {
        game.initGame({ headless: true });
        floatingText.clearFloatingTexts();

        // Player starts at 3 HP; take two hits down to 1 HP
        game.player.invincibilityTimer = 0;
        game.player.takeDamage(1);
        game.player.invincibilityTimer = 0;
        game.player.takeDamage(1);
        expect(game.player.health).toBe(1);
        expect(dropDirectorState.emergencyActiveFrames).toBe(BALANCE.drops.emergencyWindowFrames);

        // Next enemy kill is guaranteed to drop a healthBoost even if RNG = 0.999
        const enemy = new Enemy(180, 180, 'default');
        game.enemies.push(enemy);
        enemy.takeDamage(999);

        expect(game.powerUps.length).toBe(1);
        expect(game.powerUps[0].type).toBe('healthBoost');
        expect(dropDirectorState.emergencyCooldownFrames).toBe(BALANCE.drops.emergencyCooldownFrames);

        const texts = floatingText.getActiveFloatingTexts().map(t => t.text);
        expect(texts).toContain('MEDKIT INBOUND!');

        // Retriggering while on cooldown is blocked
        expect(triggerEmergencyMedkitWindow()).toBe(false);
        for (let i = 0; i < BALANCE.drops.emergencyCooldownFrames; i++) {
            stepDropDirector();
        }
        expect(triggerEmergencyMedkitWindow()).toBe(true);
    });

    it('heals +1 HP without increasing max HP, and converts full-HP pickups into +500 OVERHEAL score', () => {
        game.initGame({ headless: true });
        const p = game.player;
        p.health = 2;

        const healRes = p.collectHealthPowerUp();
        expect(healRes.overheal).toBe(false);
        expect(p.health).toBe(3);

        // Collecting again at full HP (3/3) does NOT raise max HP to 4; awards overheal score instead
        const beforeScore = game.score;
        const overRes = p.collectHealthPowerUp();
        expect(overRes.overheal).toBe(true);
        expect(p.health).toBe(3);
        expect(game.score).toBe(beforeScore + BALANCE.drops.overhealScore);
    });

    it('computes structured boss loot (includes healthBoost only when player is hurt)', () => {
        const fullHpLoot = computeBossDrops({ playerHealth: 3, playerMaxHealth: 3 });
        expect(fullHpLoot).toHaveLength(3);
        expect(fullHpLoot).not.toContain('healthBoost');
        expect(fullHpLoot).toContain('shield');

        const hurtLoot = computeBossDrops({ playerHealth: 2, playerMaxHealth: 3 });
        expect(hurtLoot).toHaveLength(3);
        expect(hurtLoot).toContain('healthBoost');
        expect(hurtLoot).toContain('shield');
    });
});
