// Optional zero-dependency Local Wi-Fi / Hotspot LAN Relay Server for Doodle Arena 2D
// Run with: node scripts/lan-server.mjs (or pnpm run lan-server)
import http from 'node:http';
import crypto from 'node:crypto';
import os from 'node:os';

const PORT = Number(process.env.PORT || 8765);
const rooms = new Map(); // code -> { host: client, clients: Set<client> }

function getLanIps() {
  const out = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal) out.push(info.address);
    }
  }
  return out;
}

function encodeWsFrame(text) {
  const buf = Buffer.from(text, 'utf8');
  const len = buf.length;
  let hdr;
  if (len < 126) {
    hdr = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    hdr = Buffer.alloc(4);
    hdr[0] = 0x81; hdr[1] = 126; hdr.writeUInt16BE(len, 2);
  } else {
    hdr = Buffer.alloc(10);
    hdr[0] = 0x81; hdr[1] = 127; hdr.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([hdr, buf]);
}

function sendJson(client, obj) {
  if (!client || client.socket.destroyed) return;
  try { client.socket.write(encodeWsFrame(JSON.stringify(obj))); } catch { /* ignore */ }
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Doodle Arena 2D LAN Wi-Fi Relay Running');
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const client = { socket, room: null, role: null, peerId: null };
  let rx = Buffer.alloc(0);

  socket.on('data', (chunk) => {
    rx = Buffer.concat([rx, chunk]);
    while (rx.length >= 2) {
      const b0 = rx[0], b1 = rx[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (rx.length < 4) return;
        len = rx.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (rx.length < 10) return;
        len = Number(rx.readBigUInt64BE(2)); off = 10;
      }
      const need = off + (masked ? 4 : 0) + len;
      if (rx.length < need) return;
      const mask = masked ? rx.subarray(off, off + 4) : null;
      const payload = Buffer.from(rx.subarray(off + (masked ? 4 : 0), need));
      rx = rx.subarray(need);
      if (opcode === 8) { socket.end(); return; }
      if (opcode !== 1) continue;
      if (mask) {
        for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      }
      try {
        handleMessage(client, JSON.parse(payload.toString('utf8')));
      } catch { /* ignore */ }
    }
  });

  socket.on('close', () => {
    if (!client.room) return;
    const rm = rooms.get(client.room);
    if (!rm) return;
    rm.clients.delete(client);
    if (client.role === 'host') {
      rooms.delete(client.room);
    } else if (rm.host) {
      sendJson(rm.host, { type: 'peer_left', peerId: client.peerId });
    }
  });
});

function handleMessage(client, msg) {
  if (msg.type === 'host_room') {
    client.room = msg.room;
    client.role = 'host';
    client.peerId = msg.peerId;
    rooms.set(msg.room, { host: client, clients: new Set() });
    return;
  }
  if (msg.type === 'join_room') {
    const rm = rooms.get(msg.room);
    if (!rm) return;
    client.room = msg.room;
    client.role = 'client';
    client.peerId = msg.peerId;
    rm.clients.add(client);
    sendJson(rm.host, { type: 'peer_joined', peerId: msg.peerId, name: msg.name, avatar: msg.avatar });
    return;
  }
  const rm = rooms.get(msg.room || client.room);
  if (!rm) return;
  if (client.role === 'host') {
    if (msg.to) {
      for (const c of rm.clients) if (c.peerId === msg.to) sendJson(c, msg);
    } else {
      for (const c of rm.clients) sendJson(c, msg);
    }
  } else if (rm.host) {
    sendJson(rm.host, msg);
  }
}

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIps();
  console.log(`Doodle Arena LAN Wi-Fi Relay listening on port ${PORT}`);
  for (const ip of ips) console.log(`  Connect friends via: ws://${ip}:${PORT}`);
  if (!ips.length) console.log(`  Connect via: ws://127.0.0.1:${PORT}`);
});
