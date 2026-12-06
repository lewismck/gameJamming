import { BALANCE } from '../config/balance.js';
import { TIMINGS } from '../config/timings.js';
import { PALETTE } from '../config/palette.js';
import { EV } from '../core/events.js';
import { PHASE } from '../core/GameState.js';
import { randomSeed } from '../core/rng.js';
import { tileLabel } from '../core/grid/tiles.js';
import { getMoveTargets, previewMove, applyMove } from '../core/rules/movement.js';
import {
    getSwordTargets,
    getBashTargets,
    getFireballTargets,
    resolveSword,
    resolveBash,
    resolveFireball,
} from '../core/rules/combat.js';
import { runEnvironment } from '../core/rules/environment.js';
import { runEnemy } from '../core/rules/enemyTurn.js';
import { newRun, nextDungeon, isBossDepth } from '../core/rules/progression.js';
import { rollRelicChoices, grantRelic } from '../core/relics.js';
import { rollDescentChoices } from '../core/modifiers.js';
import { loadStats, recordRunResult } from './storage.js';

export const CTRL_STATE = Object.freeze({
    MENU: 'menu',
    PLAYER_INPUT: 'playerInput',
    RESOLVING: 'resolving',
    LEVEL_CLEAR: 'levelClear',
    PATH_CHOICE: 'pathChoice',
    RELIC_PICK: 'relicPick',
    VICTORY: 'victory',
    GAME_OVER: 'gameOver',
});

export class GameController {
    constructor({
        timeline,
        renderer,
        hud,
        overlays,
        tooltip,
        logView,
        portraitView = null,
        runOptions = {},
    }) {
        this.timeline = timeline;
        this.renderer = renderer;
        this.hud = hud;
        this.overlays = overlays;
        this.tooltip = tooltip;
        this.logView = logView;
        this.portraitView = portraitView;
        this.runOptions = runOptions;

        this.ctrlState = CTRL_STATE.MENU;
        this.mode = 'move';
        this.weapon = 'sword';
        this.selectedMove = null;
        this.selectedAttackTarget = null;
        this.validMoveTargets = [];
        this.validAttackTargets = [];

        this.state = this._createRunState();
        this.timeline.setHandlers(this._buildEventHandlers());
    }

    _createRunState(seedOverride = null) {
        const seed = seedOverride ?? this.runOptions.forcedSeed ?? randomSeed();
        return newRun({
            seed,
            balance: BALANCE,
            startDepth: this.runOptions.startDepth ?? 0,
            god: this.runOptions.god ?? false,
        });
    }

    init() {
        this.renderer.syncFromState(this.state);
        this.renderer.startLoop();
        this.portraitView?.startLoop?.();
        this._refreshTargetsAndRender();
        this.overlays.updateMenuStats(loadStats());
        this.overlays.setMenuVisible(true);
    }

    startGame() {
        if (this.ctrlState !== CTRL_STATE.MENU) return;
        this.overlays.setMenuVisible(false);
        this.logView.append('You descend into the dungeon...', 'stairs');
        this._enterPlayerInput();
    }

    returnToMainMenu() {
        this._resetRun(true);
    }

    descendAgain() {
        this._resetRun(false);
    }

    retrySameSeed() {
        this._resetRun(false, this.state.seed);
    }

    _resetRun(showMenu, seedOverride = null) {
        this.timeline.cancel();
        this.tooltip.hide();
        this.overlays.hideAll();
        this.mode = 'move';
        this.weapon = 'sword';
        this.selectedMove = null;
        this.selectedAttackTarget = null;
        this.state = this._createRunState(seedOverride);
        this.logView.reset();
        this.renderer.syncFromState(this.state);
        this.renderer.fx.transition?.fadeIn?.(250);

        if (showMenu) {
            this.ctrlState = CTRL_STATE.MENU;
            this._refreshTargetsAndRender();
            this.overlays.updateMenuStats(loadStats());
            this.overlays.setMenuVisible(true);
        } else {
            this.logView.append('You descend into the dungeon...', 'stairs');
            this._enterPlayerInput();
        }
    }

    toggleGameLog(show) {
        this.overlays.setLogVisible(show);
    }

