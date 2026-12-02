import { TILE_POLYGONS } from '../data/gameData.js';

export function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getTileWorldPoly(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return null;
  const type = map.tiles[ty * map.width + tx];
  if (!type) return null;
  const local = TILE_POLYGONS[type];
  if (!local) return null;
  const ox = tx * map.tileSize;
  const oy = ty * map.tileSize;
  const world = new Array(local.length);
  for (let i = 0; i < local.length; i++) {
    world[i] = [ox + local[i][0], oy + local[i][1]];
  }
  return world;
}

/**
 * Push a circle (cx, cy, r) out of a single convex polygon.
 * Returns { hit, nx, ny, depth } if overlapping, else null.
 */
export function collideCirclePoly(cx, cy, r, poly) {
  let bestDistSq = Infinity;
  let bestQx = cx;
  let bestQy = cy;
  let bestEdgeNx = 0;
  let bestEdgeNy = -1;

  // Compute centroid to orient edge outward normals reliably regardless of vertex winding
  let mx = 0, my = 0;
  for (let i = 0; i < poly.length; i++) {
    mx += poly[i][0];
    my += poly[i][1];
  }
  mx /= poly.length;
  my /= poly.length;

  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0], ay = poly[j][1];
    const bx = poly[i][0], by = poly[i][1];
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-6) continue;

    let t = ((cx - ax) * abx + (cy - ay) * aby) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;

    const qx = ax + abx * t;
    const qy = ay + aby * t;
    const dx = cx - qx;
    const dy = cy - qy;
    const dSq = dx * dx + dy * dy;

    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestQx = qx;
      bestQy = qy;

      // Outward normal from centroid
      let enx = -aby;
      let eny = abx;
      const eLen = Math.hypot(enx, eny) || 1;
      enx /= eLen;
      eny /= eLen;
      const midX = (ax + bx) * 0.5 - mx;
      const midY = (ay + by) * 0.5 - my;
      if (enx * midX + eny * midY < 0) {
        enx = -enx;
        eny = -eny;
      }
      bestEdgeNx = enx;
      bestEdgeNy = eny;
    }
  }

  const inside = pointInPoly(cx, cy, poly);
  if (inside) {
    const dist = Math.sqrt(bestDistSq);
    return {
      nx: bestEdgeNx,
      ny: bestEdgeNy,
      depth: r + dist,
    };
  }

  if (bestDistSq < r * r) {
    const dist = Math.sqrt(bestDistSq);
    if (dist > 1e-5) {
      return {
        nx: (cx - bestQx) / dist,
        ny: (cy - bestQy) / dist,
        depth: r - dist,
      };
    }
    return {
      nx: bestEdgeNx,
      ny: bestEdgeNy,
      depth: r,
    };
  }
  return null;
}

/**
 * Resolve circle collision against nearby map tiles & map boundaries.
 * Mutates entity { x, y, vx, vy } and returns { grounded, hitWall, hitNormalX, hitNormalY }.
 */
