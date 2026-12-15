/* 번덕뜰교회 디지털 주보 — 화면 동작(외부 요청 없음) */
(function () {
  'use strict';
  var KEY = 'bdt-big';
  var root = document.documentElement;

  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'on';
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.className = ''; }, 2200);
  }

  function copyText(txt, okMsg) {
    var done = function () { toast(okMsg); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { window.prompt('복사해 주세요', txt); });
    } else { window.prompt('복사해 주세요', txt); }
  }

  function share() {
    var data = { title: document.title, url: location.href };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    copyText(location.href, '주보 주소를 복사했습니다');
  }

  function setAns(btn, on) { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }

  var actions = {
    share: share,
    print: function () { window.print(); },
    copy: function (el) { copyText(el.getAttribute('data-copy'), '복사했습니다'); },
    ans: function (el) { setAns(el, !el.classList.contains('on')); },
    'ans-all': function (el) {
      var on = el.getAttribute('aria-pressed') !== 'true';
      document.querySelectorAll('.ans').forEach(function (b) { setAns(b, on); });
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.textContent = on ? '답 모두 가리기' : '답 모두 보기';
    },
    size: function (el) {
      var on = !root.classList.contains('big');
      root.classList.toggle('big', on); el.setAttribute('aria-pressed', on ? 'true' : 'false');
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    }
  };

  /* ── 체크·진행률·메모: 이 기기의 localStorage 에만 저장(서버·추적 없음) ── */
  function load(k) { try { var v = JSON.parse(localStorage.getItem('bdt:' + k) || 'null'); return v; } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem('bdt:' + k, JSON.stringify(v)); } catch (e) {} }
  function groupBoxes(g) { return [].slice.call(document.querySelectorAll('input[data-check]')).filter(function (x) { return x.getAttribute('data-check') === g; }); }
  function refresh(g) {
    var done = load(g) || [];
    groupBoxes(g).forEach(function (b) {
      var on = done.indexOf(b.getAttribute('data-id')) >= 0;
      b.checked = on;
      var li = b.closest('.day'); if (li) li.classList.toggle('done', on);
    });
    document.querySelectorAll('.rp').forEach(function (bar) {
      if (bar.getAttribute('data-bar') !== g) return;
      var total = parseInt(bar.getAttribute('data-total'), 10) || 1;
      var n = Math.min(done.length, total), pct = Math.round(n * 100 / total);
      bar.querySelector('.rp-bar span').style.width = pct + '%';
      bar.querySelector('.rp-bar').setAttribute('aria-valuenow', String(n));
      bar.querySelector('.rp-txt').textContent = '읽은 날 ' + n + ' / ' + total + ' (' + pct + '%)';
    });
  }
  function initChecks() {
    var seen = {};
    document.querySelectorAll('input[data-check]').forEach(function (b) { seen[b.getAttribute('data-check')] = 1; });
    Object.keys(seen).forEach(refresh);
    var t = new Date(), iso = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
    document.querySelectorAll('.days .day').forEach(function (li) { if (li.getAttribute('data-date') === iso) li.classList.add('today'); });
    document.querySelectorAll('textarea[data-note]').forEach(function (ta) {
      var v = load('note:' + ta.getAttribute('data-note')); if (typeof v === 'string') ta.value = v;
      ta.addEventListener('input', function () { save('note:' + ta.getAttribute('data-note'), ta.value); });
    });
  }
  document.addEventListener('change', function (e) {
    var b = e.target;
    if (!b.matches || !b.matches('input[data-check]')) return;
    var g = b.getAttribute('data-check'), id = b.getAttribute('data-id'), done = load(g) || [];
    var i = done.indexOf(id);
    if (b.checked && i < 0) done.push(id);
    if (!b.checked && i >= 0) done.splice(i, 1);
    save(g, done); refresh(g);
  });
  window.addEventListener('storage', function () { initChecks(); });

  /* ── 구역 접기 단추 · 고정 이동줄 현재 위치 표시 ── */
  function initFold() {
    document.querySelectorAll('main .card[id]').forEach(function (sec) {
      var h = sec.querySelector(':scope > h2'); if (!h || h.querySelector('.fold-btn')) return;
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fold-btn';
      btn.setAttribute('aria-expanded', 'true'); btn.textContent = '접기';
      btn.addEventListener('click', function () {
        var closed = sec.classList.toggle('closed');
        btn.setAttribute('aria-expanded', closed ? 'false' : 'true'); btn.textContent = closed ? '펼치기' : '접기';
      });
      h.appendChild(btn);
    });
  }
  function initSpy() {
    var links = [].slice.call(document.querySelectorAll('.secnav a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { var el = document.getElementById(a.getAttribute('href').slice(1)); if (el) map[el.id] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('on'); });
        var a = map[en.target.id]; if (a) { a.classList.add('on'); var nav = a.parentNode; nav.scrollLeft = a.offsetLeft - nav.clientWidth / 3; }
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }
  actions['check-reset'] = function (el) {
    var g = el.getAttribute('data-group');
    if (window.confirm('체크한 내용을 모두 지울까요? (이 휴대폰에서만 지워집니다)')) { save(g, []); refresh(g); }
  };
  actions['open-all'] = function () { document.querySelectorAll('details.chap').forEach(function (d) { d.open = true; }); };
  actions.fs = function (el) {
    var v = el.closest('.vid').querySelector('video'); if (!v) return;
    if (v.requestFullscreen) v.requestFullscreen(); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); else if (v.webkitRequestFullscreen) v.webkitRequestFullscreen();
  };
  actions.back = function () { if (history.length > 1) history.back(); else location.href = 'index.html'; };
  initChecks(); initFold(); initSpy();
  /* 통독 쪽 주소의 #ch-N 으로 오면 그 장을 펼친다 */
  function openHash() { var h = location.hash && document.querySelector('details.chap' + location.hash.replace(/[^#A-Za-z0-9\-_]/g, '')); if (h) h.open = true; }
  window.addEventListener('hashchange', openHash); openHash();

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var fn = actions[el.getAttribute('data-action')];
    if (fn) { e.preventDefault(); fn(el); }
  });

  try {
    if (localStorage.getItem(KEY) === '1') {
      root.classList.add('big');
      var b = document.querySelector('[data-action="size"]'); if (b) b.setAttribute('aria-pressed', 'true');
    }
  } catch (e) {}

  /* 인쇄·PDF 저장 때는 접힌 곳을 모두 펼치고, 끝나면 원래대로 */
  var opened = [];
  window.addEventListener('beforeprint', function () {
    opened = [];
    document.querySelectorAll('details').forEach(function (d) { if (!d.open) { d.open = true; opened.push(d); } });
  });
  window.addEventListener('afterprint', function () { opened.forEach(function (d) { d.open = false; }); opened = []; });
})();
