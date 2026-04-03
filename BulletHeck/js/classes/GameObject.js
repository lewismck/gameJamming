export class GameObject {
    constructor(x, y, width, height, color) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.active = true;
    }
    draw(context) {
        if (!this.active) return;
        context.fillStyle = this.color;
        context.fillRect(this.x, this.y, this.width, this.height);
    }
    update() { /* To be implemented by subclasses */ }
    isCollidingWith(other) {
        if (!this.active || !other.active) return false;
        return this.x < other.x + other.width &&
            this.x + this.width > other.x &&
            this.y < other.y + other.height &&
            this.y + this.height > other.y;
    }
}
