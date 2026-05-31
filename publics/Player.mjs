class Player {
  constructor({ x, y, score = 0, id }) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
    this.radius = 15;
  }

  movePlayer(dir, speed) {
    if (dir === 'up') this.y -= speed;
    if (dir === 'down') this.y += speed;
    if (dir === 'left') this.x -= speed;
    if (dir === 'right') this.x += speed;

    // Límites para evitar que el avatar se salga del Canvas
    if (this.x < 15) this.x = 15;
    if (this.x > 625) this.x = 625;
    if (this.y < 60) this.y = 60; 
    if (this.y > 465) this.y = 465;
  }

  collision(item) {
    const dist = Math.hypot(this.x - item.x, this.y - item.y);
    return dist < (this.radius + 10);
  }

  calculateRank(arr) {
    const totalPlayers = arr.length;
    const sorted = [...arr].sort((a, b) => b.score - a.score);
    const myIndex = sorted.findIndex(p => p.id === this.id);
    const currentRanking = myIndex !== -1 ? myIndex + 1 : totalPlayers;
    
    return `Rank: ${currentRanking}/${totalPlayers}`;
  }
}

export default Player;