import { DIRS8 } from './Grid.js';

const key = (x, y, cols) => y * cols + x;

/**
 * Breadth-first reachable tiles (8-way). Start tile excluded.
 * @returns {{x:number,y:number,dist:number}[]}
 */
export function reachable(grid, from, maxDist, isBlocked = (x, y) => !grid.isWalkable(x, y)) {
    const out = [];
    const seen = new Set([key(from.x, from.y, grid.cols)]);
    const queue = [{ x: from.x, y: from.y, dist: 0 }];
    for (let i = 0; i < queue.length; i++) {
        const cur = queue[i];
        if (cur.dist > 0) out.push(cur);
        if (cur.dist >= maxDist) continue;
        for (const [dx, dy] of DIRS8) {
            const nx = cur.x + dx;
            const ny = cur.y + dy;
            const k = key(nx, ny, grid.cols);
            if (!grid.inBounds(nx, ny) || seen.has(k) || isBlocked(nx, ny)) continue;
            seen.add(k);
            queue.push({ x: nx, y: ny, dist: cur.dist + 1 });
        }
    }
    return out;
}

/**
 * Shortest 8-way path, excluding the start tile, including the target.
 * @returns {{x:number,y:number}[] | null}
 */
export function findPath(grid, from, to, isBlocked = (x, y) => !grid.isWalkable(x, y)) {
    if (from.x === to.x && from.y === to.y) return [];
    const startK = key(from.x, from.y, grid.cols);
    const parent = new Map([[startK, -1]]);
    const queue = [startK];
    const targetK = key(to.x, to.y, grid.cols);

    for (let i = 0; i < queue.length; i++) {
        const k = queue[i];
        if (k === targetK) {
            const path = [];
            let c = k;
            while (c !== startK) {
                path.push({ x: c % grid.cols, y: Math.floor(c / grid.cols) });
                c = parent.get(c);
            }
            return path.reverse();
        }
        const x = k % grid.cols;
        const y = Math.floor(k / grid.cols);
        for (const [dx, dy] of DIRS8) {
            const nx = x + dx;
            const ny = y + dy;
            if (!grid.inBounds(nx, ny)) continue;
            const nk = key(nx, ny, grid.cols);
            if (parent.has(nk) || isBlocked(nx, ny)) continue;
            parent.set(nk, k);
            queue.push(nk);
        }
    }
    return null;
}
