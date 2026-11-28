// Färgskala för temperatur och textur till globen (ekvidistant kartbild, 2:1)
window.GlobFarg = (function () {
  const STEG = [
    [-40, [74, 32, 140]],
    [-30, [30, 59, 184]],
    [-10, [79, 163, 232]],
    [0, [180, 225, 240]],
    [10, [247, 211, 92]],
    [25, [242, 155, 56]],
    [40, [224, 72, 47]],
    [48, [140, 20, 30]]
  ];

  function farg(t) {
    if (t == null || isNaN(t)) return [60, 66, 80];
    if (t <= STEG[0][0]) return STEG[0][1].slice();
    for (let i = 1; i < STEG.length; i++) {
      if (t <= STEG[i][0]) {
        const [t0, c0] = STEG[i - 1];
        const [t1, c1] = STEG[i];
        const k = (t - t0) / (t1 - t0);
        return c0.map((c, n) => Math.round(c + (c1[n] - c) * k));
      }
    }
    return STEG[STEG.length - 1][1].slice();
  }

  function css(t) { const [r, g, b] = farg(t); return 'rgb(' + r + ',' + g + ',' + b + ')'; }

  // Värde i en punkt ur rutnätet med bilinjär interpolation (longitud runt om)
  function varde(grid, lat, lon) {
    const { lats, lons, v } = grid;
    const sLat = lats[0] - lats[1];
    const sLon = lons[1] - lons[0];
    let fi = (lats[0] - lat) / sLat;
    fi = Math.max(0, Math.min(lats.length - 1, fi));
    const i0 = Math.floor(fi), i1 = Math.min(lats.length - 1, i0 + 1), di = fi - i0;
    let fj = (lon - lons[0]) / sLon;
    fj = ((fj % lons.length) + lons.length) % lons.length;
    const j0 = Math.floor(fj), j1 = (j0 + 1) % lons.length, dj = fj - j0;
    const p = (i, j) => v[i][j];
    const a = p(i0, j0), b = p(i0, j1), c = p(i1, j0), d = p(i1, j1);
    const vals = [a, b, c, d].filter((x) => x != null);
    if (vals.length < 4) return vals.length ? vals.reduce((s, x) => s + x, 0) / vals.length : null;
    return a * (1 - di) * (1 - dj) + b * (1 - di) * dj + c * di * (1 - dj) + d * di * dj;
  }

  function textur(grid, bredd) {
    const W = bredd || 720, H = W / 2;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const lat = 90 - (y + 0.5) / H * 180;
      for (let x = 0; x < W; x++) {
        const lon = -180 + (x + 0.5) / W * 360;
        const [r, g, b] = farg(varde(grid, lat, lon));
        const o = (y * W + x) * 4;
        img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  }

  return { farg, css, varde, textur, STEG };
})();
