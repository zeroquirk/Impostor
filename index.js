const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const shortid = require('shortid');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 4000;

// Simple in-memory rooms (not persistent)
const rooms = {};

// Example question banks
const questionBank = {
  normal: [
    "Was ist deine Lieblingsfarbe?",
    "Welches Tier mochtest du als Kind am liebsten?",
    "Was ist dein Lieblingsessen?",
    "Wohin würdest du in den Urlaub fahren?"
  ],
  imposter: [
    "Ich habe heimlich viele Gummibärchen gegessen. Was ist meine Lieblingsfarbe?",
    "Wenn ich ein Tier wäre, welches wäre ich?"
  ]
};

io.on('connection', (socket) => {
  console.log('Client connected', socket.id);

  socket.on('create-room', ({playerName}) => {
    const roomId = shortid.generate();
    rooms[roomId] = {
      players: {},
      host: socket.id,
      state: 'lobby' // lobby, questioning, discussion, voting, result
    };
    socket.join(roomId);
    rooms[roomId].players[socket.id] = { id: socket.id, name: playerName, ready: false };
    socket.emit('room-created', { roomId });
    io.to(roomId).emit('room-update', rooms[roomId]);
  });

  socket.on('join-room', ({roomId, playerName}, cb) => {
    const room = rooms[roomId];
    if(!room) return cb && cb({ error: 'Room nicht gefunden' });
    socket.join(roomId);
    room.players[socket.id] = { id: socket.id, name: playerName, ready: false };
    io.to(roomId).emit('room-update', room);
    cb && cb({ ok: true });
  });

  socket.on('start-game', ({roomId}) => {
    const room = rooms[roomId];
    if(!room) return;
    // choose imposter
    const playerIds = Object.keys(room.players);
    if(playerIds.length < 3){
      io.to(socket.id).emit('error-message', 'Mindestens 3 Spieler nötig');
      return;
    }
    const imposterIndex = Math.floor(Math.random()*playerIds.length);
    const imposterId = playerIds[imposterIndex];
    room.state = 'questioning';
    room.imposter = imposterId;
    // assign questions
    room.questions = {};
    playerIds.forEach(pid => {
      if(pid === imposterId){
        room.questions[pid] = questionBank.imposter[Math.floor(Math.random()*questionBank.imposter.length)];
      } else {
        room.questions[pid] = questionBank.normal[Math.floor(Math.random()*questionBank.normal.length)];
      }
    });
    io.to(roomId).emit('room-update', room);
    // send private question to each player
    playerIds.forEach(pid => {
      io.to(pid).emit('your-question', { question: room.questions[pid] });
    });
  });

  socket.on('start-discussion', ({roomId}) => {
    const room = rooms[roomId]; if(!room) return;
    room.state = 'discussion';
    room.votes = {};
    io.to(roomId).emit('room-update', room);
  });

  socket.on('cast-vote', ({roomId, targetId}) => {
    const room = rooms[roomId]; if(!room) return;
    room.votes = room.votes || {};
    room.votes[socket.id] = targetId;
    io.to(roomId).emit('room-update', room);
    // check if all voted
    const everyoneVoted = Object.keys(room.players).every(pid => room.votes[pid]);
    if(everyoneVoted){
      // tally
      const tally = {};
      Object.values(room.votes).forEach(v => tally[v] = (tally[v]||0)+1);
      // find max
      let max = -1, chosen = null;
      for(const [k,v] of Object.entries(tally)){ if(v>max){ max=v; chosen=k; } }
      room.state = 'result';
      room.votedOut = chosen;
      room.tally = tally;
      io.to(roomId).emit('room-update', room);
      // send result
      io.to(roomId).emit('result', { votedOut: chosen, imposter: room.imposter });
    }
  });

  socket.on('leave-room', ({roomId}) => {
    socket.leave(roomId);
    const room = rooms[roomId]; if(!room) return;
    delete room.players[socket.id];
    if(Object.keys(room.players).length === 0) delete rooms[roomId];
    else io.to(roomId).emit('room-update', room);
  });

  socket.on('disconnect', () => {
    // remove from rooms
    for(const [rid, room] of Object.entries(rooms)){
      if(room.players && room.players[socket.id]){
        delete room.players[socket.id];
        io.to(rid).emit('room-update', room);
        if(Object.keys(room.players).length===0) delete rooms[rid];
      }
    }
    console.log('Client disconnected', socket.id);
  });

});

app.get('/', (req,res) => res.send({status:'ok'}));

server.listen(PORT, () => console.log('Server listening on', PORT));
