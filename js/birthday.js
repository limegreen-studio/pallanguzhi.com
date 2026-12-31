/* Sheila Ammachi's birthday. Shows only on her day (India time), or any day with ?birthday=1 to preview.
   Loads after art.js + paati.js and before game.js, so every Ammachi drawn by game.js wears the cap. */
(function () {
  const PZ = window.PZ;
  const DAY = '12-31'; // month-day
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).reduce((o, p) => ((o[p.type] = p.value), o), {});
  const preview = new URLSearchParams(location.search).get('birthday') === '1';
  if (`${today.month}-${today.day}` !== DAY && !preview) return;
  document.body.classList.add('bday');

  const INK = '#1E1714', LINE = '#3B2418';
  const RUST = '#B4462B', MUSTARD = '#E7A33A', LEAF = '#3F7150', INDIGO = '#36447E', PAPER = '#F3E6CC';
  const $ = (s) => document.querySelector(s);

  /* ---------- the cap: silk cone, zari bands, jasmine pom-pom ---------- */
  const cap = (id) => `<g class="p-cap" transform="translate(147 67) rotate(-7)">
    <clipPath id="bd-cone-${id}"><path d="M-29 0 C-20 -20 -8 -44 0 -60 C8 -44 20 -20 29 0 C16 8 -16 8 -29 0Z"/></clipPath>
    <path d="M-29 0 C-20 -20 -8 -44 0 -60 C8 -44 20 -20 29 0 C16 8 -16 8 -29 0Z" fill="${RUST}"/>
    <g clip-path="url(#bd-cone-${id})">
      <path d="M-34 -12 C-14 -2 14 -6 32 -22 L28 -34 C14 -20 -12 -16 -26 -24Z" fill="${INDIGO}"/>
      <path d="M-22 -34 C-8 -28 10 -32 20 -44 L14 -54 C6 -44 -8 -40 -16 -44Z" fill="${INDIGO}"/>
      <path d="M-34 -12 C-14 -2 14 -6 32 -22 M-26 -24 C-12 -16 14 -20 28 -34 M-22 -34 C-8 -28 10 -32 20 -44 M-16 -44 C-8 -40 6 -44 14 -54" stroke="#F1CF7A" stroke-width="1.7" fill="none"/>
      <g fill="#F3D489"><circle cx="-13" cy="-13" r="1.8"/><circle cx="1" cy="-13" r="1.8"/><circle cx="14" cy="-18" r="1.8"/><circle cx="-5" cy="-37" r="1.5"/><circle cx="6" cy="-39.5" r="1.5"/></g>
      <path d="M6 -60 C14 -40 24 -16 34 4 L18 8 C16 -18 10 -40 0 -58Z" fill="#1E0C06" opacity=".22"/>
      <path d="M-20 -6 C-14 -22 -8 -36 -3 -48" stroke="#FFE9C8" stroke-width="2.6" opacity=".35" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M-29 0 C-20 -20 -8 -44 0 -60 C8 -44 20 -20 29 0 C16 8 -16 8 -29 0Z" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-29 0 C-16 8 16 8 29 0" stroke="${LINE}" stroke-width="7.5" fill="none" stroke-linecap="round"/>
    <path d="M-29 0 C-16 8 16 8 29 0" stroke="#E2AE46" stroke-width="4.6" fill="none" stroke-linecap="round"/>
    <path d="M-29 0 C-16 8 16 8 29 0" stroke="#FFF1C0" stroke-width="2.2" stroke-dasharray=".1 5" fill="none" stroke-linecap="round"/>
    <g transform="translate(0 -61)">${[...Array(10)].map((_, i) => `<path transform="rotate(${i * 36})" d="M0 0 C-3.5 -4 -2.5 -9 0 -10.5 C2.5 -9 3.5 -4 0 0Z" fill="#FFFEF7" stroke="#9C8E74" stroke-width=".8"/>`).join('')}
      <circle r="3.4" fill="url(#pz-gold-dot)" stroke="#5A3608" stroke-width=".8"/></g>
  </g>`;
  const paati = PZ.art.paati;
  let caps = 0; // each cap needs its own clip id, or hiding one screen blanks the caps on the others
  PZ.art.paati = () => paati().replace('<!-- emotion accents -->', cap(++caps));

  /* ---------- her birthday greeting ---------- */
  const HELLO = [
    { t: 'Innikku en birthday, kanna! Aanaalum jeyikka vida maatten.', e: 'It’s my birthday today, dear! I still won’t let you win.' },
    { t: 'Birthday-ku cake undu, coffee undu. Vaa, aadalaam!', e: 'There’s cake and there’s coffee. Come, let’s play!' },
  ];
  const line = PZ.paatiLine;
  let n = 0;
  PZ.paatiLine = (kind) => (kind === 'hello' ? HELLO[n++ % HELLO.length] : line(kind));

  /* ---------- decorations ---------- */
  // paper flags and mango leaves strung on a sagging rope, like a thoranam
  function bunting(W, swags, sag) {
    const w = W / swags;
    let rope = 'M0 6', bits = '', c = 0;
    for (let s = 0; s < swags; s++) {
      const x0 = s * w;
      rope += ` Q${x0 + w / 2} ${6 + sag * 2} ${x0 + w} 6`;
      const k = Math.round(w / 34);
      for (let i = 0; i < k; i++) {
        const t = (i + 0.5) / k;
        const x = x0 + w * t, y = 6 + 4 * sag * t * (1 - t);
        const a = (Math.atan2(4 * sag * (1 - 2 * t), w) * 180) / Math.PI;
        const col = [RUST, MUSTARD, INDIGO, PAPER][c % 4];
        bits += i % 2
          ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 0.6).toFixed(1)})"><path d="M0 0 C-9 9 -7 24 0 34 C7 24 9 9 0 0Z" fill="${LEAF}" stroke="${INK}" stroke-width="1.8"/><path d="M0 3 V28 M0 12 l-4 4 M0 12 l4 4 M0 19 l-3 4 M0 19 l3 4" stroke="#A9C79A" stroke-width="1" fill="none" opacity=".8"/></g>`
          : `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><path d="M-15 0 H15 L0 32Z" fill="${col}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-9.5 3.5 H9.5 L0 24Z" fill="none" stroke="${col === PAPER ? RUST : PAPER}" stroke-width="1.1" stroke-dasharray="1.5 3" opacity=".75"/></g>`;
        if (!(i % 2)) c++;
      }
    }
    for (let s = 1; s < swags; s++) bits += `<circle cx="${s * w}" cy="7" r="8" fill="${MUSTARD}" stroke="${INK}" stroke-width="1.8"/><circle cx="${s * w}" cy="7" r="4" fill="none" stroke="${RUST}" stroke-width="2" stroke-dasharray="2 1.5"/>`;
    return `<svg viewBox="0 0 ${W} ${sag + 46}" aria-hidden="true"><path d="${rope}" stroke="${INK}" stroke-width="3.6" fill="none"/><path d="${rope}" stroke="#C8902E" stroke-width="1.6" stroke-dasharray="4 2" fill="none"/>${bits}</svg>`;
  }

  function balloon(x, y, r, col, tx, ty, i) {
    const b = y + r * 1.18;
    return `<g class="bd-b" style="animation-delay:-${i * 1.7}s">
      <path d="M${x} ${b + 6} C${x - 10} ${b + 40} ${tx + 12} ${ty - 50} ${tx} ${ty}" stroke="${INK}" stroke-width="1.6" fill="none" opacity=".75"/>
      <path d="M${x} ${b - 2} l-6 9 h12Z" fill="${col}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M${x} ${y - r} C${x + r * 1.18} ${y - r} ${x + r * 1.1} ${y + r * 0.6} ${x} ${b} C${x - r * 1.1} ${y + r * 0.6} ${x - r * 1.18} ${y - r} ${x} ${y - r}Z" fill="${col}" stroke="${INK}" stroke-width="2.4"/>
      <path d="M${x + r * 0.34} ${y - r * 0.8} C${x + r * 0.95} ${y - r * 0.4} ${x + r * 0.75} ${y + r * 0.5} ${x + r * 0.16} ${b - 5} C${x + r * 0.5} ${y + r * 0.3} ${x + r * 0.62} ${y - r * 0.3} ${x + r * 0.34} ${y - r * 0.8}Z" fill="${INK}" opacity=".16"/>
      <path d="M${x - r * 0.55} ${y + r * 0.05} C${x - r * 0.62} ${y - r * 0.3} ${x - r * 0.45} ${y - r * 0.6} ${x - r * 0.18} ${y - r * 0.7}" stroke="#FFF7E2" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".7"/>
    </g>`;
  }
  const balloons = () => `<svg viewBox="0 0 170 230" aria-hidden="true">
    ${balloon(50, 62, 32, INDIGO, 88, 222, 0)}${balloon(122, 70, 31, MUSTARD, 88, 222, 1)}${balloon(86, 44, 36, RUST, 88, 222, 2)}
    <path d="M88 206 C76 194 68 204 88 208 C108 204 100 194 88 206 M88 208 l-8 14 M88 208 l8 14" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M88 206 C76 194 68 204 88 208 C108 204 100 194 88 206 M88 208 l-8 14 M88 208 l8 14" stroke="${MUSTARD}" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;

  // black forest cake on a brass thattu: chocolate sponge, cream, cherries, chocolate shavings, one candle
  const cherry = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-10 5 C-11 -1 -6 -3 -5 -5 C-2 -8 2 -8 5 -5 C6 -3 11 -1 10 5 C6 9 -6 9 -10 5Z" fill="#FFFAEE" stroke="${INK}" stroke-width="1.8"/>
    <path d="M1 -13 C2 -20 5 -23 9 -25" stroke="#4F7A3C" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <circle cy="-8" r="6.4" fill="#A3141C" stroke="${INK}" stroke-width="1.6"/><circle cx="-2.2" cy="-10.4" r="1.7" fill="#FF9B8C"/></g>`;
  const shavings = (pts) => pts.map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-5 0 Q0 -3.5 5 0" stroke="#3A160B" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('');
  const cake = `<svg viewBox="0 0 180 150" aria-hidden="true">
    <circle class="bd-glow" cx="90" cy="17" r="34" fill="url(#pz-glow)"/>
    <ellipse cx="90" cy="138" rx="84" ry="10" fill="url(#pz-brass)" stroke="${INK}" stroke-width="2.4"/>
    <ellipse cx="90" cy="135" rx="72" ry="6" fill="#7A4A0C" opacity=".45"/>
    <clipPath id="bd-sponge"><path d="M28 72 V127 C42 141 138 141 152 127 V72Z"/></clipPath>
    <g clip-path="url(#bd-sponge)">
      <rect x="26" y="70" width="128" height="72" fill="#4A2010"/>
      <path d="M26 101 C44 114 136 114 154 101" stroke="${INK}" stroke-width="13" fill="none"/>
      <path d="M26 101 C44 114 136 114 154 101" stroke="#FBF4E4" stroke-width="9.5" fill="none"/>
      ${[[44, 107], [68, 110.5], [93, 111], [117, 110], [138, 106.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.4" fill="#A3141C" stroke="${INK}" stroke-width="1"/>`).join('')}
      <g fill="#7A3A1C">${[[36, 120], [52, 126], [61, 121], [78, 129], [90, 123], [104, 129], [120, 122], [132, 127], [145, 119]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5"/>`).join('')}</g>
      <path d="M134 70 H154 V142 H134Z" fill="${INK}" opacity=".2"/>
    </g>
    <path d="M28 72 V127 C42 141 138 141 152 127 V72" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <path d="M28 72 C36 54 144 54 152 72 C153 84 147 89 142 83 C138 96 126 98 122 87 C117 99 104 100 100 89 C94 101 82 101 78 89 C73 100 60 98 56 87 C52 96 41 94 38 83 C33 89 27 84 28 72Z" fill="#FBF4E4" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    ${shavings([[66, 70, 20], [79, 75, -25], [101, 74, 30], [114, 70, -15], [90, 79, 5], [54, 78, 40], [127, 79, -35], [72, 84, -8], [109, 84, 12]])}
    ${cherry(44, 68)}${cherry(67, 62)}${cherry(113, 62)}${cherry(136, 68)}
    <path d="M86 30 H94 V65 H86Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M86 39 l8 -5 M86 48 l8 -5 M86 57 l8 -5" stroke="${RUST}" stroke-width="2.4"/>
    <path d="M90 30 V25" stroke="${INK}" stroke-width="1.8"/>
    <path class="bd-flame" d="M90 3 C97 12 98 17 96 21 C94 26 86 26 84 21 C82 17 85 12 90 3Z" fill="#F4C46A" stroke="${INK}" stroke-width="1.8"/><path class="bd-flame" d="M90 13 C93 17 93 22 90 23 C87 22 87 17 90 13Z" fill="#FFF8E0"/>
  </svg><span class="bd-fav" aria-hidden="true">my fav</span>`;

  const ribbon = `<svg viewBox="0 0 620 64" preserveAspectRatio="none" aria-hidden="true">
      <path d="M44 16 L4 20 L22 39 L6 60 L70 56Z M576 16 L616 20 L598 39 L614 60 L550 56Z" fill="#C27F1F" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M44 48 L70 56 V46Z M576 48 L550 56 V46Z" fill="${INK}"/>
      <path d="M44 8 Q310 -2 576 8 L576 48 Q310 38 44 48Z" fill="${MUSTARD}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M53 14 Q310 4 567 14 M53 41.5 Q310 32 567 41.5" stroke="#8E3420" stroke-width="1.5" stroke-dasharray="2 5" fill="none" opacity=".7"/>
    </svg><span>It is Sheila Ammachi’s birthday.</span>`;

  const put = (where, pos, cls, html, tag = 'div') => where.insertAdjacentHTML(pos, `<${tag} class="${cls}">${html}</${tag}>`);

  const badge = $('.t-badge');
  put(badge, 'beforebegin', 'bd-bunting', bunting(1240, 6, 30));
  put(badge, 'beforebegin', 'bd-balloons left', balloons());
  put(badge, 'beforebegin', 'bd-balloons right', balloons());
  put(badge, 'afterend', 'bd-banner', ribbon, 'p');
  put($('.t-card.primary'), 'afterbegin', 'bd-card-balloons l', balloons(), 'span');
  put($('.t-card.primary'), 'afterbegin', 'bd-card-balloons r', balloons(), 'span');

  // one shower of marigold petals when the page opens
  const cols = [MUSTARD, '#F4C46A', RUST, '#FFFDF4'];
  put(badge, 'beforebegin', 'bd-petals', [...Array(34)].map((_, i) =>
    `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % 4]};animation-duration:${(4 + Math.random() * 3).toFixed(2)}s;animation-delay:${(Math.random() * 2.5).toFixed(2)}s;--dx:${((Math.random() - 0.5) * 160).toFixed(0)}px;--rot:${(Math.random() * 720 - 360).toFixed(0)}deg"></i>`).join(''));

  const logo = $('.g-logo');
  put(logo, 'beforebegin', 'bd-bunting', bunting(770, 4, 30));
  put(logo, 'beforebegin', 'bd-balloons', balloons());
  put($('.side'), 'beforeend', 'bd-cake', cake, 'button');
  // hover shows “my fav”; on phones a tap does
  const cakeEl = $('.bd-cake');
  let favT;
  cakeEl.type = 'button';
  cakeEl.setAttribute('aria-label', 'Ammachi’s black forest cake: my fav');
  cakeEl.addEventListener('click', () => {
    cakeEl.classList.add('on');
    clearTimeout(favT);
    favT = setTimeout(() => cakeEl.classList.remove('on'), 1800);
  });
})();
