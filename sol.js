// Var solen står: punkten på jorden där solen är rakt ovanför (subsolära punkten),
// och hur ljust det är på en plats. Ungefärliga formler (fel < 0,5°), ingen nätåtkomst.
window.GlobSol = (function () {
  const R = Math.PI / 180;
  const J2000 = 946728000000; // 2000-01-01 12:00 UTC

  function subsolar(ms) {
    const n = ((ms == null ? Date.now() : ms) - J2000) / 86400000;
    const L = (280.460 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * R;
    const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R; // ekliptisk longitud
    const eps = (23.439 - 0.0000004 * n) * R;
    const dekl = Math.asin(Math.sin(eps) * Math.sin(lambda));
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / R; // grader
    const gmst = (18.697374558 + 24.06570982441908 * n) % 24; // timmar
    let lon = ra - gmst * 15;
    lon = ((lon + 540) % 360) - 180;
    return { lat: dekl / R, lon };
  }

  // Ljus på en plats: 1 = dag, 0 = natt, mjuk övergång i skymningen (solen 0–8° under horisonten)
  function ljus(lat, lon, sol) {
    const h = Math.sin(lat * R) * Math.sin(sol.lat * R) +
      Math.cos(lat * R) * Math.cos(sol.lat * R) * Math.cos((lon - sol.lon) * R); // sin(solhöjd)
    const hojd = Math.asin(Math.max(-1, Math.min(1, h))) / R;
    if (hojd >= 0) return 1;
    if (hojd <= -8) return 0;
    return 1 + hojd / 8;
  }

  return { subsolar, ljus };
})();