    selectActionSlot(slot) {
        if (this.ctrlState !== CTRL_STATE.PLAYER_INPUT) return;

        if (slot === 'move') {
            if (this.mode !== 'move') {
                this.switchMode('move');
                return;
            }
            if (this.selectedMove) {
                this.confirmMove();
            }
            return;
        }

        if (slot === 'sword' || slot === 'bash' || slot === 'fireball') {
            if (slot === 'fireball' && this.state.player.fireballCharges <= 0) return;
            if (slot === 'bash' && this.state.player.bashUsed) return;
            if (this.mode !== 'attack') {
                this.mode = 'attack';
                this.weapon = slot;
                this.selectedMove = null;
                this.selectedAttackTarget = null;
                this.tooltip.hide();
                this._refreshTargetsAndRender();
                return;
            }
            this.handleWeaponClick(slot);
        }
    }

    switchMode(nextMode) {
        if (this.ctrlState !== CTRL_STATE.PLAYER_INPUT) return;
        if (this.mode === nextMode) return;
        this.mode = nextMode;
        this.selectedMove = null;
        this.selectedAttackTarget = null;
        this.tooltip.hide();
        this._refreshTargetsAndRender();
    }

    tapTile(x, y) {
        if (this.ctrlState !== CTRL_STATE.PLAYER_INPUT) return;
        this.tooltip.hide();

        if (this.mode === 'move' && this.state.player.hasActions()) {
            const isValid = this.validMoveTargets.some((t) => t.x === x && t.y === y);
            if (isValid) {
                if (this.selectedMove && this.selectedMove.to.x === x && this.selectedMove.to.y === y) {
                    this.confirmMove();
                    return;
                }
                const preview = previewMove(this.state, { x, y });
                if (preview) {
                    this.selectedMove = preview;
                    this.tooltip.showMovePreview(x, y, preview);
                    this._refreshTargetsAndRender();
                    return;
                }
            }
        } else if (this.mode === 'attack' && this.state.player.hasActions()) {
            const isValid = this.validAttackTargets.some((t) => t.x === x && t.y === y);
            if (isValid) {
                if (
                    this.selectedAttackTarget &&
                    this.selectedAttackTarget.x === x &&
                    this.selectedAttackTarget.y === y
                ) {
                    this.handleWeaponClick(this.weapon);
                    return;
                }
                this.selectedAttackTarget = { x, y };
                this._refreshTargetsAndRender();
                return;
            }
        }

        // Non-target tap -> brief info tooltip
        const enemy = this.state.enemyAt(x, y);
        if (enemy) {
            this.tooltip.showInfo(x, y, enemy.name);
            return;
        }
        const tile = this.state.grid.get(x, y);
        if (tile) {
            const label = tile.slimeTurns > 0 ? 'Slimed tile' : tileLabel(tile.type);
            this.tooltip.showInfo(x, y, label);
        }
    }

    async confirmMove() {
        if (this.ctrlState !== CTRL_STATE.PLAYER_INPUT || !this.selectedMove) return;
        const path = this.selectedMove.path;
        this._beginResolving();

        const events = applyMove(this.state, path);
        const completed = await this.timeline.play(events);
        if (!completed) return;

        if (events.some((e) => e.type === EV.EXIT_REACHED)) {
            await this._handleLevelClear();
            return;
        }
        if (this.state.over) {
            this._handleGameOver();
            return;
        }
        this.renderer.syncFromState(this.state);
        this._enterPlayerInput();
    }

    async handleWeaponClick(weaponType) {
        if (this.ctrlState !== CTRL_STATE.PLAYER_INPUT || this.mode !== 'attack') return;

        if (this.weapon !== weaponType) {
            this.weapon = weaponType;
            this.selectedAttackTarget = null;
            this.tooltip.hide();
            this._refreshTargetsAndRender();
            return;
        }

        if (!this.selectedAttackTarget) return;
        const target = { ...this.selectedAttackTarget };
        this._beginResolving();

        const events =
            this.weapon === 'sword'
                ? resolveSword(this.state, target)
                : this.weapon === 'bash'
                    ? resolveBash(this.state, target)
                    : resolveFireball(this.state, target);

        const completed = await this.timeline.play(events);
        if (!completed) return;

        if (this.state.over) {
            this._handleGameOver();
            return;
        }
        if (
            (this.weapon === 'bash' && this.state.player.bashUsed) ||
            (this.weapon === 'fireball' && this.state.player.fireballCharges <= 0)
        ) {
            this.mode = 'move';
            this.weapon = 'sword';
        }
        this.renderer.syncFromState(this.state);
        this._enterPlayerInput();
    }

