import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BALANCE } from '../js/config/balance.js';
import { PHASE } from '../js/core/GameState.js';
import { newRun } from '../js/core/rules/progression.js';
import { Hud } from '../js/ui/hud.js';
import { Tooltip } from '../js/ui/tooltip.js';
import { GameLogView } from '../js/ui/gameLogView.js';
import { Overlays } from '../js/ui/overlays.js';

function walkJs(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walkJs(full));
        else if (entry.name.endsWith('.js')) out.push(full);
    }
    return out;
}

function loadIndexDom() {
    const html = fs.readFileSync(path.resolve(import.meta.dirname, '../index.html'), 'utf8');
    document.documentElement.innerHTML = html;
    return document;
}

describe('UI & zero-emoji checks', () => {
    it('contains zero Unicode emojis across js/, css/, and index.html', () => {
        const root = path.resolve(import.meta.dirname, '..');
        const files = [
            path.join(root, 'index.html'),
            path.join(root, 'css/ui.css'),
            ...walkJs(path.join(root, 'js')),
        ];
        for (const f of files) {
            const content = fs.readFileSync(f, 'utf8');
            const matches = content.match(/\p{Extended_Pictographic}/gu) || [];
            expect(matches, `Unexpected emoji in ${f}: ${matches.join(',')}`).toEqual([]);
        }
    });

    it('renders L2 hotbar, pixel vitals, phase herald, and End Turn pulse cleanly', () => {
        const doc = loadIndexDom();
        const hud = new Hud(doc);
        const onSelectSlot = vi.fn();
        hud.bind({ onSelectSlot, onEndTurn: vi.fn(), onOpenLog: vi.fn() });

        const state = newRun({ seed: 42, balance: BALANCE });
        state.player.hp = 3;
        state.player.fireballCharges = 0;

        hud.render({
            state,
            mode: 'move',
            weapon: 'sword',
            canAct: true,
            hasMoveTarget: true,
            hasAttackTarget: false,
        });

        expect(doc.getElementById('depth-badge').textContent).toContain('FL 1');
        expect(doc.getElementById('turn-display').textContent).toContain('YOUR TURN');
        expect(doc.getElementById('health-display').querySelectorAll('svg')).toHaveLength(6);
        expect(doc.getElementById('ap-display').querySelectorAll('svg')).toHaveLength(3);
        expect(doc.getElementById('move-btn').classList.contains('selected-slot')).toBe(true);
        expect(doc.getElementById('move-btn').classList.contains('ready-confirm')).toBe(true);
        expect(doc.getElementById('bash-btn').disabled).toBe(false);
        expect(doc.getElementById('fireball-btn').disabled).toBe(true);

        doc.getElementById('attack-btn').click();
        expect(onSelectSlot).toHaveBeenCalledWith('sword');
        doc.getElementById('bash-btn').click();
        expect(onSelectSlot).toHaveBeenCalledWith('bash');

        // 0 AP highlights End Turn; used Bash marks 'Used'; Relic Shelf supports tap-to-inspect
        state.player.actions = 0;
        state.player.bashUsed = true;
        state.player.relics = ['luckyDie'];
        state.phase = PHASE.ENEMY;
        hud.render({
            state,
            mode: 'move',
            weapon: 'sword',
            canAct: true,
            hasMoveTarget: false,
            hasAttackTarget: false,
        });
        expect(doc.getElementById('turn-display').textContent).toContain('ENEMIES!');
        expect(doc.getElementById('bash-btn').textContent).toContain('Used');
        expect(doc.getElementById('end-turn-btn').classList.contains('end-turn-btn-highlight')).toBe(true);
        expect(doc.getElementById('relic-shelf').classList.contains('hidden')).toBe(false);

        doc.querySelector('#relic-shelf .relic-pip').click();
        expect(doc.querySelector('#relic-shelf .relic-inspect').textContent).toContain('Roll with advantage!');
        doc.querySelector('#relic-shelf .relic-pip').click();
        expect(doc.querySelector('#relic-shelf .relic-inspect')).toBeNull();

        // Swift Greaves Turn 1 displays 4 AP pips when actions exceed maxActions
        state.player.actions = 4;
        hud.render({
            state,
            mode: 'move',
            weapon: 'sword',
            canAct: true,
            hasMoveTarget: false,
            hasAttackTarget: false,
        });
        expect(doc.getElementById('ap-display').querySelectorAll('svg')).toHaveLength(4);
    });

    it('renders pixel SVG icons in Tooltip, GameLogView, and Overlays without altering titles', () => {
        const doc = loadIndexDom();
        expect(doc.querySelector('h1').textContent).toBe('Dungeon Descender');
        expect(doc.querySelector('#game-log-overlay h2').textContent).toBe('Game Log');

        const wrap = doc.getElementById('board-wrap');
        const canvas = doc.getElementById('board');
        const tip = new Tooltip(wrap, canvas, () => ({
            cols: 9,
            rows: 11,
            tilePx: 16,
            framePx: 8,
            logicalW: 160,
            logicalH: 192,
        }), doc);
        tip.showMovePreview(2, 3, { cost: 2, damage: 1, fatalFire: true, spikeDanger: false });
        expect(doc.getElementById('board-tooltip').textContent).toContain('2 steps');
        expect(doc.getElementById('board-tooltip').textContent).toContain('+1 dmg');
        expect(doc.getElementById('board-tooltip').textContent).toContain('FATAL!');
        expect(doc.getElementById('board-tooltip').querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);

        const logView = new GameLogView(doc);
        logView.append('You killed Gremlin', 'skull');
        const entries = doc.querySelectorAll('#game-log-content .log-entry');
        expect(entries).toHaveLength(1);
        expect(entries[0].querySelector('svg')).not.toBeNull();
        expect(entries[0].textContent).toContain('You killed Gremlin');

        const overlays = new Overlays(doc);
        overlays.updateMenuStats({ bestFloor: 4, bestXp: 350, victories: 1, runsPlayed: 2 });
        expect(doc.getElementById('menu-best-stats').classList.contains('hidden')).toBe(false);
        expect(doc.getElementById('menu-best-stats').textContent).toContain('350');

        overlays.setLevelClearVisible(true, { xpAward: 0, fireballAward: 1 });
        expect(doc.getElementById('level-clear-rewards').textContent).toContain('+1');
        expect(doc.getElementById('level-clear-rewards').textContent).not.toContain('XP BONUS');

        vi.useFakeTimers();
        const onPickRelic = vi.fn();
        overlays.showRelicChoices(
            [{ id: 'luckyDie', name: 'Lucky Die', desc: 'Roll with advantage!', icon: 'die' }],
            onPickRelic,
            { guardMs: 320 },
        );
        expect(doc.getElementById('relic-pick-overlay').classList.contains('active')).toBe(true);
        expect(doc.getElementById('relic-pick-overlay').classList.contains('guarding')).toBe(true);
        doc.querySelector('#relic-choices .relic-card').click();
        expect(onPickRelic).not.toHaveBeenCalled();
        vi.advanceTimersByTime(350);
        expect(doc.getElementById('relic-pick-overlay').classList.contains('guarding')).toBe(false);
        doc.querySelector('#relic-choices .relic-card').click();
        expect(onPickRelic).toHaveBeenCalledWith('luckyDie');
        vi.useRealTimers();

        const onPickPath = vi.fn();
        overlays.showPathFork(
            2,
            [
                { id: 'vault', name: 'Treasure Vault', icon: 'chest', rewardTag: '2 CHESTS', riskTag: '+2 SPIKES' },
                { id: 'foundry', name: 'Ember Foundry', icon: 'fire', rewardTag: '2X KILL XP', riskTag: 'EXTRA LAVA' },
            ],
            onPickPath,
        );
        expect(doc.getElementById('path-fork-overlay').classList.contains('active')).toBe(true);
        expect(doc.getElementById('path-fork-sub').textContent).toContain('Floor 2');
        doc.querySelector('#path-fork-choices .door-card').click();
        expect(onPickPath).toHaveBeenCalledWith('vault');

        overlays.showGameOver({ xp: 240, dungeonsCleared: 2, kills: 7, seed: 4242, isNewBestXp: true });
        expect(doc.getElementById('game-over-stats').textContent).toContain('240');
        expect(doc.getElementById('game-over-banner').classList.contains('hidden')).toBe(false);
        expect(doc.getElementById('game-over-seed').textContent).toContain('4242');

        const onEndless = vi.fn();
        overlays.bind({ onEndless });
        overlays.showVictory({ xp: 820, dungeonsCleared: 4, floor: 5, kills: 19, seed: 777, isNewBestFloor: true });
        expect(doc.getElementById('victory-overlay').classList.contains('active')).toBe(true);
        expect(doc.getElementById('victory-stats').textContent).toContain('820');
        expect(doc.getElementById('victory-crown').querySelector('svg')).not.toBeNull();
        doc.getElementById('endless-btn').click();
        expect(onEndless).toHaveBeenCalled();
    });
});
