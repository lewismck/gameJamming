/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Import Verification', () => {
    it('can import Enemy', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        expect(Enemy).toBeDefined();
    });

    it('can import Player', async () => {
        const { Player } = await import('../js/classes/Player.js');
        expect(Player).toBeDefined();
    });

    it('can import Bullet', async () => {
        const { Bullet } = await import('../js/classes/Bullet.js');
        expect(Bullet).toBeDefined();
    });

    it('can import input', async () => {
        const { initTouchControls } = await import('../js/input.js');
        expect(initTouchControls).toBeDefined();
    });

    it('can import playerBulletCooldown from game.js', async () => {
        const { playerBulletCooldown } = await import('../js/game.js');
        expect(playerBulletCooldown).toBeDefined();
    });

    it('can import screenFlashDuration from game.js', async () => {
        const { screenFlashDuration } = await import('../js/game.js');
        expect(screenFlashDuration).toBeDefined();
    });

    it('can import drawInstructionIcons from game.js', async () => {
        const { drawInstructionIcons } = await import('../js/game.js');
        expect(drawInstructionIcons).toBeDefined();
    });

    it('can import bossPatterns', async () => {
        const { initBossState, checkBossPhaseTransition, updateBoss, executeBossPattern } = await import('../js/systems/bossPatterns.js');
        expect(initBossState).toBeDefined();
        expect(checkBossPhaseTransition).toBeDefined();
        expect(updateBoss).toBeDefined();
        expect(executeBossPattern).toBeDefined();
    });

    it('can import grazeBomb system', async () => {
        const { heckState, resetHeckState, evaluateGraze, triggerHeckBomb } = await import('../js/systems/grazeBomb.js');
        expect(heckState).toBeDefined();
        expect(resetHeckState).toBeDefined();
        expect(evaluateGraze).toBeDefined();
        expect(triggerHeckBomb).toBeDefined();
    });

    it('verifies all cross-module function calls in js/ modules have valid imports', async () => {
        const fs = await import('fs');
        const path = await import('path');

        const jsDir = path.resolve(__dirname, '../js');
        const STANDARD_GLOBALS = new Set([
            'Math', 'Date', 'Array', 'Object', 'String', 'Number', 'Boolean', 'RegExp', 'Map', 'Set',
            'Promise', 'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'JSON',
            'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'setTimeout', 'clearTimeout', 'setInterval',
            'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'console',
            'window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'location', 'history',
            'fetch', 'alert', 'confirm', 'prompt', 'Image', 'Audio', 'Event', 'CustomEvent', 'PointerEvent',
            'TouchEvent', 'KeyboardEvent', 'MouseEvent', 'btoa', 'atob', 'encodeURIComponent', 'decodeURIComponent',
            'Symbol', 'BigInt', 'eval', 'Function', 'Proxy', 'Reflect', 'callGeminiAPI'
        ]);

        function getJsFiles(dir) {
            let results = [];
            const list = fs.readdirSync(dir);
            for (const file of list) {
                const fullPath = path.join(dir, file);
                const stat = fs.statSync(fullPath);
                if (stat.isDirectory()) {
                    results = results.concat(getJsFiles(fullPath));
                } else if (file.endsWith('.js') && file !== 'utils.js') {
                    results.push(fullPath);
                }
            }
            return results;
        }

        const files = getJsFiles(jsDir);
        const allExports = new Map();

        // Pass 1: collect all exports
        for (const file of files) {
            const code = fs.readFileSync(file, 'utf8');
            const exports = new Set();
            for (const m of code.matchAll(/export\s+(?:function\*?|class|const|let|var)\s+([a-zA-Z0-9_$]+)/g)) {
                exports.add(m[1]);
            }
            for (const m of code.matchAll(/export\s*\{([^}]+)\}/g)) {
                for (const item of m[1].split(',')) {
                    const cleaned = item.trim().split(/\s+as\s+/).pop().trim();
                    if (cleaned) exports.add(cleaned);
                }
            }
            allExports.set(file, exports);
        }

        // Pass 2: verify every function call in every active module
        const missing = [];
        for (const file of files) {
            const code = fs.readFileSync(file, 'utf8');

            const imported = new Set();
            for (const m of code.matchAll(/import\s*\{([^}]+)\}\s*from/g)) {
                for (const item of m[1].split(',')) {
                    const cleaned = item.trim().split(/\s+as\s+/).pop().trim();
                    if (cleaned) imported.add(cleaned);
                }
            }
            for (const m of code.matchAll(/import\s+([a-zA-Z0-9_$]+)\s+from/g)) {
                imported.add(m[1]);
            }
            for (const m of code.matchAll(/import\s*\*\s*as\s+([a-zA-Z0-9_$]+)\s+from/g)) {
                imported.add(m[1]);
            }

            const declared = new Set();
            for (const m of code.matchAll(/(?:function\*?|class|const|let|var)\s+([a-zA-Z0-9_$]+)/g)) {
                declared.add(m[1]);
            }
            for (const m of code.matchAll(/function\s*[a-zA-Z0-9_$]*\s*\(([^)]*)\)/g)) {
                for (const p of m[1].split(',')) {
                    const paramName = p.trim().split('=')[0].trim();
                    if (paramName && /^[a-zA-Z0-9_$]+$/.test(paramName)) {
                        declared.add(paramName);
                    }
                }
            }

            // Strip single-line and multi-line comments
            const strippedCode = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

            const calls = strippedCode.matchAll(/(?<![.\w$])([a-zA-Z0-9_$]+)\s*\(/g);
            for (const c of calls) {
                const call = c[1];
                if (STANDARD_GLOBALS.has(call) || imported.has(call) || declared.has(call)) {
                    continue;
                }
                for (const [otherFile, exports] of allExports.entries()) {
                    if (otherFile !== file && exports.has(call)) {
                        const relSource = path.relative(jsDir, file);
                        const relExport = path.relative(jsDir, otherFile);
                        missing.push(`${relSource} calls '${call}' (exported by ${relExport}) but does not import it`);
                        break;
                    }
                }
            }
        }

        expect(missing).toEqual([]);
    });
});
