export const PALETTE = {
    ink: '#07070a',
    inkDeep: '#040406',
    phosphor: '#7dffcf',
    cyan: '#00e5ff',
    magenta: '#ff2e88',
    amber: '#ffb347',
    sickGreen: '#9dff3a',
    violet: '#b967ff',
    danger: '#ff334b',
    gold: '#ffd866',
    bone: '#ece6d8',
    metalDark: '#1a1824',
    metalMid: '#2d293d',
    metalLight: '#595273'
};

export const ROW_COLORS = [
    { base: '#ff2e88', hi: '#ff85b8', lo: '#7a0d3c', glow: 'rgba(255, 46, 136, 0.42)' },
    { base: '#ffb347', hi: '#ffd699', lo: '#804d0a', glow: 'rgba(255, 179, 71, 0.40)' },
    { base: '#9dff3a', hi: '#ceff99', lo: '#3d7308', glow: 'rgba(157, 255, 58, 0.38)' },
    { base: '#00e5ff', hi: '#99f5ff', lo: '#005f73', glow: 'rgba(0, 229, 255, 0.42)' },
    { base: '#b967ff', hi: '#dcb3ff', lo: '#4d1980', glow: 'rgba(185, 103, 255, 0.40)' }
];

export const SPECIAL_COLORS = {
    bomb: { base: '#ff334b', hi: '#ff8a98', lo: '#6e0916', glow: 'rgba(255, 51, 75, 0.55)' },
    bonusLife: { base: '#7dffcf', hi: '#c9ffeb', lo: '#17664a', glow: 'rgba(125, 255, 207, 0.50)' },
    bonusPoints: { base: '#ffd866', hi: '#fff0b8', lo: '#806008', glow: 'rgba(255, 216, 102, 0.50)' },
    multiball: { base: '#00e5ff', hi: '#b8f9ff', lo: '#005b66', glow: 'rgba(0, 229, 255, 0.55)' }
};

export function getBrickPalette(row, brick) {
    if (brick) {
        if (brick.isBomb) return SPECIAL_COLORS.bomb;
        if (brick.isBonus) {
            return brick.bonusType === 'LIFE' ? SPECIAL_COLORS.bonusLife : SPECIAL_COLORS.bonusPoints;
        }
        if (brick.isMultiball) return SPECIAL_COLORS.multiball;
    }
    return ROW_COLORS[Math.abs(row) % ROW_COLORS.length];
}

export function getBallHeatColor(combo = 0) {
    if (combo >= 12) {
        return { core: '#fff0f6', halo: '#ff2e88', trail: 'rgba(255, 46, 136, 0.55)' };
    }
    if (combo >= 6) {
        return { core: '#fff8e6', halo: '#ffb347', trail: 'rgba(255, 179, 71, 0.52)' };
    }
    if (combo >= 3) {
        return { core: '#eaffff', halo: '#00e5ff', glow: '#00e5ff', trail: 'rgba(0, 229, 255, 0.48)' };
    }
    return { core: '#ffffff', halo: '#7dffcf', trail: 'rgba(125, 255, 207, 0.42)' };
}
