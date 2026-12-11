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
