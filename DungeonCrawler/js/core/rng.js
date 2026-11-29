// Seeded PRNG (mulberry32) so dungeons and rolls are reproducible.

export function randomSeed() {
    return (Math.random() * 0x100000000) >>> 0;
}

/** Mix two integers into a new 32-bit seed (e.g. run seed + dungeon depth). */
export function deriveSeed(seed, salt) {
    let h = (seed ^ Math.imul(salt + 0x9e3779b9, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return (h ^ (h >>> 16)) >>> 0;
}

export function createRng(seed = randomSeed()) {
    let a = seed >>> 0;

    const next = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    return {
        seed: seed >>> 0,
        next,
        /** Integer in [0, max) */
        int: (max) => Math.floor(next() * max),
        chance: (p) => next() < p,
        pick: (arr) => arr[Math.floor(next() * arr.length)],
        shuffle(arr) {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(next() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        },
    };
}