    async endTurn() {
        if (this.ctrlState !== CTRL_STATE.PLAYER_INPUT) return;
        this._beginResolving();
        this.logView.append('You end your turn', 'hourglass');

        // 1. Environment Phase
        this.state.phase = PHASE.ENVIRONMENT;
        this.logView.append("It is now the environment's turn", 'warning');
        this._renderHudOnly();

        const envEvents = runEnvironment(this.state);
        if (!(await this.timeline.play(envEvents))) return;
        if (this.state.over) {
            this._handleGameOver();
            return;
        }

        if (!(await this.timeline.wait(TIMINGS.phaseMs))) return;

        // 2. Enemy Phase (one enemy at a time for visual clarity, bug B7)
        this.state.phase = PHASE.ENEMY;
        this.logView.append("It is now the enemy's turn", 'skull');
        this._renderHudOnly();

        const enemyQueue = [...this.state.enemies];
        for (const enemy of enemyQueue) {
            if (this.state.over) break;
            if (enemy.hp <= 0) continue;

            const evs = runEnemy(this.state, enemy);
            if (!(await this.timeline.play(evs))) return;
            if (this.state.over) break;

            const actedVisibly = evs.some(
                (e) => e.type === EV.ENEMY_MOVED || e.type === EV.BEAM || e.type === EV.MELEE,
            );
            if (actedVisibly && !(await this.timeline.wait(TIMINGS.enemyGapMs))) return;
        }

        if (this.state.over) {
            this._handleGameOver();
            return;
        }

        if (!(await this.timeline.wait(TIMINGS.phaseMs))) return;

        // 3. Back to Player (advance turn counter for pulsing floor hazards)
        this.state.turnNumber += 1;
        this.state.phase = PHASE.PLAYER;
        this.state.player.resetActions();
        this.renderer.syncFromState(this.state);
        this._enterPlayerInput();
    }

    async _handleLevelClear() {
        // Slaying the Floor 5 Arch-Lich opens Victory! (Once Endless begins, descend normally.)
        if (isBossDepth(this.state.dungeonsCleared, BALANCE) && !this.state.endlessMode) {
            this.ctrlState = CTRL_STATE.VICTORY;
            this._refreshTargetsAndRender();
            const floor = this.state.dungeonsCleared + 1;
            const { isNewBestFloor, isNewBestXp } = recordRunResult({
                floor,
                xp: this.state.player.xp,
                kills: this.state.player.killCount,
                victory: true,
            });
            this.overlays.showVictory({
                xp: this.state.player.xp,
                dungeonsCleared: this.state.dungeonsCleared,
                floor,
                kills: this.state.player.killCount,
                seed: this.state.seed,
                isNewBestXp,
                isNewBestFloor,
            });
            return;
        }

        const nextIsBoss = isBossDepth(this.state.dungeonsCleared + 1, BALANCE);
        this.ctrlState = CTRL_STATE.LEVEL_CLEAR;
        this.overlays.setLevelClearVisible(true, {
            xpAward: BALANCE.progression.levelXp,
            fireballAward: BALANCE.progression.fireballOnDescend,
            title: nextIsBoss
                ? `FLOOR ${this.state.dungeonsCleared + 2}: ARCH-LICH`
                : 'Dungeon Cleared',
        });
        this.renderer.fx.transition?.fadeOut?.(TIMINGS.levelFadeInMs);

        if (!(await this.timeline.wait(TIMINGS.levelFadeInMs))) return;

        this.overlays.setLevelClearVisible(false);
        if (nextIsBoss) {
            await this._descendWithModifier(null);
            return;
        }

        const choices = rollDescentChoices(this.state.rng, this.state);
        if (choices.length >= 2) {
            this.ctrlState = CTRL_STATE.PATH_CHOICE;
            this.overlays.showPathFork(this.state.dungeonsCleared + 2, choices, (id) =>
                this._descendWithModifier(id),
            );
            return;
        }
        await this._descendWithModifier(null);
    }

