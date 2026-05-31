import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io({ reconnection: false });
const canvas = document.getElementById('game-window');
const ctx = canvas.getContext('2d');

let localPlayer;
let playersList = [];
let currentCollectible;
let keysPressed = {};

socket.on('init', (data) => {
  localPlayer = new Player({ x: data.players.find(p => p.id === data.id).x, y: data.players.find(p => p.id === data.id).y, id: data.id });
  currentCollectible = new Collectible(data.collectible);
  playersList = data.players.map(p => new Player(p));
  
  window.addEventListener('keydown', (e) => {
    keysPressed[e.key.toLowerCase()] = true;
  });
  window.addEventListener('keyup', (e) => {
    keysPressed[e.key.toLowerCase()] = false;
  });

  requestAnimationFrame(gameLoop);
});

socket.on('new-player', (pData) => {
  if(!playersList.some(p => p.id === pData.id)) {
    playersList.push(new Player(pData));
  }
});

socket.on('update-players', (pList) => {
  playersList = pList.map(p => new Player(p));
});

socket.on('update-collectible', (data) => {
  currentCollectible = new Collectible(data.collectible);
  playersList = data.players.map(p => new Player(p));
});

socket.on('remove-player', (id) => {
  playersList = playersList.filter(p => p.id !== id);
});

function handleMovement() {
  let moved = false;
  const speed = 4;

  if (keysPressed['w'] || keysPressed['arrowup']) { localPlayer.movePlayer('up', speed); moved = true; }
  if (keysPressed['s'] || keysPressed['arrowdown']) { localPlayer.movePlayer('down', speed); moved = true; }
  if (keysPressed['a'] || keysPressed['arrowleft']) { localPlayer.movePlayer('left', speed); moved = true; }
  if (keysPressed['d'] || keysPressed['arrowright']) { localPlayer.movePlayer('right', speed); moved = true; }

  if (moved) {
    socket.emit('move-player', { x: localPlayer.x, y: localPlayer.y });
    
    if (localPlayer.collision(currentCollectible)) {
      socket.emit('player-collision', { id: currentCollectible.id });
    }
  }
}

function gameLoop() {
  handleMovement();

  ctx.fillStyle = '#222';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#444';
  ctx.fillRect(0, 0, canvas.width, 50);
  
  ctx.fillStyle = '#FFF';
  ctx.font = '16px sans-serif';
  if (localPlayer) {
    const updatedPlayersData = playersList.map(p => p.id === localPlayer.id ? { ...p, score: localPlayer.score } : p);
    ctx.fillText(localPlayer.calculateRank(updatedPlayersData), 20, 30);
    ctx.fillText(`Score: ${localPlayer.score}`, 500, 30);
  }

  if (currentCollectible) {
    ctx.beginPath();
    ctx.arc(currentCollectible.x, currentCollectible.y, 10, 0, 2 * Math.PI);
    ctx.fillStyle = '#FFD700';
    ctx.fill();
  }

  playersList.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.id === localPlayer.id ? localPlayer.x : p.x, p.id === localPlayer.id ? localPlayer.y : p.y, 15, 0, 2 * Math.PI);
    ctx.fillStyle = p.id === localPlayer.id ? '#00FF00' : '#FF0000';
    ctx.fill();
  });

  requestAnimationFrame(gameLoop);
}