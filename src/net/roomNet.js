// Clean-room Serverless Multiplayer Room Networking for Doodle Arena 2D
// Supports:
//  1) Online Personal Server (Host & Join via 6-char Room Code over WebRTC + MQTT/WSS fallback)
//  2) Personal LAN / Wi-Fi Room (Offline Direct Wi-Fi WebRTC Invite + Same-Tab BroadcastChannel + Optional Local WS Relay)

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const ICE_ONLINE = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

const ICE_LAN = { iceServers: [] };

const TE = new TextEncoder();
const TD = new TextDecoder();

function encStr(s) {
  const b = TE.encode(s);
  const out = new Uint8Array(2 + b.length);
  out[0] = (b.length >> 8) & 0xff;
  out[1] = b.length & 0xff;
  out.set(b, 2);
  return out;
}

function encRemLen(n) {
  const out = [];
  do {
    let d = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) d |= 0x80;
    out.push(d);
  } while (n > 0);
  return Uint8Array.from(out);
}

function buildMqttPkt(type, ...parts) {
  const bodyLen = parts.reduce((s, p) => s + p.length, 0);
  const rem = encRemLen(bodyLen);
  const out = new Uint8Array(1 + rem.length + bodyLen);
  out[0] = type;
  out.set(rem, 1);
  let off = 1 + rem.length;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export class MqttSignalClient {
  constructor() {
    this.ws = null;
    this.rxBuf = new Uint8Array(0);
    this.connected = false;
    this.pktId = 1;
    this.pingTimer = null;
    this.handlers = new Map();
    this.subWaiters = new Map();
    this.onClose = null;
  }

  async connect(timeoutMs = 5500) {
    for (const url of BROKERS) {
      try {
        await this._connectUrl(url, timeoutMs);
        return url;
      } catch {
        this.close();
      }
    }
    throw new Error('Could not reach public WSS signaling broker');
  }

  _connectUrl(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (typeof WebSocket === 'undefined') {
        reject(new Error('WebSocket unavailable'));
        return;
      }
      let settled = false;
      const ws = new WebSocket(url, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      this.rxBuf = new Uint8Array(0);

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { ws.close(); } catch { /* ignore */ }
          reject(new Error('MQTT timeout'));
        }
      }, timeoutMs);

      ws.onopen = () => {
        const cid = 'da_' + Math.random().toString(36).slice(2, 10);
        ws.send(buildMqttPkt(0x10, encStr('MQTT'), Uint8Array.from([4, 2, 0, 30]), encStr(cid)));
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error('MQTT error'));
        }
      };

      ws.onclose = () => {
        this.connected = false;
        if (this.pingTimer) {
          clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error('MQTT closed early'));
        } else if (this.onClose) {
          this.onClose();
        }
      };

      ws.onmessage = (ev) => {
        const chunk = new Uint8Array(ev.data);
        const merged = new Uint8Array(this.rxBuf.length + chunk.length);
        merged.set(this.rxBuf, 0);
        merged.set(chunk, this.rxBuf.length);
        this.rxBuf = merged;

        while (this.rxBuf.length >= 2) {
          let mul = 1, rem = 0, idx = 1, b = 0;
          let valid = true;
          do {
            if (idx >= this.rxBuf.length) { valid = false; break; }
            b = this.rxBuf[idx++];
            rem += (b & 127) * mul;
            mul *= 128;
          } while (b & 128);
          if (!valid || this.rxBuf.length < idx + rem) break;

          const pktType = this.rxBuf[0] & 0xf0;
          const payload = this.rxBuf.slice(idx, idx + rem);
          this.rxBuf = this.rxBuf.slice(idx + rem);

          if (pktType === 0x20 && !settled) {
            settled = true;
            clearTimeout(timer);
            this.connected = true;
            this.pingTimer = setInterval(() => {
              if (this.ws && this.ws.readyState === 1) {
                this.ws.send(Uint8Array.from([0xc0, 0x00]));
              }
            }, 22000);
            resolve();
          } else if (pktType === 0x90 && payload.length >= 2) {
            const pid = (payload[0] << 8) | payload[1];
            const w = this.subWaiters.get(pid);
            if (w) {
              this.subWaiters.delete(pid);
              w();
            }
          } else if (pktType === 0x30 && payload.length >= 2) {
            const tlen = (payload[0] << 8) | payload[1];
            const topic = TD.decode(payload.slice(2, 2 + tlen));
            const msgStr = TD.decode(payload.slice(2 + tlen));
            for (const [sub, fn] of this.handlers.entries()) {
              if (topicMatches(sub, topic)) fn(topic, msgStr);
            }
          }
        }
      };
    });
  }

  subscribe(topicFilter, cb) {
    this.handlers.set(topicFilter, cb);
    if (!this.ws || this.ws.readyState !== 1) return Promise.resolve();
    const pid = (this.pktId++ % 65000) + 1;
    return new Promise((resolve) => {
      const t = setTimeout(() => { this.subWaiters.delete(pid); resolve(); }, 1800);
      this.subWaiters.set(pid, () => { clearTimeout(t); resolve(); });
      this.ws.send(buildMqttPkt(0x82, Uint8Array.from([pid >> 8, pid & 0xff]), encStr(topicFilter), Uint8Array.from([0])));
    });
  }

  publish(topic, data) {
    if (!this.ws || this.ws.readyState !== 1) return;
    const raw = typeof data === 'string' ? data : JSON.stringify(data);
    this.ws.send(buildMqttPkt(0x30, encStr(topic), TE.encode(raw)));
  }

  close() {
    this.connected = false;
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      try { this.ws.close(); } catch { /* ignore */ }
      this.ws = null;
    }
    this.handlers.clear();
  }
}

