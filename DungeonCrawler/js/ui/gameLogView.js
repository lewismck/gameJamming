import { ICONS } from './icons.js';

export class GameLogView {
    constructor(doc = document) {
        this.content = doc.getElementById('game-log-content');
        this.doc = doc;
    }

    append(message, icon = null) {
        if (!this.content) return;
        const time = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        });

        const entry = this.doc.createElement('div');
        entry.className = 'log-entry';

        if (icon && ICONS[icon]) {
            const iconWrap = this.doc.createElement('span');
            iconWrap.className = 'log-icon';
            iconWrap.innerHTML = ICONS[icon];
            entry.appendChild(iconWrap);
        }

        const textSpan = this.doc.createElement('span');
        textSpan.textContent = `[${time}] ${message}`;
        entry.appendChild(textSpan);

        this.content.appendChild(entry);
        this.content.scrollTop = this.content.scrollHeight;
    }

    reset() {
        if (this.content) this.content.innerHTML = '';
    }
}
