// Tests for the throw detector and the trick judge, on throws made by the game's own simulator (HEITTO.simulate),
// whose true flight is known. Loaded into _testi.html by tools/testi.sh; heittoTesti() runs every case, prints a
// report in the console and on the page, and returns { ok, failed, lines }.
window.heittoTesti = function () {
  const H = window.HEITTO, G = 9.80665;
  const lines = [], failed = [];
  let count = 0;
  const check = (ok, name, detail) => { count++; if (!ok) failed.push(`${name}: ${detail}`); };
  const throwOf = events => events.filter(e => e.type === 'throw').map(e => e.data);
  // every announced flight must end in an event, or the game would show "In the air!" forever
  const ENDS = ['throw', 'reject', 'lost', 'cancel'];
  let openFlights = 0, openExample = '';
  const detect = (samples, opt) => {
    const ev = H.detectAll(samples, opt);
    let open = false;
    for (const e of ev) {
      if (e.type === 'flight') { if (open) { openFlights++; openExample = openExample || ev.map(x => x.type).join(','); } open = true; }
      else if (ENDS.includes(e.type)) open = false;
    }
    if (open) { openFlights++; openExample = openExample || ev.map(x => x.type).join(','); }
    return ev;
  };
  const tol = h => Math.max(0.03, 0.06 * h);   // 60 Hz sampling: about ±15 ms of airtime
  const offsets = [[0, 0, 0], [0.018, 0.045, 0.002], [-0.03, -0.06, 0.004]];
  const turns = deg => Math.floor((deg + 50) / 360), halves = deg => Math.floor((deg + 30) / 180);

  // 1. height from airtime, no spin, several sampling rates
  let worst = 0;
  for (const hz of [50, 60, 100]) for (const v0 of [1.5, 2, 3, 4, 5, 6, 8, 10]) for (let seed = 1; seed <= 6; seed++) {
    const sim = H.simulate({ v0, seed, hz });
    const t = throwOf(detect(sim.samples));
    const err = t.length === 1 ? t[0].h - sim.truth.h : NaN;
    if (Math.abs(err) > Math.abs(worst)) worst = err;
    check(t.length === 1 && Math.abs(err) <= tol(sim.truth.h), `korkeus v0=${v0} ${hz}Hz s${seed}`, `${t.length} heittoa, virhe ${(err * 100).toFixed(1)} cm`);
  }
  lines.push(`Korkeus ilman pyörimistä: suurin virhe ${(worst * 100).toFixed(1)} cm`);

  // 2. spins about each axis, with the accelerometer off the centre of mass
  const names = ['x', 'y', 'z'];
  let worstSpin = 0;
  for (let axis = 0; axis < 3; axis++) for (const rev of [0.7, 1.5, 2.5, 3.5]) for (const r of offsets) for (const v0 of [3, 5]) {
    const w0 = [0, 0, 0]; w0[axis] = rev * 2 * Math.PI;
    w0[(axis + 1) % 3] += 0.05; w0[(axis + 2) % 3] -= 0.04;   // no real throw is perfectly clean
    const sim = H.simulate({ v0, w0, r, seed: 11 + axis });
    const t = throwOf(detect(sim.samples));
    const name = `${names[axis]}-kieppu ${rev} r/s v0=${v0} r=${r}`;
    if (t.length !== 1) { check(false, name, `${t.length} heittoa`); continue; }
    const d = t[0], err = d.h - sim.truth.h;
    if (Math.abs(err) > Math.abs(worstSpin)) worstSpin = err;
    check(Math.abs(err) <= tol(sim.truth.h), name + ' korkeus', `virhe ${(err * 100).toFixed(1)} cm`);
    const ids = d.tricks.map(x => x.id);
    if (axis === 1) {
      const n = turns(sim.truth.A[1]);
      check(n === 0 ? !ids.includes('tynnyri') : d.tricks.some(x => x.id === 'tynnyri' && Math.abs(x.n - n) <= (sim.truth.A[1] % 360 > 290 ? 1 : 0)), name + ' tynnyri', `${ids.join(' ')} (tosi ${Math.round(sim.truth.A[1])}°)`);
    }
    if (axis === 2) {
      const n = halves(sim.truth.A[2]);
      check(n === 0 ? !ids.includes('hyrra') : d.tricks.some(x => x.id === 'hyrra' && Math.abs(x.n - n) <= 1), name + ' hyrrä', `${ids.join(' ')} (tosi ${Math.round(sim.truth.A[2])}°)`);
    }
    if (axis === 0 && turns(sim.truth.A[0]) >= 1) {   // flips turn over by themselves (the tennis racket effect), so only the main axis is checked
      check(d.A[0] >= d.A[1] && d.A[0] >= d.A[2] && ids.length > 0, name + ' voltti', `${ids.join(' ')} A=${d.A.map(Math.round)}`);
    }
    // measured rotation close to the truth
    const aErr = Math.max(...d.A.map((x, i) => Math.abs(x - sim.truth.A[i])));
    check(aErr < 40, name + ' kulmat', `ero ${aErr.toFixed(0)}°`);
  }
  lines.push(`Korkeus pyöriessä: suurin virhe ${(worstSpin * 100).toFixed(1)} cm`);

  // 3. iOS reports the accelerometer the other way round
  {
    const sim = H.simulate({ v0: 4, w0: [0, 0, 9], accSign: -1, seed: 5 });
    const t = throwOf(detect(sim.samples, { accSign: -1 }));
    check(t.length === 1 && Math.abs(t[0].h - sim.truth.h) <= tol(sim.truth.h) && t[0].tricks.some(x => x.id === 'hyrra'), 'iOS-etumerkki', JSON.stringify(t.map(x => x.h)));
  }
  // 4. no gyroscope: height only
  {
    const sim = H.simulate({ v0: 4, noGyro: true, seed: 6 });
    const t = throwOf(detect(sim.samples));
    check(t.length === 1 && Math.abs(t[0].h - sim.truth.h) <= tol(sim.truth.h) && !t[0].gyro && t[0].tricks.every(x => x.id === 'pehmea'), 'ei gyroskooppia', JSON.stringify(t.map(x => [x.h, x.tricks.map(y => y.id)])));
  }
  // 5. a drop is not a throw
  for (const dropT of [0.15, 0.45]) {
    const ev = detect(H.simulate({ drop: true, dropT, seed: 8 }).samples);
    check(!ev.some(e => e.type === 'throw'), `pudotus ${dropT} s`, ev.map(e => e.type).join(','));
    if (dropT >= 0.3) check(ev.some(e => e.type === 'drop'), `pudotus ${dropT} s ilmoitetaan`, ev.map(e => e.type).join(','));
  }
  // 6. a dip of the hand just before the throw must not eat the throw
  for (const v0 of [2, 4, 6]) {
    const sim = H.simulate({ v0, windup: true, w0: [0, 0, 7], seed: 9 });
    const t = throwOf(detect(sim.samples));
    check(t.length === 1 && Math.abs(t[0].h - sim.truth.h) <= tol(sim.truth.h), `vauhdinotto v0=${v0}`, JSON.stringify(t.map(x => x.h.toFixed(3))));
  }
  // 7. a phone waved and turned in the hand for a minute: no throws
  {
    let q = [1, 0, 0, 0], w = [0, 0, 0], acc = [0, 0, 0], seed = 3;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
    const samples = [];
    for (let i = 0; i < 3600; i++) {
      const dt = 1 / 60;
      w = w.map(x => clampN(x * 0.97 + rnd() * 0.9, 5));
      acc = acc.map(x => clampN(x * 0.9 + rnd() * 3, 0.55 * G));
      const m = Math.hypot(...w), ang = m * dt;
      if (ang > 1e-9) { const s = Math.sin(ang / 2) / m; q = qmulT(q, [Math.cos(ang / 2), w[0] * s, w[1] * s, w[2] * s]); }
      const f = rotT([q[0], -q[1], -q[2], -q[3]], [acc[0], acc[1] + G, acc[2]]);
      samples.push({ t: 50 + i * dt, a: f, w: w.slice(), g: true });
    }
    const ev = detect(samples);
    check(!ev.some(e => e.type === 'throw' || e.type === 'flight'), 'heiluttelu kädessä', ev.map(e => e.type).join(','));
  }
  // 8. a swing of the hand: the phone goes light for a moment but stays in the hand (with the tremor of a hand).
  // Its push and catch do not match the time it felt weightless, or it is not clean enough to be free fall.
  let swings = 0, swingThrows = 0;
  for (const v0 of [1.5, 2, 3, 4, 5]) for (const tau of [0.2, 0.3, 0.45, 0.6]) for (const k of [0.92, 1, 1.06]) for (const seed of [3, 4]) {
    // a hand that falls with the phone for just the time its push would give (2·v0/g) moves it exactly as a throw
    // does: only the tremor of the hand tells it apart, so those are left out
    if (Math.abs(tau - 2 * v0 / G) < 0.15 * tau) continue;
    swings++;
    const ev = detect(H.simulate({ v0, follow: { tau, k, shake: 1.2 }, w0: seed === 4 ? [0, 0, 3] : [0, 0, 0], seed }).samples, { enforce: true });
    const n = ev.filter(e => e.type === 'throw').length;
    swingThrows += n;
    check(n === 0, `kädenheilautus v0=${v0} ${tau} s k=${k} s${seed}`, ev.map(e => e.type + (e.data && e.data.why ? ':' + e.data.why : '')).join(','));
  }
  lines.push(`Kädenheilautuksia ${swings}, heitoiksi laskettu ${swingThrows}`);
  // and real throws, even noisy and spinning ones, are not rejected
  for (const noiseA of [0.15, 0.3]) for (const w0 of [[0, 0, 0], [12, 0, 0], [8, 8, 8], [0, 0, 20]]) for (const v0 of [2, 5]) {
    const ev = detect(H.simulate({ v0, w0, noiseA, r: [0.03, 0.05, 0.004], seed: 21 }).samples, { enforce: true });
    check(throwOf(ev).length === 1 && !ev.some(e => e.type === 'reject'), `kohinainen heitto v0=${v0} w=${w0} kohina ${noiseA}`, ev.map(e => e.type + (e.data && e.data.why ? ':' + e.data.why : '')).join(','));
  }
  // by default the check is off: the same swing counts as a throw
  {
    const ev = detect(H.simulate({ v0: 3, follow: { tau: 0.3, k: 1, shake: 1.2 }, seed: 3 }).samples);
    check(!H.DET.enforce && throwOf(ev).length === 1 && !ev.some(e => e.type === 'reject'), 'tarkistus pois päältä', ev.map(e => e.type).join(','));
  }
  // short tosses with a very fast spin: whatever the verdict, each flight ends
  for (const v0 of [1, 1.5, 2]) for (const seed of [2, 3]) detect(H.simulate({ v0, w0: [30, 0, 0], r: [0.03, 0.05, 0.004], seed }).samples);
  check(openFlights === 0, 'jokainen lento päättyy', `${openFlights} kesken jäänyttä: ${openExample}`);
  // 10. levels: every goal can be met, a weak throw does not meet it, streaks break, texts are whole
  {
    const L = H.LEVELS, MAIN = ['voltti', 'tynnyri', 'hyrra', 'korkkiruuvi', 'tuulimylly', 'varial', 'pesukone', 'hissi'];
    check(L.length === 100, '100 kenttää', L.length);
    const ideal = c => ({
      h: c.w ? (c.w[0] + c.w[1]) / 2 : c.h != null ? c.h + 0.01 : 0.5,
      tricks: (c.t || []).map(([id, n]) => ({ id, n: n || 1 })), mult: c.m || 1, score: c.s || 500,
    });
    const weak = { h: 0.1, tricks: [], mult: 1, score: 100 };
    const ideals = lv => !lv.seq ? [ideal(lv)] : lv.seq.items ? lv.seq.items.map(ideal)
      : lv.seq.kind === 'same' ? Array.from({ length: lv.seq.n }, () => ideal({ h: 0.6 }))
      : MAIN.slice(0, lv.seq.n).map(id => ideal({ t: [[id]] }));
    L.forEach((lv, i) => {
      const run = {}, list = ideals(lv);
      const outs = list.map(r => H.levelStep(lv, run, r));
      check(outs[outs.length - 1].done && outs.slice(0, -1).every(o => !o.done), `kenttä ${i + 1} onnistuu`, JSON.stringify(outs));
      if (i > 0) check(!H.levelStep(lv, {}, weak).done, `kenttä ${i + 1}: heikko heitto ei riitä`, '');
      for (const lang of ['fi', 'en']) {
        const g = H.levelGoal(i + 1, H.STRINGS[lang]);
        check(g && !/undefined|NaN|\[object/.test(g), `kenttä ${i + 1} teksti ${lang}`, g);
      }
    });
    // a miss in the middle of a streak starts it over
    const order = L[79], run = {}, it = order.seq.items.map(ideal);
    const o = [it[0], it[1], weak, it[2]].map(r => H.levelStep(order, run, r));
    check(!o.some(x => x.done) && o[3].k === 0, 'putki katkeaa', JSON.stringify(o));
    const run2 = {};
    const o2 = [it[0], it[1], it[2]].map(r => H.levelStep(order, run2, r));
    check(o2[2].done, 'putki uudestaan', JSON.stringify(o2));
    const dist = L[96], run3 = {};
    const d = ['voltti', 'tynnyri', 'voltti', 'hyrra', 'varial', 'pesukone'].map(id => H.levelStep(dist, run3, ideal({ t: [[id]] })));
    check(!d[4].done && d[5].done, 'eri temput putkeen', JSON.stringify(d.map(x => x.k)));
    // real simulated throws pass the first levels of the trick worlds
    const sim = (o, n) => { const t = throwOf(detect(H.simulate(o).samples)); return t.length === 1 && H.levelStep(L[n - 1], {}, t[0]).done; };
    check(sim({ v0: 3, w0: [0, 0, 13], seed: 4 }, 12), 'simuloitu hyrrä 360 läpäisee kentän 12', '');
    check(sim({ v0: 3.5, w0: [0, 10, 0], seed: 4 }, 21), 'simuloitu tynnyri läpäisee kentän 21', '');
    check(sim({ v0: 3, seed: 4 }, 31), 'simuloitu hissi läpäisee kentän 31', '');
    check(sim({ v0: 3.5, w0: [12, 0.05, 0], seed: 4 }, 41), 'simuloitu voltti läpäisee kentän 41', '');
    check(!sim({ v0: 2, seed: 4 }, 10), 'matala heitto ei läpäise kenttää 10', '');
  }
  // 9. the trick judge on its own
  const J = f => H.judge(Object.assign({ gyro: true, h: 1, A: [0, 0, 0], total: 0, peak: 0, land: 0, soft: false }, f));
  const has = (r, id, n) => r.tricks.some(t => t.id === id && (n == null || t.n === n));
  check(has(J({}), 'hissi'), 'hissi', JSON.stringify(J({})));
  check(!has(J({ h: 0.2 }), 'hissi'), 'hissi vaatii 30 cm', '');
  { const r = J({ A: [725, 20, 15], total: 730, land: 12 }); check(has(r, 'voltti', 2) && has(r, 'puhdasvoltti') && !has(r, 'telemark') && r.mult === 4.5, 'tuplavoltti + puhdas', JSON.stringify(r)); }
  { const r = J({ A: [400, 120, 60], total: 420, land: 175 }); check(has(r, 'voltti', 1) && has(r, 'mailavoltti'), 'mailavoltti', JSON.stringify(r)); }
  { const r = J({ A: [0, 0, 545], total: 545, land: 178 }); check(has(r, 'hyrra', 3) && r.mult === 1.75, 'hyrrä 540', JSON.stringify(r)); }
  { const r = J({ A: [0, 370, 360], total: 520, land: 20 }); check(has(r, 'varial', 1) && has(r, 'telemark'), 'varial + telemark', JSON.stringify(r)); }
  { const r = J({ A: [300, 310, 320], total: 720, peak: 1200 }); check(has(r, 'pesukone', 2) && has(r, 'turbo'), 'linkous + turbo', JSON.stringify(r)); }
  { const r = J({ A: [380, 0, 370], total: 530 }); check(has(r, 'tuulimylly', 1), 'tuulimylly', JSON.stringify(r)); }
  { const r = J({ A: [380, 370, 0], total: 530 }); check(has(r, 'korkkiruuvi', 1), 'korkkiruuvi', JSON.stringify(r)); }
  { const r = J({ A: [0, 355, 0], total: 355, land: 90, soft: true }); check(has(r, 'tynnyri', 1) && has(r, 'pehmea') && r.mult === 1.75, 'tynnyri + pehmeä koppi', JSON.stringify(r)); }
  { const r = J({ gyro: false, soft: true, h: 0.5 }); check(r.tricks.length === 1 && has(r, 'pehmea'), 'ilman gyroa vain pehmeä koppi', JSON.stringify(r)); }

  function clampN(x, m) { return Math.max(-m, Math.min(m, x)); }
  function qmulT(a, b) {
    const q = [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
    const n = Math.hypot(...q); return q.map(x => x / n);
  }
  function rotT(q, v) {
    const [w, x, y, z] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
  }

  lines.unshift(failed.length ? `${failed.length}/${count} testiä epäonnistui` : `Kaikki ${count} testiä OK`);
  const report = lines.concat(failed).join('\n');
  console.log(report);
  try {
    const pre = document.createElement('pre');
    pre.style.cssText = 'position:fixed;inset:auto 0 0 0;z-index:9;max-height:50%;overflow:auto;margin:0;padding:12px;background:#fff;color:#000;font:13px monospace;white-space:pre-wrap';
    pre.textContent = report; document.body.appendChild(pre);
  } catch (e) {}
  return { ok: failed.length === 0, failed, lines };
};
if (/[?&]auto\b/.test(location.search)) addEventListener('load', () => setTimeout(window.heittoTesti, 50));
