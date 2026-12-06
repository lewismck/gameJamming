export const PLAYER_ID = 'player';

export class Player {
    constructor({
        x,
        y,
        hp,
        maxHp,
        actions,
        fireballCharges,
        xp = 0,
        god = false,
        nextLevelXp = 75,
    }) {
        this.id = PLAYER_ID;
        this.x = x;
        this.y = y;
        this.hp = hp;
        this.maxHp = maxHp;
        this.maxActions = actions;
        this.actions = actions;
        this.fireballCharges = fireballCharges;
        this.xp = xp;
        this.god = god;
        this.bashUsed = false;
        this.relics = [];
        this.level = 1;
        this.nextLevelXp = nextLevelXp;
        this.killCount = 0;
    }

    hasRelic(id) {
        return this.relics.includes(id);
    }

    get dead() {
        return this.hp <= 0;
    }

    hasActions() {
        return this.actions > 0;
    }

    resetActions() {
        this.actions = this.maxActions;
        this.bashUsed = false;
    }

    /** @returns {number} damage actually applied */
    damage(amount) {
        if (this.god) return 0;
        const before = this.hp;
        this.hp = Math.max(0, this.hp - amount);
        return before - this.hp;
    }

    /** Heal up to maxHp. @returns {number} overflow that couldn't be applied */
    heal(amount) {
        const room = this.maxHp - this.hp;
        const applied = Math.min(room, amount);
        this.hp += applied;
        return amount - applied;
    }
}
