// Crisp 12x12 pixel-art inline SVG icons strictly using PALETTE colours (zero emojis).
function pxSvg(size, rects) {
    return `<svg class="px-icon" width="${size}" height="${size}" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

export const ICONS = Object.freeze({
    heartFull: pxSvg(
        13,
        `<rect x="2" y="2" width="3" height="2" fill="#be2633"/>
        <rect x="7" y="2" width="3" height="2" fill="#be2633"/>
        <rect x="1" y="3" width="10" height="3" fill="#be2633"/>
        <rect x="2" y="6" width="8" height="2" fill="#be2633"/>
        <rect x="4" y="8" width="4" height="2" fill="#be2633"/>
        <rect x="5" y="10" width="2" height="1" fill="#be2633"/>
        <rect x="2" y="3" width="2" height="1" fill="#ffffff"/>
        <rect x="2" y="4" width="1" height="1" fill="#e6482e"/>`,
    ),
    heartEmpty: pxSvg(
        13,
        `<rect x="2" y="2" width="3" height="1" fill="#5a4e66"/>
        <rect x="7" y="2" width="3" height="1" fill="#5a4e66"/>
        <rect x="1" y="3" width="1" height="3" fill="#5a4e66"/>
        <rect x="10" y="3" width="1" height="3" fill="#5a4e66"/>
        <rect x="5" y="3" width="2" height="1" fill="#5a4e66"/>
        <rect x="2" y="6" width="1" height="2" fill="#5a4e66"/>
        <rect x="9" y="6" width="1" height="2" fill="#5a4e66"/>
        <rect x="3" y="8" width="2" height="1" fill="#5a4e66"/>
        <rect x="7" y="8" width="2" height="1" fill="#5a4e66"/>
        <rect x="5" y="9" width="2" height="2" fill="#5a4e66"/>`,
    ),
    apFull: pxSvg(
        12,
        `<rect x="5" y="1" width="2" height="1" fill="#ffffff"/>
        <rect x="4" y="2" width="4" height="2" fill="#5b6ee1"/>
        <rect x="3" y="4" width="6" height="4" fill="#5b6ee1"/>
        <rect x="4" y="8" width="4" height="2" fill="#5b6ee1"/>
        <rect x="5" y="10" width="2" height="1" fill="#2b365a"/>
        <rect x="5" y="3" width="1" height="3" fill="#ffffff"/>`,
    ),
    apEmpty: pxSvg(
        12,
        `<rect x="5" y="1" width="2" height="1" fill="#5a4e66"/>
        <rect x="4" y="2" width="4" height="2" fill="#2a1d2e"/>
        <rect x="3" y="4" width="6" height="4" fill="#2a1d2e"/>
        <rect x="4" y="8" width="4" height="2" fill="#2a1d2e"/>
        <rect x="5" y="10" width="2" height="1" fill="#5a4e66"/>`,
    ),
    boot: pxSvg(
        13,
        `<rect x="3" y="2" width="4" height="5" fill="#b86f32"/>
        <rect x="3" y="2" width="4" height="1" fill="#f4b41b"/>
        <rect x="3" y="7" width="7" height="3" fill="#b86f32"/>
        <rect x="2" y="10" width="8" height="1" fill="#140c1c"/>
        <rect x="4" y="4" width="1" height="3" fill="#e8dcc4"/>`,
    ),
    sword: pxSvg(
        13,
        `<rect x="8" y="1" width="3" height="2" fill="#ffffff"/>
        <rect x="7" y="2" width="2" height="2" fill="#c7cfdd"/>
        <rect x="5" y="4" width="3" height="3" fill="#c7cfdd"/>
        <rect x="4" y="5" width="2" height="2" fill="#7b8aa6"/>
        <rect x="2" y="6" width="5" height="1" fill="#f4b41b"/>
        <rect x="5" y="7" width="1" height="3" fill="#f4b41b"/>
        <rect x="2" y="9" width="2" height="2" fill="#b86f32"/>`,
    ),
    shield: pxSvg(
        13,
        `<rect x="2" y="1" width="8" height="2" fill="#c7cfdd"/>
        <rect x="2" y="3" width="8" height="4" fill="#b86f32"/>
        <rect x="3" y="7" width="6" height="2" fill="#6b4a32"/>
        <rect x="4" y="9" width="4" height="2" fill="#7b8aa6"/>
        <rect x="5" y="4" width="2" height="2" fill="#f4b41b"/>
        <rect x="2" y="3" width="1" height="4" fill="#c7cfdd"/>
        <rect x="9" y="3" width="1" height="4" fill="#c7cfdd"/>`,
    ),
    fire: pxSvg(
        13,
        `<rect x="5" y="1" width="2" height="2" fill="#e6482e"/>
        <rect x="4" y="3" width="4" height="2" fill="#f47e1b"/>
        <rect x="3" y="5" width="6" height="4" fill="#f47e1b"/>
        <rect x="4" y="6" width="4" height="3" fill="#f4b41b"/>
        <rect x="5" y="7" width="2" height="2" fill="#ffffff"/>
        <rect x="4" y="9" width="4" height="2" fill="#e6482e"/>`,
    ),
    scroll: pxSvg(
        13,
        `<rect x="2" y="2" width="8" height="2" fill="#e8dcc4"/>
        <rect x="3" y="4" width="6" height="5" fill="#e8dcc4"/>
        <rect x="2" y="9" width="8" height="2" fill="#b86f32"/>
        <rect x="4" y="5" width="4" height="1" fill="#3b3049"/>
        <rect x="4" y="7" width="3" height="1" fill="#3b3049"/>`,
    ),
    hourglass: pxSvg(
        13,
        `<rect x="2" y="1" width="8" height="1" fill="#f4b41b"/>
        <rect x="3" y="2" width="6" height="2" fill="#c7cfdd"/>
        <rect x="4" y="4" width="4" height="1" fill="#f4b41b"/>
        <rect x="5" y="5" width="2" height="2" fill="#ffffff"/>
        <rect x="4" y="7" width="4" height="1" fill="#c7cfdd"/>
        <rect x="3" y="8" width="6" height="2" fill="#f4b41b"/>
        <rect x="2" y="10" width="8" height="1" fill="#f4b41b"/>`,
    ),
    star: pxSvg(
        11,
        `<rect x="5" y="1" width="2" height="2" fill="#f4b41b"/>
        <rect x="2" y="3" width="8" height="2" fill="#f4b41b"/>
        <rect x="4" y="5" width="4" height="2" fill="#ffffff"/>
        <rect x="3" y="7" width="2" height="3" fill="#f4b41b"/>
        <rect x="7" y="7" width="2" height="3" fill="#f4b41b"/>`,
    ),
    stairs: pxSvg(
        11,
        `<rect x="2" y="2" width="8" height="2" fill="#8a7d94"/>
        <rect x="3" y="5" width="6" height="2" fill="#f4b41b"/>
        <rect x="4" y="8" width="4" height="2" fill="#e8dcc4"/>`,
    ),
    warning: pxSvg(
        12,
        `<rect x="5" y="1" width="2" height="2" fill="#e6482e"/>
        <rect x="4" y="3" width="4" height="3" fill="#e6482e"/>
        <rect x="3" y="6" width="6" height="3" fill="#e6482e"/>
        <rect x="2" y="9" width="8" height="2" fill="#e6482e"/>
        <rect x="5" y="4" width="2" height="3" fill="#ffffff"/>
        <rect x="5" y="8" width="2" height="1" fill="#ffffff"/>`,
    ),
    skull: pxSvg(
        12,
        `<rect x="3" y="2" width="6" height="5" fill="#e8dcc4"/>
        <rect x="4" y="4" width="1" height="2" fill="#140c1c"/>
        <rect x="7" y="4" width="1" height="2" fill="#140c1c"/>
        <rect x="4" y="7" width="4" height="2" fill="#e8dcc4"/>
        <rect x="5" y="8" width="1" height="1" fill="#140c1c"/>`,
    ),
});
