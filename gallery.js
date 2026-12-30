// 收藏馆：78 张牌正面朝上，按大牌和四种花色排开，点一张看大图、正逆位和画的出处。
// 只是用来翻看，和抽牌互不影响：打开它不会动桌上的牌，也看不出牌扇里哪张是哪张
{
  const $ = (id) => document.getElementById(id),
    el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    small = (id) => `ink/small/${id}.webp?v=1`, // 换过牌面要重新生成小图，见 README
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
    card = $('galCard');
  let at = -1,
    turned = false;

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
    if (b) look(+b.dataset.id, b.firstChild.getBoundingClientRect());
  };

  // —— 单张
  const turn = (v) => {
    turned = v;
    card.classList.toggle('dn', v);
    $('galUp').setAttribute('aria-pressed', !v);
    $('galDown').setAttribute('aria-pressed', v);
  };
  const look = (id, from) => {
    const c = DECK[id],
      a = ART[id],
      first = at < 0;
    at = id;
    $('galKind').textContent = c.suit == null ? `大牌　${ROMAN[c.major]}` : `小牌　${ROOMS[c.suit + 1][0]}`;
    $('galName').textContent = c.name;
    $('galUp').lastChild.textContent = c.up;
    $('galDown').lastChild.textContent = c.down;
    $('galSay').textContent = a.y;
    $('galArt').textContent = `${a.a}《${a.t}》，${a.m}藏`;
    $('galPrev').disabled = id === 0;
    $('galNext').disabled = id === 77;
    card.style.transition = 'none'; // 换一张时直接摆正，不把上一张的转身带过来
    turn(false);
    card.src = small(id);
    card.alt = `${c.name}的牌面：${a.y}`;
    pic(id).then(
      (i) => at === id && (card.src = i.src),
      () => {}, // 大图读不到，就留着小图
    );
    one.hidden = false;
    $('galAll').inert = true;
    $('galTxt').scrollTop = 0;
    card.offsetWidth;
    card.style.transition = '';
    if (!calm) {
      const r = card.getBoundingClientRect();
      fig.animate(
        from
          ? [
              { transform: `translate(${from.x + from.width / 2 - r.x - r.width / 2}px,${from.y + from.height / 2 - r.y - r.height / 2}px) scale(${from.width / r.width})` },
              { transform: 'none' },
            ]
          : [{ opacity: 0 }, { opacity: 1 }],
        { duration: from ? 620 : 380, easing: 'cubic-bezier(.22,.7,.2,1)' },
      );
    }
    if (first) $('galBack').focus({ preventScroll: true });
  };
  const back = () => {
    const b = list.querySelector(`[data-id="${at}"]`);
    at = -1;
    one.hidden = true;
    $('galAll').inert = false;
    b?.scrollIntoView({ block: 'nearest' }); // 看到哪张，就回到哪张
    b?.focus({ preventScroll: true });
  };
  const step = (d) => {
    if (at >= 0 && at + d >= 0 && at + d < 78) look(at + d);
  };
  $('galBack').onclick = back;
  $('galPrev').onclick = () => step(-1);
  $('galNext').onclick = () => step(1);
  $('galUp').onclick = () => turn(false);
  $('galDown').onclick = () => turn(true);
  // 点牌，牌倒过来；横着划，换一张
  let x0 = null;
  fig.onpointerdown = (e) => {
    x0 = e.clientX;
    fig.setPointerCapture(e.pointerId);
  };
  fig.onpointerup = (e) => {
    if (x0 == null) return;
    const d = e.clientX - x0;
    x0 = null;
    if (Math.abs(d) > 40) step(d < 0 ? 1 : -1);
    else if (Math.abs(d) < 8) turn(!turned);
  };
  fig.onpointercancel = () => (x0 = null);
  gal.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && at >= 0) {
      e.preventDefault();
      step(d);
    }
  });
  gal.addEventListener('cancel', (e) => {
    if (at < 0) return;
    e.preventDefault(); // 按 Esc 先退回全部牌，再按一次才离开
    back();
  });

  $('openGal').onclick = () => {
    gal.showModal();
    if (!list.children.length) build();
    list.focus({ preventScroll: true });
  };
  for (const b of gal.querySelectorAll('.shut'))
    b.onclick = () => {
      if (at >= 0) back();
      gal.close();
    };
}