    continueEndless() {
        if (this.ctrlState !== CTRL_STATE.VICTORY) return;
        this.state.endlessMode = true;
        this.overlays.hideVictory();
        const choices = rollDescentChoices(this.state.rng, this.state);
        if (choices.length >= 2) {
            this.ctrlState = CTRL_STATE.PATH_CHOICE;
            this.overlays.showPathFork(this.state.dungeonsCleared + 2, choices, (id) =>
                this._descendWithModifier(id),
            );
            return;
        }
        this._descendWithModifier(null);
    }

    async _descendWithModifier(modifierId = null) {
        if (this.ctrlState === CTRL_STATE.RESOLVING || this.ctrlState === CTRL_STATE.PLAYER_INPUT) {
            return;
        }
        this.ctrlState = CTRL_STATE.RESOLVING;
        this.overlays.hidePathFork();

        const evs = nextDungeon(this.state, modifierId);
        for (const e of evs) {
            if (e.type === EV.LOG) this.logView.append(e.text, e.icon);
        }
        this.renderer.syncFromState(this.state);
        this._refreshTargetsAndRender();

        this.renderer.fx.transition?.fadeIn?.(TIMINGS.levelFadeOutMs);
        if (!(await this.timeline.wait(TIMINGS.levelFadeOutMs))) return;

        this._enterPlayerInput();
    }

    _handleGameOver() {
        this.ctrlState = CTRL_STATE.GAME_OVER;
        this._refreshTargetsAndRender();
        const floor = this.state.dungeonsCleared + 1;
        const { isNewBestFloor, isNewBestXp } = recordRunResult({
            floor,
            xp: this.state.player.xp,
            kills: this.state.player.killCount,
            victory: false,
        });
        this.overlays.showGameOver({
            xp: this.state.player.xp,
            dungeonsCleared: this.state.dungeonsCleared,
            floor,
            kills: this.state.player.killCount,
            seed: this.state.seed,
            isNewBestXp,
            isNewBestFloor,
        });
    }

    _beginResolving() {
        this.ctrlState = CTRL_STATE.RESOLVING;
        this.selectedMove = null;
        this.selectedAttackTarget = null;
        this.validMoveTargets = [];
        this.validAttackTargets = [];
        this.tooltip.hide();
        this._syncHighlights();
        this._renderHudOnly();
    }

    _enterPlayerInput() {
        if (!this.state.over && this.state.pendingRelicPicks > 0) {
            const choices = rollRelicChoices(this.state.rng, this.state.player.relics, 3);
            if (choices.length > 0) {
                this.ctrlState = CTRL_STATE.RELIC_PICK;
                this.validMoveTargets = [];
                this.validAttackTargets = [];
                this._syncHighlights();
                this._renderHudOnly();
                this.overlays.showRelicChoices(choices, (id) => this._pickRelic(id), {
                    guardMs: TIMINGS.relicCardGuardMs,
                });
                return;
            }
            this.state.pendingRelicPicks = 0;
        }
        this.ctrlState = CTRL_STATE.PLAYER_INPUT;
        this._refreshTargetsAndRender();
    }

    _pickRelic(relicId) {
        if (this.ctrlState !== CTRL_STATE.RELIC_PICK) return;
        const evs = grantRelic(this.state, relicId);
        for (const e of evs) {
            if (e.type === EV.LOG) this.logView.append(e.text, e.icon);
            else if (e.type === EV.RELIC_GAINED) {
                this.renderer.fx.floatingText?.spawnTile(
                    this.state.player.x,
                    this.state.player.y,
                    e.relic.name.toUpperCase(),
                    PALETTE.gold,
                );
                this.portraitView?.triggerGrin();
            }
        }
        this.overlays.hideRelicChoices();
        this._enterPlayerInput();
    }

