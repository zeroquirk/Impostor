import React, {useEffect, useState, useRef} from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';

const SERVER = (window.location.hostname === 'localhost') ? 'http://localhost:4000' : window.location.origin;

function App(){
  const [socket] = useState(() => io(SERVER));
  const [room, setRoom] = useState(null);
  const [roomId, setRoomId] = useState('');
  const [name, setName] = useState('Player'+Math.floor(Math.random()*900+100));
  const [myQuestion, setMyQuestion] = useState(null);
  const [logs, setLogs] = useState([]);
  const [votedFor, setVotedFor] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(()=>{
    socket.on('room-created', ({roomId}) => { setRoomId(roomId); append('Raum erstellt: '+roomId); });
    socket.on('room-update', r => { setRoom(r); append('Raum aktualisiert'); });
    socket.on('your-question', ({question}) => { setMyQuestion(question); append('Du hast deine Frage erhalten.'); });
    socket.on('result', (res) => { setResult(res); append('Ergebnis: Abstimmung abgeschlossen.'); });
    socket.on('error-message', (m) => append('Fehler: '+m));
    return () => socket.disconnect();
  }, [socket]);

  const append = (t) => setLogs(l=>[...l, {t, at: new Date().toLocaleTimeString()}].slice(-50));

  const createRoom = () => socket.emit('create-room', { playerName: name });
  const joinRoom = () => socket.emit('join-room', { roomId, playerName: name }, (res)=>{ if(res && res.error) append('Fehler: '+res.error); else append('Beigetreten'); });
  const startGame = () => socket.emit('start-game', { roomId });
  const startDiscussion = () => socket.emit('start-discussion', { roomId });
  const castVote = (targetId) => { setVotedFor(targetId); socket.emit('cast-vote', { roomId, targetId }); };
  const leave = () => { socket.emit('leave-room', { roomId }); setRoom(null); setRoomId(''); setMyQuestion(null); setResult(null); append('Verlassen'); };

  return <div>
    <header>
      <h2>Imposter — Diskussionsspiel</h2>
      <div>
        <input value={name} onChange={e=>setName(e.target.value)} style={{padding:8, borderRadius:8, marginRight:8}} />
        <button onClick={createRoom}>Raum erstellen</button>
      </div>
    </header>

    <div className="grid">
      <div>
        <div style={{marginBottom:12}}>
          <input placeholder="Raum ID" value={roomId} onChange={e=>setRoomId(e.target.value)} style={{padding:8,borderRadius:8, marginRight:8}} />
          <button onClick={joinRoom}>Raum beitreten</button>
          <button onClick={leave} style={{marginLeft:8}}>Verlassen</button>
        </div>

        <div style={{background:'#f3f4f6', padding:12, borderRadius:8}}>
          <strong>Status:</strong> <span className="muted">{room ? room.state : 'Nicht in einem Raum'}</span>
          {room && <div style={{marginTop:8}}>
            <div className="muted">Spieler:</div>
            <div className="players">{Object.values(room.players || {}).map(p=> <div key={p.id} className="player">{p.name}{p.id===room.imposter ? ' (??)' : ''}</div>)}</div>
            <div style={{marginTop:8}}>
              <button onClick={startGame}>Spiel starten</button>
              <button onClick={startDiscussion} style={{marginLeft:8}}>Diskussion starten</button>
            </div>
          </div>}
        </div>

        <div style={{marginTop:12}}>
          <h4>Deine Frage (privat)</h4>
          <div className="question">{myQuestion || <em className="muted">Noch keine Frage erhalten</em>}</div>

          <h4>Abstimmen</h4>
          {room && <div style={{display:'grid', gap:8}}>
            {Object.values(room.players || {}).map(p => (
              <div key={p.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', background:'#fff', padding:8, borderRadius:8}}>
                <div>{p.name}</div>
                <div>
                  <button onClick={()=>castVote(p.id)} disabled={votedFor}>Stimmen</button>
                </div>
              </div>
            ))}
          </div>}

          {result && <div style={{marginTop:12, padding:12, borderRadius:8, background:'#ecfdf5'}}>
            <strong>Ergebnis:</strong>
            <div>Ausgewählt: {Object.values(room.players || {}).find(p=>p.id===result.votedOut)?.name || result.votedOut}</div>
            <div>Imposter war: {Object.values(room.players || {}).find(p=>p.id===result.imposter)?.name || result.imposter}</div>
          </div>}
        </div>
      </div>

      <aside>
        <div style={{background:'#fff', padding:12, borderRadius:8}}>
          <h4>Log</h4>
          <div style={{maxHeight:380, overflow:'auto'}}>
            {logs.map((l,i)=><div key={i} style={{fontSize:13, marginBottom:6}}><strong>{l.at}</strong> — {l.t}</div>)}
          </div>
        </div>
      </aside>
    </div>
    <footer style={{marginTop:12, fontSize:13}} className="muted">Hinweis: Diese Demo ist lokal und speichert keine Daten dauerhaft.</footer>
  </div>;
}

createRoot(document.getElementById('app')).render(<App />);
