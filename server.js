require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner');

const app = express();

// --- CONFIGURACIÓN DE SEGURIDAD (HELMET Antiguo & Cabeceras) ---
app.use(helmet.noSniff()); // Test 16: Impedir sniff de tipo MIME
app.use(helmet.xssFilter()); // Test 17: Prevenir ataques XSS
app.use(helmet.noCache()); // Test 18: No guardar nada en caché

// Test 19: Cabecera falsa de PHP 7.4.3 para despistar atacantes
app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'PHP 7.4.3');
  next();
});

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cors({ origin: '*' }));

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  });

// Rutas de pruebas de freeCodeCamp
fccTestingRoutes(app);

// Manejo de error 404
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

// Levantar Servidor HTTP
const portNum = process.env.PORT || 3000;
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.log(error);
      }
    }, 1500);
  }
});

// --- LÓGICA DE WEBSOCKETS (SOCKET.IO) ---
const io = socket(server);
let connectedPlayers = [];
let collectible = createRandomCollectible();

function createRandomCollectible() {
  return {
    id: Math.random().toString(36).substring(2, 9),
    x: Math.floor(Math.random() * (600 - 40) + 20),
    y: Math.floor(Math.random() * (440 - 40) + 20),
    value: Math.floor(Math.random() * 5) + 1
  };
}

io.on('connection', (socket) => {
  console.log(`Jugador conectado: ${socket.id}`);

  const newPlayer = {
    id: socket.id,
    x: Math.floor(Math.random() * (600 - 40) + 20),
    y: Math.floor(Math.random() * (440 - 40) + 20),
    score: 0
  };

  connectedPlayers.push(newPlayer);

  // Enviar estado inicial al jugador que se conecta
  socket.emit('init', { id: socket.id, players: connectedPlayers, collectible: collectible });
  
  // Avisar a los demás que se unió alguien
  socket.broadcast.emit('new-player', newPlayer);

  // Recibir actualización de movimiento
  socket.on('move-player', (movementData) => {
    const player = connectedPlayers.find(p => p.id === socket.id);
    if (player) {
      player.x = movementData.x;
      player.y = movementData.y;
      io.emit('update-players', connectedPlayers);
    }
  });

  // Recibir colisión con coleccionable
  socket.on('player-collision', (colData) => {
    const player = connectedPlayers.find(p => p.id === socket.id);
    if (player && colData.id === collectible.id) {
      player.score += collectible.value;
      collectible = createRandomCollectible();
      io.emit('update-collectible', { collectible: collectible, players: connectedPlayers });
    }
  });

  // Test 15: Manejar desconexión
  socket.on('disconnect', () => {
    console.log(`Jugador desconectado: ${socket.id}`);
    connectedPlayers = connectedPlayers.filter(p => p.id !== socket.id);
    io.emit('remove-player', socket.id);
  });
});

module.exports = app;