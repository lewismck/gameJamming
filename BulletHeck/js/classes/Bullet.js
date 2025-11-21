class Bullet extends GameObject {
    constructor(x, y, dx, dy, isPlayerBullet = false, color = null, size = null, speed = null, shape = 'rect') {
        const defaultSize = isPlayerBullet ? 8 : 10;
        const defaultColor = isPlayerBullet ? '#A7F3D0' : '#FCA5A5';
        const finalSize = size !== null ? size : defaultSize;
        const finalColor = color !== null ? color : defaultColor;

        super(x, y, finalSize, finalSize, finalColor);
        this.radius = finalSize / 2;
        this.shape = shape;

        this.speed = speed !== null ? speed : (isPlayerBullet ? 7 : (baseEnemyBulletSpeed + (difficultyTimer / 3600) * (maxEnemyBulletSpeed - baseEnemyBulletSpeed)));
        this.dx = dx;
        this.dy = dy;
        this.isPlayerBullet = isPlayerBullet;
        this.damage = (this.shape === 'circle' && !this.isPlayerBullet) ? 2 : 1;
    }
    update() {
        this.x += this.dx * this.speed;
        this.y += this.dy * this.speed;
        const checkX = this.shape === 'circle' ? this.x - this.radius : this.x;
        const checkY = this.shape === 'circle' ? this.y - this.radius : this.y;
        if (checkX > gameCanvasWidth || checkX + this.width < 0 ||
            checkY > gameCanvasHeight || checkY + this.height < 0) {
            this.active = false;
        }
    }
    draw(context) {
        if (!this.active) return;
        context.fillStyle = this.color;
        if (this.shape === 'circle') {
            context.beginPath();
            context.arc(this.x + this.radius, this.y + this.radius, this.radius, 0, Math.PI * 2);
            context.fill();
        } else {
            context.fillRect(this.x, this.y, this.width, this.height);
        }
    }
}
