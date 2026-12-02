import { Timeline } from './app/Timeline.js';
import { GameController } from './app/GameController.js';
import { CanvasRenderer } from './render/CanvasRenderer.js';
import { ParticleSystem } from './render/fx/particles.js';
import { FloatingTextSystem } from './render/fx/floatingText.js';
import { ProjectileSystem } from './render/fx/projectiles.js';
import { HazardFxSystem } from './render/fx/hazards.js';
import { DiceOverlay } from './render/fx/dice.js';
import { LightingLayer } from './render/fx/lighting.js';
import { TransitionEffect } from './render/fx/transition.js';
import { parseDebugFlags, drawGallery } from './debug.js';
import { bindBoardPointer } from './input/pointer.js';
import { Hud } from './ui/hud.js';
import { Overlays } from './ui/overlays.js';
import { Tooltip } from './ui/tooltip.js';
import { GameLogView } from './ui/gameLogView.js';
import { PortraitView } from './ui/portraitView.js';

window.addEventListener('DOMContentLoaded', () => {
    const flags = parseDebugFlags();
    const boardCanvas = document.getElementById('board');
    const boardWrap = document.getElementById('board-wrap');

    const renderer = new CanvasRenderer(boardCanvas, boardWrap, {
        lightingEnabled: flags.lightingEnabled,
        debugGrid: flags.debugGrid,
        gallery: flags.gallery,
    });

    const particles = new ParticleSystem();
    renderer.attachFx({
        particles,
        floatingText: new FloatingTextSystem(),
        projectiles: new ProjectileSystem(particles),
        hazards: new HazardFxSystem(),
        dice: new DiceOverlay(),
        lighting: new LightingLayer(),
        transition: new TransitionEffect(),
        galleryOverlay: drawGallery,
    });

    const timeline = new Timeline();
    const hud = new Hud();
    const overlays = new Overlays();
    const tooltip = new Tooltip(boardWrap, boardCanvas, () => renderer.layout);
    const logView = new GameLogView();
    const portraitView = new PortraitView();

    const controller = new GameController({
        timeline,
        renderer,
        hud,
        overlays,
        tooltip,
        logView,
        portraitView,
        runOptions: {
            forcedSeed: flags.forcedSeed,
            startDepth: flags.startDepth,
            god: flags.god,
        },
    });

    hud.bind({
        onSelectSlot: (slot) => controller.selectActionSlot(slot),
        onConfirmMove: () => controller.confirmMove(),
        onWeaponClick: (w) => controller.handleWeaponClick(w),
        onEndTurn: () => controller.endTurn(),
        onOpenLog: () => controller.toggleGameLog(true),
        onSwitchMode: (m) => controller.switchMode(m),
    });

    overlays.bind({
        onStart: () => controller.startGame(),
        onCloseLog: () => controller.toggleGameLog(false),
        onMainMenu: () => controller.returnToMainMenu(),
        onRetrySeed: () => controller.retrySameSeed(),
        onDescendAgain: () => controller.descendAgain(),
        onOpenLog: () => controller.toggleGameLog(true),
        onEndless: () => controller.continueEndless(),
        onVictoryNewRun: () => controller.descendAgain(),
        onVictoryMenu: () => controller.returnToMainMenu(),
    });

    bindBoardPointer(boardCanvas, () => renderer.layout, {
        onTapTile: (x, y) => controller.tapTile(x, y),
        onHoverTile: (tile) => renderer.setHoverTile(tile),
    });

    controller.init();
    if (flags.gallery) {
        overlays.hideAll();
    }
});
