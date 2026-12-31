/* ============================================================
   JOKER: Folie à Deux TV — アプリ本体
   ・リモコン（矢印／OK／戻る）とキーボードで操作
   ・日本語検索（ひらがな・カタカナ・漢字）
   ・シネマ音響は起動時に自動ON
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.JOKER_DATA;
  var CA = window.CinemaAudio;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var state = { tab: 'home', current: null, modal: null, lastFocus: null, unlocked: false, demoStart: 0, demoDur: 0 };

  /* ============================================================
     日本語正規化（ひらがな→カタカナ、濁点・小書き・記号を吸収）
     ============================================================ */
  function norm(s) {
    s = String(s == null ? '' : s).normalize('NFKC').toLowerCase();
    s = s.normalize('NFD').replace(/[\u3099\u309A]/g, '').normalize('NFC');
    s = s.replace(/[\u3041-\u3096]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) + 0x60); });
    var small = { 'ァ': 'ア', 'ィ': 'イ', 'ゥ': 'ウ', 'ェ': 'エ', 'ォ': 'オ', 'ッ': 'ツ', 'ャ': 'ヤ', 'ュ': 'ユ', 'ョ': 'ヨ', 'ヮ': 'ワ', 'ヵ': 'カ', 'ヶ': 'ケ', 'ヴ': 'ウ' };
    s = s.replace(/[ァィゥェォッャュョヮヵヶヴ]/g, function (c) { return small[c]; });
    s = s.replace(/[^a-z0-9\u30a0-\u30ff\u4e00-\u9fff]/g, '');
    return s;
  }

  /* ============================================================
     描画
     ============================================================ */
  function renderTrailers() {
    $('#trailerGrid').innerHTML = DATA.trailers.map(function (t) {
      return '' +
        '<button class="trailer-card" data-focus data-action="play-trailer" data-id="' + esc(t.id) + '">' +
          '<div class="trailer-thumb">' +
            '<img src="https://i.ytimg.com/vi/' + esc(t.id) + '/hqdefault.jpg" alt="" loading="lazy">' +
            '<span class="badge">' + esc(t.badge) + '</span>' +
            '<div class="trailer-play"><span>▶</span></div>' +
          '</div>' +
          '<div class="trailer-info">' +
            '<p class="trailer-title">' + esc(t.title) + '</p>' +
            '<p class="trailer-sub">' + esc(t.sub) + '</p>' +
          '</div>' +
        '</button>';
    }).join('');
  }

  function renderWatch() {
    var groupTitles = { '見放題': '見放題で観る', 'レンタル': 'レンタルで観る', '購入': '購入して観る', '宅配': '宅配レンタルで観る' };
    var html = '';
    DATA.serviceGroups.forEach(function (g) {
      var list = DATA.services.filter(function (s) { return s.group === g; });
      if (!list.length) return;
      html += '<div class="group-title">' + esc(groupTitles[g] || g) + '</div><div class="svc-grid">';
      list.forEach(function (s) {
        html += '' +
          '<a class="svc-card" id="svc-' + esc(s.id) + '" data-focus href="' + esc(s.url) + '" target="_blank" rel="noopener" style="--svc:' + esc(s.color) + '">' +
            '<div class="svc-top"><span class="svc-name">' + esc(s.name) + '</span>' +
              '<span class="svc-badge' + (s.group === '見放題' ? ' free' : '') + '">' + esc(s.group) + '</span></div>' +
            '<div class="svc-price">' + esc(s.price) + '</div>' +
            '<div class="svc-note">' + esc(s.note) + '</div>' +
            '<div class="svc-open">公式ページで開く ↗</div>' +
          '</a>';
      });
      html += '</div>';
    });
    $('#watchGroups').innerHTML = html;
  }

  function renderInfo() {
    var f = DATA.film;
    $('#synopsis').innerHTML = f.synopsis.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');

    var rows = [
      ['原題', f.original],
      ['公開日', f.release],
      ['上映時間', f.runtime],
      ['レーティング', f.rating],
      ['製作国', f.country],
      ['ジャンル', f.genres],
      ['配給', f.distributor]
    ];
    $('#filmData').innerHTML = rows.map(function (r) {
      return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('');

    $('#triviaList').innerHTML = DATA.trivia.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    $('#castGrid').innerHTML = DATA.cast.map(function (c, i) {
      return '' +
        '<div class="cast-card" id="cast-' + i + '">' +
          '<div class="cast-role">' + esc(c.role) + '</div>' +
          '<div class="cast-actor">' + esc(c.actor) + '</div>' +
          '<div class="cast-kana">' + esc(c.kana) + '</div>' +
        '</div>';
    }).join('');

    $('#staffList').innerHTML = DATA.staff.map(function (s, i) {
      return '<div id="staff-' + i + '"><dt>' + esc(s.label) + '</dt><dd>' + esc(s.names.join(' ／ ')) + '</dd></div>';
    }).join('');
  }

  /* ============================================================
     検索インデックス
     ============================================================ */
  var SEARCH_INDEX = [];
  var POPULAR = [];

  function buildSearchIndex() {
    var idx = [];
    idx.push({
      type: '作品', label: DATA.film.title,
      sub: DATA.film.release + '公開 ・ ' + DATA.film.runtime + ' ・ ' + DATA.film.rating,
      tab: 'home', target: null,
      keys: ['じょーかーふぉりあどぅ', 'じょーかー', 'じょーかー2', 'じょーかーつー', 'じょーかーに', 'ふぉりあどぅ', 'ふぉりあ', 'joker', 'jokerfolieadeux', 'folieadeux', '2作目', 'につめ']
    });
    DATA.cast.forEach(function (c, i) {
      idx.push({ type: 'キャスト', label: c.actor, sub: c.role, tab: 'info', target: 'cast-' + i, keys: [c.actor, c.kana, c.role] });
    });
    DATA.staff.forEach(function (s, i) {
      idx.push({ type: 'スタッフ', label: s.names[0], sub: s.label + (s.names.length > 1 ? ' ほか' : ''), tab: 'info', target: 'staff-' + i, keys: s.names.concat([s.kana]) });
    });
    DATA.services.forEach(function (s) {
      idx.push({ type: '配信', label: s.name, sub: s.group + ' ・ ' + s.price, tab: 'watch', target: 'svc-' + s.id, keys: [s.name].concat(s.keys || []) });
    });
    DATA.sectionIndex.forEach(function (e) {
      idx.push({ type: e.type, label: e.label, sub: e.sub, tab: e.tab, target: e.target || null, keys: [e.label].concat(e.keys || []) });
    });

    SEARCH_INDEX = idx.map(function (e) {
      var keys = e.keys.map(norm).filter(Boolean);
      keys.push(norm(e.label));
      return { type: e.type, label: e.label, sub: e.sub, tab: e.tab, target: e.target, nkeys: keys, nlabel: norm(e.label) };
    });

    var wanted = ['ジョーカー：フォリ・ア・ドゥ', 'レディー・ガガ', 'ホアキン・フェニックス', 'Prime Video', 'シネマ音響モード', '日本語字幕で観る'];
    POPULAR = SEARCH_INDEX.filter(function (e) { return wanted.indexOf(e.label) !== -1; })
      .sort(function (a, b) { return wanted.indexOf(a.label) - wanted.indexOf(b.label); });
  }

  function search(raw) {
    var q = norm(raw);
    if (!q) return [];
    var res = [];
    SEARCH_INDEX.forEach(function (e) {
      var score = 0;
      if (e.nlabel === q) score = 100;
      else if (e.nlabel.indexOf(q) === 0) score = 82;
      else if (e.nlabel.indexOf(q) > 0) score = 62;
      e.nkeys.forEach(function (k) {
        if (k === q) score = Math.max(score, 96);
        else if (k.indexOf(q) === 0) score = Math.max(score, 74);
        else if (k.indexOf(q) > 0) score = Math.max(score, 46);
        else if (q.length >= 3 && k.length >= 3 && q.indexOf(k) !== -1) score = Math.max(score, 30);
      });
      if (score > 0) res.push({ e: e, score: score });
    });
    res.sort(function (a, b) { return b.score - a.score || a.e.label.length - b.e.label.length; });
    return res.slice(0, 14).map(function (r) { return r.e; });
  }

  function resultHTML(e) {
    return '' +
      '<button class="result" data-focus data-action="jump" data-tab="' + esc(e.tab) + '"' + (e.target ? ' data-target="' + esc(e.target) + '"' : '') + '>' +
        '<div class="result-top"><span class="result-type">' + esc(e.type) + '</span><span class="result-label">' + esc(e.label) + '</span></div>' +
        '<span class="result-sub">' + esc(e.sub) + '</span>' +
      '</button>';
  }

  function renderResults() {
    var input = $('#searchInput');
    var box = $('#searchResults');
    var countEl = $('#resultCount');
    var hadFocus = box.contains(document.activeElement);
    var q = input.value;
    var list, head;

    if (!norm(q)) {
      list = POPULAR;
      head = 'おすすめ（よく探される言葉）';
    } else {
      list = search(q);
      head = '「' + q + '」の検索結果：' + list.length + '件';
    }
    countEl.textContent = head;

    if (!list.length) {
      box.innerHTML = '<div class="no-result">見つかりませんでした。「じょーかー」「れでぃーがが」「みほうだい」「じまく」などで試してください。</div>';
    } else {
      box.innerHTML = list.map(resultHTML).join('');
    }

    if (hadFocus) {
      var first = box.querySelector('.result');
      focusEl(first || input);
    }
  }

  var KANA_ROWS = [
    ['あ', 'か', 'さ', 'た', 'な', 'は', 'ま', 'や', 'ら', 'わ'],
    ['い', 'き', 'し', 'ち', 'に', 'ひ', 'み', '', 'り', 'を'],
    ['う', 'く', 'す', 'つ', 'ぬ', 'ふ', 'む', 'ゆ', 'る', 'ん'],
    ['え', 'け', 'せ', 'て', 'ね', 'へ', 'め', '', 'れ', 'ー'],
    ['お', 'こ', 'そ', 'と', 'の', 'ほ', 'も', 'よ', 'ろ', '']
  ];

  function renderSearchUI() {
    var kb = $('#kanaKeyboard');
    var html = '';
    KANA_ROWS.forEach(function (row) {
      row.forEach(function (ch) {
        if (!ch) { html += '<span class="key blank" aria-hidden="true"></span>'; return; }
        html += '<button class="key" data-focus data-action="key" data-ch="' + esc(ch) + '" aria-label="' + esc(ch) + 'を入力">' + esc(ch) + '</button>';
      });
    });
    html += '<button class="key wide" style="grid-column:span 5" data-focus data-action="key-del">⌫ 削除</button>';
    html += '<button class="key wide" style="grid-column:span 5" data-focus data-action="key-clear">クリア</button>';
    kb.innerHTML = html;

    var chips = ['じょーかー', 'ふぉりあどぅ', 'れでぃーがが', 'ほあきん', 'みほうだい', 'じまく', 'おんきょう', 'よこくへん'];
    $('#searchChips').innerHTML = chips.map(function (c) {
      return '<button class="chip" data-focus data-action="chip" data-ch="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  /* ============================================================
     タブ切替
     ============================================================ */
  var TAB_NAMES = ['home', 'trailer', 'watch', 'sound', 'info', 'search'];

  function switchTab(name, opts) {
    opts = opts || {};
    if (TAB_NAMES.indexOf(name) === -1) return;
    var changed = state.tab !== name;
    state.tab = name;

    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach(function (p) { p.hidden = p.dataset.panel !== name; });

    if (changed) {
      var panel = $('#panel-' + name);
      if (panel) panel.scrollTop = 0;
    }
    if (name === 'search') renderResults();

    if (name === 'home') {
      if (state.unlocked && !state.modal) CA.startAmbience();
    } else {
      CA.stopAmbience();
    }
  }

  function focusFirstInPanel(tab) {
    if (tab === 'info') return;
    var el = $('#panel-' + tab + ' [data-focus]');
    if (el) focusEl(el);
  }

  function jumpTo(tab, target) {
    switchTab(tab, { focus: false });
    requestAnimationFrame(function () {
      var el = target ? document.getElementById(target) : null;
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.remove('flash');
        void el.offsetWidth;
        el.classList.add('flash');
        setTimeout(function () { el.classList.remove('flash'); }, 1900);
        if (el.matches('[data-focus]')) { focusEl(el); return; }
      }
      var tabBtn = $('.tab[data-tab="' + tab + '"]');
      focusEl(tabBtn || $('#panel-' + tab + ' [data-focus]'));
    });
  }

  /* ============================================================
     フォーカスと空間ナビゲーション
     ============================================================ */
  function isShown(el) {
    if (!el || el.hidden || el.disabled) return false;
    if (el.closest('[hidden]')) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }

  function focusables() {
    var scope = (state.modal && !$('#modal').hidden) ? $('#modal') : document;
    return $$('[data-focus]', scope).filter(isShown);
  }

  function focusEl(el) {
    if (!el) return;
    var prev = document.querySelector('.is-focused');
    if (prev && prev !== el) prev.classList.remove('is-focused');
    el.classList.add('is-focused');
    try { el.focus({ preventScroll: false }); } catch (e) { try { el.focus(); } catch (e2) {} }
    state.current = el;
  }

  function moveFocus(dir) {
    var list = focusables();
    if (!list.length) return;
    var cur = document.activeElement;
    if (!cur || list.indexOf(cur) === -1) cur = (state.current && list.indexOf(state.current) !== -1) ? state.current : list[0];
    if (!cur) { focusEl(list[0]); return; }
    if (list.length === 1) return;

    var a = cur.getBoundingClientRect();
    var acx = a.left + a.width / 2, acy = a.top + a.height / 2;
    var horiz = (dir === 'left' || dir === 'right');
    var best = null, bestScore = Infinity;

    list.forEach(function (el) {
      if (el === cur) return;
      var b = el.getBoundingClientRect();
      var bcx = b.left + b.width / 2, bcy = b.top + b.height / 2;
      var dx = bcx - acx, dy = bcy - acy;
      if (dir === 'left' && dx > -2) return;
      if (dir === 'right' && dx < 2) return;
      if (dir === 'up' && dy > -2) return;
      if (dir === 'down' && dy < 2) return;

      var primary = horiz ? Math.abs(dx) : Math.abs(dy);
      var ortho = horiz ? Math.abs(dy) : Math.abs(dx);
      var overlap = horiz
        ? (b.top < a.bottom && b.bottom > a.top)
        : (b.left < a.right && b.right > a.left);
      var score = primary + ortho * (overlap ? 1.6 : 3.6);
      if (score < bestScore) { bestScore = score; best = el; }
    });

    /* タブの端では反対側へループ */
    if (!best && cur.classList.contains('tab') && horiz) {
      var tabs = $$('.tab').filter(isShown);
      var i = tabs.indexOf(cur);
      if (i !== -1) best = tabs[(i + (dir === 'right' ? 1 : tabs.length - 1)) % tabs.length];
    }
    if (best) focusEl(best);
  }

  /* ============================================================
     モーダル（予告編 / シネマ音響デモ）
     ============================================================ */
  function openTrailer(id) {
    var t = DATA.trailers.filter(function (x) { return x.id === id; })[0] || DATA.trailers[0];
    state.lastFocus = document.activeElement;
    $('#modalTitle').textContent = '予告編：' + t.title;
    var ext = $('#modalExternal');
    ext.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(t.id);
    ext.hidden = false;
    $('#modalStage').innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(t.id) +
      '?autoplay=1&rel=0&modestbranding=1&hl=ja&cc_lang_pref=ja&cc_load_policy=1" ' +
      'title="' + esc(t.title) + '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    $('#modalFoot').textContent = 'ワーナー ブラザース ジャパン公式チャンネルの映像です。字幕アイコン（CC）から「日本語」を選べます。閉じるには「戻る」または Esc。';
    $('#modal').hidden = false;
    state.modal = 'trailer';
    CA.stopAmbience();
    focusEl($('#modalClose'));
  }

  function startDemo() {
    state.lastFocus = document.activeElement;
    $('#modalTitle').textContent = 'シネマ音響デモ';
    $('#modalExternal').hidden = true;
    $('#modalStage').innerHTML =
      '<video src="./assets/hero.mp4" muted loop playsinline autoplay></video>' +
      '<div class="demo-overlay">' +
        '<div class="demo-top"><span class="auto-badge"><i></i>シネマ音響モード 自動ON</span></div>' +
        '<canvas class="demo-eq" id="demoEq" aria-hidden="true"></canvas>' +
        '<div class="demo-bottom">' +
          '<div><p class="demo-title">CINEMA SOUND</p>' +
          '<p class="demo-note">操作音・デモ音に、映画館向けのEQ・コンプ・残響・ラウドネス調整を自動で適用しています</p></div>' +
        '</div>' +
        '<div class="demo-progress"><i id="demoProgress"></i></div>' +
      '</div>';
    $('#modalFoot').textContent = 'デモは約13秒で自動的に終了します。途中で終えるには「戻る」または Esc。';
    $('#modal').hidden = false;
    state.modal = 'demo';
    CA.stopAmbience();
    var v = $('#modalStage video');
    if (v) { try { v.play().catch(function () {}); } catch (e) {} }
    CA.unlock();
    var dur = CA.playDemo(function () { if (state.modal === 'demo') closeModal(); });
    state.demoStart = performance.now();
    state.demoDur = dur;
    if (!dur) $('#modalFoot').textContent = 'この端末では音声を再生できませんでした。';
    focusEl($('#modalClose'));
  }

  function closeModal() {
    var modal = $('#modal');
    if (modal.hidden) return;
    modal.hidden = true;
    $('#modalStage').innerHTML = '';
    state.modal = null;
    CA.stopDemo();
    var back = (state.lastFocus && document.contains(state.lastFocus)) ? state.lastFocus : null;
    if (state.tab === 'home' && state.unlocked) CA.startAmbience();
    if (back) focusEl(back); else focusEl($('#panel-' + state.tab + ' [data-focus]'));
  }

  function handleBack() {
    if (state.modal) { closeModal(); CA.back(); return; }
    if (state.tab !== 'home') {
      var prev = state.tab;
      switchTab('home', { focus: false });
      focusEl($('.tab[data-tab="' + prev + '"]'));
      CA.back();
      return;
    }
    CA.back();
  }

  /* ============================================================
     イベント
     ============================================================ */
  function unlockAudio() {
    if (state.unlocked) return;
    state.unlocked = true;
    CA.unlock();
    if (state.tab === 'home' && !state.modal) CA.startAmbience();
  }

  document.addEventListener('keydown', function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (e.key === 'Escape' || e.key === 'BrowserBack' || (e.key === 'Backspace' && tag !== 'INPUT')) {
      e.preventDefault();
      handleBack();
      return;
    }
    var dirs = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (dirs[e.key]) {
      e.preventDefault();
      unlockAudio();
      moveFocus(dirs[e.key]);
      CA.move();
      return;
    }
    if (e.key === 'Enter') {
      unlockAudio();
    }
  });

  document.addEventListener('pointerdown', function () { unlockAudio(); }, { passive: true });

  document.addEventListener('focusin', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-focus]') : null;
    if (!el) return;
    var prev = document.querySelector('.is-focused');
    if (prev && prev !== el) prev.classList.remove('is-focused');
    el.classList.add('is-focused');
    state.current = el;
    if (el.classList.contains('tab')) switchTab(el.dataset.tab, { focus: false });
  });

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-focus]') : null;
    if (el) CA.confirm();
  });

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var act = el.dataset.action;
    if (act === 'play-trailer') {
      unlockAudio();
      openTrailer(el.dataset.id);
    } else if (act === 'goto') {
      unlockAudio();
      switchTab(el.dataset.tab, { focus: false });
      focusFirstInPanel(el.dataset.tab);
    } else if (act === 'demo') {
      unlockAudio();
      startDemo();
    } else if (act === 'jump') {
      unlockAudio();
      jumpTo(el.dataset.tab, el.dataset.target);
    } else if (act === 'key') {
      var input = $('#searchInput');
      input.value += el.dataset.ch;
      renderResults();
    } else if (act === 'key-del') {
      var inp = $('#searchInput');
      inp.value = inp.value.slice(0, -1);
      renderResults();
    } else if (act === 'key-clear') {
      $('#searchInput').value = '';
      renderResults();
    } else if (act === 'chip') {
      var i2 = $('#searchInput');
      i2.value = el.dataset.ch;
      renderResults();
    }
  });

  document.addEventListener('click', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('modal-backdrop')) closeModal();
  });

  /* タブ：フォーカスで切り替え、クリック／OKで中身へ入る */
  $$('.tab').forEach(function (b) {
    b.addEventListener('click', function () {
      unlockAudio();
      switchTab(b.dataset.tab, { focus: false });
      focusFirstInPanel(b.dataset.tab);
    });
  });

  /* 音のON/OFF */
  var muteBtn = $('#muteBtn');
  muteBtn.addEventListener('click', function () {
    unlockAudio();
    var next = !CA.isMuted();
    CA.setMuted(next);
    muteBtn.textContent = next ? '音 OFF' : '音 ON';
    muteBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
    if (!next) CA.confirm();
  });

  /* 検索入力 */
  $('#searchInput').addEventListener('input', renderResults);

  /* ============================================================
     時計・ビジュアライザー
     ============================================================ */
  function tickClock() {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    $('#clock').textContent = hh + ':' + mm;
  }

  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawEq() {
    var canvas = null;
    if (state.modal === 'demo') canvas = document.getElementById('demoEq');
    else if (state.tab === 'sound') canvas = document.getElementById('eqCanvas');

    if (canvas) {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(2, Math.floor(rect.width * dpr));
      var h = Math.max(2, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      var g = canvas.getContext('2d');
      g.clearRect(0, 0, w, h);

      var analyser = CA.getAnalyser();
      var data = null;
      if (analyser) {
        data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
      }
      var bars = 48, bw = w / bars;
      var now = performance.now() / 1000;
      for (var i = 0; i < bars; i++) {
        var v = 0;
        if (data) {
          var idx = Math.min(data.length - 1, Math.floor(Math.pow(i / bars, 1.7) * data.length * 0.78));
          v = data[idx] / 255;
        }
        v = Math.max(v, 0.045 + 0.04 * Math.abs(Math.sin(now * 1.4 + i * 0.36)));
        var bh = Math.max(2, v * h * 0.92);
        var grad = g.createLinearGradient(0, h, 0, h - bh);
        grad.addColorStop(0, 'rgba(124,77,255,0.95)');
        grad.addColorStop(0.55, 'rgba(240,200,119,0.95)');
        grad.addColorStop(1, 'rgba(255,59,78,0.95)');
        g.fillStyle = grad;
        roundRect(g, i * bw + bw * 0.15, h - bh, bw * 0.7, bh, Math.min(bw * 0.35, 5 * dpr));
        g.fill();
      }
    }

    if (state.modal === 'demo') {
      var bar = document.getElementById('demoProgress');
      if (bar && state.demoDur) {
        var p = Math.min(1, (performance.now() - state.demoStart) / (state.demoDur * 1000));
        bar.style.width = (p * 100).toFixed(1) + '%';
      }
    }
    requestAnimationFrame(drawEq);
  }

  /* ============================================================
     初期化
     ============================================================ */
  function init() {
    renderTrailers();
    renderWatch();
    renderInfo();
    buildSearchIndex();
    renderSearchUI();
    renderResults();

    tickClock();
    setInterval(tickClock, 15000);

    switchTab('home', { focus: false });

    var hero = $('#heroVideo');
    if (hero) { try { hero.play().catch(function () {}); } catch (e) {} }

    focusEl($('#panel-home [data-focus]'));

    requestAnimationFrame(drawEq);

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