export function resolveMapCircle(map, entity, radius, restitution = 0, iterations = 2) {
  const ts = map.tileSize;
  const maxW = map.width * ts;
  const maxH = map.height * ts;
  let grounded = false;
  let hitWall = false;
  let hitNx = 0;
  let hitNy = 0;

  for (let iter = 0; iter < iterations; iter++) {
    // World bounds
    if (entity.x - radius < 0) {
      entity.x = radius;
      if (entity.vx < 0) entity.vx = -entity.vx * restitution;
      hitWall = true;
      hitNx = 1;
    } else if (entity.x + radius > maxW) {
      entity.x = maxW - radius;
      if (entity.vx > 0) entity.vx = -entity.vx * restitution;
      hitWall = true;
      hitNx = -1;
    }
    if (entity.y - radius < 0) {
      entity.y = radius;
      if (entity.vy < 0) entity.vy = -entity.vy * restitution;
      hitWall = true;
      hitNy = 1;
    } else if (entity.y + radius > maxH) {
      entity.y = maxH - radius;
      if (entity.vy > 0) entity.vy = -entity.vy * restitution;
      grounded = true;
      hitWall = true;
      hitNy = -1;
    }

    const minTx = Math.max(0, Math.floor((entity.x - radius - 2) / ts));
    const maxTx = Math.min(map.width - 1, Math.floor((entity.x + radius + 2) / ts));
    const minTy = Math.max(0, Math.floor((entity.y - radius - 2) / ts));
    const maxTy = Math.min(map.height - 1, Math.floor((entity.y + radius + 2) / ts));

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const poly = getTileWorldPoly(map, tx, ty);
        if (!poly) continue;
        const hit = collideCirclePoly(entity.x, entity.y, radius, poly);
        if (!hit) continue;

        entity.x += hit.nx * hit.depth;
        entity.y += hit.ny * hit.depth;

        const vn = entity.vx * hit.nx + entity.vy * hit.ny;
        if (vn < 0) {
          entity.vx -= (1 + restitution) * vn * hit.nx;
          entity.vy -= (1 + restitution) * vn * hit.ny;
        }
        if (hit.ny < -0.45) {
          grounded = true;
        }
        hitWall = true;
        hitNx = hit.nx;
        hitNy = hit.ny;
      }
    }
  }

  return { grounded, hitWall, hitNx, hitNy };
}

/**
 * Check whether a soldier can safely stand up at their current position
 * without clipping head/torso into an overhead ceiling or narrow tunnel.
 */
export function canSoldierStand(map, soldier) {
  const standY = soldier.grounded ? soldier.y - 10 : soldier.y;
  const r = 13.5;
  const halfSep = 11;
  const ts = map.tileSize;
  const maxW = map.width * ts;
  const maxH = map.height * ts;

  for (const cy of [standY - halfSep, standY + halfSep]) {
    if (soldier.x - r < 0 || soldier.x + r > maxW || cy - r < 0 || cy + r > maxH) {
      return false;
    }
    const minTx = Math.max(0, Math.floor((soldier.x - r - 2) / ts));
    const maxTx = Math.min(map.width - 1, Math.floor((soldier.x + r + 2) / ts));
    const minTy = Math.max(0, Math.floor((cy - r - 2) / ts));
    const maxTy = Math.min(map.height - 1, Math.floor((cy + r + 2) / ts));
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const poly = getTileWorldPoly(map, tx, ty);
        if (!poly) continue;
        if (collideCirclePoly(soldier.x, cy, r, poly)) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * Resolve soldier capsule (two circles: upper torso + lower feet) against map.
 * Supports standing & crouching smoothly while sliding over tile seams and slopes.
 */
export function resolveSoldierMap(map, soldier) {
  const r = soldier.crouching ? 11 : 14;
  const halfSep = soldier.crouching ? 4 : 11;
  const ts = map.tileSize;
  const maxW = map.width * ts;
  const maxH = map.height * ts;
  let grounded = false;

  for (let iter = 0; iter < 3; iter++) {
    // World boundaries
    if (soldier.x - r < 0) {
      soldier.x = r;
      if (soldier.vx < 0) soldier.vx = 0;
    } else if (soldier.x + r > maxW) {
      soldier.x = maxW - r;
      if (soldier.vx > 0) soldier.vx = 0;
    }
    if (soldier.y - halfSep - r < 0) {
      soldier.y = halfSep + r;
      if (soldier.vy < 0) soldier.vy = 0;
    } else if (soldier.y + halfSep + r > maxH) {
      soldier.y = maxH - halfSep - r;
      if (soldier.vy > 0) soldier.vy = 0;
      grounded = true;
    }

    const minTx = Math.max(0, Math.floor((soldier.x - r - 2) / ts));
    const maxTx = Math.min(map.width - 1, Math.floor((soldier.x + r + 2) / ts));
    const minTy = Math.max(0, Math.floor((soldier.y - halfSep - r - 2) / ts));
    const maxTy = Math.min(map.height - 1, Math.floor((soldier.y + halfSep + r + 2) / ts));

    const offsets = [-halfSep, halfSep];
    for (let c = 0; c < offsets.length; c++) {
      const offset = offsets[c];
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const poly = getTileWorldPoly(map, tx, ty);
          if (!poly) continue;
          const hit = collideCirclePoly(soldier.x, soldier.y + offset, r, poly);
          if (!hit) continue;

          soldier.x += hit.nx * hit.depth;
          soldier.y += hit.ny * hit.depth;

          const vn = soldier.vx * hit.nx + soldier.vy * hit.ny;
          if (vn < 0) {
            soldier.vx -= vn * hit.nx;
            soldier.vy -= vn * hit.ny;
          }
          if (hit.ny < -0.45) {
            grounded = true;
          }
        }
      }
    }
  }

  // Ground sensor probe (0.8px below feet) so resting soldiers stay grounded cleanly
  if (!grounded) {
    const footY = soldier.y + halfSep + 0.8;
    const minTx = Math.max(0, Math.floor((soldier.x - r) / ts));
    const maxTx = Math.min(map.width - 1, Math.floor((soldier.x + r) / ts));
    const minTy = Math.max(0, Math.floor((footY - r) / ts));
    const maxTy = Math.min(map.height - 1, Math.floor((footY + r) / ts));
    for (let ty = minTy; ty <= maxTy && !grounded; ty++) {
      for (let tx = minTx; tx <= maxTx && !grounded; tx++) {
        const poly = getTileWorldPoly(map, tx, ty);
        if (!poly) continue;
        const hit = collideCirclePoly(soldier.x, footY, r, poly);
        if (hit && hit.ny < -0.45) grounded = true;
      }
    }
  }

  return grounded;
}

