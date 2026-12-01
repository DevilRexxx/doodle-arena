// Detailed comic-military vector artwork for all 28 weapons, grenades & pickups

export function drawDetailedWeapon(ctx, id, options = {}) {
  const {
    ox = 0,
    oy = 0,
    angle = 0,
    facing = 1,
    scale = 1,
    kick = 0,
    spinPhase = 0,
    muzzleGlow = 0,
  } = options;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  if (facing < 0) ctx.scale(1, -1);
  ctx.translate(-kick * 5, 0);
  ctx.scale(scale, scale);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = '#12151b';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;

  switch (id) {
    case 'riot': {
      // Tactical ballistic shield
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(12, -21, 9, 42, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(14, -18, 4, 36);
      // Armored glass viewport
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(14, -13, 5, 11);
      ctx.strokeRect(14, -13, 5, 11);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(15, -11, 2, 7);
      // Rivets
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(15, 4, 3, 2);
      ctx.fillRect(15, 13, 3, 2);
      break;
    }

    case 'machete': {
      // Handle + guard
      ctx.fillStyle = '#6b3e1b';
      ctx.fillRect(2, -2.5, 9, 5);
      ctx.strokeRect(2, -2.5, 9, 5);
      ctx.fillStyle = '#2d333d';
      ctx.fillRect(10, -4.5, 2.5, 9);
      // Heavy curved steel blade
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(12, -3);
      ctx.lineTo(35, -5.5);
      ctx.quadraticCurveTo(40, -3, 38, 2.5);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Edge bevel shine
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(14, 0.5);
      ctx.lineTo(36, 1.5);
      ctx.lineTo(37, -1);
      ctx.lineTo(14, -1);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'deagle':
    case 'gdeagle': {
      const gold = id === 'gdeagle';
      // Grip
      ctx.fillStyle = '#242933';
      ctx.beginPath();
      ctx.moveTo(4, 1);
      ctx.lineTo(10, 1);
      ctx.lineTo(8, 10);
      ctx.lineTo(2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Heavy slide & barrel
      ctx.fillStyle = gold ? '#eab308' : '#7b8494';
      ctx.beginPath();
      ctx.moveTo(2, -5.5);
      ctx.lineTo(24, -5.5);
      ctx.lineTo(25, 1.5);
      ctx.lineTo(2, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Slide highlight
      ctx.fillStyle = gold ? '#fef08a' : '#cbd5e1';
      ctx.fillRect(5, -4.5, 16, 2);
      // Trigger guard
      ctx.strokeRect(9, 1.5, 5, 4);
      break;
    }

    case 'magnum':
    case 'huntingpistol': {
      const long = id === 'huntingpistol';
      // Wood revolver grip
      ctx.fillStyle = '#7c4521';
      ctx.beginPath();
      ctx.moveTo(3, 1);
      ctx.lineTo(9, 1);
      ctx.lineTo(6, 10);
      ctx.lineTo(1, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Frame + Cylinder
      ctx.fillStyle = long ? '#475569' : '#9aa4b4';
      ctx.fillRect(5, -4, 11, 6);
      ctx.strokeRect(5, -4, 11, 6);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(8, -4.5, 7, 6.5, 2);
      ctx.fill();
      ctx.stroke();
      // Long heavy barrel
      ctx.fillStyle = long ? '#334155' : '#b8c2d1';
      ctx.fillRect(15, -4.5, long ? 18 : 13, 4);
      ctx.strokeRect(15, -4.5, long ? 18 : 13, 4);
      if (long) {
        // Pistol scope
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(11, -8.5, 11, 3.2);
        ctx.strokeRect(11, -8.5, 11, 3.2);
      }
      break;
    }

    case 'uzi':
    case 'tec9': {
      const isTec = id === 'tec9';
      // Receiver
      ctx.fillStyle = '#2d333d';
      ctx.fillRect(1, -5.5, 22, 7.5);
      ctx.strokeRect(1, -5.5, 22, 7.5);
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(3, -4.5, 16, 2.5);
      // Pistol grip + long vertical stick mag
      ctx.fillStyle = '#1f242b';
      ctx.fillRect(6, 2, 5, 9);
      ctx.strokeRect(6, 2, 5, 9);
      ctx.fillStyle = '#374151';
      ctx.fillRect(isTec ? 14 : 7, 2, 4, 13);
      ctx.strokeRect(isTec ? 14 : 7, 2, 4, 13);
      // Barrel shroud
      ctx.fillStyle = '#1f242b';
      ctx.fillRect(23, -4, isTec ? 9 : 6, 4);
      ctx.strokeRect(23, -4, isTec ? 9 : 6, 4);
      if (isTec) {
        // Perforated cooling holes
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(24, -3, 2, 2);
        ctx.fillRect(28, -3, 2, 2);
      }
      break;
    }

    case 'mp5': {
      // Stock + Receiver
      ctx.fillStyle = '#22262e';
      ctx.fillRect(-6, -3.5, 9, 6);
      ctx.strokeRect(-6, -3.5, 9, 6);
      ctx.fillStyle = '#303642';
      ctx.fillRect(3, -5, 22, 7.5);
      ctx.strokeRect(3, -5, 22, 7.5);
      // Grip
      ctx.fillStyle = '#1b1f26';
      ctx.beginPath();
      ctx.moveTo(6, 2.5); ctx.lineTo(11, 2.5); ctx.lineTo(9, 10); ctx.lineTo(4, 10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Curved MP5 mag
      ctx.fillStyle = '#292e38';
      ctx.beginPath();
      ctx.moveTo(15, 2.5); ctx.lineTo(19, 2.5); ctx.lineTo(22, 13); ctx.lineTo(17, 13);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Handguard & suppressor/barrel
      ctx.fillStyle = '#1f242c';
      ctx.fillRect(21, -4, 11, 5.5);
      ctx.strokeRect(21, -4, 11, 5.5);
      ctx.fillRect(32, -3, 5, 3);
      break;
    }

    case 'ak47': {
      // Classic wood stock
      ctx.fillStyle = '#8b4e24';
      ctx.beginPath();
      ctx.moveTo(-10, -2.5);
      ctx.lineTo(3, -4);
      ctx.lineTo(3, 2.5);
      ctx.lineTo(-10, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Steel receiver
      ctx.fillStyle = '#333945';
      ctx.fillRect(3, -5, 19, 7);
      ctx.strokeRect(3, -5, 19, 7);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(6, -3.8, 12, 2);
      // Wood handguard
      ctx.fillStyle = '#9c5a2b';
      ctx.fillRect(22, -4.5, 11, 6);
      ctx.strokeRect(22, -4.5, 11, 6);
      // Gas tube & long barrel + front sight
      ctx.fillStyle = '#262b33';
      ctx.fillRect(23, -6.5, 9, 2);
      ctx.fillRect(33, -3.2, 10, 2.8);
      ctx.fillRect(39, -6, 2, 3);
      // Grip + iconic curved banana magazine
      ctx.fillStyle = '#6b3b19';
      ctx.fillRect(5, 2, 4.5, 8.5);
      ctx.strokeRect(5, 2, 4.5, 8.5);
      ctx.fillStyle = '#7c4520';
      ctx.beginPath();
      ctx.moveTo(15, 2);
      ctx.lineTo(20, 2);
      ctx.quadraticCurveTo(23, 10, 26, 14);
      ctx.lineTo(21, 15.5);
      ctx.quadraticCurveTo(17, 10, 15, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'm16':
    case 'xm8':
    case 'tavor': {
      const isTavor = id === 'tavor';
      const isXm8 = id === 'xm8';
      // Body & stock
      ctx.fillStyle = isXm8 ? '#3e4856' : isTavor ? '#4b5343' : '#2c313b';
      ctx.beginPath();
      ctx.roundRect(isTavor ? -6 : -9, -4.5, isTavor ? 36 : 33, 7, 2);
      ctx.fill();
      ctx.stroke();
      // Carry handle / optic rail
      ctx.fillStyle = '#1e2229';
      if (id === 'm16') {
        ctx.fillRect(5, -8.5, 14, 3.5);
        ctx.strokeRect(5, -8.5, 14, 3.5);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(7, -7.5, 10, 1.5);
      } else {
        ctx.fillRect(8, -8, 11, 3.5);
        ctx.strokeRect(8, -8, 11, 3.5);
      }
      // Handguard & barrel
      ctx.fillStyle = '#252a33';
      ctx.fillRect(24, -4, 12, 5.5);
      ctx.strokeRect(24, -4, 12, 5.5);
      ctx.fillRect(36, -3, 8, 2.6);
      // Grip & Magazine
      ctx.fillStyle = '#1c2028';
      ctx.fillRect(isTavor ? 12 : 5, 2.5, 4.5, 8.5);
      ctx.strokeRect(isTavor ? 12 : 5, 2.5, 4.5, 8.5);
      const magX = isTavor ? 0 : 16;
      ctx.fillStyle = '#3b4252';
      ctx.fillRect(magX, 2.5, 5, 10.5);
      ctx.strokeRect(magX, 2.5, 5, 10.5);
      break;
    }

    case 'm93ba':
    case 'm14': {
      const isSniper = id === 'm93ba';
      // Stock
      ctx.fillStyle = isSniper ? '#3a424e' : '#784a26';
      ctx.beginPath();
      ctx.moveTo(-11, -3);
      ctx.lineTo(18, -4.5);
      ctx.lineTo(18, 3);
      ctx.lineTo(-11, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Barrel & muzzle brake
      ctx.fillStyle = '#252a33';
      ctx.fillRect(18, -3.5, isSniper ? 30 : 24, 3.5);
      ctx.strokeRect(18, -3.5, isSniper ? 30 : 24, 3.5);
      if (isSniper) {
        // Heavy muzzle brake + folded bipod
        ctx.fillStyle = '#1a1d24';
        ctx.fillRect(46, -5, 6, 6.5);
        ctx.strokeRect(46, -5, 6, 6.5);
        ctx.strokeRect(27, 0, 10, 3);
      }
      // High-power optic scope with blue glass glint
      ctx.fillStyle = '#1e222b';
      ctx.fillRect(5, -9.5, 16, 4.5);
      ctx.strokeRect(5, -9.5, 16, 4.5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(19, -9, 2.5, 3.5);
      // Box mag
      ctx.fillStyle = '#333945';
      ctx.fillRect(12, 2.5, 6, 7.5);
      ctx.strokeRect(12, 2.5, 6, 7.5);
      break;
    }

    case 'shotgun':
    case 'aa12': {
      const isAuto = id === 'aa12';
      if (isAuto) {
        // Bulky AA12 tactical body + drum mag
        ctx.fillStyle = '#373e4a';
        ctx.beginPath();
        ctx.roundRect(-8, -5.5, 38, 8.5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#242933';
        ctx.beginPath();
        ctx.arc(17, 6.5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1d2129';
        ctx.fillRect(30, -4, 9, 4.5);
        ctx.strokeRect(30, -4, 9, 4.5);
      } else {
        // Classic pump shotgun
        ctx.fillStyle = '#7c4824';
        ctx.beginPath();
        ctx.moveTo(-10, -2); ctx.lineTo(6, -4); ctx.lineTo(6, 2.5); ctx.lineTo(-10, 5.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#353c48';
        ctx.fillRect(5, -4.5, 16, 6.5);
        ctx.strokeRect(5, -4.5, 16, 6.5);
        // Barrel + tube
        ctx.fillStyle = '#525b6b';
        ctx.fillRect(21, -4.2, 22, 3);
        ctx.strokeRect(21, -4.2, 22, 3);
        ctx.fillStyle = '#2d333d';
        ctx.fillRect(21, -0.5, 16, 2.5);
        // Wood pump slide
        ctx.fillStyle = '#8b5128';
        ctx.fillRect(22, -1, 10, 4.5);
        ctx.strokeRect(22, -1, 10, 4.5);
      }
      break;
    }

    case 'minigun': {
      // Heavy motorized housing + top chainsaw handle
      ctx.fillStyle = '#2f3542';
      ctx.beginPath();
      ctx.roundRect(-4, -7.5, 22, 15, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -7.5); ctx.lineTo(2, -12); ctx.lineTo(14, -12); ctx.lineTo(15, -7.5);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      // Rotating multi-barrel cluster
      const offset = Math.sin(spinPhase * 12) * 1.4;
      ctx.fillStyle = '#7c8699';
      ctx.fillRect(18, -5.5 + offset, 26, 2.8);
      ctx.strokeRect(18, -5.5 + offset, 26, 2.8);
      ctx.fillRect(18, -1.3, 26, 2.8);
      ctx.strokeRect(18, -1.3, 26, 2.8);
      ctx.fillRect(18, 2.9 - offset, 26, 2.8);
      ctx.strokeRect(18, 2.9 - offset, 26, 2.8);
      // Barrel clamp bands
      ctx.fillStyle = '#3b4252';
      ctx.fillRect(27, -6.5, 3.5, 13);
      ctx.fillRect(39, -6.5, 3.5, 13);
      // Ammo feed box
      ctx.fillStyle = '#475569';
      ctx.fillRect(3, 6, 11, 7);
      ctx.strokeRect(3, 6, 11, 7);
      break;
    }

    case 'flame': {
      // Red/Orange pressurized fuel tank + nozzle
      ctx.fillStyle = '#b93822';
      ctx.beginPath();
      ctx.roundRect(0, -5, 22, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(4, -5, 4, 10);
      // Under-slung fuel canister
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(10, 4, 13, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Burner tube + igniter
      ctx.fillStyle = '#334155';
      ctx.fillRect(22, -3.5, 17, 5);
      ctx.strokeRect(22, -3.5, 17, 5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(37, -5, 5, 8);
      ctx.strokeRect(37, -5, 5, 8);
      // Pilot flame tip
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(43, 1, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'phasr':
    case 'emp': {
      const isPhasr = id === 'phasr';
      ctx.fillStyle = isPhasr ? '#1e4b85' : '#155e75';
      ctx.beginPath();
      ctx.roundRect(-3, -6, 32, 11, 3);
      ctx.fill();
      ctx.stroke();
      // Glowing energy core
      ctx.fillStyle = isPhasr ? '#38bdf8' : '#22d3ee';
      ctx.fillRect(8, -3.5, 14, 5);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(10, -2, 10, 2);
      // Emitter coils
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(29, -5, 8, 9);
      ctx.strokeRect(29, -5, 8, 9);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(37, -3, 5, 5);
      ctx.strokeRect(37, -3, 5, 5);
      break;
    }

    case 'sawgun': {
      // Heavy frame + spinning front saw blade
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(-3, -5, 26, 9);
      ctx.strokeRect(-3, -5, 26, 9);
      ctx.fillStyle = '#334155';
      ctx.fillRect(16, -6, 10, 11);
      ctx.strokeRect(16, -6, 10, 11);
      ctx.save();
      ctx.translate(29, -0.5);
      ctx.rotate(spinPhase * 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? 9.5 : 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'smaw': {
      // Massive shoulder-fired SMAW rocket launcher
      ctx.fillStyle = '#4d6b3c';
      ctx.beginPath();
      ctx.roundRect(-16, -6.5, 52, 12, 2);
      ctx.fill();
      ctx.stroke();
      // Flared rear exhaust & front shroud
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(-19, -7.5, 5, 14);
      ctx.strokeRect(-19, -7.5, 5, 14);
      ctx.fillRect(33, -7.5, 6, 14);
      ctx.strokeRect(33, -7.5, 6, 14);
      // Yellow hazard band + scope
      ctx.fillStyle = '#eab308';
      ctx.fillRect(18, -6.5, 5, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, -10.5, 9, 4);
      ctx.strokeRect(4, -10.5, 9, 4);
      // Pistol grip
      ctx.fillRect(8, 5.5, 5, 7);
      ctx.strokeRect(8, 5.5, 5, 7);
      break;
    }

    case 'rg6': {
      // Revolving 6-shot grenade launcher
      ctx.fillStyle = '#334155';
      ctx.fillRect(-10, -4, 14, 6);
      ctx.strokeRect(-10, -4, 14, 6);
      ctx.fillStyle = '#475569';
      ctx.fillRect(4, -5.5, 22, 7.5);
      ctx.strokeRect(4, -5.5, 22, 7.5);
      // Big revolving drum
      ctx.fillStyle = '#272c36';
      ctx.beginPath();
      ctx.arc(14, 2, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(14, 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Wide grenade barrel
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(26, -5, 11, 7.5);
      ctx.strokeRect(26, -5, 11, 7.5);
      break;
    }

    default: {
      ctx.fillStyle = '#3b4252';
      ctx.fillRect(0, -4, 24, 7);
      ctx.strokeRect(0, -4, 24, 7);
    }
  }

  if (muzzleGlow > 0) {
    ctx.fillStyle = '#fff394';
    ctx.beginPath();
    ctx.arc(38, -2, 6 * muzzleGlow, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawDetailedGrenade(ctx, type, x, y, angle = 0, age = 0, elapsed = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 1.9;

  if (type === 'proxynade') {
    const armed = age > 0.7;
    const blink = armed && Math.floor(elapsed * 7) % 2 === 0;
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.moveTo(-10, 5.5);
    ctx.lineTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.lineTo(10, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sensor dome & prongs
    ctx.fillStyle = blink ? '#ff2a3c' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(0, -4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (blink) {
      ctx.fillStyle = 'rgba(255, 42, 60, 0.32)';
      ctx.beginPath();
      ctx.arc(0, -4, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'gasnade') {
    ctx.fillStyle = '#4d9b36';
    ctx.beginPath();
    ctx.roundRect(-6, -9, 12, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9f948';
    ctx.fillRect(-5.5, -2.5, 11, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-3.5, -12, 7, 3.5);
    ctx.strokeRect(-3.5, -12, 7, 3.5);
  } else if (type === 'empnade') {
    ctx.fillStyle = '#1d6fa5';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // M61 Frag grenade
    ctx.fillStyle = '#486b35';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 7, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#29401d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6.5, 1.5); ctx.lineTo(6.5, 1.5);
    ctx.moveTo(0, -6.5); ctx.lineTo(0, 9.5);
    ctx.stroke();
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 1.8;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-3, -10.5, 6, 3.5);
    ctx.strokeRect(-3, -10.5, 6, 3.5);
    ctx.beginPath();
    ctx.arc(5, -9, 2.8, 0, Math.PI * 2);
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();
  }
  ctx.restore();
}