    _refreshTargetsAndRender() {
        const canAct = this.ctrlState === CTRL_STATE.PLAYER_INPUT && this.state.phase === PHASE.PLAYER;
        if (canAct && this.state.player.hasActions()) {
            if (this.mode === 'move') {
                this.validMoveTargets = getMoveTargets(this.state);
                this.validAttackTargets = [];
            } else {
                this.validMoveTargets = [];
                this.validAttackTargets =
                    this.weapon === 'sword'
                        ? getSwordTargets(this.state)
                        : this.weapon === 'bash'
                            ? getBashTargets(this.state)
                            : getFireballTargets(this.state);
            }
        } else {
            this.validMoveTargets = [];
            this.validAttackTargets = [];
        }

        this._syncHighlights();
        this._renderHudOnly();
    }

    _syncHighlights() {
        this.renderer.setHighlights({
            moveTargets: this.validMoveTargets,
            attackTargets: this.validAttackTargets,
            selected: this.selectedMove?.to || this.selectedAttackTarget || null,
            path: this.selectedMove?.path || null,
        });
    }

    _renderHudOnly() {
        const canAct = this.ctrlState === CTRL_STATE.PLAYER_INPUT;
        this.portraitView?.setLowHp(this.state.player.hp <= 1);
        this.hud.render({
            state: this.state,
            mode: this.mode,
            weapon: this.weapon,
            canAct,
            hasMoveTarget: !!this.selectedMove,
            hasAttackTarget: !!this.selectedAttackTarget,
        });
    }

