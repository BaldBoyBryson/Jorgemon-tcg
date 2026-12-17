// multiplayer.js — Lightweight room-state helper for Jorgemon TCG on GitHub Pages
// Works with a live sync backend (e.g., Firebase Realtime DB / Supabase / WebSocket relay)
// or local browser-tab testing via BroadcastChannel.

export class JorgemonMultiplayer {
  constructor(options = {}) {
    this.roomCode = null;
    this.playerRole = 'P1'; // 'P1' or 'P2'
    this.onStateUpdate = options.onStateUpdate || (() => {});
    this.onStatusChange = options.onStatusChange || (() => {});
    this.channel = null;
  }

  // Generate a short room code like "JORG-482"
  createRoom(initialBattleSnapshot = {}) {
    const code = `JORG-${Math.floor(100 + Math.random() * 900)}`;
    this.playerRole = 'P1';
    this.joinRoom(code, initialBattleSnapshot);
    return code;
  }

  // Join an existing room and listen for opponent actions
  joinRoom(roomCode, initialBattleSnapshot = {}) {
    const cleanCode = String(roomCode || '').trim().toUpperCase();
    if (!cleanCode) return;

    if (this.channel) {
      this.channel.close();
    }

    this.roomCode = cleanCode;
    this.channel = new BroadcastChannel(`jorgemon_room_${cleanCode}`);

    this.channel.onmessage = (event) => {
      const payload = event.data;
      if (!payload || payload.senderRole === this.playerRole) return;
      this.onStateUpdate(payload.state, payload.actionSummary || 'Opponent acted');
    };

    this.onStatusChange(`Connected to Room ${cleanCode} as ${this.playerRole}`);

    // Broadcast initial room snapshot
    this.sendBattleState(initialBattleSnapshot, `${this.playerRole} joined ${cleanCode}`);
  }

  // Send only match state (active fighters, HP, shards, turn, last action)
  sendBattleState(battleSnapshot, actionSummary = '') {
    if (!this.channel || !this.roomCode) return;
    this.channel.postMessage({
      roomCode: this.roomCode,
      senderRole: this.playerRole,
      timestamp: Date.now(),
      actionSummary,
      state: battleSnapshot,
    });
  }

  leaveRoom() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    const prev = this.roomCode;
    this.roomCode = null;
    this.onStatusChange(prev ? `Left Room ${prev}` : 'Offline mode');
  }
}
