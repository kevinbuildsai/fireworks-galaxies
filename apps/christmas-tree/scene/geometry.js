/** 共享几何构造工具 */

/** 五角星挤出几何，供树顶星、挂饰星、手提袋徽章复用 */
export function starGeometry(THREE, r) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    // i=0 的外角朝正上方，底部两个外角对称落在树尖上
    const ang = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) shape.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else shape.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: r * 0.2,
    bevelEnabled: true,
    bevelThickness: r * 0.06,
    bevelSize: r * 0.05,
    bevelSegments: 2,
  });
  g.center();
  return g;
}
