// 收藏馆：78 张牌正面朝上，按大牌和四种花色排开，点一张看大图、正逆位和画的出处。
// 只是用来翻看，和抽牌互不影响：打开它不会动桌上的牌，也看不出牌扇里哪张是哪张
//
// 里面没有按钮，直接碰牌：点一张拿起来，左右拨着看，再点一下或往下拉，放回原处。
// 在最上面再往下拉，或点页头的字，就离开收藏馆。
//
// 一共三层：首页或牌桌 → 全部牌 → 单张。进一层就在浏览历史里记一层，
// 所以放回去、Esc、手机的返回键和返回手势都是同一件事：退一层，不多退
{
  const $ = (id) => document.getElementById(id),
    el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    small = (id) => `ink/small/${id}.webp?v=3`, // 换过牌面要重新生成小图，见 README
    ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'],
    ROOMS = [
      ['大牌', '二十二张，也叫大阿尔卡那。讲大事和转折。'],
      ['权杖', '十四张，属火。讲行动、热情和野心。'],
      ['圣杯', '十四张，属水。讲感受和人与人的关系。'],
      ['宝剑', '十四张，属风。讲想法、决定和冲突。'],
      ['星币', '十四张，属土。讲钱、工作和身体。'],
    ],
    room = (c) => (c.suit == null ? 0 : c.suit + 1),
    gal = $('gal'),
    list = $('galList'),
    one = $('galOne'),
    fig = $('galFig'),
    track = $('galTrack'),
    head = document.querySelector('claude-header'), // 页头一直留着
    name = head.querySelector('b'),
    EASE = 'cubic-bezier(.22,.7,.2,1)',
    others = [...document.body.children].filter((e) => e !== gal && e !== head && !/^(SCRIPT|STYLE)$/.test(e.tagName));
  let at = -1, // 正在看哪张；-1 是全部牌
    when = 0, // 上次进退一层的时刻
    turned = false,
    top = 0; // 上次翻到哪里

  // —— 全部牌
  const build = () => {
    ROOMS.forEach(([n, about], k) => {
      const s = el('section'),
        g = el('div', 'gcards'),
        tab = el('button', '', n);
      s.append(el('h3', '', n), el('p', '', about), g);
      DECK.forEach((c, id) => {
        if (room(c) !== k) return;
        const b = el('button'),
          i = new Image();
        i.loading = 'lazy';
        i.decoding = 'async';
        i.width = 270;
        i.height = 450;
        i.alt = '';
        i.src = small(id);
        b.dataset.id = id;
        b.append(i, el('span', '', c.name));
        if (!k) b.lastChild.prepend(el('small', '', ROMAN[c.major]));
        g.append(b);
      });
      tab.onclick = () => list.scrollTo({ top: s.offsetTop - list.offsetTop, behavior: calm ? 'auto' : 'smooth' });
      $('galNav').append(tab);
      list.append(s);
    });
    mark();
  };
  // 滚到哪一类，上面就标哪一类
  const mark = () => {
    const S = [...list.children],
      y = list.scrollTop + list.offsetTop + list.clientHeight * 0.35;
    let k = S.findLastIndex((s) => s.offsetTop <= y);
    if (list.scrollTop + list.clientHeight >= list.scrollHeight - 4) k = S.length - 1;
    [...$('galNav').children].forEach((b, i) => b.setAttribute('aria-current', i === Math.max(0, k)));
  };
  list.addEventListener('scroll', mark, { passive: true });
  list.onclick = (e) => {
    const b = e.target.closest('[data-id]');
    if (b) nav({ gal: +b.dataset.id });
  };
  const thumb = (id) => list.querySelector(`[data-id="${id}"]`);

  // —— 单张：牌排成一条，pos 是正对着的位置，手指拖着走，松手滑到最近的一张
  let pos = 0,
    goal = 0,
    raf = 0,
    last = 0,
    pull = 0, // 往下拉了多少
    flying = null;
  const slides = new Map(),
    slide = (id) => {
      let s = slides.get(id);
      if (s) return s;
      s = new Image();
      s.draggable = false;
      s.alt = '';
      s.dataset.n = id;
      s.src = small(id);
      slides.set(id, s);
      track.append(s);
      return s;
    },
    gap = () => track.offsetWidth * 0.94 + 14,
    draw = () => {
      const w = gap(),
        c = Math.round(pos),
        n = Math.ceil(fig.offsetWidth / 2 / w + 0.4); // 屏幕多宽就摆多少张
      for (const [id, s] of slides)
        if (Math.abs(id - c) > n + 1) {
          s.remove();
          slides.delete(id);
        }
      for (let id = Math.max(0, c - n); id <= Math.min(77, c + n); id++) slide(id);
      for (const [id, s] of slides) {
        const d = id - pos,
          k = Math.min(1, Math.abs(d));
        s.style.transform = `translateX(${d * w}px) scale(${1 - k * 0.14})`;
        s.style.opacity = 1 - k * 0.5;
        if (Math.abs(d) < 1.5 && !s.big) {
          s.big = true; // 快到跟前了才读大图
          pic(id).then(
            (i) => slides.get(id) === s && (s.src = i.src),
            () => {}, // 读不到，就留着小图
          );
        }
        s.classList.toggle('dn', turned && id === at);
        s.alt = id === at ? `${DECK[id].name}的牌面：${ART[id].y}` : '';
      }
      track.style.transform = pull ? `translateY(${pull}px) scale(${1 - Math.min(0.25, pull / 1400)})` : '';
      one.style.setProperty('--veil', Math.max(0, 1 - pull / 260));
    },
    run = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const f = 1 - Math.exp(-dt * 11);
      pos += (goal - pos) * f;
      pull -= pull * f;
      const done = Math.abs(goal - pos) < 0.001 && pull < 0.3;
      if (done) {
        pos = goal;
        pull = 0;
      }
      draw();
      if (done) one.classList.remove('pull');
      raf = done ? 0 : requestAnimationFrame(run);
    },
    settle = () => {
      if (calm) {
        pos = goal;
        pull = 0;
        one.classList.remove('pull');
        return draw();
      }
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(run);
    },
    halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

  const turn = (v) => {
    turned = v;
    $('galUp').setAttribute('aria-pressed', !v);
    $('galDown').setAttribute('aria-pressed', v);
    slides.get(at)?.classList.toggle('dn', v);
  };
  // 换成第 id 张：文字马上换，牌由 settle 滑过去
  const show = (id) => {
    const c = DECK[id],
      a = ART[id],
      k = room(c),
      n = DECK.slice(0, id + 1).filter((x) => room(x) === k).length;
    at = id;
    goal = id;
    $('galKind').textContent = k ? `${ROOMS[k][0]}　${n} / 14` : `大牌　${ROMAN[c.major]}`;
    $('galName').textContent = c.name;
    $('galUp').lastChild.textContent = c.up;
    $('galDown').lastChild.textContent = c.down;
    $('galSay').textContent = a.y;
    $('galArt').textContent = `${a.a}《${a.t}》，${a.m}藏`;
    turn(false);
    $('galTxt').scrollTop = 0;
    if (!calm) $('galSwap').animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  };
  const go = (id) => {
    id = Math.min(77, Math.max(0, id));
    if (at >= 0 && id !== at) {
      mem({ gal: id }, true); // 左右换牌不算进了一层，放回去时直接回全部牌
      show(id);
    }
    settle();
  };
  // 牌在小图和大图之间飞：进来从那张小图放大，退出时缩回正在看的那张
  const fly = (id, out) => {
    flying?.();
    const b = thumb(id).firstChild,
      r = b.getBoundingClientRect(),
      t = track.getBoundingClientRect(),
      m = new DOMMatrix(getComputedStyle(track).transform),
      s = r.width / track.offsetWidth,
      cx = t.x + t.width / 2 - m.e,
      cy = t.y + t.height / 2 - m.f,
      small = `translate(${r.x + r.width / 2 - cx}px,${r.y + r.height / 2 - cy}px) scale(${s})`,
      big = out ? getComputedStyle(track).transform : 'none',
      o = { duration: out ? 460 : 560, easing: EASE, fill: 'both' },
      from = +getComputedStyle(one).getPropertyValue('--veil') || 0;
    one.classList.add('fly');
    one.classList.toggle('out', out);
    b.style.visibility = 'hidden'; // 牌被拿起来了，原处先空着
    const A = [
      track.animate([{ transform: out ? big : small }, { transform: out ? small : 'none' }], o),
      $('galVeil').animate([{ opacity: out ? from : 0 }, { opacity: out ? 0 : 1 }], { ...o, duration: out ? 380 : 420 }),
      $('galTxt').animate([{ opacity: out ? from : 0 }, { opacity: out ? 0 : 1 }], { duration: out ? 160 : 420, delay: out ? 0 : 140, fill: 'both' }),
    ];
    const end = (flying = () => {
      if (flying !== end) return;
      flying = null;
      A.forEach((a) => a.cancel());
      b.style.visibility = '';
      one.classList.remove('fly', 'out');
      if (out) shut();
    });
    A[0].finished.then(end, () => {});
  };
  const shut = () => {
    halt();
    one.classList.remove('pull');
    one.hidden = true;
    slides.forEach((s) => s.remove());
    slides.clear();
  };

  // —— 三层之间
  const enter = (id) => {
    if (at === id) return;
    flying?.();
    if (at >= 0) {
      show(id); // 浏览器前进、后退时可能直接从一张跳到另一张
      return settle();
    }
    halt();
    slides.forEach((s) => s.remove());
    slides.clear();
    one.hidden = false;
    $('galAll').inert = true;
    show(id);
    pos = id;
    pull = 0;
    draw();
    thumb(id).scrollIntoView({ block: 'nearest' });
    if (!calm) fly(id, false);
    when = performance.now(); // 连点两下，不会刚拿起来又放回去
    fig.focus({ preventScroll: true });
    say();
    tip();
  };
  const back = () => {
    if (at < 0) return;
    flying?.();
    halt();
    const id = at,
      b = thumb(id);
    pos = id;
    draw();
    slides.get(id).classList.remove('dn'); // 倒着的，收回去时转正
    at = -1;
    $('galAll').inert = false;
    b.scrollIntoView({ block: 'nearest' }); // 看到哪张，就回到哪张
    b.focus({ preventScroll: true });
    $('galTip').classList.remove('on');
    say();
    if (calm) shut();
    else fly(id, true);
  };
  // 头一次拿起牌，提一句怎么拨、怎么放；放回去过一次，就不再提
  let told = false;
  const tip = () => {
    try {
      told ||= !!localStorage.getItem('yunshan-gal');
      localStorage.setItem('yunshan-gal', 1);
    } catch {}
    if (told) return;
    told = true;
    $('galTip').classList.add('on');
    setTimeout(() => $('galTip').classList.remove('on'), 5200);
  };
  const say = () => $('openGal').setAttribute('aria-label', gal.open ? (at < 0 ? '离开收藏馆' : '放回去，看全部牌') : '收藏馆');
  let bye = null;
  const open = () => {
    bye?.();
    if (gal.open) return;
    // 不用 showModal：安卓的返回键会被它截走，直接关掉整个收藏馆
    others.forEach((e) => (e.inert = true));
    document.body.classList.add('ingal');
    gal.show();
    if (!list.children.length) build();
    list.scrollTop = top;
    mark();
    list.focus({ preventScroll: true });
    say();
  };
  const leave = () => {
    if (!gal.open || bye) return;
    if (at >= 0) back();
    flying?.();
    top = list.scrollTop;
    others.forEach((e) => (e.inert = false));
    document.body.classList.remove('ingal');
    gal.classList.add('bye');
    const from = getComputedStyle(gal).transform,
      a = gal.animate([{ transform: from, opacity: getComputedStyle(gal).opacity }, { transform: 'translateY(36px)', opacity: 0 }], { duration: calm ? 0 : 300, easing: 'ease-out', fill: 'both' });
    if (from !== 'none') a.effect.setKeyframes([{ transform: from, opacity: getComputedStyle(gal).opacity }, { transform: `translateY(${new DOMMatrix(from).f + 60}px)`, opacity: 0 }]);
    const end = (bye = () => {
      if (bye !== end) return;
      bye = null;
      gal.close();
      a.cancel();
      gal.classList.remove('bye');
      gal.style.transform = gal.style.opacity = '';
      say();
    });
    a.finished.then(end, () => {});
    $('openGal').focus({ preventScroll: true });
  };

  // —— 浏览历史。极少数嵌入环境不让写历史，就自己记着
  let own = null,
    past = [];
  const sync = (s) => {
    if (s?.gal == null) return leave();
    open();
    if (s.gal < 0) back();
    else enter(s.gal);
  };
  const mem = (s, same) => {
    if (!own)
      try {
        return history[same ? 'replaceState' : 'pushState'](s, '');
      } catch {
        own = [];
      }
    if (same) past.pop();
    past.push(s);
  };
  const nav = (s) => {
    mem(s);
    sync(s);
  };
  const up = () => {
    if (performance.now() - when < 320) return false; // 连点两下，只退一层
    when = performance.now();
    if (own) {
      past.pop();
      sync(past.at(-1));
    } else history.back();
    return true;
  };
  addEventListener('popstate', (e) => sync(e.state));
  // 页头：点“收藏馆”进来，再点退一层；点“云山塔罗”直接离开
  $('openGal').onclick = () => (gal.open && !bye ? up() : nav({ gal: -1 }));
  name.addEventListener('click', () => {
    if (!gal.open || bye) return;
    if (own) {
      own = past = [];
      leave();
    } else history.go(at >= 0 ? -2 : -1);
  });

  // —— 单张里的操作
  $('galUp').onclick = () => turn(false);
  $('galDown').onclick = () => turn(true);
  addEventListener(
    'keydown',
    (e) => {
      if (!gal.open || bye || e.isComposing) return;
      e.stopPropagation(); // 后面牌桌的快捷键这时不该响应
      if (e.key === 'Escape') {
        e.preventDefault();
        return up();
      }
      if (e.target === fig && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        return up();
      }
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d || at < 0 || e.altKey || e.metaKey || e.ctrlKey) return; // Alt 加左箭头是浏览器自己的返回
      e.preventDefault();
      go(at + d);
    },
    true,
  );
  // 横着拨换牌，往下拉放回去；点旁边的牌就换到那张，点正中的牌或空处也是放回去
  let g = null;
  fig.onpointerdown = (e) => {
    if (g || e.button > 0 || one.classList.contains('out') || performance.now() - when < 320) return; // 刚拿起来的那一下连点不算
    flying?.();
    halt();
    fig.setPointerCapture(e.pointerId);
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, p: pos, dir: '', v: 0, lx: e.clientX, ly: e.clientY, t: e.timeStamp };
  };
  fig.onpointermove = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.dir) {
      if (Math.hypot(dx, dy) < 8) return;
      g.dir = Math.abs(dx) >= Math.abs(dy) ? 'x' : dy > 0 ? 'y' : '-';
      fig.classList.add('drag');
      if (g.dir === 'y') one.classList.add('pull');
    }
    const dt = Math.max(1, e.timeStamp - g.t),
      v = (g.dir === 'x' ? e.clientX - g.lx : e.clientY - g.ly) / dt;
    g.v = g.v * 0.4 + v * 0.6;
    g.lx = e.clientX;
    g.ly = e.clientY;
    g.t = e.timeStamp;
    if (g.dir === 'x') {
      const p = g.p - dx / gap(),
        q = Math.min(77, Math.max(0, p));
      pos = q + (p - q) * 0.3; // 到头了还能拉一点，松手弹回
    } else if (g.dir === 'y') pull = Math.max(0, dy);
    draw();
  };
  const drop = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const { dir, p, v, t } = g,
      still = e.timeStamp - t > 90; // 停住了再松手，不算甩
    g = null;
    fig.classList.remove('drag');
    if (e.type === 'pointercancel') return settle();
    if (dir === 'y' && pull < 1) one.classList.remove('pull');
    if (!dir) {
      const r = track.getBoundingClientRect(),
        w = gap(),
        x = (e.clientX - r.x - r.width / 2) / w,
        d = Math.round(x),
        hit = e.clientY > r.y && e.clientY < r.bottom && Math.abs(x - d) * w < r.width / 2 && at + d >= 0 && at + d < 78;
      if (d && hit) return go(at + d);
      if (!up()) settle();
      return;
    }
    if (dir === 'x') {
      const f = still ? 0 : (-v * 190) / gap(), // 甩得快就多滑几张
        to = Math.round(pos + f),
        one = Math.abs(pos - p) > 0.2 || Math.abs(f) > 0.25 ? Math.sign(pos - p) : 0;
      return go(to === Math.round(p) ? Math.round(p) + one : to);
    }
    if (pull > 110 || (!still && v > 0.6 && pull > 24)) if (up()) return;
    settle();
  };
  fig.onpointerup = drop;
  fig.onpointercancel = drop;
  one.onclick = (e) => {
    if (!e.target.closest('#galFig,#galTxt')) up();
  };
  // 滚轮和触控板：牌跟着走，停下来就近对正
  let wt = 0,
    w0 = null;
  one.addEventListener(
    'wheel',
    (e) => {
      const T = $('galTxt');
      if (at < 0 || flying || e.ctrlKey || (T.contains(e.target) && T.scrollHeight > T.clientHeight + 1)) return;
      e.preventDefault();
      halt();
      w0 ??= at;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
      pos = Math.min(77.2, Math.max(-0.2, pos + Math.max(-0.6, Math.min(0.6, d / gap()))));
      draw();
      clearTimeout(wt);
      wt = setTimeout(() => {
        const s = w0,
          m = pos - s;
        w0 = null;
        if (at >= 0) go(Math.round(pos) === s && Math.abs(m) > 0.12 ? s + Math.sign(m) : Math.round(pos));
      }, 110);
    },
    { passive: false },
  );
  // 全部牌已经在最上面了还往下拉：整面跟着手下来，拉够了就离开
  let t0 = null;
  list.addEventListener('touchstart', (e) => (t0 = e.touches.length === 1 && list.scrollTop <= 0 && !bye ? { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 } : null), { passive: true });
  list.addEventListener(
    'touchmove',
    (e) => {
      if (!t0) return;
      const y = e.touches[0].clientY - t0.y;
      if (!t0.d && (y < 6 || Math.abs(e.touches[0].clientX - t0.x) > y || list.scrollTop > 0)) {
        if (y < -4) t0 = null;
        return;
      }
      if (e.cancelable) e.preventDefault();
      t0.d = Math.max(1, y);
      gal.style.transform = `translateY(${t0.d * 0.55}px)`;
      gal.style.opacity = Math.max(0.35, 1 - t0.d / 420);
    },
    { passive: false },
  );
  const letgo = (e) => {
    const d = t0?.d;
    t0 = null;
    if (!d) return;
    if (e.type === 'touchend' && d > 130 && up()) return;
    const from = { transform: gal.style.transform, opacity: gal.style.opacity };
    gal.style.transform = gal.style.opacity = '';
    if (!calm) gal.animate([from, { transform: 'none', opacity: 1 }], { duration: 320, easing: EASE });
  };
  list.addEventListener('touchend', letgo);
  list.addEventListener('touchcancel', letgo);
  addEventListener('resize', () => at >= 0 && !flying && draw());

  if (history.state?.gal != null) sync(history.state); // 看着收藏馆时刷新，还停在原处
}