function topicMatches(filter, topic) {
  if (filter === topic) return true;
  if (filter.endsWith('/#')) {
    return topic.startsWith(filter.slice(0, -1));
  }
  return false;
}

export function randomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function encodeToken(prefix, obj) {
  const bytes = TE.encode(JSON.stringify(obj));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `${prefix}:${btoa(bin)}`;
}

function decodeToken(expectedPrefix, tokenStr) {
  const clean = (tokenStr || '').trim();
  const idx = clean.indexOf(':');
  if (idx < 0) throw new Error('Invalid room invite code');
  const pfx = clean.slice(0, idx);
  if (expectedPrefix && pfx !== expectedPrefix) {
    throw new Error(`Expected ${expectedPrefix} code`);
  }
  const bin = atob(clean.slice(idx + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(TD.decode(bytes));
}

function waitIceComplete(pc, timeoutMs = 1800) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      pc.removeEventListener('icegatheringstatechange', onChg);
      pc.removeEventListener('icecandidate', onCand);
      resolve();
    };
    const onChg = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    const onCand = (ev) => {
      if (!ev.candidate) finish();
    };
    pc.addEventListener('icegatheringstatechange', onChg);
    pc.addEventListener('icecandidate', onCand);
    setTimeout(finish, timeoutMs);
  });
}

export class RoomNetwork {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.mode = null; // 'online' | 'lan-direct' | 'lan-ws' | 'lan-bc'
    this.role = null; // 'host' | 'client'
    this.roomCode = '';
    this.localPeerId = 'p_' + Math.random().toString(36).slice(2, 8);
    this.localProfile = { name: 'Commando', avatar: {} };
    this.roomConfig = { mapId: 'outpost', mode: 'deathmatch', starterWeapon: 'uzi', mods: {} };

    this.mqtt = null;
    this.wsRelay = null;
    this.bc = null;

    // Host maps peerId -> { peerId, name, avatar, pc, dc, via, ready, lastSeen }
    this.peers = new Map();
    // Client side connection to host
    this.hostPc = null;
    this.hostDc = null;
    this.hostVia = null;
    this.hostConnected = false;

