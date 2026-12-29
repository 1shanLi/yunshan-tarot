// 声音：真古琴《秋风词》按气口断句，配一层和琴同调的低音与山风；洗牌、落牌、翻牌各有自己的声响
function makeSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  let on = true;
  try {
    on = localStorage.getItem('zhiyan-tarot-snd') !== '0';
  } catch {}
  const nop = () => {};
  if (!AC)
    return {
      get on() {
        return false;
      },
      none: true,
      toggle: nop,
      wake: nop,
      phase: nop,
      moment: nop,
      tick: nop,
      hit: nop,
      bloom: nop,
      rest: nop,
      riffle: nop,
      fan: nop,
      lift: nop,
      land: nop,
      hover: nop,
    };
  const RATE = 0.9,
    SEG = [
      [0.62, 13.45],
      [13.52, 17.68],
      [17.66, 26.05],
      [26.02, 33.3],
      [33.28, 55.95],
      [55.95, 85.95],
      [86, 96.8],
      [96.85, 107],
    ],
    GAIN = [1, 2.1, 1.35, 1.15, 1.1, 1.35, 1.6, 2.1],
    NOTE = [
      [9.32, 4.1, 0.9],
      [14.78, 2.8, 2.5],
      [23.17, 2.85, 2.1],
      [9.32, 4.1, 0.8],
      [23.17, 2.85, 2.1],
    ];
  let ac = null,
    B = {},
    M = {},
    ph = 'ask',
    seg = 0,
    cur = null,
    next = 0,
    timer = 0,
    ten = null,
    loading = null,
    ready = false,
    last = 0,
    mo = false;
  const g = (v, to) => {
    const n = ac.createGain();
    n.gain.value = v;
    n.connect(to);
    return n;
  };
  const ramp = (p, v, t, at = ac.currentTime) => {
    p.cancelScheduledValues(at);
    p.setTargetAtTime(v, at, Math.max(0.005, t / 3));
  };
  const load = (n) =>
    new Promise((ok, no) => {
      if (window.INK?.[n]) return ok(INK[n]);
      const s = document.createElement('script');
      s.src = `ink/${n}.js`;
      s.onload = () => ok(INK[n]);
      s.onerror = no;
      document.head.append(s);
    }).then((b) => {
      const s = atob(b),
        a = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      return new Promise((ok, no) => ac.decodeAudioData(a.buffer, ok, no));
    });
  const noise = (sec, f) => {
    const n = Math.floor(sec * ac.sampleRate),
      b = ac.createBuffer(1, n, ac.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * f(i / n, i / ac.sampleRate);
    return b;
  };
  function build() {
    ac = new AC({ latencyHint: 'interactive' });
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -7;
    lim.knee.value = 5;
    lim.ratio.value = 12;
    lim.attack.value = 0.003;
    lim.release.value = 0.22;
    lim.connect(ac.destination);
    M.out = g(0, lim);
    const rv = ac.createConvolver(),
      n = Math.floor(3.6 * ac.sampleRate),
      ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ac.sampleRate,
          k = 0.55 * Math.exp(-t * 1.5) + 0.04;
        l += (Math.random() * 2 - 1 - l) * k;
        d[i] = l * Math.exp(-t * 1.9) * (1 - Math.exp(-t / 0.014));
      }
    }
    rv.buffer = ir;
    M.rev = g(1, rv);
    rv.connect(g(1.1, M.out));
    M.lp = ac.createBiquadFilter();
    M.lp.type = 'lowpass';
    M.lp.frequency.value = 9000;
    M.lp.Q.value = 0.3;
    M.lp.connect(M.out);
    M.qin = g(0.78, M.lp);
    g(0.34, M.rev);
    M.qs = g(0.3, M.rev);
    M.qin.connect(M.qs);
    M.bed = g(0, M.lp);
    M.sfx = g(0.8, M.out);
    M.ss = g(0.22, M.rev);
    M.sfx.connect(M.ss);
    M.hitb = g(1, M.out);
    B.tick = noise(0.03, (u, t) => Math.exp(-t / 0.0035));
    B.swish = noise(1.8, () => 1);
    window.__snd = {
      ac,
      M,
      B,
      get ph() {
        return ph;
      },
      get seg() {
        return seg;
      },
      get cur() {
        return cur;
      },
    };
    // 翻牌前收紧的一层：越转越亮，过侧面那一刻被鼓切断
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.1;
    f.frequency.value = 120;
    const o = g(0, M.out);
    f.connect(o);
    const s = ac.createBufferSource();
    s.buffer = B.swish;
    s.loop = true;
    s.connect(f);
    s.start();
    const o2 = g(0, M.out);
    for (const k of [0.5, 0.5035, 0.75]) {
      const q = ac.createOscillator();
      q.type = 'triangle';
      q.frequency.value = 90.365 * k;
      q.connect(o2);
      q.start();
    }
    ten = { f, o, o2 };
  }
  const play = (b, to, { at = 0, off = 0, dur, rate = 1, vol = 1, fi = 0.004, fo = 0.02, pan = 0 } = {}) => {
    if (!b) return null;
    const t = ac.currentTime + at,
      s = ac.createBufferSource(),
      v = ac.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    let end = v;
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      v.connect(p);
      end = p;
    }
    s.connect(v);
    end.connect(to);
    const d = (dur ?? b.duration - off) / rate;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(vol, t + fi);
    v.gain.setValueAtTime(vol, Math.max(t + fi, t + d - fo));
    v.gain.linearRampToValueAtTime(0, t + d);
    s.start(t, off, dur ?? undefined);
    s.stop(t + d + 0.05);
    return { s, v, end: t + d };
  };
  const head = (b) => {
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      if (Math.abs(d[i]) > 0.02) return Math.max(0, i / b.sampleRate - 0.002);
    return 0;
  };
  function wake() {
    if (!on || (ac && ac.state === 'running' && loading)) return;
    if (!ac)
      try {
        build();
      } catch {
        ac = null;
        return;
      }
    ac.resume?.();
    if (!loading)
      loading = Promise.all(
        ['drum', 'bell', 'bed', 'qin'].map((n) =>
          load(n).then((b) => {
            B[n] = b;
            if (n === 'drum') B.dh = head(b);
            if (n === 'bed') {
              const s = ac.createBufferSource();
              s.buffer = b;
              s.loop = true;
              s.loopStart = 1;
              s.loopEnd = 33;
              s.connect(M.bed);
              s.start(0, 1);
            }
          }),
        ),
      ).then(
        () => {
          ready = true;
          next = ac.currentTime + 1.6;
          clearInterval(timer);
          timer = setInterval(step, 250);
        },
        () => {
          loading = null;
        },
      );
    ramp(M.out.gain, 0.9, 2.4);
    mix();
  }
  // 各阶段的音乐：提问、看结果时有琴；抽牌时只留底声，让位给落牌的琴音
  const mix = () => {
    if (!ac) return;
    const t = ac.currentTime;
    ramp(
      M.bed.gain,
      mo ? 0.1 : { ask: 0.34, shuffle: 0.26, draw: 0.4, open: 0.34, read: 0.32 }[ph],
      mo ? 1.2 : 3,
      t,
    );
    ramp(M.lp.frequency, mo ? 420 : 9000, mo ? 1.1 : 2.2, t);
    ramp(M.qin.gain, mo ? 0.1 : 0.78, mo ? 0.9 : 2, t);
  };
  const playing = () => ph === 'ask' || ph === 'read';
  function step() {
    if (!ready || !on || ac.state !== 'running' || document.hidden) return;
    if (cur && ac.currentTime > cur.end) cur = null;
    if (!playing() || mo || cur || ac.currentTime < next) return;
    const [a, b] = SEG[seg % SEG.length];
    cur = play(B.qin, M.qin, {
      off: a,
      dur: b - a,
      rate: RATE,
      vol: GAIN[seg % SEG.length],
      fi: 0.02,
      fo: 0.9,
    });
    seg++;
    next = cur.end + (seg % SEG.length ? 2.2 + Math.random() * 2.6 : 9);
  }
  const hush = (d) => {
    if (cur) {
      const v = cur.v.gain,
        t = ac.currentTime;
      v.cancelScheduledValues(t);
      v.setTargetAtTime(0, t, d / 3);
      try {
        cur.s.stop(t + d * 2);
      } catch {}
      cur = null;
    }
  };
  const live = () => on && ac && ac.state === 'running';
  const swish = (at, d, f0, f1, v, pan = 0) => {
    const t = ac.currentTime + at,
      f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    f.connect(M.sfx);
    play(B.swish, f, { at, dur: d, vol: v, fi: d * 0.45, fo: d * 0.5, pan });
  };
  const tick = (at, v, r, pan = 0) => {
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.value = 1500 * r;
    f.connect(M.sfx);
    play(B.tick, f, { at, vol: v, rate: 0.7 + r * 0.35, fi: 0.0005, fo: 0.004, pan });
  };
  return {
    get on() {
      return on;
    },
    wake,
    toggle() {
      on = !on;
      try {
        localStorage.setItem('zhiyan-tarot-snd', on ? '1' : '0');
      } catch {}
      if (on) wake();
      else if (ac) {
        ramp(M.out.gain, 0, 0.5);
        hush(0.4);
        next = ac.currentTime + 2;
        setTimeout(() => {
          if (!on) ac.suspend?.();
        }, 900);
      }
    },
    hide(h) {
      if (ac) h ? ac.suspend?.() : on && ac.resume?.();
    },
    phase(p) {
      const was = ph;
      ph = p;
      if (!ac) return;
      mix();
      if (!playing()) hush(1.4);
      else if (!playingWas(was)) {
        if (p === 'read') seg = 2;
        next = ac.currentTime + (p === 'read' ? 1.2 : 2.5);
      }
    },
    moment(v) {
      mo = v;
      if (live()) {
        mix();
        if (v) hush(1.6);
        else {
          ramp(ten.o.gain, 0, 0.3);
          ramp(ten.o2.gain, 0, 0.3);
        }
      }
    },
    // a：转过的比例，0.5 是正侧面
    tension(a) {
      if (!live()) return;
      const t = ac.currentTime,
        k = a < 0.5 ? Math.pow(a * 2, 1.7) : 0;
      ten.o.gain.setTargetAtTime(k * 0.085, t, a < 0.5 ? 0.08 : 0.012);
      ten.o2.gain.setTargetAtTime(a < 0.5 ? 0.05 + k * 0.15 : 0, t, a < 0.5 ? 0.12 : 0.012);
      ten.f.frequency.setTargetAtTime(110 + k * 620, t, 0.08);
    },
    hit() {
      if (!live()) return;
      last = ac.currentTime;
      play(B.drum, M.hitb, { off: B.dh || 0, vol: 1, fi: 0.0008, fo: 0.3 });
    },
    bloom(at = 0.55) {
      if (live()) play(B.bell, M.sfx, { at, vol: 0.42, fi: 0.002, fo: 0.6 });
    },
    riffle() {
      if (!live()) return;
      swish(0.02, 0.34, 500, 1300, 0.1, -0.3);
      swish(0.1, 0.34, 600, 1500, 0.1, 0.3);
      for (let i = 0; i < 78; i++)
        tick(
          0.8 + i * 0.0115 + Math.random() * 0.004,
          0.16 + 0.16 * Math.sin((Math.PI * i) / 78),
          0.75 + (i / 78) * 0.6 + Math.random() * 0.25,
          i % 2 ? 0.35 : -0.35,
        );
      swish(1.7, 0.2, 900, 350, 0.16);
      tick(1.9, 0.5, 0.35);
      tick(1.93, 0.35, 0.3);
    },
    fan() {
      if (!live()) return;
      swish(0.15, 1.25, 500, 2100, 0.13);
      for (let i = 0; i < 46; i++)
        tick(
          0.25 + Math.pow(i / 46, 0.8) * 1.05,
          0.045 + 0.05 * Math.random(),
          1 + Math.random() * 0.7,
          (i / 46 - 0.5) * 1.2,
        );
    },
    hover() {
      if (!live() || ac.currentTime - last < 0.05) return;
      last = ac.currentTime;
      tick(0, 0.07, 1.1 + Math.random() * 0.3);
    },
    lift() {
      if (live()) {
        tick(0, 0.22, 0.8);
        swish(0.05, 1.5, 260, 900, 0.13);
      }
    },
    land(k) {
      if (!live()) return;
      const [o, d, v] = NOTE[k % NOTE.length];
      tick(0, 0.55, 0.28);
      if (B.qin)
        play(B.qin, M.qin, { off: o, dur: d, rate: RATE * (k === 3 ? 1.5 : 1), vol: v, fi: 0.004, fo: 1 });
    },
  };
  function playingWas(p) {
    return p === 'ask' || p === 'read';
  }
}
