## I am putting this open source because it has been vibecoded. lmk if there is any issues.

CoC 1.70 - NodeBrawl JavaScript server only

Requires Node.js 18+ and MySQL.
1. Set your MySQL host/user/password/database in config.json.
2. Run ./start.sh on Linux/macOS, or npm ci --omit=dev then npm start on Windows.
Default game port: 9349. The startup script installs runtime dependencies.

Includes ByteStream, packets/commands, MySQL account/village/clan saving,
server logic and the CSV/map assets needed by the JS server.
No emulator, Python, Unicorn, native game executable, APK/IPA, development
tools, logs, database/account exports or node_modules are included.

NPC maps/attack packets, deployment troop consumption and Return Home remain.
Authoritative battle simulation, new star calculations and battle-result
settlement are absent. Previously saved NPC stars remain unchanged.
The archive config has a blank MySQL password; the local VPS config is intact.