    _buildEventHandlers() {
        return {
            [EV.LOG]: (e) => {
                this.logView.append(e.text, e.icon);
            },
            [EV.PLAYER_MOVED]: async (e, ctx) => {
                this.renderer.tweenPlayerStep(e.from, e.to, TIMINGS.stepMs);
                this._renderHudOnly();
                await ctx.wait(TIMINGS.stepMs);
                if (!ctx.isCancelled()) this.renderer.stopPlayerTween(e.to);
            },
            [EV.ENEMY_MOVED]: async (e, ctx) => {
                const stepMs = Math.round(TIMINGS.stepMs * 0.75);
                let prev = e.from;
                for (const step of e.path) {
                    this.renderer.tweenEnemyStep(e.id, prev, step, stepMs);
                    await ctx.wait(stepMs);
                    if (ctx.isCancelled()) return;
                    this.renderer.stopEnemyTween(e.id, step);
                    prev = step;
                }
            },
            [EV.SLIME_TRAIL]: (e) => {
                if (e.replace) this.renderer.replaceAllSlimeTiles(e.tiles);
                else this.renderer.setSlimeTiles(e.tiles);
            },
            [EV.TILE_CHANGED]: (e) => {
                this.renderer.clearVisualChest(e.x, e.y);
                this.renderer.markFloorDirty();
            },
            [EV.SWORD_SWING]: (e) => {
                this.renderer.fx.particles?.burst(e.to.x, e.to.y, 'slash');
            },
            [EV.BASH]: async (e, ctx) => {
                this.renderer.fx.projectiles?.spawnMelee(e.from, e.to, TIMINGS.bashMs);
                this.renderer.fx.particles?.burst(e.to.x, e.to.y, 'hit');
                this.renderer.triggerShake(1.5, 120);
                this._renderHudOnly();
                await ctx.wait(TIMINGS.bashMs);
            },
            [EV.ENEMY_KNOCKED]: async (e, ctx) => {
                this.renderer.tweenEnemyStep(e.id, e.from, e.to, TIMINGS.knockbackMs);
                await ctx.wait(TIMINGS.knockbackMs);
                if (!ctx.isCancelled()) this.renderer.stopEnemyTween(e.id, e.to);
            },
            [EV.TELEGRAPH_CHANGED]: () => {
                this.renderer.syncTelegraphs(this.state);
            },
            [EV.ATTACK_ROLL]: async (e, ctx) => {
                if (this.renderer.fx.dice) {
                    await this.renderer.fx.dice.playRoll(e.roll, e.damage, ctx, { crit: !!e.crit });
                } else {
                    await ctx.wait(TIMINGS.diceSpinMs + TIMINGS.diceHoldMs);
                }
                if (!ctx.isCancelled()) {
                    if (e.damage === 0) {
                        this.renderer.fx.floatingText?.spawnTile(e.x, e.y, 'MISS', PALETTE.steel);
                    } else if (e.crit) {
                        this.renderer.fx.particles?.burst(e.x, e.y, 'hit');
                    }
                }
            },
            [EV.FIREBALL]: async (e, ctx) => {
                this.renderer.fx.projectiles?.spawnFireball(e.from, e.to, TIMINGS.fireballTravelMs);
                this._renderHudOnly();
                await ctx.wait(TIMINGS.fireballTravelMs);
            },
            [EV.BEAM]: async (e, ctx) => {
                this.renderer.fx.projectiles?.spawnBeam(e.from, e.to, TIMINGS.beamMs);
                await ctx.wait(TIMINGS.beamMs);
            },
            [EV.MELEE]: async (e, ctx) => {
                this.renderer.fx.projectiles?.spawnMelee(e.from, e.to, TIMINGS.meleeMs);
                await ctx.wait(TIMINGS.meleeMs);
            },
            [EV.SPIKES]: (e) => {
                this.renderer.fx.hazards?.triggerSpikes(e.tiles, TIMINGS.hazardMs);
            },
            [EV.FIRE_FLARE]: (e) => {
                this.renderer.fx.hazards?.triggerFire(e.tiles, TIMINGS.hazardMs);
            },
            [EV.DAMAGE]: (e) => {
                this.renderer.flashEntity(e.targetId);
                if (e.targetId !== 'player') {
                    const ent = this.state.entityById(e.targetId);
                    if (ent) this.renderer.updateVisualEnemyHp(e.targetId, ent.hp);
                }
                this.renderer.fx.particles?.burst(e.x, e.y, 'hit');
                this.renderer.fx.floatingText?.spawnTile(e.x, e.y, `-${e.amount}`, PALETTE.ember);
                if (e.targetId === 'player') {
                    this.hud.flashHealth();
                    this.portraitView?.triggerHurt();
                    this.renderer.triggerShake(2, 180);
                }
                this._renderHudOnly();
            },
            [EV.ENEMY_SPAWNED]: (e) => {
                this.renderer.addVisualEnemy(e.enemy);
                this.renderer.fx.particles?.burst(e.enemy.x, e.enemy.y, 'hit');
                this._renderHudOnly();
            },
            [EV.EXIT_UNLOCKED]: (e) => {
                this.renderer.setExitLocked(false);
                this.renderer.fx.particles?.burst(e.x, e.y, 'hit');
                this.renderer.triggerShake(2, 220);
                this.renderer.fx.floatingText?.spawnTile(e.x, e.y, 'UNLOCKED!', PALETTE.gold);
            },
            [EV.KILLED]: (e) => {
                this.renderer.removeVisualEnemy(e.targetId);
                this.renderer.fx.particles?.burst(e.x, e.y, 'skull');
                this.renderer.fx.floatingText?.spawnTile(e.x, e.y, `+${e.xp} XP`, PALETTE.gold);
                this.portraitView?.triggerGrin();
                this._renderHudOnly();
            },
            [EV.CHEST_OPENED]: (e) => {
                if (e.content === 'health') {
                    const txt = e.overflowXp > 0 ? `+${e.overflowXp} XP` : '+1 HP';
                    const col = e.overflowXp > 0 ? PALETTE.gold : PALETTE.slimeMid;
                    this.renderer.fx.floatingText?.spawnTile(e.x, e.y, txt, col);
                } else {
                    this.renderer.fx.floatingText?.spawnTile(e.x, e.y, '+1 FIRE', PALETTE.fire);
                }
                this.portraitView?.triggerGrin();
                this._renderHudOnly();
            },
            [EV.LEVEL_UP]: async (e, ctx) => {
                this.renderer.fx.particles?.burst(e.x, e.y, 'gold');
                this.renderer.fx.floatingText?.spawnTile(e.x, e.y, 'LEVEL UP!', PALETTE.gold);
                this.portraitView?.triggerGrin();
                this.hud.flashXp?.();
                this._renderHudOnly();
                await ctx.wait(TIMINGS.levelUpBeatMs);
            },
            [EV.NOTICE]: (e) => {
                const color =
                    e.text.includes('SLAM') || e.text.includes('CRIT')
                        ? PALETTE.gold
                        : e.text.includes('DISRUPT') || e.text.includes('SEALED')
                            ? PALETTE.ember
                            : PALETTE.steel;
                this.renderer.fx.floatingText?.spawnTile(e.x, e.y, e.text, color);
            },
        };
    }
}
