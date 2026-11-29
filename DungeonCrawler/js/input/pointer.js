import { clientToTile } from '../render/layout.js';

/**
 * Bind pointer input (touch + mouse) on the board canvas to tile clicks and hover.
 */
export function bindBoardPointer(canvas, getLayout, { onTapTile, onHoverTile }) {
    const resolveTile = (e) => {
        const rect = canvas.getBoundingClientRect();
        return clientToTile(e.clientX, e.clientY, rect, getLayout());
    };

    const handleClick = (e) => {
        const tile = resolveTile(e);
        if (tile) onTapTile(tile.x, tile.y);
    };

    const handleMove = (e) => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        onHoverTile(resolveTile(e));
    };

    const handleLeave = () => onHoverTile(null);

    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('pointermove', handleMove);
    canvas.addEventListener('pointerleave', handleLeave);

    return () => {
        canvas.removeEventListener('click', handleClick);
        canvas.removeEventListener('pointermove', handleMove);
        canvas.removeEventListener('pointerleave', handleLeave);
    };
}
