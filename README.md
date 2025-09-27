Imposter — Diskussionsspiel (Minimal Full-stack Demo)

Struktur:
- server/  -> Node.js + Express + Socket.IO (WebSocket)
- client/  -> React (Parcel bundler) simple SPA that connects to server via socket.io-client

Schnellstart (lokal):
1) Terminal A (Server):
   cd server
   npm install
   npm start
   Server läuft dann auf http://localhost:4000

2) Terminal B (Client):
   cd client
   npm install
   npm start
   Parcel öffnet die App (normalerweise http://localhost:1234)

Spielablauf:
- Erstelle einen Raum oder trete einem Raum bei.
- Host: Spiel starten -> jedem Spieler wird eine Frage zugeschickt, einer erhält eine andere (Imposter).
- Diskussion starten -> Spieler diskutieren (per Stimme oder externem Voice-Chat).
- Abstimmen -> Jeder stimmt, wer der Imposter sei.
- Ergebnis wird angezeigt (wer rausgewählt wurde + wer der echte Imposter war).

Deployment:
- Für einfache Veröffentlichung nutze Render, Railway, Heroku oder ein VPS.
- Stelle sicher, dass sowohl der Server (Port 4000) als auch der Client öffentlich erreichbar sind und die Socket.IO-Origin korrekt eingestellt ist.

Hinweis: Diese Demo speichert alles nur im RAM. Für Produktion: persistente DB, Auth, HTTPS, Room cleanup, rate limiting.

Viel Spaß! Anpassungen oder Features (Timer, eigene Fragenbank, private Räume, Mute/Unmute) auf Anfrage.
