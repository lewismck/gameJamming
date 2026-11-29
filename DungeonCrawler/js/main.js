import { Timeline } from './app/Timeline.js';
import { GameController } from './app/GameController.js';
import { CanvasRenderer } from './render/CanvasRenderer.js';
import { bindBoardPointer } from './input/pointer.js';
import { Hud } from './ui/hud.js';
import { Overlays } from './ui/overlays.js';
import { Tooltip } from './ui/tooltip.js';
import { GameLogView } from './ui/gameLogView.js';

window.addEventListener('DOMContentLoaded', () => {
    const boardCanvas = document.getElementById('board');
    const boardWrap = document.getElementById('board-wrap');

    const renderer = new CanvasRenderer(boardCanvas, boardWrap);
    const timeline = new Timeline();
    const hud = new Hud();
    const overlays = new Overlays();
    const tooltip = new Tooltip(boardWrap, boardCanvas, () => renderer.layout);
    const logView = new GameLogView();

    const controller = new GameController({
        timeline,
        renderer,
        hud,
        overlays,
        tooltip,
        logView,
    });

    hud.bind({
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
        onDescendAgain: () => controller.descendAgain(),
        onOpenLog: () => controller.toggleGameLog(true),
    });

    bindBoardPointer(boardCanvas, () => renderer.layout, {
        onTapTile: (x, y) => controller.tapTile(x, y),
        onHoverTile: (tile) => renderer.setHoverTile(tile),
    });

    controller.init();
});
