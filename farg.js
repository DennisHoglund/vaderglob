// Färgskalor för lagren (temperatur, vind, nederbörd) och kartbild till globen (ekvidistant, 2:1)
window.GlobFarg = (function () {
  const SKALOR = {
    temp: {
      enhet: '°',
      steg: [
        [-40, [74, 32, 140]],
        [-30, [30, 59, 184]],
        [-10, [79, 163, 232]],
        [0, [180, 225, 240]],
        [10, [247, 211, 92]],
        [25, [242, 155, 56]],
        [40, [224, 72, 47]],
        [48, [140, 20, 30]]
      ],
      etiketter: [-40, -20, 0, 20, 40]
    },
    // Vindbyar i m/s: lugnt mörkt blågrått → friska byar grön/gul → stormbyar (25) röd → orkanbyar lila
    vind: {
      enhet: ' m/s',
      steg: [
        [0, [44, 58, 92]],
        [4, [58, 120, 170]],
        [8, [80, 190, 170]],
        [14, [240, 220, 90]],
        [20, [245, 150, 50]],
        [25, [220, 60, 50]],
        [35, [150, 30, 120]]
      ],
      etiketter: [0, 5, 10, 15, 20, 25, 30]
    },
    // mm/h: torrt neutralt grått → duggregn ljusblått → skyfall lila/rosa
    regn: {
      enhet: ' mm',
      steg: [
        [0, [72, 80, 96]],
        [0.1, [120, 200, 230]],
        [0.5, [70, 160, 235]],
        [2, [40, 80, 210]],
        [5, [120, 60, 200]],
        [10, [220, 60, 180]]
      ],
      etiketter: [0, 0.5, 2, 5, 10]
    }
  };

  function skala(lager) { return SKALOR[lager] || SKALOR.temp; }

  function farg(t, lager) {
    const steg = skala(lager).steg;
    if (t == null || isNaN(t)) return [60, 66, 80];
    if (t <= steg[0][0]) return steg[0][1].slice();
    for (let i = 1; i < steg.length; i++) {
      if (t <= steg[i][0]) {
        const [t0, c0] = steg[i - 1];
        const [t1, c1] = steg[i];
        const k = (t - t0) / (t1 - t0);
        return c0.map((c, n) => Math.round(c + (c1[n] - c) * k));
      }
    }
    return steg[steg.length - 1][1].slice();
  }

  function css(t, lager) { const [r, g, b] = farg(t, lager); return 'rgb(' + r + ',' + g + ',' + b + ')'; }

  // CSS-gradient och etiketter (med position i %) till färgskalan under globen.
  // Nederbörd har ojämna steg, så den visas med jämnt fördelade stopp.
  function legend(lager) {
    const s = skala(lager);
    const jamn = lager === 'regn';
    const min = s.steg[0][0], max = s.steg[s.steg.length - 1][0];
    const pos = (v, i) => (jamn ? (i / (s.steg.length - 1)) * 100 : ((v - min) / (max - min)) * 100);
    const gradient = 'linear-gradient(90deg,' + s.steg.map(([v, c], i) =>
      'rgb(' + c.join(',') + ') ' + pos(v, i).toFixed(1) + '%').join(',') + ')';
    const etiketter = s.etiketter.map((v) => {
      let p;
      if (jamn) {
        const i = s.steg.findIndex(([x]) => x >= v);
        p = (i / (s.steg.length - 1)) * 100;
      } else p = pos(v);
      return { text: format(v, lager, true), pos: p };
    });
    return { gradient, etiketter };
  }

  function format(v, lager, kort) {
    if (v == null || isNaN(v)) return '–';
    if (lager === 'vind') return Math.round(v) + (kort ? '' : ' m/s');
    if (lager === 'regn') return String(Math.round(v * 10) / 10).replace('.', ',') + (kort ? '' : ' mm');
    const r = Math.round(v);
    return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°';
  }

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

  // Nattsidan mörkas till NATT av full ljusstyrka, med en lätt blå ton
  const NATT = 0.38;

  // sol = subsolär punkt från GlobSol (eller null = ingen dag/natt)
  function textur(grid, bredd, lager, sol) {
    const W = bredd || 720, H = W / 2;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const lat = 90 - (y + 0.5) / H * 180;
      for (let x = 0; x < W; x++) {
        const lon = -180 + (x + 0.5) / W * 360;
        let [r, g, b] = farg(varde(grid, lat, lon), lager);
        if (sol) {
          const f = NATT + (1 - NATT) * window.GlobSol.ljus(lat, lon, sol);
          r *= f; g *= f; b = Math.min(255, b * f + (1 - f) * 40);
        }
        const o = (y * W + x) * 4;
        img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  }

  return { farg, css, varde, textur, legend, format, SKALOR, STEG: SKALOR.temp.steg };
})();
