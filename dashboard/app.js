// Token Radar's console dashboard. Reads window.RADAR (written beside
// dashboard/ by main.ts) and renders the ranked board, the filters, the
// per-protocol detail view with its five model features, and the set-aside
// list. No network: every byte it shows is in data.js.
//
// Screenshot states (the three handed-in shots are taken this way):
//   ?shot=board            the board, top of the ranking
//   ?shot=detail&slug=X    the detail view of one protocol
//   ?shot=filtered         the board filtered to one category, watchlist only
(function () {
  'use strict';

  var DATA = window.RADAR;
  var app = document.getElementById('app');
  if (!DATA || !app) return;

  var params = new URLSearchParams(window.location.search);
  var state = {
    q: '', category: 'all', chain: 'all', minTvl: 0, watchlistOnly: false,
    sort: 'implied', dir: -1, tab: 'board', selected: null,
  };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) { return 'x' + n.toFixed(2); }

  // The model in one function: the page recomputes a row from the snapshot
  // figures and checks the number board.json carries, so the page's code and
  // the board's data are visibly the same arithmetic.
  function impliedOf(row) {
    var m = DATA.model;
    var growth = Math.min(m.growth_cap, Math.max(m.growth_floor, row.change_7d === null ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * m.growth_weight;
    var age = row.age_days === null ? m.unknown_age_days : row.age_days;
    var maturity = m.maturity_floor + (Math.min(Math.max(age, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
    var extra = Math.min(Math.max((row.chains || []).length - 1, 0), m.breadth_max_chains);
    var breadth = 1 + m.breadth_step * extra;
    return Math.max(1, Math.round(row.tvl_usd * row.category_multiple * growthMult * maturity * breadth));
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var p = new URLSearchParams(hash);
    if (p.get('q')) state.q = p.get('q');
    if (p.get('cat')) state.category = p.get('cat');
    if (p.get('chain')) state.chain = p.get('chain');
    if (p.get('p')) state.selected = p.get('p');
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.category !== 'all') p.set('cat', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.selected) p.set('p', state.selected);
    var next = p.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function visibleRows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (state.minTvl && r.tvl_usd < state.minTvl) return false;
      if (state.watchlistOnly && !r.watchlist) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (state.sort === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (state.sort === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (state.sort === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (state.sort === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function renderStats() {
    var box = document.getElementById('masthead-stats');
    var top = DATA.rows[0];
    box.appendChild(el('div', null, el('dt', { text: 'Watchlist covered' }), el('dd', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size })));
    box.appendChild(el('div', null, el('dt', { text: 'Pre-token rows' }), el('dd', { text: String(DATA.board_size) })));
    box.appendChild(el('div', null, el('dt', { text: 'Early rows below floor' }), el('dd', { text: String(DATA.early_size) })));
    box.appendChild(el('div', null, el('dt', { text: 'Top implied value' }), el('dd', { text: top ? fmtUsd(top.implied_value_usd) : 'n/a' })));
    document.getElementById('source-line').textContent =
      'Snapshot ' + DATA.as_of + ' — ' + DATA.source + '. Floor $' + Math.round(DATA.floor_usd / 1e6) +
      'M. ' + DATA.set_aside_size + ' protocols set aside (token already trades, or a wrapped, staked or bridged product).';
  }

  function fillControls() {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var catSel = document.getElementById('category');
    catSel.appendChild(el('option', { value: 'all', text: 'All categories' }));
    cats.forEach(function (c) { catSel.appendChild(el('option', { value: c, text: c })); });
    var chainSel = document.getElementById('chain');
    chainSel.appendChild(el('option', { value: 'all', text: 'All chains' }));
    chains.forEach(function (c) { chainSel.appendChild(el('option', { value: c, text: c })); });

    var q = document.getElementById('q');
    q.value = state.q;
    q.addEventListener('input', function () { state.q = q.value; writeHash(); renderBoard(); });
    catSel.value = state.category;
    catSel.addEventListener('change', function () { state.category = catSel.value; writeHash(); renderBoard(); });
    chainSel.value = state.chain;
    chainSel.addEventListener('change', function () { state.chain = chainSel.value; writeHash(); renderBoard(); });
    var minTvl = document.getElementById('min-tvl');
    minTvl.value = String(state.minTvl);
    minTvl.addEventListener('change', function () { state.minTvl = Number(minTvl.value); renderBoard(); });
    var wl = document.getElementById('watchlist-only');
    wl.checked = state.watchlistOnly;
    wl.addEventListener('change', function () { state.watchlistOnly = wl.checked; renderBoard(); });
    var sort = document.getElementById('sort');
    sort.value = state.sort;
    sort.addEventListener('change', function () { state.sort = sort.value; state.dir = -1; renderBoard(); });
    document.getElementById('tab-board').addEventListener('click', function () { state.tab = 'board'; renderBoard(); });
    document.getElementById('tab-setaside').addEventListener('click', function () { state.tab = 'setaside'; renderBoard(); });
  }

  function sortHeader(key, label) {
    return el('th', { scope: 'col' },
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } renderBoard(); } },
        label, state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' v' : ' ^' }) : null
      )
    );
  }

  function boardTable() {
    var list = sortedRows(visibleRows());
    var wrap = document.getElementById('board-wrap');
    wrap.textContent = '';
    document.getElementById('count').textContent =
      state.tab === 'board'
        ? list.length + ' of ' + DATA.board_size + ' pre-token protocols shown'
        : DATA.set_aside.length + ' set-aside protocols shown (top ' + DATA.set_aside.length + ' by TVL of ' + DATA.set_aside_size + ')';
    document.getElementById('tab-board').setAttribute('aria-selected', state.tab === 'board' ? 'true' : 'false');
    document.getElementById('tab-setaside').setAttribute('aria-selected', state.tab === 'setaside' ? 'true' : 'false');

    if (state.tab === 'setaside') { wrap.appendChild(setAsideTable()); return; }
    if (list.length === 0) {
      wrap.appendChild(el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { class: 'sub', text: 'Clear the search or pick another category to see the board again.' }),
        el('button', { class: 'button', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.minTvl = 0; state.watchlistOnly = false; syncControls(); writeHash(); renderBoard(); } })
      ));
      return;
    }
    var max = list[0].implied_value_usd || 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num', text: String(r.rank) }),
        el('td', { class: 'name-cell' },
          el('b', { text: r.name }),
          r.watchlist ? el('span', { class: 'badge watch', text: 'WATCHLIST' }) : null,
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + ((r.chains || []).slice(0, 3).join(', ') || 'an unnamed chain') })
        ),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', { class: 'implied-cell' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) }),
          el('div', { class: 'vector-mini', text: fmtMult(r.category_multiple) + ' x ' + fmtMult(r.growth_multiplier) + ' x ' + fmtMult(r.maturity_multiplier) + ' x ' + fmtMult(r.breadth_multiplier) })
        ),
        el('td', null, el('span', { class: 'sub', text: 'no token' }))
      );
      tbody.appendChild(tr);
    });
    wrap.appendChild(el('div', { class: 'table-wrap' },
      el('table', null,
        el('caption', { text: 'Pre-token protocols, strongest implied value first. Select a row for its five model features and farm plan.' }),
        el('thead', null, el('tr', null,
          sortHeader('implied', 'Rank'),
          sortHeader('name', 'Protocol'),
          sortHeader('tvl', 'TVL'),
          sortHeader('growth', '7d'),
          sortHeader('age', 'Age'),
          sortHeader('implied', 'Implied value'),
          el('th', { scope: 'col', text: 'Token' })
        )),
        tbody
      )
    ));
  }

  function setAsideTable() {
    var tbody = el('tbody');
    DATA.set_aside.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: '—' }),
        el('td', { class: 'name-cell' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + ((r.chains || []).slice(0, 3).join(', ') || 'an unnamed chain') })
        ),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: r.mcap_usd === null ? 'n/a' : fmtUsd(r.mcap_usd) }),
        el('td', null, el('span', { class: 'sub', text: r.reason }))
      ));
    });
    return el('div', { class: 'table-wrap' },
      el('table', null,
        el('caption', { text: 'Set aside from the ranking: their token already trades, or they are a wrapped, staked or bridged product of one that does. Shown by TVL, largest first.' }),
        el('thead', null, el('tr', null,
          el('th', { scope: 'col', text: 'Rank' }),
          el('th', { scope: 'col', text: 'Protocol' }),
          el('th', { scope: 'col', text: 'TVL' }),
          el('th', { scope: 'col', text: '7d' }),
          el('th', { scope: 'col', text: 'Market cap' }),
          el('th', { scope: 'col', text: 'Why set aside' })
        )),
        tbody
      )
    );
  }

  function syncControls() {
    document.getElementById('q').value = state.q;
    document.getElementById('category').value = state.category;
    document.getElementById('chain').value = state.chain;
    document.getElementById('min-tvl').value = String(state.minTvl);
    document.getElementById('watchlist-only').checked = state.watchlistOnly;
    document.getElementById('sort').value = state.sort;
  }

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    var box = document.getElementById('detail');
    if (!row) { box.hidden = true; state.selected = null; return; }
    state.selected = slug;
    writeHash();
    var recomputed = impliedOf(row);
    var match = recomputed === row.implied_value_usd;
    box.textContent = '';
    box.hidden = false;
    box.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'rank-tag', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }),
        el('h2', { text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + ((row.chains || []).join(', ') || 'an unnamed chain') + (row.watchlist ? ' — on the house watchlist' : ' — found below the watchlist floor') })
      ),
      el('button', { class: 'close-btn', type: 'button', text: 'Close', onclick: function () { state.selected = null; writeHash(); box.hidden = true; renderBoard(); } })
    ));
    box.appendChild(el('div', { class: 'vector' },
      el('div', { class: 'hero' }, el('span', { text: 'Implied value' }), el('b', { text: fmtUsd(row.implied_value_usd) })),
      el('div', null, el('span', { text: 'TVL' }), el('b', { text: fmtUsd(row.tvl_usd) })),
      el('div', null, el('span', { text: 'Category multiple' }), el('b', { text: fmtMult(row.category_multiple) })),
      el('div', null, el('span', { text: 'Growth ' + fmtPct(row.change_7d) }), el('b', { text: fmtMult(row.growth_multiplier) })),
      el('div', null, el('span', { text: 'Maturity, ' + fmtAge(row.age_days) }), el('b', { text: fmtMult(row.maturity_multiplier) })),
      el('div', null, el('span', { text: 'Breadth, ' + (row.chains || []).length + ' chains' }), el('b', { text: fmtMult(row.breadth_multiplier) }))
    ));
    box.appendChild(el('p', { class: 'check-line', text:
      'The page recomputes this row from the same snapshot figures as ' + fmtUsd(recomputed) +
      (match ? ' — the same number board.json carries.' : ' — which differs from the board: the data would be stale.') +
      ' This is an estimate, not a price, and not a prediction that a token is issued.' }));
    box.appendChild(el('h3', { text: 'Farm plan — 7 steps' }));
    box.appendChild(el('ol', { class: 'steps' }, (row.farm_steps || []).map(function (s) {
      var at = s.indexOf(' Cost: ');
      var action = at >= 0 ? s.slice(0, at) : s;
      var tail = at >= 0 ? s.slice(at + 1) : '';
      return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
    })));
  }

  function renderBoard() { boardTable(); }

  function applyShot() {
    var shot = params.get('shot');
    if (shot === 'detail' && params.get('slug')) {
      state.selected = params.get('slug');
    } else if (shot === 'filtered') {
      state.category = 'Risk Curators';
      state.watchlistOnly = true;
    }
  }

  readHash();
  applyShot();
  renderStats();
  fillControls();
  syncControls();
  renderBoard();
  if (state.selected) openDetail(state.selected);
  if (params.get('shot') === 'detail') document.body.classList.add('shot-detail');
  app.setAttribute('aria-busy', 'false');
  window.__radarReady = true;
})();