/**
 * Raycast segment (x1,y1)->(x2,y2) against map tile polygons.
 * Returns { t, x, y, nx, ny } for earliest hit, or null if clear.
 */
export function raycastMap(map, x1, y1, x2, y2) {
  const ts = map.tileSize;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const minTx = Math.max(0, Math.floor(Math.min(x1, x2) / ts));
  const maxTx = Math.min(map.width - 1, Math.floor(Math.max(x1, x2) / ts));
  const minTy = Math.max(0, Math.floor(Math.min(y1, y2) / ts));
  const maxTy = Math.min(map.height - 1, Math.floor(Math.max(y1, y2) / ts));

  let bestT = 1.0001;
  let bestHit = null;

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const poly = getTileWorldPoly(map, tx, ty);
      if (!poly) continue;

      if (pointInPoly(x1, y1, poly)) {
        return { t: 0, x: x1, y: y1, nx: -Math.sign(dx) || 0, ny: -Math.sign(dy) || -1 };
      }

      let mx = 0, my = 0;
      for (let i = 0; i < poly.length; i++) {
        mx += poly[i][0];
        my += poly[i][1];
      }
      mx /= poly.length;
      my /= poly.length;

      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const ax = poly[j][0], ay = poly[j][1];
        const bx = poly[i][0], by = poly[i][1];
        const sx = bx - ax;
        const sy = by - ay;

        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-8) continue;

        const qpx = ax - x1;
        const qpy = ay - y1;
        const t = (qpx * sy - qpy * sx) / denom;
        const u = (qpx * dy - qpy * dx) / denom;

        if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && t < bestT) {
          bestT = t;
          let nx = -sy;
          let ny = sx;
          const nLen = Math.hypot(nx, ny) || 1;
          nx /= nLen;
          ny /= nLen;
          const midX = (ax + bx) * 0.5 - mx;
          const midY = (ay + by) * 0.5 - my;
          if (nx * midX + ny * midY < 0) {
            nx = -nx;
            ny = -ny;
          }
          bestHit = {
            t,
            x: x1 + dx * t,
            y: y1 + dy * t,
            nx,
            ny,
          };
        }
      }
    }
  }

  return bestHit;
}

export function hasLineOfSight(map, x1, y1, x2, y2) {
  return raycastMap(map, x1, y1, x2, y2) === null;
}

/**
 * Find safe standing/floating position near (x, y) not intersecting any solid tile.
 */
export function findClearPoint(map, x, y, radius = 20) {
  const probe = { x, y, vx: 0, vy: 0 };
  resolveMapCircle(map, probe, radius, 0, 4);
  return { x: probe.x, y: probe.y };
}
