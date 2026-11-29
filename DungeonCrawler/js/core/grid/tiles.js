// Data-driven tile registry. Adding a tile = one entry here + one art function.
export const TILE = Object.freeze({
    FLOOR: 'floor',
    WALL: 'wall',
    SPIKE_WALL: 'spikeWall',
    FIRE_PIT: 'firePit',
    CHEST: 'chest',
    START: 'start',
    EXIT: 'exit',
});

export const TILE_DEFS = Object.freeze({
    [TILE.FLOOR]: { walkable: true, blocksLOS: false, label: 'Floor' },
    [TILE.WALL]: { walkable: false, blocksLOS: true, label: 'Wall' },
    [TILE.SPIKE_WALL]: { walkable: false, blocksLOS: true, label: 'Spike Wall', hazard: 'spikes' },
    [TILE.FIRE_PIT]: { walkable: true, blocksLOS: false, label: 'Fire Pit', hazard: 'fire' },
    [TILE.CHEST]: { walkable: true, blocksLOS: false, label: 'Chest' },
    [TILE.START]: { walkable: true, blocksLOS: false, label: 'Start' },
    [TILE.EXIT]: { walkable: true, blocksLOS: false, label: 'Exit' },
});

export const isWalkableType = (type) => TILE_DEFS[type].walkable;
export const blocksLOSType = (type) => TILE_DEFS[type].blocksLOS;
export const tileLabel = (type) => TILE_DEFS[type].label;
