import * as THREE from 'three';

/**
 * Rounded shapes and extruded slabs shared by the diorama scenes.
 * Shapes are authored in plan view; extrusion thickness points upward (+Y)
 * so a slab can be dropped straight onto the scene at a given height.
 */
export function extrudeUpGeometry(shape, depth, bevelT, bevelS, curveSegments = 12) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelT,
    bevelSize: bevelS,
    bevelSegments: 4,
    curveSegments,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function roundedSquareShape(half, r) {
  const s = new THREE.Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
  return s;
}

export function roundedRectHole(cx, cy, w, h, r) {
  const p = new THREE.Path();
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  p.moveTo(x0 + r, y0);
  p.quadraticCurveTo(x0, y0, x0, y0 + r);
  p.lineTo(x0, y1 - r);
  p.quadraticCurveTo(x0, y1, x0 + r, y1);
  p.lineTo(x1 - r, y1);
  p.quadraticCurveTo(x1, y1, x1, y1 - r);
  p.lineTo(x1, y0 + r);
  p.quadraticCurveTo(x1, y0, x1 - r, y0);
  p.lineTo(x0 + r, y0);
  return p;
}