    this.hbTimer = null;
    this.micStream = null;
    this.micEnabled = false;
    this.remoteAudioEls = new Map();
  }

  _bindRemoteVoice(pc, key) {
    if (!pc || typeof document === 'undefined') return;
    pc.ontrack = (ev) => {
      const stream = ev.streams && ev.streams[0] ? ev.streams[0] : new MediaStream([ev.track]);
      let audio = this.remoteAudioEls.get(key);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.playsInline = true;
        audio.setAttribute('playsinline', '');
        audio.setAttribute('autoplay', '');
        audio.volume = 1;
        audio.style.display = 'none';
        // Attach to the document: some mobile WebViews only play media that is
        // part of the DOM, even when the element is hidden.
        document.body?.appendChild(audio);
        this.remoteAudioEls.set(key, audio);
      }
      audio.srcObject = stream;
      audio.play?.().catch(() => {});
      if (!this._audioUnlockBound) {
        this._audioUnlockBound = true;
        // If autoplay was blocked, resume on the next user tap anywhere.
        const unlock = () => {
          for (const el of this.remoteAudioEls.values()) el.play?.().catch(() => {});
        };
        document.addEventListener('pointerdown', unlock, { once: true });
        document.addEventListener('touchstart', unlock, { once: true });
      }
    };
    if (this.micStream) {
      const senders = pc.getSenders();
      for (const tr of this.micStream.getAudioTracks()) {
        if (!senders.some((s) => s.track === tr)) pc.addTrack(tr, this.micStream);
      }
    }
  }

  async _renegotiatePeer(peer) {
    if (!peer?.pc || !this.micStream) return;
    const pc = peer.pc;
    // An SDP answer cannot add a media section that the offer did not have.
    // When the host enabled its mic before a client joined, the client's
    // offer contained no audio m-line, so re-offer from the host once the
    // P2P channel is open to actually carry the mic track.
    if (pc.signalingState !== 'stable' || peer._renegotiating) {
      // A mic toggle can happen while the initial offer/answer is still in
      // flight. Retry as soon as the connection is stable again instead of
      // silently dropping the audio track.
      if (!peer._renegoRetry) {
        peer._renegoRetry = true;
        const onStable = () => {
          if (pc.signalingState !== 'stable') return;
          pc.removeEventListener('signalingstatechange', onStable);
          peer._renegoRetry = false;
          if (this.micEnabled) this._renegotiatePeer(peer);
        };
        pc.addEventListener('signalingstatechange', onStable);
      }
      return;
    }
    peer._renegotiating = true;
    try {
      const offer = await pc.createOffer();
      if (pc.signalingState !== 'stable') return;
      await pc.setLocalDescription(offer);
      if (this.mode === 'online' && this.mqtt?.connected) {
        this.mqtt.publish(`da/room/v1/${this.roomCode}/dn/${peer.peerId}`, {
          type: 'reoffer',
          sdp: pc.localDescription,
        });
      }
    } catch { /* ignore */ } finally {
      peer._renegotiating = false;
    }
  }

  async toggleMic() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone not supported on this browser');
    }
    if (this.micEnabled && this.micStream) {
      for (const tr of this.micStream.getAudioTracks()) tr.enabled = false;
      this.micEnabled = false;
      this.emitStatus('Mic Muted 🔇', 'info');
      return false;
    }
    if (!this.micStream) {
      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch {
        // Some Android WebViews reject unknown audio constraints. Retry with
        // the simplest possible request before giving up on voice chat.
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const addMicTracks = (pc) => {
        if (!pc) return;
        const senders = pc.getSenders();
        for (const tr of this.micStream.getAudioTracks()) {
          if (!senders.some((s) => s.track === tr)) pc.addTrack(tr, this.micStream);
        }
      };
      const offerToHost = async (pc) => {
        if (!pc) return;
        try {
          const offer = await pc.createOffer();
          if (pc.signalingState !== 'stable') return;
          await pc.setLocalDescription(offer);
          if (this.mode === 'online' && this.mqtt?.connected) {
            this._sendToHostOnline({ type: 'offer', peerId: this.localPeerId, name: this.localProfile.name, avatar: this.localProfile.avatar, sdp: pc.localDescription });
          }
        } catch { /* ignore */ }
      };
      if (this.role === 'client' && this.hostPc) {
        addMicTracks(this.hostPc);
        if (this.hostPc.signalingState === 'stable') {
          await offerToHost(this.hostPc);
        } else {
          const onStable = () => {
            if (this.hostPc?.signalingState !== 'stable') return;
            this.hostPc.removeEventListener('signalingstatechange', onStable);
            offerToHost(this.hostPc);
          };
          this.hostPc.addEventListener('signalingstatechange', onStable);
        }
      } else if (this.role === 'host') {
        for (const p of this.peers.values()) {
          addMicTracks(p.pc);
          await this._renegotiatePeer(p);
        }
      }
    } else {
      for (const tr of this.micStream.getAudioTracks()) tr.enabled = true;
    }
    this.micEnabled = true;
    this.emitStatus('Voice Mic LIVE 🎤', 'ok');
    return true;
  }

  updateProfile(profile) {
    this.localProfile = { ...this.localProfile, ...profile };
    if (this.role === 'host') {
      this.updateConfig(this.roomConfig);
    } else if (this.role === 'client') {
      this.sendToHost({
        type: 'profile_upd',
        peerId: this.localPeerId,
        name: this.localProfile.name,
        avatar: this.localProfile.avatar,
      });
    }
  }

  getRoster() {
    const list = [{
      peerId: this.role === 'host' ? this.localPeerId : (this.hostPeerId || 'host'),
      name: this.role === 'host' ? this.localProfile.name : (this.hostName || 'Host'),
      avatar: this.role === 'host' ? this.localProfile.avatar : (this.hostAvatar || {}),
      isHost: true,
      via: 'HOST',
    }];
    if (this.role === 'host') {
      for (const p of this.peers.values()) {
        list.push({
          peerId: p.peerId,
          name: p.name,
          avatar: p.avatar,
          isHost: false,
          via: p.via,
        });
      }
    } else if (this.remoteRoster && this.remoteRoster.length > 0) {
      return this.remoteRoster;
    }
    return list;
  }

  emitStatus(msg, state = 'info') {
    this.cb.onStatus?.(msg, state);
  }

  emitRoster() {
    this.cb.onRosterChange?.(this.getRoster(), this.roomConfig);
  }

  // ==================== 1. ONLINE PERSONAL SERVER (6-CHAR ROOM CODE) ====================
  async hostOnlineRoom(code, profile, roomConfig) {
    this.disconnect({ keepMic: true });
    this.mode = 'online';
    this.role = 'host';
    this.roomCode = (code || randomRoomCode()).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || randomRoomCode();
    this.localProfile = profile;
    this.roomConfig = { ...roomConfig };

    this.emitStatus(`Connecting Online Room ${this.roomCode}...`, 'wait');
    this.mqtt = new MqttSignalClient();
    await this.mqtt.connect();

    const base = `da/room/v1/${this.roomCode}`;
    await this.mqtt.subscribe(`${base}/up/#`, (_t, raw) => {
      try {
        const msg = JSON.parse(raw);
        this._hostHandleSignal(msg);
      } catch { /* ignore */ }
    });

    this._startBroadcastPresence(`${base}/meta`);
    this.emitStatus(`Online Room LIVE! Share Code: ${this.roomCode}`, 'ok');
    this.emitRoster();
    return this.roomCode;
  }

  _startBroadcastPresence(metaTopic) {
    if (this.hbTimer) clearInterval(this.hbTimer);
    const sendMeta = () => {
      if (!this.mqtt?.connected) return;
      this.mqtt.publish(metaTopic, {
        type: 'meta',
        hostId: this.localPeerId,
        hostName: this.localProfile.name,
        config: this.roomConfig,
        roster: this.getRoster(),
        t: Date.now(),
      });
    };
    sendMeta();
    this.hbTimer = setInterval(sendMeta, 2500);
  }

  async joinOnlineRoom(code, profile) {
    this.disconnect({ keepMic: true });
    this.mode = 'online';
    this.role = 'client';
    this.roomCode = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!this.roomCode) throw new Error('Enter valid 6-character Room Code');
    this.localProfile = profile;
    this.remoteRoster = [];

    this.emitStatus(`Searching Online Room ${this.roomCode}...`, 'wait');
    this.mqtt = new MqttSignalClient();
    await this.mqtt.connect();

    const base = `da/room/v1/${this.roomCode}`;
    await Promise.all([
      this.mqtt.subscribe(`${base}/dn/${this.localPeerId}`, (_t, raw) => {
        try { this._clientHandleMessage(JSON.parse(raw)); } catch { /* ignore */ }
      }),
      this.mqtt.subscribe(`${base}/dn/all`, (_t, raw) => {
        try { this._clientHandleMessage(JSON.parse(raw)); } catch { /* ignore */ }
      }),
      this.mqtt.subscribe(`${base}/meta`, (_t, raw) => {
        try {
          const msg = JSON.parse(raw);
          if (msg.type === 'meta') {
            this.hostPeerId = msg.hostId;
            this.hostName = msg.hostName;
            this.roomConfig = msg.config || this.roomConfig;
            if (Array.isArray(msg.roster)) this.remoteRoster = msg.roster;
            this.emitRoster();
          }
        } catch { /* ignore */ }
      }),
    ]);

    // Negotiate WebRTC Offer + instant WSS fallback registration
    this.hostVia = 'WSS';
    this._sendToHostOnline({
      type: 'hello',
      peerId: this.localPeerId,
      name: profile.name,
      avatar: profile.avatar,
    });

    if (typeof RTCPeerConnection !== 'undefined') {
      try {
        const pc = new RTCPeerConnection(ICE_ONLINE);
        this.hostPc = pc;
        this._bindRemoteVoice(pc, 'host');
        const dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
        this.hostDc = dc;
        dc.onopen = () => {
          this.hostVia = 'P2P';
          this.hostConnected = true;
          this.emitStatus(`Connected to ${this.roomCode} (P2P WebRTC)!`, 'ok');
          this.sendToHost({ type: 'peer_via', peerId: this.localPeerId, via: 'P2P' });
        };
        dc.onmessage = (ev) => {
          try { this._clientHandleMessage(JSON.parse(ev.data)); } catch { /* ignore */ }
        };
        pc.onicecandidate = (ev) => {
          if (ev.candidate) {
            this._sendToHostOnline({ type: 'ice', peerId: this.localPeerId, cand: ev.candidate });
          }
        };
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this._sendToHostOnline({
          type: 'offer',
          peerId: this.localPeerId,
          name: profile.name,
          avatar: profile.avatar,
          sdp: pc.localDescription,
        });
      } catch {
        // WSS fallback already active
      }
    }

    // Confirm join over WSS even if P2P ICE takes a moment / blocked on mobile CGNAT
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        if (this.hostConnected) resolve();
        else reject(new Error(`Room ${this.roomCode} did not respond. Check code & ask Host to wait in Room.`));
      }, 7500);
      this._waitJoinResolve = () => {
        clearTimeout(t);
        this.hostConnected = true;
        resolve();
      };
    });
  }

  _sendToHostOnline(msg) {
    if (!this.mqtt?.connected) return;
    this.mqtt.publish(`da/room/v1/${this.roomCode}/up/${this.localPeerId}`, msg);
  }

  async _hostHandleSignal(msg) {
    if (msg.type === 'hello') {
      this._upsertPeer(msg.peerId, msg.name, msg.avatar, 'WSS');
      this.mqtt?.publish(`da/room/v1/${this.roomCode}/dn/${msg.peerId}`, {
        type: 'welcome',
        hostId: this.localPeerId,
        hostName: this.localProfile.name,
        config: this.roomConfig,
        roster: this.getRoster(),
      });
      this.emitStatus(`${msg.name} joined Room ${this.roomCode}!`, 'ok');
      return;
    }

    if (msg.type === 'offer' && typeof RTCPeerConnection !== 'undefined') {
      const peer = this._upsertPeer(msg.peerId, msg.name, msg.avatar, 'WSS');
      try {
        const pc = peer.pc || new RTCPeerConnection(ICE_ONLINE);
        const isNew = !peer.pc;
        peer.pc = pc;
        if (isNew) {
          this._bindRemoteVoice(pc, peer.peerId);
          pc.onnegotiationneeded = () => {
            if (this.micEnabled && peer.dc?.readyState === 'open') this._renegotiatePeer(peer);
          };
          pc.ondatachannel = (ev) => {
            peer.dc = ev.channel;
            ev.channel.onopen = () => {
              peer.via = 'P2P';
              this.emitRoster();
              if (this.micEnabled) this._renegotiatePeer(peer);
            };
            ev.channel.onmessage = (mEv) => {
              try { this._hostHandleGameplayMsg(peer.peerId, JSON.parse(mEv.data)); } catch { /* ignore */ }
            };
          };
          pc.onicecandidate = (ev) => {
            if (ev.candidate) {
              this.mqtt?.publish(`da/room/v1/${this.roomCode}/dn/${peer.peerId}`, {
                type: 'ice',
                cand: ev.candidate,
              });
            }
          };
        }
        await pc.setRemoteDescription(msg.sdp);
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        this.mqtt?.publish(`da/room/v1/${this.roomCode}/dn/${peer.peerId}`, {
          type: 'answer',
          sdp: pc.localDescription,
        });
      } catch {
        // Keep WSS fallback seamlessly
      }
      return;
    }

    if (msg.type === 'answer') {
      // Renegotiation answers (e.g. the host enabling its mic after the
      // client joined) must be applied to the peer connection, otherwise it
      // stays in "have-local-offer" and the new audio track never flows.
      const peer = this.peers.get(msg.peerId);
      if (peer?.pc && msg.sdp) {
        try {
          await peer.pc.setRemoteDescription(msg.sdp);
        } catch { /* ignore stale answer */ }
      }
      return;
    }

    if (msg.type === 'ice') {
      const peer = this.peers.get(msg.peerId);
      if (peer?.pc && msg.cand) {
        peer.pc.addIceCandidate(msg.cand).catch(() => {});
      }
      return;
    }

    if (msg.peerId) {
      this._hostHandleGameplayMsg(msg.peerId, msg);
    }
  }

  // ==================== 2. PERSONAL LAN / WI-FI ROOM ====================
  // 2A. Offline Direct Wi-Fi / Hotspot WebRTC Invite Code (0 internet needed!)
  async hostLanDirect(profile, roomConfig) {
    this.disconnect({ keepMic: true });
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('WebRTC unavailable on this browser');
    }
    this.mode = 'lan-direct';
    this.role = 'host';
    this.roomCode = 'LAN-' + randomRoomCode().slice(0, 4);
    this.localProfile = profile;
    this.roomConfig = { ...roomConfig };

    const pc = new RTCPeerConnection(ICE_LAN);
    const pendingPeerId = 'lan_' + Math.random().toString(36).slice(2, 7);
    const dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
    this._lanPending = { peerId: pendingPeerId, pc, dc };
    this._bindRemoteVoice(pc, pendingPeerId);

    dc.onopen = () => {
      const peer = this._upsertPeer(pendingPeerId, 'LAN Friend', {}, 'LAN P2P');
      peer.pc = pc;
      peer.dc = dc;
      this.sendToPeer(pendingPeerId, {
        type: 'welcome',
        hostId: this.localPeerId,
        hostName: this.localProfile.name,
        config: this.roomConfig,
        roster: this.getRoster(),
      });
      this.emitStatus(`LAN Wi-Fi Friend Connected!`, 'ok');
    };
    dc.onmessage = (ev) => {
      try { this._hostHandleGameplayMsg(pendingPeerId, JSON.parse(ev.data)); } catch { /* ignore */ }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitIceComplete(pc, 1500);
    const inviteToken = encodeToken('DA1', {
      code: this.roomCode,
      hostName: profile.name,
      sdp: pc.localDescription.sdp,
    });
    this.emitStatus(`LAN Room ready! Share Invite Code with Wi-Fi Friend.`, 'ok');
    this.emitRoster();
    return inviteToken;
  }

  async acceptLanReply(replyToken) {
    if (!this._lanPending?.pc) throw new Error('Create LAN Host Invite first');
    const data = decodeToken('DA2', replyToken);
    if (data.name) {
      this._lanPending.guestName = data.name;
      this._lanPending.guestAvatar = data.avatar || {};
    }
    await this._lanPending.pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
    this.emitStatus(`Connecting over local Wi-Fi...`, 'wait');
  }

  async joinLanDirect(inviteToken, profile) {
    this.disconnect({ keepMic: true });
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('WebRTC unavailable on this browser');
    }
    const data = decodeToken('DA1', inviteToken);
    this.mode = 'lan-direct';
    this.role = 'client';
    this.roomCode = data.code || 'LAN';
    this.hostName = data.hostName || 'LAN Host';
    this.localProfile = profile;

    const pc = new RTCPeerConnection(ICE_LAN);
    this.hostPc = pc;
    this._bindRemoteVoice(pc, 'host');
    pc.ondatachannel = (ev) => {
      this.hostDc = ev.channel;
      this.hostVia = 'LAN P2P';
      ev.channel.onopen = () => {
        this.hostConnected = true;
        this.sendToHost({
          type: 'hello_lan',
          peerId: this.localPeerId,
          name: profile.name,
          avatar: profile.avatar,
        });
        this.emitStatus(`Connected to ${this.hostName} on Wi-Fi LAN!`, 'ok');
      };
      ev.channel.onmessage = (mEv) => {
        try { this._clientHandleMessage(JSON.parse(mEv.data)); } catch { /* ignore */ }
      };
    };

    await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    await waitIceComplete(pc, 1500);
    this.emitStatus(`Send Reply Code back to ${this.hostName}`, 'ok');
    return encodeToken('DA2', {
      name: profile.name,
      avatar: profile.avatar,
      sdp: pc.localDescription.sdp,
    });
  }

  // 2B. Local Wi-Fi Relay Server (ws://192.168.x.x:8765) OR Same-Device Multi-Tab BroadcastChannel
  async connectLanRelay(wsUrl, role, roomCode, profile, roomConfig) {
    this.disconnect({ keepMic: true });
    this.mode = 'lan-ws';
    this.role = role;
    this.roomCode = (roomCode || randomRoomCode()).toUpperCase();
    this.localProfile = profile;
    if (roomConfig) this.roomConfig = { ...roomConfig };

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      this.wsRelay = ws;
      const timer = setTimeout(() => {
        try { ws.close(); } catch { /* ignore */ }
        reject(new Error(`Could not connect to LAN relay ${wsUrl}`));
      }, 4500);

      ws.onopen = () => {
        clearTimeout(timer);
        ws.send(JSON.stringify({
          type: role === 'host' ? 'host_room' : 'join_room',
          room: this.roomCode,
          peerId: this.localPeerId,
          name: profile.name,
          avatar: profile.avatar,
          config: this.roomConfig,
        }));
        if (role === 'host') {
          this.emitStatus(`LAN Wi-Fi Relay LIVE (${this.roomCode})`, 'ok');
          this.emitRoster();
          resolve(this.roomCode);
        }
      };
      ws.onerror = () => {
        clearTimeout(timer);
        reject(new Error(`LAN Relay connection failed at ${wsUrl}`));
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (this.role === 'host') {
            if (msg.type === 'peer_joined') {
              this._upsertPeer(msg.peerId, msg.name, msg.avatar, 'LAN WS');
              this.sendToPeer(msg.peerId, {
                type: 'welcome',
                hostId: this.localPeerId,
                hostName: this.localProfile.name,
                config: this.roomConfig,
                roster: this.getRoster(),
              });
            } else if (msg.type === 'peer_left') {
              this.peers.delete(msg.peerId);
              this.emitRoster();
            } else if (msg.peerId) {
              this._hostHandleGameplayMsg(msg.peerId, msg);
            }
          } else {
            if (msg.type === 'welcome' && !this.hostConnected) {
              this.hostConnected = true;
              this.hostVia = 'LAN WS';
              resolve(this.roomCode);
            }
            this._clientHandleMessage(msg);
          }
        } catch { /* ignore */ }
      };
    });
  }

  // ==================== SHARED GAMEPLAY TRANSPORT ====================
  _upsertPeer(peerId, name, avatar, via) {
    let p = this.peers.get(peerId);
    if (!p) {
      p = { peerId, name: name || 'Player', avatar: avatar || {}, pc: null, dc: null, via, lastSeen: Date.now() };
      this.peers.set(peerId, p);
    } else {
      if (name) p.name = name;
      if (avatar && Object.keys(avatar).length) p.avatar = avatar;
      if (via) p.via = via;
      p.lastSeen = Date.now();
    }
    this.emitRoster();
    return p;
  }

  _hostHandleGameplayMsg(peerId, msg) {
    if (msg.type === 'hello_lan') {
      this._upsertPeer(peerId, msg.name, msg.avatar, 'LAN P2P');
      this.sendToPeer(peerId, {
        type: 'welcome',
        hostId: this.localPeerId,
        hostName: this.localProfile.name,
        config: this.roomConfig,
        roster: this.getRoster(),
      });
      return;
    }
    if (msg.type === 'peer_via') {
      const p = this.peers.get(peerId);
      if (p) {
        p.via = msg.via;
        this.emitRoster();
      }
      return;
    }
    if (msg.type === 'profile_upd') {
      this._upsertPeer(peerId, msg.name, msg.avatar, null);
      return;
    }
    if (msg.type === 'inp') {
      this.cb.onPeerInput?.(peerId, msg.d);
      return;
    }
    if (msg.type === 'chat') {
      const chatPayload = { type: 'chat', peerId, name: msg.name || 'Player', text: String(msg.text || '').slice(0, 80) };
      this.cb.onChatMessage?.(chatPayload);
      this.broadcast(chatPayload);
    }
  }

  _clientHandleMessage(msg) {
    if (msg.type === 'chat') {
      if (msg.peerId !== this.localPeerId) {
        this.cb.onChatMessage?.(msg);
      }
      return;
    }
    if (msg.type === 'welcome') {
      this.hostPeerId = msg.hostId;
      this.hostName = msg.hostName;
      this.roomConfig = msg.config || this.roomConfig;
      if (Array.isArray(msg.roster)) this.remoteRoster = msg.roster;
      this.emitStatus(`Joined ${msg.hostName}'s Room (${this.hostVia})!`, 'ok');
      this.emitRoster();
      this._waitJoinResolve?.();
      this._waitJoinResolve = null;
      return;
    }
    if (msg.type === 'answer' && this.hostPc && msg.sdp) {
      this.hostPc.setRemoteDescription(msg.sdp).catch(() => {});
      return;
    }
    if (msg.type === 'reoffer' && this.hostPc && msg.sdp) {
      this.hostPc.setRemoteDescription(msg.sdp)
        .then(() => this.hostPc.createAnswer())
        .then((ans) => this.hostPc.setLocalDescription(ans))
        .then(() => this._sendToHostOnline({ type: 'answer', peerId: this.localPeerId, sdp: this.hostPc.localDescription }))
        .catch(() => {});
      return;
    }
    if (msg.type === 'ice' && this.hostPc && msg.cand) {
      this.hostPc.addIceCandidate(msg.cand).catch(() => {});
      return;
    }
    if (msg.type === 'start') {
      this.cb.onMatchStart?.(msg.cfg);
      return;
    }
    if (msg.type === 'snap') {
      this.cb.onSnapshot?.(msg.d);
      return;
    }
    if (msg.type === 'sfx') {
      this.cb.onAudioCue?.(msg.d);
    }
  }

  updateConfig(cfg) {
    this.roomConfig = { ...this.roomConfig, ...cfg };
    if (this.role === 'host') {
      if (this.mqtt?.connected) {
        this.mqtt.publish(`da/room/v1/${this.roomCode}/meta`, {
          type: 'meta',
          hostId: this.localPeerId,
          hostName: this.localProfile.name,
          config: this.roomConfig,
          roster: this.getRoster(),
          t: Date.now(),
        });
      }
      this.emitRoster();
    }
  }

  broadcastStartMatch(cfg) {
    if (this.role !== 'host') return;
    this.broadcast({ type: 'start', cfg });
  }

  sendSnapshot(snap) {
    if (this.role !== 'host') return;
    this.broadcast({ type: 'snap', d: snap });
  }

  sendAudioCue(cue) {
    if (this.role !== 'host') return;
    this.broadcast({ type: 'sfx', d: cue });
  }

  sendInput(inputData) {
    if (this.role !== 'client') return;
    this.sendToHost({ type: 'inp', peerId: this.localPeerId, d: inputData });
  }

  sendChat(name, text) {
    const clean = String(text || '').trim().slice(0, 80);
    if (!clean) return;
    const msg = { type: 'chat', peerId: this.localPeerId, name: name || this.localProfile.name, text: clean };
    if (this.role === 'host') {
      this.broadcast(msg);
    } else if (this.role === 'client') {
      this.sendToHost(msg);
    }
  }

  sendToPeer(peerId, payload) {
    const raw = JSON.stringify(payload);
    const peer = this.peers.get(peerId);
    if (peer?.dc && peer.dc.readyState === 'open') {
      peer.dc.send(raw);
      return;
    }
    if (this.wsRelay && this.wsRelay.readyState === 1) {
      this.wsRelay.send(JSON.stringify({ ...payload, to: peerId, room: this.roomCode }));
      return;
    }
    if (this.mqtt?.connected) {
      this.mqtt.publish(`da/room/v1/${this.roomCode}/dn/${peerId}`, raw);
    }
  }

  broadcast(payload) {
    const raw = JSON.stringify(payload);
    let anyViaWss = false;
    for (const p of this.peers.values()) {
      if (p.dc && p.dc.readyState === 'open') {
        p.dc.send(raw);
      } else {
        anyViaWss = true;
      }
    }
    if (this.wsRelay && this.wsRelay.readyState === 1 && anyViaWss) {
      this.wsRelay.send(JSON.stringify({ ...payload, room: this.roomCode, broadcast: true }));
    } else if (this.mqtt?.connected && anyViaWss) {
      this.mqtt.publish(`da/room/v1/${this.roomCode}/dn/all`, raw);
    }
  }

  sendToHost(payload) {
    const raw = JSON.stringify(payload);
    if (this.hostDc && this.hostDc.readyState === 'open') {
      this.hostDc.send(raw);
      return;
    }
    if (this.wsRelay && this.wsRelay.readyState === 1) {
      this.wsRelay.send(JSON.stringify({ ...payload, room: this.roomCode }));
      return;
    }
    if (this.mqtt?.connected) {
      this._sendToHostOnline(payload);
    }
  }

  disconnect(opts = {}) {
    const keepMic = Boolean(opts.keepMic);
    if (this.hbTimer) {
      clearInterval(this.hbTimer);
      this.hbTimer = null;
    }
    for (const p of this.peers.values()) {
      try { p.dc?.close(); } catch { /* ignore */ }
      try { p.pc?.close(); } catch { /* ignore */ }
    }
    this.peers.clear();
    if (this._lanPending?.pc) {
      try { this._lanPending.pc.close(); } catch { /* ignore */ }
    }
    this._lanPending = null;
    try { this.hostDc?.close(); } catch { /* ignore */ }
    try { this.hostPc?.close(); } catch { /* ignore */ }
    this.hostDc = null;
    this.hostPc = null;
    this.hostConnected = false;
    this.remoteRoster = [];
    if (this.mqtt) {
      this.mqtt.close();
      this.mqtt = null;
    }
    if (this.wsRelay) {
      try { this.wsRelay.close(); } catch { /* ignore */ }
      this.wsRelay = null;
    }
    if (this.bc) {
      try { this.bc.close(); } catch { /* ignore */ }
      this.bc = null;
    }
    if (this.micStream && !keepMic) {
      for (const tr of this.micStream.getTracks()) tr.stop();
      this.micStream = null;
      this.micEnabled = false;
    }
    for (const audio of this.remoteAudioEls.values()) {
      try { audio.pause(); audio.srcObject = null; } catch { /* ignore */ }
    }
    this.remoteAudioEls.clear();
    this._audioUnlockBound = false;
    this.mode = null;
    this.role = null;
    this._waitJoinResolve = null;
  }
}
