/* ==========================================================================
   LOGOS 논술구술학원 — app.js
   Hash router + views + components. Data: window.LOGOS_DATA (data.js)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.LOGOS_DATA;
  var main = document.getElementById('main');
  var modalRoot = document.getElementById('modalRoot');
  var popupRoot = document.getElementById('popupRoot');
  var toastRoot = document.getElementById('toastRoot');

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function telHref(phone) { return 'tel:' + String(phone).replace(/[^0-9+]/g, ''); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function pct(part, total) { return total ? Math.round((part / total) * 1000) / 10 : 0; }

  function toast(msg, ms) {
    if (!toastRoot) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toastRoot.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 320); }, ms || 2600);
  }
  window.LogosApp = { toast: toast };

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사되었습니다.'); }, function () { fallbackCopy(text, okMsg); });
    } else { fallbackCopy(text, okMsg); }
  }
  function fallbackCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      toast(okMsg || '복사되었습니다.');
    } catch (e) { toast('복사에 실패했습니다.'); }
  }

  function imgFallback(img, name) {
    img.addEventListener('error', function () {
      var box = img.parentElement;
      if (!box) return;
      box.classList.add('img-fallback');
      img.style.display = 'none';
      if (!box.querySelector('.fallback-initial')) {
        var sp = document.createElement('span');
        sp.className = 'fallback-initial';
        sp.textContent = (name || '로').slice(0, 1);
        box.appendChild(sp);
      }
    });
  }

  /* ---------------- Mega dropdown helpers (v3) ---------------- */
  function findTeacherById(id) {
    var out = null;
    ['essay', 'oral', 'lab'].forEach(function (c) { (D.teachers[c] || []).forEach(function (x) { if (x.id === id) out = x; }); });
    return out;
  }
  function ttFirstStart(ttId) {
    var T = D.timetables[ttId];
    if (!T || !T.seasons || !T.seasons[0] || !T.seasons[0].sections || !T.seasons[0].sections[0]) return '';
    var r = T.seasons[0].sections[0].rows[0];
    return r ? r.start : '';
  }
  function megaLinkHTML(c) {
    return '<a class="mega-link" href="' + c.route + '">' +
      '<span class="ml-top"><span class="d-label">' + esc(c.label) + '</span>' + (c.tag ? '<span class="ml-tag">' + esc(c.tag) + '</span>' : '') + '</span>' +
      '<span class="d-desc">' + esc(c.desc) + '</span></a>';
  }
  function megaFeatureHTML(g) {
    if (g.id === 'admission') {
      var S = summaryStats();
      return '<div class="mega-feature">' +
        '<p class="mf-kicker">2027 논술 데이터 · 한눈에 보기</p>' +
        '<div class="mf-stats">' +
        '<div><b>' + S.total + '</b><span>개 대학</span></div>' +
        '<div><b>' + num(S.students) + '</b><span>명 선발</span></div>' +
        '<div><b>' + S.essay100 + '</b><span>논술 100%</span></div>' +
        '<div><b>' + S.minYes + '</b><span>수능최저 적용</span></div>' +
        '</div><a class="mf-link" href="#/admission/university">대학별 모집요강 대시보드 <span>→</span></a></div>';
    }
    if (g.id === 'class') {
      return '<div class="mega-feature">' +
        '<p class="mf-kicker">' + esc(D.timetables.g3essay.seasons[0].label) + ' · ' + esc(D.timetables.g3essay.seasons[0].period) + '</p>' +
        '<ul class="mf-list">' +
        '<li><span>고3 논술</span><b>' + esc(ttFirstStart('g3essay')) + ' 개강</b></li>' +
        '<li><span>고3 구술</span><b>' + esc(ttFirstStart('g3oral')) + ' 개강</b></li>' +
        '<li><span>예비 고2</span><b>' + esc(ttFirstStart('g2')) + ' 개강</b></li></ul>' +
        '<a class="mf-link" href="#/class/timetable2">수업 시간표 확인 <span>→</span></a></div>';
    }
    if (g.id === 'teachers') {
      var picks = ['essay-29', 'essay-25', 'oral-66'].map(findTeacherById).filter(Boolean);
      return '<div class="mega-feature">' +
        '<p class="mf-kicker">LOGOS FACULTY · 33명</p>' +
        '<div class="mf-people">' + picks.map(function (t) {
          return '<span class="mf-person"><img src="' + esc(t.photo) + '" alt="' + esc(t.name) + '"><span>' + esc(t.name) + '</span></span>';
        }).join('') + '</div>' +
        '<a class="mf-link" href="#/why/teachers">33명 강사진 전체 보기 <span>→</span></a></div>';
    }
    if (g.id === 'about') {
      return '<div class="mega-feature">' +
        '<p class="mf-kicker">LOGOS CENTER · 대치동</p>' +
        '<ul class="mf-list">' +
        '<li><span>대표전화</span><b>' + esc(D.site.phones[0]) + '</b></li>' +
        '<li><span>평일</span><b>' + esc(D.site.hoursWeekday.replace('평일 ', '')) + '</b></li>' +
        '<li><span>토·일</span><b>' + esc(D.site.hoursWeekend.replace('토·일요일 ', '')) + '</b></li></ul>' +
        '<a class="mf-link" href="#/about/location">오시는 길 안내 <span>→</span></a></div>';
    }
    return '';
  }
  function megaDropHTML(g) {
    var body;
    if (g.id === 'about') {
      var a = g.children.filter(function (c) { return (c.sec || 'about') === 'about'; });
      var n = g.children.filter(function (c) { return c.sec === 'news'; });
      body = '<div class="mega-cols">' +
        '<div class="mega-col"><p class="mega-col-k">학원소개</p>' + a.map(megaLinkHTML).join('') + '</div>' +
        '<div class="mega-col"><p class="mega-col-k">로고스뉴스</p>' + n.map(megaLinkHTML).join('') + '</div></div>';
    } else if (g.id === 'admission') {
      var tl = homeTimeline();
      body = '<div class="mega-col mega-col-main">' + g.children.map(megaLinkHTML).join('') + '</div>' +
        '<div class="mega-col mega-col-dates"><p class="mega-col-k">시험일 미리보기 · ' + tl.length + '개 시험일</p>' +
        '<div class="mega-dates">' + tl.slice(0, 6).map(function (d) {
          return '<button type="button" class="mega-date" data-tl-date="' + d.key + '"><b>' + d.month + '/' + d.day + '</b><span>' + esc(d.weekday ? d.weekday.replace('요일', '') : '') + ' · ' + d.unis.length + '개</span></button>';
        }).join('') + '</div></div>';
    } else {
      body = '<div class="mega-col mega-col-main">' + g.children.map(megaLinkHTML).join('') + '</div>';
    }
    return '<div class="gnb-drop mega mega-' + g.id + '"><div class="mega-inner">' + body + megaFeatureHTML(g) + '</div></div>';
  }

  /* ---------------- Header / footer / drawer / quickbar ---------------- */
  function renderChrome() {
    var site = D.site;
    // util bar
    document.getElementById('utilBar').innerHTML =
      '<div class="container">' +
      '<div class="u-left"><b>LOGOS</b><span>' + esc(site.tagline) + '</span></div>' +
      '<div class="u-right"><span class="hide-sm">' + esc(site.hoursWeekday) + ' / ' + esc(site.hoursWeekend) + '</span><a href="' + telHref(site.phones[0]) + '">☎ ' + esc(site.phones[0]) + '</a></div>' +
      '</div>';

    // GNB — v3 메가 드롭다운
    document.getElementById('gnbList').innerHTML = D.nav.map(function (g) {
      return '<li class="gnb-item" data-nav="' + g.id + '">' +
        '<a class="gnb-link" href="' + g.default + '">' + esc(g.label) + ' <span class="caret" aria-hidden="true">▾</span></a>' +
        megaDropHTML(g) + '</li>';
    }).join('');

    // Drawer
    document.getElementById('drawerBody').innerHTML =
      '<a class="drawer-main-link" href="#/" data-drawer-close>홈 <span>HOME</span></a>' +
      D.nav.map(function (g, i) {
        return '<div class="drawer-group" data-drawer-group="' + g.id + '">' +
          '<button type="button" aria-expanded="false"><span>' + esc(g.label) + '</span><span class="plus">＋</span></button>' +
          '<div class="drawer-sub">' + g.children.map(function (c) {
            return '<a href="' + c.route + '" data-drawer-close>' + esc(c.label) + '</a>';
          }).join('') + '</div></div>';
      }).join('');

    // Mobile quick bar
    document.getElementById('mobileQuickBar').innerHTML =
      '<a href="' + telHref(site.phones[0]) + '"><span class="q-ic">☎</span><span>전화</span></a>' +
      '<a href="#/class/timetable2"><span class="q-ic">▦</span><span>시간표</span></a>' +
      '<button type="button" class="q-booking" data-booking="open"><span class="q-ic">◈</span><span>예약</span></button>' +
      '<a href="#/about/location"><span class="q-ic">⌖</span><span>오시는 길</span></a>';

    // Footer
    document.getElementById('siteFooter').innerHTML =
      '<div class="foot-top"><div class="container">' +
      '<div class="foot-brand"><img class="foot-logo" src="assets/logo-original-4x.png?v=3" alt="로고스논술구술학원" width="1028" height="116">' +
      '<p>' + esc(site.tagline) + '<br>2005년 개원 이래 분원 없는 대치동 단일학원.</p></div>' +
      '<div class="foot-links">' +
      '<a class="strong" href="#/about/introduction">로고스소개</a>' +
      '<a href="#/legal/privacy">개인정보처리방침</a>' +
      '<a href="#/legal/provision">이용약관</a>' +
      '<a href="#/about/location">찾아오시는 길</a>' +
      '<a href="#/admission/university">대학별 모집요강</a>' +
      '</div></div></div>' +
      '<div class="foot-main"><div class="container">' +
      '<div class="foot-info">' +
      '<b>사업자명</b> ' + esc(site.businessName) + ' (학원등록번호 : ' + esc(site.academyRegNo) + ')<span class="sep">|</span><b>대표명</b> ' + esc(site.ceo) + '<span class="sep">|</span><b>사업자번호</b> ' + esc(site.bizNo) + '<br>' +
      '<b>주소</b> ' + esc(site.address) + '<span class="sep">|</span>' + esc(site.jibun) + '<br>' +
      '<b>대표전화</b> ' + esc(site.phones.join(' / ')) + '<span class="sep">|</span><b>팩스</b> ' + esc(site.fax) + '<span class="sep">|</span><b>이메일</b> ' + esc(site.email) + '<br>' +
      '<b>운영시간</b> ' + esc(site.hoursWeekday) + ' / ' + esc(site.hoursWeekend) +
      '<div class="foot-copy">COPYRIGHT © 2017–2026 로고스논술구술학원 ALL RIGHTS RESERVED</div>' +
      '</div>' +
      '<div class="foot-cta"><a class="ft-tel" href="' + telHref(site.phones[0]) + '">' + esc(site.phones[0]) + '</a><span class="ft-sub">대표전화 · 상담 안내</span>' +
      '<button type="button" class="btn btn-gold btn-sm" data-booking="open">상담·설명회 예약</button></div>' +
      '</div></div>';
  }

  function updateNav(path) {
    var activeNav = null;
    if (path.indexOf('/why/teachers') === 0) activeNav = 'teachers';
    else if (path.indexOf('/why') === 0) activeNav = 'why';
    else if (path.indexOf('/about') === 0 || path.indexOf('/news') === 0) activeNav = 'about';
    else if (path.indexOf('/class') === 0) activeNav = 'class';
    else if (path.indexOf('/admission') === 0) activeNav = 'admission';
    $all('.gnb-item').forEach(function (li) { li.classList.toggle('is-current', li.dataset.nav === activeNav); });
  }

  /* drawer */
  var drawer = document.getElementById('mobileDrawer');
  function openDrawer() {
    drawer.hidden = false;
    document.body.classList.add('is-locked');
    document.getElementById('menuToggle').setAttribute('aria-expanded', 'true');
    document.getElementById('drawerClose').focus();
  }
  function closeDrawer() {
    drawer.hidden = true;
    document.body.classList.remove('is-locked');
    document.getElementById('menuToggle').setAttribute('aria-expanded', 'false');
  }
  document.getElementById('menuToggle').addEventListener('click', openDrawer);
  document.getElementById('drawerClose').addEventListener('click', closeDrawer);
  drawer.addEventListener('click', function (e) {
    var btn = e.target.closest('.drawer-group > button');
    if (btn) {
      var g = btn.parentElement;
      var open = g.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    if (e.target.closest('[data-drawer-close]')) closeDrawer();
  });

  /* ---------------- Generic modal ---------------- */
  var lastModalFocus = null;
  function openModal(opts) {
    opts = opts || {};
    lastModalFocus = document.activeElement;
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-modal="backdrop">' +
      '<div class="modal ' + (opts.size ? 'modal-' + opts.size : '') + '" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
      '<div class="modal-head"><div>' + (opts.eyebrow ? '<p class="mh-eyebrow">' + esc(opts.eyebrow) + '</p>' : '') +
      '<h2 id="modalTitle">' + esc(opts.title || '') + '</h2></div>' +
      '<button type="button" class="modal-close" data-modal="close" aria-label="닫기">✕</button></div>' +
      '<div class="modal-body">' + (opts.html || '') + '</div>' +
      (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div></div>';
    document.body.classList.add('is-locked');
    var closeBtn = modalRoot.querySelector('[data-modal="close"]');
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    if (!modalRoot.innerHTML) return;
    modalRoot.innerHTML = '';
    if (!document.getElementById('bookingRoot').innerHTML && popupRoot.innerHTML === '') document.body.classList.remove('is-locked');
    if (lastModalFocus && lastModalFocus.focus) { try { lastModalFocus.focus({ preventScroll: true }); } catch (e) { } }
  }
  modalRoot.addEventListener('click', function (e) {
    var t = e.target.closest('[data-modal]');
    if (!t) return;
    if (t.dataset.modal === 'close' || (t.dataset.modal === 'backdrop' && e.target === t)) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (modalRoot.innerHTML) closeModal();
      else if (popupRoot.innerHTML) closePopup();
      else if (!drawer.hidden) closeDrawer();
    }
  });

  /* ---------------- Popup (설명회) ---------------- */
  var POPUP_KEY = 'logos_popup_hide_until';
  function popupHidden() {
    try { return Number(localStorage.getItem(POPUP_KEY) || 0) > Date.now(); } catch (e) { return false; }
  }
  function showPopup() {
    var p = D.popup;
    popupRoot.innerHTML =
      '<div class="modal-backdrop" data-popup="backdrop">' +
      '<div class="popup-card" role="dialog" aria-modal="true" aria-labelledby="popupTitle">' +
      '<div class="popup-poster"><img src="' + esc(p.poster) + '" alt="로고스 겨울방학 예비 고3 논술 2차 大설명회 포스터"></div>' +
      '<div class="popup-body">' +
      '<p class="eyebrow">' + esc(p.eyebrow) + '</p>' +
      '<h2 id="popupTitle">' + esc(p.title) + '</h2>' +
      '<dl class="pp-dl">' +
      '<div><dt>일시</dt><dd>' + esc(p.date) + '</dd></div>' +
      '<div><dt>장소</dt><dd>' + esc(p.place) + '</dd></div>' +
      '<div><dt>대상</dt><dd>' + esc(p.target) + '</dd></div>' +
      '<div><dt>연사</dt><dd>' + esc(p.speakers.join(' · ')) + '</dd></div>' +
      '<div><dt>예약</dt><dd><a href="' + telHref(p.reserve) + '" style="color:var(--gold-2);font-weight:700">' + esc(p.reserve) + '</a></dd></div>' +
      '</dl>' +
      '<div class="pp-actions">' +
      '<button type="button" class="btn btn-gold" data-popup="book">설명회 예약하기</button>' +
      '<a class="btn btn-outline" href="' + esc(p.video) + '" target="_blank" rel="noopener">1차 설명회 영상 보기 ↗</a>' +
      '</div>' +
      '</div>' +
      '<div class="popup-foot">' +
      '<button type="button" class="reject-24" data-popup="reject">□ 24시간 동안 다시 보지 않습니다</button>' +
      '<button type="button" data-popup="close">닫기 ✕</button>' +
      '</div>' +
      '</div></div>';
    document.body.classList.add('is-locked');
    var btn = popupRoot.querySelector('[data-popup="book"]');
    if (btn) btn.focus();
  }
  function closePopup() {
    popupRoot.innerHTML = '';
    if (!modalRoot.innerHTML && !document.getElementById('bookingRoot').innerHTML) document.body.classList.remove('is-locked');
  }
  popupRoot.addEventListener('click', function (e) {
    var t = e.target.closest('[data-popup]');
    if (!t) return;
    var act = t.dataset.popup;
    if (act === 'backdrop') { if (e.target === t) closePopup(); return; }
    if (act === 'close') { closePopup(); return; }
    if (act === 'reject') {
      try { localStorage.setItem(POPUP_KEY, String(Date.now() + 24 * 3600 * 1000)); } catch (err) { }
      closePopup(); toast('24시간 동안 이 팝업을 다시 보지 않습니다.'); return;
    }
    if (act === 'book') { closePopup(); window.LogosBooking.open({ type: 'briefing' }); }
  });
  function maybeShowPopup() {
    if (popupHidden()) return;
    if (modalRoot.innerHTML || window.LogosBooking.isOpen()) return;
    showPopup();
  }

  /* ---------------- Booking triggers ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-booking]');
    if (!t) return;
    var v = t.dataset.booking;
    if (v === 'open') { window.LogosBooking.open({}); return; }
    if (v === 'briefing' || v === 'consulting' || v === 'course') {
      var pre = { type: v };
      if (t.dataset.university) { pre.university = t.dataset.university; pre.memo = t.dataset.university + ' 대비반 상담을 요청합니다.'; }
      if (v === 'course' && t.dataset.course) {
        var p = t.dataset.course.split('|');
        pre.course = { group: p[0], seasonId: p[1], sectionIdx: parseInt(p[2], 10) || 0, rowIdx: parseInt(p[3], 10) };
      }
      window.LogosBooking.open(pre);
      return;
    }
  });

  /* ---------------- Page scaffolding ---------------- */
  function pageHero(o) {
    return '<section class="page-hero"><div class="container">' +
      '<p class="eyebrow light">' + esc(o.en || '') + '</p>' +
      '<h1>' + esc(o.title) + '</h1>' +
      (o.desc ? '<p class="hero-desc">' + esc(o.desc) + '</p>' : '') +
      '<nav class="breadcrumb" aria-label="현재 위치"><a href="#/">HOME</a>' +
      (o.crumb || []).map(function (c, i, arr) {
        if (i === arr.length - 1) return '<span class="sep">/</span><span class="cur">' + esc(c) + '</span>';
        return '<span class="sep">/</span><span>' + esc(c) + '</span>';
      }).join('') +
      '</nav></div></section>';
  }

  function subnavHTML(navId, activePath) {
    var g = D.nav.find(function (x) { return x.id === navId; });
    if (!g && navId === 'news') g = D.nav.find(function (x) { return x.id === 'about'; });
    if (!g) return '';
    var kids = g.children.filter(function (c) {
      if (g.id === 'about') {
        var sec = c.sec || 'about';
        return navId === 'news' ? sec === 'news' : sec === 'about';
      }
      return true;
    });
    return '<div class="subnav"><div class="container" role="navigation" aria-label="' + esc(g.label) + ' 하위 메뉴">' +
      kids.map(function (c) {
        var childPath = c.route.replace(/^#/, '');
        var on = activePath === childPath;
        return '<a href="' + c.route + '" class="' + (on ? 'is-active' : '') + '">' + esc(c.label) + '</a>';
      }).join('') + '</div></div>';
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function fmtCounter(el, value) {
    var dec = parseInt(el.dataset.dec || '0', 10);
    return (dec ? Number(value).toFixed(dec) : Math.round(Number(value)).toLocaleString('ko-KR')) + (el.dataset.suffix || '');
  }
  function animateCounters(root) {
    var els = $all('[data-count]', root || main);
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      els.forEach(function (el) { el.textContent = fmtCounter(el, el.dataset.count); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el);
        var target = parseFloat(el.dataset.count || '0'), t0 = null, dur = 1150;
        function step(ts) {
          if (t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
          el.textContent = fmtCounter(el, target * e);
          if (p < 1) requestAnimationFrame(step); else el.textContent = fmtCounter(el, target);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.35 });
    els.forEach(function (el) { io.observe(el); });
  }

  function reveal() {
    var els = $all('.reveal', main);
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) { els.forEach(function (el) { el.classList.add('is-in'); }); animateCounters(main); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -2% 0px', threshold: 0.06 });
    els.forEach(function (el) { io.observe(el); });
    animateCounters(main);
  }

  /* ==========================================================================
     HOME v3 — 정보형 · 동적 메인
     ========================================================================== */
  var heroTimer = null, heroIdx = 0;
  var homeState = { uniFilter: 'all', track: 0, tfilter: 'all' };
  var HERO_LABELS = ['로고스 소개', '입시연구소', '2차 大설명회'];

  function briefingDday() {
    // 12/22(화) 19:00 KST — D-day from the real current date
    var nowK = new Date(Date.now() + 9 * 3600 * 1000);
    var today = Date.UTC(nowK.getUTCFullYear(), nowK.getUTCMonth(), nowK.getUTCDate());
    var target = Date.UTC(2026, 11, 22);
    var days = Math.round((target - today) / 86400000);
    if (days > 0) return 'D-' + days;
    if (days === 0) return 'D-DAY';
    return '안내';
  }
  function catShort(cat) {
    return cat === '논술 강사진' ? '논술' : cat === '구술 강사진' ? '구술' : '입시연구소';
  }
  function homeAllTeachers() {
    var all = [];
    ['essay', 'oral', 'lab'].forEach(function (c) { (D.teachers[c] || []).forEach(function (t) { all.push(t); }); });
    return all;
  }

  /* ---- 입시정보 실데이터 (D.universities 에서 클라이언트 계산 — 지어낸 수치 없음) ---- */
  function homeTimeline() {
    var map = {};
    UNIS.forEach(function (u) {
      (u.examDates || []).forEach(function (d) {
        var k = d.month + '/' + d.day;
        if (!map[k]) map[k] = { key: k, month: d.month, day: d.day, weekday: d.weekday || '', sortKey: d.sortKey || (d.month * 100 + d.day), unis: [] };
        if (!map[k].unis.some(function (x) { return x.id === u.id; })) map[k].unis.push(u);
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.sortKey - b.sortKey; });
  }
  function uniSortKey(u) { return (u.examDates && u.examDates[0] && u.examDates[0].sortKey) || 9999; }
  function homeFilterDefs() {
    var S = summaryStats();
    return [
      { id: 'all', label: '전체', n: S.total, fn: function () { return true; } },
      { id: 'minNo', label: '수능최저 없음', n: S.minNo, fn: function (u) { return !u.hasMin; } },
      { id: 'essay100', label: '논술 100%', n: S.essay100, fn: function (u) { return ratioTypeOf(u) === 'essay100'; } },
      { id: 'math', label: '수리논술', n: S.mathCount, fn: function (u) { return u.mathType === '수리논술'; } },
      { id: 'abs', label: '약술형', n: S.absCount, fn: function (u) { return u.mathType === '약술형 논술'; } }
    ];
  }
  function homeUnisFor(filterId) {
    var defs = homeFilterDefs();
    var f = defs.find(function (x) { return x.id === filterId; }) || defs[0];
    return UNIS.filter(f.fn).sort(function (a, b) { return uniSortKey(a) - uniSortKey(b) || (b.students || 0) - (a.students || 0); });
  }
  function uniMiniCardHTML(u) {
    var r = ratioOf(u), type = ratioTypeOf(u);
    return '<button type="button" class="huni-card" data-uni-open="' + esc(u.id) + '">' +
      '<span class="huc-top"><span class="huc-name">' + esc(uniShort(u)) + '</span><span class="uc-timing' + (u.timing === '수능 이전' ? ' before' : '') + '">' + esc(uniTimingShort(u.timing)) + '</span></span>' +
      '<span class="huc-tags">' +
      (u.hasMin ? '<span class="badge gold">수능최저</span>' : '<span class="badge green">수능최저 없음</span>') +
      '<span class="badge' + (type === 'essay100' ? ' navy' : '') + '">' + esc(ratioTypeLabel(type)) + '</span>' +
      (u.mathType && u.mathType !== '없음' ? '<span class="badge">' + esc(u.mathType) + '</span>' : '') +
      '</span>' +
      '<span class="huc-stats">' +
      '<span><em>선발</em><b>' + (u.students != null ? num(u.students) + '명' : '확인 필요') + '</b></span>' +
      '<span><em>시험일</em><b>' + esc(examLabelFull(u)) + '</b></span>' +
      '<span><em>수능최저</em><b>' + (u.hasMin ? esc(minShort(u)) : '없음') + '</b></span>' +
      '</span>' +
      '<span class="huc-ratio"><span class="ratio-stack"><span class="seg-essay" style="width:' + (r.essay || 0) + '%"></span><span class="seg-subject" style="width:' + (r.subject || 0) + '%"></span><span class="seg-other" style="width:' + (r.other || 0) + '%"></span></span><span class="huc-pct">논술 ' + (r.essay || 0) + '%</span></span>' +
      '</button>';
  }
  function drawHomeUniCards() {
    var box = document.getElementById('homeUniCards');
    if (!box) return;
    var all = homeUnisFor(homeState.uniFilter);
    var shown = all.slice(0, 8);
    box.innerHTML = shown.map(uniMiniCardHTML).join('') || '<div class="uni-empty" style="grid-column:1/-1">해당하는 대학이 없습니다.</div>';
    var cnt = document.getElementById('homeUniNote');
    if (cnt) cnt.innerHTML = '총 <b>' + all.length + '</b>개 대학' + (all.length > shown.length ? ' · 상위 ' + shown.length + '개 표시' : '');
    $all('[data-home-ufilter]', main).forEach(function (b) { b.classList.toggle('is-active', b.dataset.homeUfilter === homeState.uniFilter); });
  }
  function openDateModal(key) {
    var d = homeTimeline().find(function (x) { return x.key === key; });
    if (!d) return;
    var list = d.unis.slice().sort(function (a, b) { return (b.students || 0) - (a.students || 0); });
    var wd = d.weekday ? d.weekday.replace('요일', '') : '';
    var html = '<p class="tl-modal-lead">' + esc(d.month + '월 ' + d.day + '일 (' + wd + '요일)') + '에 논술고사를 실시하는 대학 <b>' + list.length + '개</b>입니다. 대학 이름을 누르면 상세 모집요강이 열립니다.</p>' +
      '<div class="tl-modal-list">' + list.map(function (u) {
        return '<button type="button" class="tl-modal-row" data-uni-open="' + esc(u.id) + '">' +
          '<span class="tmr-name">' + esc(u.name) + '</span>' +
          '<span class="tmr-meta"><span class="badge' + (ratioTypeOf(u) === 'essay100' ? ' navy' : '') + '">' + esc(ratioTypeLabel(ratioTypeOf(u))) + '</span>' +
          (u.hasMin ? '<span class="badge gold">최저 ' + esc(minShort(u)) + '</span>' : '<span class="badge green">최저 없음</span>') +
          '<span class="tmr-num">' + (u.students != null ? num(u.students) + '명' : '-') + '</span></span>' +
          '<span class="tmr-arrow">→</span></button>';
      }).join('') + '</div>';
    openModal({
      eyebrow: '2027 논술 시험 일정 · ' + d.key, title: d.month + '/' + d.day + ' (' + wd + ') 논술고사 대학', size: 'md', html: html,
      foot: '<span style="font-size:12px;color:var(--muted)">원문 모집요강 게시물 기준 · 세부 일정은 각 대학 입학처 공식요강 확인</span><a class="btn btn-navy btn-sm" href="#/admission/university" data-modal-close>대시보드 전체 보기</a>'
    });
  }

  /* ---- 학년·목표별 트랙 ---- */
  function homeTracks() {
    var T = D.timetables;
    var wEssay = T.g3essay.seasons.find(function (s) { return s.id === 'winter-2027'; }) || T.g3essay.seasons[0];
    var wOral = T.g3oral.seasons[0];
    var wG2 = T.g2.seasons[0];
    var essayRows = (wEssay.sections || []).slice(0, 3).map(function (sec, si) { return { sec: sec.name, si: si, ri: 0, row: sec.rows[0] }; });
    var oralSec = wOral.sections[0];
    var oralRows = oralSec.rows.slice(0, 3).map(function (r, ri) { return { sec: oralSec.name, si: 0, ri: ri, row: r }; });
    var g2Sec = wG2.sections[0];
    var g2Rows = g2Sec.rows.slice(0, 2).map(function (r, ri) { return { sec: g2Sec.name, si: 0, ri: ri, row: r }; });
    return [
      {
        id: 'g3essay', tab: '예비 고3 논술', en: 'G3 ESSAY', ttId: 'g3essay', season: wEssay,
        title: '예비 고3 논술 — ' + wEssay.label + ' 정규반·특강반',
        desc: '연고대 집중과정 · 연고서성 상위권 · 기본과정까지 수준별 정규반과 겨울방학 특강반. ' + (essayRows[0] ? essayRows[0].row.start + ' 개강' : ''),
        chips: ['연고대 집중과정', '연고서성 상위권', '기본과정', '겨울방학 특강반'],
        rows: essayRows,
        links: [
          { label: '논술 프로그램 소개', href: '#/why/essay', cls: 'btn-outline' },
          { label: '논술 강사진', href: '#/why/teachers/essay', cls: 'btn-outline' }
        ],
        mainLink: { label: '고3 논술 시간표 전체 보기', href: '#/class/timetable2' },
        book: { course: 'g3essay|' + wEssay.id + '|0|0', label: '수강 예약·결제 (준비중)' }
      },
      {
        id: 'g3oral', tab: '고3 구술·면접', en: 'G3 ORAL', ttId: 'g3oral', season: wOral,
        title: '고3 구술·면접 — ' + (wOral.sections[0] ? wOral.sections[0].name : wOral.label),
        desc: '서울대 4개 팀 · 연·고대 구술 프로그램 · 명문대·교대까지 1:1 시뮬레이션. ' + (oralRows[0] ? oralRows[0].row.start + ' 개강' : ''),
        chips: ['서울대 사회과학팀', '서울대 인문학팀', '서울대 심층수학팀', '서울대 지역균형팀'],
        rows: oralRows,
        links: [
          { label: '구술 프로그램 소개', href: '#/why/oralstatement', cls: 'btn-outline' },
          { label: '구술 강사진', href: '#/why/teachers/oral', cls: 'btn-outline' }
        ],
        mainLink: { label: '고3 구술 시간표 전체 보기', href: '#/class/timetable3' },
        book: { course: 'g3oral|' + wOral.id + '|0|0', label: '수강 예약·결제 (준비중)' }
      },
      {
        id: 'g2', tab: '고1·고2 선행', en: 'G1·G2', ttId: 'g2', season: wG2,
        title: '고1·고2 선행 — ' + (wG2.sections[0] ? wG2.sections[0].name : wG2.label),
        desc: D.pages.others.sub + ' — 고급독해·탐구활동, 교과 심화·생기부 연계. ' + (g2Rows[0] ? g2Rows[0].row.start + ' 개강' : ''),
        chips: ['고급독해 및 탐구활동', '교과 심화', '생기부 연계', '소수 정예'],
        rows: g2Rows,
        links: [
          { label: '고1·고2 프로그램 소개', href: '#/why/others', cls: 'btn-outline' },
          { label: '총괄 커리큘럼', href: '#/why/total', cls: 'btn-outline' }
        ],
        mainLink: { label: '고2·1 시간표 전체 보기', href: '#/class/timetable4' },
        book: { course: 'g2|' + wG2.id + '|0|0', label: '수강 예약·결제 (준비중)' }
      },
      {
        id: 'lab', tab: '1:1 입시연구소', en: 'LOGOS LAB', ttId: null, season: null,
        title: '1:1 입시연구소 — 학생부종합 · 교내외 대회 컨설팅',
        desc: D.pages.laboratory.lead,
        chips: ['생기부 관리', '수시 지원 전략', '연구탐구활동(R&E)', '1:1 맞춤 컨설팅'],
        rows: [],
        links: [
          { label: '입시연구소 소개', href: '#/why/laboratory', cls: 'btn-outline' },
          { label: '입시연구소 강사진', href: '#/why/teachers/lab', cls: 'btn-outline' }
        ],
        mainLink: null,
        book: null,
        consulting: true
      }
    ];
  }
  function renderHomeTrack(idx) {
    var tracks = homeTracks();
    if (idx == null) idx = homeState.track;
    var t = tracks[idx] || tracks[0];
    var el = document.getElementById('homeTrackPanel');
    if (!el) return;
    var coursesHTML;
    if (t.id === 'lab') {
      var lab = D.pages.laboratory;
      coursesHTML = '<div class="htr-courses">' + lab.programs.map(function (pr, i) {
        return '<div class="htr-course htr-program"><div class="htc-head"><span class="htc-no">0' + (i + 1) + '</span><b>' + esc(pr.title) + '</b></div>' +
          '<ul class="htc-list">' + pr.items.slice(0, 3).map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>';
    } else {
      coursesHTML = '<div class="htr-courses">' + t.rows.map(function (x) {
        var r = x.row;
        return '<div class="htr-course">' +
          '<div class="htc-head"><span class="tt-day">' + esc(r.day) + '</span><span class="tt-time">' + esc(r.time) + '</span><span class="tt-start">' + esc(r.start) + '</span></div>' +
          '<div class="htc-meta"><span>강사 <b>' + esc(r.teacher) + '</b></span><span>' + esc(x.sec) + '</span></div>' +
          '<p class="htc-note">' + esc(r.note) + '</p>' +
          '</div>';
      }).join('') + '</div>';
    }
    el.innerHTML =
      '<div class="htr-info">' +
      '<p class="eyebrow no-line">' + esc(t.en) + ' · TRACK 0' + (idx + 1) + '</p>' +
      '<h3>' + esc(t.title) + '</h3>' +
      '<p class="htr-desc">' + esc(t.desc) + '</p>' +
      '<div class="htr-chips">' + t.chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<div class="htr-actions">' +
      (t.consulting ? '<button type="button" class="btn btn-gold btn-sweep" data-booking="consulting">1:1 컨설팅 예약 <span class="arr">→</span></button>' : '') +
      (t.book ? '<button type="button" class="btn btn-gold btn-sweep" data-booking="course" data-course="' + esc(t.book.course) + '">' + esc(t.book.label) + ' <span class="arr">→</span></button>' : '') +
      (t.mainLink ? '<a class="btn btn-navy" href="' + t.mainLink.href + '">' + esc(t.mainLink.label) + ' <span class="arr">→</span></a>' : '') +
      t.links.map(function (l) { return '<a class="btn ' + l.cls + '" href="' + l.href + '">' + esc(l.label) + '</a>'; }).join('') +
      '</div>' +
      '</div>' +
      '<div class="htr-right"><div class="htr-right-head"><span class="htr-right-k">' + (t.id === 'lab' ? '1:1 맞춤 컨설팅 프로그램' : esc((t.season ? t.season.label + ' · ' + t.season.period : '') + ' · 실제 시간표 발췌')) + '</span>' + (t.mainLink ? '<a href="' + t.mainLink.href + '">시간표 전체 <span>→</span></a>' : '') + '</div>' + coursesHTML + '</div>';
  }

  /* ---- 강사진 쇼케이스 ---- */
  function sortHomeTeachers(list) {
    var rank = { lead: 0, team: 1, consult: 2, teacher: 3 };
    return list.slice().sort(function (a, b) { return (rank[teacherClass(a)] || 9) - (rank[teacherClass(b)] || 9); });
  }
  function drawHomeTeachers() {
    var box = document.getElementById('homeTeacherGrid');
    if (!box) return;
    var all = homeAllTeachers();
    var list = homeState.tfilter === 'all' ? all : all.filter(function (t) { return teacherClass(t) === homeState.tfilter; });
    list = sortHomeTeachers(list);
    var shown = list.slice(0, 8);
    box.innerHTML = shown.map(function (t, i) {
      return '<button type="button" class="hfac-card" style="--d:' + (i * 40) + 'ms" data-teacher="' + esc(t.id) + '">' +
        '<span class="hfac-photo"><img src="' + esc(t.photo) + '" alt="' + esc(t.name) + ' 강사" loading="lazy">' +
        '<span class="hfac-cat">' + esc(catShort(t.category)) + '</span>' +
        '<span class="hfac-hover"><span>프로필 미리보기</span><span>→</span></span></span>' +
        '<span class="hfac-body"><span class="hfac-name">' + esc(t.name) + '</span>' +
        '<span class="hfac-role">' + esc(t.role) + '</span>' +
        '<span class="hfac-line">' + esc(t.lines[0] || '') + '</span>' +
        '<span class="hfac-under" aria-hidden="true"></span></span></button>';
    }).join('') || '<div class="uni-empty" style="grid-column:1/-1">해당하는 강사가 없습니다.</div>';
    var cnt = document.getElementById('homeTeacherNote');
    if (cnt) cnt.innerHTML = '선택한 분류 <b>' + list.length + '</b>명' + (list.length > shown.length ? ' · 대표 ' + shown.length + '명 표시' : ' 표시');
    $all('[data-home-tfilter]', main).forEach(function (b) { b.classList.toggle('is-active', b.dataset.homeTfilter === homeState.tfilter); });
    $all('#homeTeacherGrid img').forEach(function (img) { imgFallback(img, img.alt); });
  }

  function renderHome() {
    var H = D.home, site = D.site;
    var S = summaryStats();
    var teachersAll = homeAllTeachers();
    function tCount(cls) { return teachersAll.filter(function (t) { return teacherClass(t) === cls; }).length; }
    var roleDefs = [
      { id: 'all', label: '전체', n: teachersAll.length },
      { id: 'lead', label: '대표강사', n: tCount('lead') },
      { id: 'team', label: '팀장·소장', n: tCount('team') },
      { id: 'teacher', label: '강사', n: tCount('teacher') },
      { id: 'consult', label: '자문·컨설팅', n: tCount('consult') }
    ];
    var tracks = homeTracks();
    var tl = homeTimeline();
    var p = D.popup;

    var slides = H.hero.map(function (s, i) {
      if (s.align === 'poster') {
        return '<article class="hero-slide align-poster' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '" aria-hidden="' + (i !== 0) + '">' +
          '<div class="hero-content container">' +
          '<p class="eyebrow light hero-anim" style="--i:0">' + esc(s.eyebrow) + '</p>' +
          '<h1 class="hero-title hero-anim" style="--i:1">' + esc(s.title) + '</h1>' +
          '<p class="hero-sub hero-anim" style="--i:2">' + esc(s.sub) + '</p>' +
          '<div class="hero-cta hero-anim" style="--i:3">' +
          '<button type="button" class="btn btn-gold btn-lg btn-sweep" data-booking="briefing">' + esc(s.cta.label) + ' <span class="arr">→</span></button>' +
          '<a class="btn btn-outline-light btn-lg btn-sweep" href="' + esc(s.cta2.href) + '" target="_blank" rel="noopener">' + esc(s.cta2.label) + ' <span class="arr">↗</span></a>' +
          '</div></div>' +
          '<button type="button" class="hero-poster" data-popup-open aria-label="설명회 포스터 크게 보기"><img src="' + esc(s.image) + '" alt="2026 겨울방학 예비 고3 논술 2차 大설명회 포스터"></button>' +
          '</article>';
      }
      var flip = s.align === 'right' ? ' align-right' : '';
      return '<article class="hero-slide' + flip + (s.soft ? ' is-soft' : '') + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '" aria-hidden="' + (i !== 0) + '">' +
        '<div class="hero-bg" style="background-image:url(\'' + esc(s.image) + '\')"></div>' +
        '<div class="hero-shade"></div>' +
        '<div class="hero-content container">' +
        '<p class="eyebrow light hero-anim" style="--i:0">' + esc(s.eyebrow) + '</p>' +
        '<h1 class="hero-title hero-anim" style="--i:1">' + esc(s.title) + '</h1>' +
        '<p class="hero-sub hero-anim" style="--i:2">' + esc(s.sub) + '</p>' +
        '<div class="hero-cta hero-anim" style="--i:3">' +
        (s.cta.action ? '<button type="button" class="btn btn-gold btn-lg btn-sweep" data-booking="' + esc(s.cta.action.split(':')[1]) + '">' + esc(s.cta.label) + ' <span class="arr">→</span></button>' :
          '<a class="btn btn-gold btn-lg btn-sweep" href="' + s.cta.route + '">' + esc(s.cta.label) + ' <span class="arr">→</span></a>') +
        (s.cta2.action ? '<button type="button" class="btn btn-outline-light btn-lg btn-sweep" data-booking="' + esc(s.cta2.action.split(':')[1]) + '">' + esc(s.cta2.label) + ' <span class="arr">→</span></button>' :
          '<a class="btn btn-outline-light btn-lg btn-sweep" href="' + s.cta2.route + '">' + esc(s.cta2.label) + ' <span class="arr">→</span></a>') +
        '</div></div></article>';
    }).join('');

    var dots = H.hero.map(function (s, i) {
      return '<button type="button" class="hero-dot' + (i === 0 ? ' is-active' : '') + '" data-hero-dot="' + i + '" aria-label="' + (i + 1) + '번 슬라이드 보기"><span class="bar"><i></i></span><span class="txt">0' + (i + 1) + '</span><span class="dot-lbl">' + esc(HERO_LABELS[i] || '') + '</span></button>';
    }).join('');

    var dday = briefingDday();

    main.innerHTML =
      /* 1. HERO + 핵심 지표 라이브 스트립 */
      '<section class="hero hero-v3" id="hero" aria-roledescription="캐러셀" aria-label="로고스 주요 소식">' +
      '<div class="hero-beam" aria-hidden="true"></div><div class="hero-aura" aria-hidden="true"></div>' +
      '<div class="hero-slides">' + slides + '</div>' +
      '<div class="hero-controls container">' +
      '<div class="hero-dots">' + dots + '</div>' +
      '<div class="hero-arrows"><span class="hero-count"><b>01</b> / 0' + H.hero.length + '</span>' +
      '<button type="button" class="hero-arrow" data-hero-prev aria-label="이전 슬라이드">←</button>' +
      '<button type="button" class="hero-arrow" data-hero-next aria-label="다음 슬라이드">→</button></div>' +
      '</div></section>' +

      '<section class="live-strip" aria-label="핵심 지표 라이브 스트립"><div class="container"><div class="live-grid">' +
      '<a class="live-item" href="#/admission/university"><span class="li-k">UNIVERSITIES · 2027</span>' +
      '<span class="li-v"><b data-count="' + S.total + '">' + S.total + '</b><small>개 대학</small></span>' +
      '<span class="li-d">대학별 논술 모집요강</span><span class="li-arrow">→</span></a>' +
      '<a class="live-item" href="#/admission/university"><span class="li-k">SELECTION · 선발인원</span>' +
      '<span class="li-v"><b data-count="' + S.students + '">' + num(S.students) + '</b><small>명</small></span>' +
      '<span class="li-d">33개 대학 게시물 합산 선발인원</span><span class="li-arrow">→</span></a>' +
      '<a class="live-item" href="#/why/teachers"><span class="li-k">FACULTY · 강사진</span>' +
      '<span class="li-v"><b data-count="' + teachersAll.length + '">' + teachersAll.length + '</b><small>명</small></span>' +
      '<span class="li-d">논술 ' + (D.teachers.essay || []).length + ' · 구술 ' + (D.teachers.oral || []).length + ' · 입시연구소 ' + (D.teachers.lab || []).length + '</span><span class="li-arrow">→</span></a>' +
      '<button type="button" class="live-item live-brief" data-booking="briefing"><span class="li-k">2026 WINTER · 2차 大설명회</span>' +
      '<span class="li-v"><b class="dday">' + esc(dday) + '</b><small>' + esc(p.date) + '</small></span>' +
      '<span class="li-d">예비 고3 논술 · ' + esc(p.place) + '</span><span class="li-arrow">→</span></button>' +
      '</div></div></section>' +

      /* 2. 입시정보·트렌드 (메인 직노출) */
      '<section class="section trend-sec" id="trend"><div class="container">' +
      '<div class="section-head reveal"><div><p class="eyebrow">LIVE ADMISSION DATA · 입시 트렌드</p>' +
      '<h2 class="section-title" style="margin-top:12px">2027 논술 입시, 숫자로 먼저 보세요</h2>' +
      '<p class="section-lead" style="margin-top:12px">로고스가 정리한 33개 대학 모집요강 게시물을 구조화한 실데이터입니다. 전형요소·수능최저·시험 시기·출제 유형을 메인에서 바로 확인하세요.</p></div>' +
      '<a class="more" href="#/admission/university">33개 대학 데이터 대시보드 <span>→</span></a></div>' +

      '<div class="trend-kpi reveal">' +
      '<div class="tk-card"><span class="tk-k">논술 100% 전형</span><div class="tk-v"><b data-count="' + S.essay100 + '">' + S.essay100 + '</b><small>개 대학 · ' + pct(S.essay100, S.total) + '%</small></div>' +
      '<div class="tk-bar"><i style="width:' + pct(S.essay100, S.total) + '%"></i><i class="dim" style="width:' + pct(S.total - S.essay100, S.total) + '%"></i></div>' +
      '<p>33개 대학 중 ' + S.essay100 + '개 — 학생부 없이 논술 성적으로 선발</p></div>' +
      '<div class="tk-card"><span class="tk-k">수능 최저 적용</span><div class="tk-v"><b data-count="' + S.minYes + '">' + S.minYes + '</b><small>개 대학 · ' + pct(S.minYes, S.total) + '%</small></div>' +
      '<div class="tk-bar"><i style="width:' + pct(S.minYes, S.total) + '%"></i><i class="dim" style="width:' + pct(S.minNo, S.total) + '%"></i></div>' +
      '<p>수능 최저 있는 대학 ' + S.minYes + '개 · 없는 대학 ' + S.minNo + '개</p></div>' +
      '<div class="tk-card"><span class="tk-k">시험 시기 분포</span>' +
      '<div class="tk-stack"><span style="width:' + pct(S.timing['수능 이전'], S.total) + '%;background:var(--gold)"></span><span style="width:' + pct(S.timing['수능 이후'], S.total) + '%;background:#5C7096"></span><span style="width:' + pct(S.timing['혼합'], S.total) + '%;background:#94A3B8"></span></div>' +
      '<div class="tk-legend"><span><i style="background:var(--gold)"></i>수능 이전 <b>' + S.timing['수능 이전'] + '</b></span><span><i style="background:#5C7096"></i>수능 이후 <b>' + S.timing['수능 이후'] + '</b></span><span><i style="background:#94A3B8"></i>혼합 <b>' + S.timing['혼합'] + '</b></span></div>' +
      '<p>가장 많은 시험 시기는 ‘수능 이후’ — ' + S.timing['수능 이후'] + '개 대학</p></div>' +
      '<div class="tk-card"><span class="tk-k">출제 유형</span>' +
      '<div class="tk-stack"><span style="width:' + pct(S.langCount, S.total) + '%;background:#5C7096"></span><span style="width:' + pct(S.mathCount, S.total) + '%;background:var(--gold)"></span><span style="width:' + pct(S.absCount, S.total) + '%;background:#94A3B8"></span></div>' +
      '<div class="tk-legend"><span><i style="background:#5C7096"></i>언어 중심 <b>' + S.langCount + '</b></span><span><i style="background:var(--gold)"></i>수리논술 <b>' + S.mathCount + '</b></span><span><i style="background:#94A3B8"></i>약술형 <b>' + S.absCount + '</b></span></div>' +
      '<p>수리논술 ' + S.mathCount + '개 · 약술형 ' + S.absCount + '개 대학은 별도 유형 대비 필요</p></div>' +
      '</div>' +

      '<div class="tl-preview reveal">' +
      '<div class="tlp-head"><div><span class="tlp-k">시험 일정 타임라인 프리뷰</span><p class="tlp-desc">날짜 칩을 누르면 그날 논술고사를 보는 대학 목록이 열립니다.</p></div>' +
      '<span class="tlp-total">' + tl.length + '개 시험일 · ' + S.total + '개 대학</span></div>' +
      '<div class="tlp-chips">' + tl.map(function (d) {
        return '<button type="button" class="tlp-chip" data-tl-date="' + d.key + '"><span class="tc-d"><b>' + d.month + '/' + d.day + '</b><em>' + esc(d.weekday ? d.weekday.replace('요일', '') : '') + '</em></span><span class="tc-n">' + d.unis.length + '개 대학</span></button>';
      }).join('') + '</div></div>' +

      '<div class="huni-filter reveal" aria-label="대학 필터">' +
      '<div class="hf-chips">' + homeFilterDefs().map(function (f) {
        return '<button type="button" class="chip' + (f.id === homeState.uniFilter ? ' is-active' : '') + '" data-home-ufilter="' + f.id + '">' + esc(f.label) + ' <span class="n">' + f.n + '</span></button>';
      }).join('') + '</div>' +
      '<span class="uf-count" id="homeUniNote"></span></div>' +
      '<div class="huni-grid reveal" id="homeUniCards"></div>' +
      '<div class="trend-cta reveal"><a class="btn btn-navy btn-lg btn-sweep" href="#/admission/university">33개 대학 데이터 대시보드 전체 보기 <span class="arr">→</span></a>' +
      '<a class="btn btn-outline btn-lg" href="#/admission/university">수능최저 · 시험일 · 전형비율 한눈에</a></div>' +
      '</div></section>' +

      /* 3. 학년·목표별 동적 트랙 */
      '<section class="section ivory-2 track-sec" id="tracks"><div class="container">' +
      '<div class="section-head reveal"><div><p class="eyebrow">PROGRAMS BY GRADE</p><h2 class="section-title" style="margin-top:12px">학년·목표별 트랙</h2>' +
      '<p class="section-lead" style="margin-top:12px">예비 고3 논술부터 고3 구술·면접, 고1·고2 선행, 1:1 입시연구소까지 — 지금 필요한 트랙을 고르면 실제 시간표와 예약으로 바로 이어집니다.</p></div>' +
      '<a class="more" href="#/why/total">Total caring system <span>→</span></a></div>' +
      '<div class="track-tabs reveal" role="tablist" aria-label="학년·목표별 트랙">' + tracks.map(function (t, i) {
        return '<button type="button" role="tab" id="trackTab' + i + '" aria-selected="' + (i === 0) + '" aria-controls="homeTrackPanel" class="track-tab' + (i === 0 ? ' is-active' : '') + '" data-home-track="' + i + '"><span class="tt-no">0' + (i + 1) + '</span><span class="tt-lbl">' + esc(t.tab) + '</span><span class="tt-en">' + esc(t.en) + '</span></button>';
      }).join('') + '</div>' +
      '<div id="homeTrackPanel" class="track-panel reveal" role="tabpanel"></div>' +
      '</div></section>' +

      /* 4. 전문 강사진 쇼케이스 */
      '<section class="section faculty-sec" id="faculty"><div class="container">' +
      '<div class="section-head reveal"><div><p class="eyebrow">LOGOS FACULTY · 강사진</p><h2 class="section-title" style="margin-top:12px">33명 전문 강사진</h2>' +
      '<p class="section-lead" style="margin-top:12px">전공별 전문 강사진의 전문성과 개성을 극대화한 로고스의 수업. 카드를 눌러 프로필을 확인해 보세요.</p></div>' +
      '<a class="more" href="#/why/teachers">33명 전체 강사진 보기 <span>→</span></a></div>' +
      '<div class="hfac-filters reveal"><div class="filter-chips">' + roleDefs.map(function (f) {
        return '<button type="button" class="chip' + (f.id === 'all' ? ' is-active' : '') + '" data-home-tfilter="' + f.id + '">' + esc(f.label) + ' <span class="n">' + f.n + '</span></button>';
      }).join('') + '</div><span class="uf-count" id="homeTeacherNote"></span></div>' +
      '<div class="hfac-grid" id="homeTeacherGrid"></div>' +
      '<div class="faculty-cta reveal"><a class="btn btn-navy btn-lg btn-sweep" href="#/why/teachers">33명 전체 강사진 보기 <span class="arr">→</span></a>' +
      '<a class="btn btn-outline" href="#/why/teachers/oral">구술 강사진</a><a class="btn btn-outline" href="#/why/teachers/lab">입시연구소</a></div>' +
      '</div></section>' +

      /* 5. 12/22 2차 大설명회 하이라이트 배너 */
      '<section class="section briefing-sec" id="briefing"><div class="container">' +
      '<div class="briefing-card reveal">' +
      '<div class="bc-glow" aria-hidden="true"></div>' +
      '<div class="bc-main">' +
      '<p class="eyebrow light">' + esc(p.eyebrow) + '</p>' +
      '<h2>' + esc(p.title) + '</h2>' +
      '<dl class="bc-info">' +
      '<div><dt>일시</dt><dd>' + esc(p.date) + ' <span class="bc-dday">' + esc(dday) + '</span></dd></div>' +
      '<div><dt>장소</dt><dd>' + esc(p.place) + '</dd></div>' +
      '<div><dt>대상</dt><dd>' + esc(p.target) + '</dd></div>' +
      '<div><dt>연사</dt><dd>' + esc(p.speakers.join(' · ')) + '</dd></div>' +
      '</dl>' +
      '<div class="bc-actions">' +
      '<button type="button" class="btn btn-gold btn-lg btn-sweep" data-booking="briefing">설명회 예약하기 <span class="arr">→</span></button>' +
      '<a class="btn btn-outline-light btn-lg btn-sweep" href="' + esc(p.video) + '" target="_blank" rel="noopener">1차 설명회 영상 보기 <span class="arr">↗</span></a>' +
      '<button type="button" class="btn btn-ghost-light" data-popup-open>포스터 · 안내 다시 보기</button>' +
      '</div></div>' +
      '<div class="bc-poster"><button type="button" data-popup-open aria-label="설명회 포스터 크게 보기"><img src="' + esc(p.poster) + '" alt="로고스 겨울방학 예비 고3 논술 2차 大설명회 포스터" loading="lazy"></button>' +
      '<span class="bc-poster-cap">2026 WINTER · 2차 大설명회 포스터</span></div>' +
      '</div></div></section>' +

      /* 6. 학원 소개 + 로고스뉴스 + 대표전화·운영시간·오시는 길 */
      '<section class="section about-sec" id="about"><div class="container about-grid">' +
      '<div class="about-copy reveal"><p class="eyebrow">' + esc(H.about.eyebrow) + '</p>' +
      '<h2 class="section-title" style="margin-top:14px;white-space:pre-line">' + esc(H.about.title) + '</h2>' +
      '<p>' + esc(H.about.text) + '</p>' +
      '<div class="about-services">' + H.services.map(function (s, i) {
        return '<a class="about-service" href="' + s.route + '"><span class="as-no">0' + (i + 1) + '</span><b>' + esc(s.title) + '</b><em>' + esc(s.desc) + '</em></a>';
      }).join('') + '</div>' +
      '<div class="about-more"><a class="btn btn-navy" href="#/about/introduction">로고스 소개 보기</a><a class="btn btn-outline" href="#/about/greeting">대표원장 인사말</a></div></div>' +
      '<div class="stat-grid reveal">' + H.about.stats.map(function (s) {
        return '<div class="stat-card"><span class="k">' + esc(s.k) + '</span><div><div class="v">' + esc(s.v) + '</div><div class="d">' + esc(s.d) + '</div></div></div>';
      }).join('') + '</div>' +
      '</div></section>' +

      '<section class="section ivory-2 news-sec" id="news"><div class="container">' +
      '<div class="section-head reveal"><div><p class="eyebrow">LOGOS NEWS &amp; CONTACT</p><h2 class="section-title" style="margin-top:12px">로고스뉴스 · 상담 안내</h2></div>' +
      '<a class="more" href="#/news/notice">로고스뉴스 전체 <span>→</span></a></div>' +
      '<div class="home-info-grid reveal">' +
      '<div class="board-widget">' +
      '<div class="bw-tabs" role="tablist">' +
      '<button type="button" class="bw-tab is-active" data-bw-tab="notice" role="tab" aria-selected="true">공지사항 <span>NOTICE</span></button>' +
      '<button type="button" class="bw-tab" data-bw-tab="presentation" role="tab" aria-selected="false">로고스 설명회자료 <span>BRIEFING</span></button>' +
      '</div>' +
      '<div class="bw-list" id="bwList"></div>' +
      '<div class="bw-foot"><span style="font-size:12px;color:var(--muted-2)">게시물을 누르면 본문을 바로 볼 수 있습니다.</span><a href="#/news/notice">게시판 가기 →</a></div>' +
      '</div>' +
      '<div class="contact-card">' +
      '<span class="cc-eyebrow">OPERATOR · 대표전화</span>' +
      '<h3>상담 시간 안내</h3>' +
      '<div class="cc-tel">' + site.phones.map(function (ph) { return '<a href="' + telHref(ph) + '">' + esc(ph) + '</a>'; }).join('') + '</div>' +
      '<div class="cc-hours"><b>평일</b><span>오후 2시 ~ 오후 10시</span><b>토·일요일</b><span>오전 9시 ~ 오후 10시</span></div>' +
      '<div class="cc-addr">' + esc(site.address) + '<small>' + esc(site.jibun) + '</small></div>' +
      '<div class="cc-actions"><button type="button" class="btn btn-gold btn-sm" data-booking="consulting">1:1 입시컨설팅 예약</button>' +
      '<button type="button" class="btn btn-outline-light btn-sm" data-popup-open>설명회 안내 다시 보기</button></div>' +
      '</div></div></div></section>' +

      '<section class="section map-sec" style="padding-top:0;background:var(--ivory-2)"><div class="container">' +
      '<div class="map-band reveal">' +
      '<div class="map-visual" aria-hidden="true">' +
      '<div class="road r1"></div><div class="road r2"></div><div class="road r3"></div>' +
      '<div class="map-pin"><span class="dot"><i></i></span><span class="lbl"><b>LOGOS</b> · 태원리치타운상가 4층</span></div>' +
      '</div>' +
      '<div class="map-info">' +
      '<p class="eyebrow">DIRECTIONS · 오시는 길</p>' +
      '<h3>대치동 태원리치타운상가 4층</h3>' +
      '<div class="mi-addr">' + esc(site.address) + '<small>' + esc(site.jibun) + '</small></div>' +
      '<div class="mi-actions">' +
      '<button type="button" class="btn btn-navy btn-sm" data-copy-address>주소 복사</button>' +
      '<a class="btn btn-outline btn-sm" href="' + esc(site.naverMap) + '" target="_blank" rel="noopener">네이버지도 ↗</a>' +
      '<a class="btn btn-outline btn-sm" href="' + esc(site.kakaoMap) + '" target="_blank" rel="noopener">카카오맵 ↗</a>' +
      '<a class="btn btn-outline btn-sm" href="#/about/location">오시는 길 상세</a>' +
      '</div>' +
      '<p style="font-size:12.5px;color:var(--muted-2);line-height:1.6">분당선 한티역 3번 출구 방향 직진 → 은마아파트입구 사거리 · 3호선 대치역 3번 출구 방향 직진 후 우회전</p>' +
      '</div></div></div></section>';

    // hero behaviour
    clearInterval(heroTimer);
    heroIdx = 0;
    var heroEl = document.getElementById('hero');
    var slideEls = $all('.hero-slide', heroEl);
    var dotEls = $all('.hero-dot', heroEl);
    function goHero(i, user) {
      heroIdx = (i + slideEls.length) % slideEls.length;
      slideEls.forEach(function (s, k) { s.classList.toggle('is-active', k === heroIdx); s.setAttribute('aria-hidden', k === heroIdx ? 'false' : 'true'); });
      dotEls.forEach(function (d, k) {
        d.classList.remove('is-active');
        if (k === heroIdx) { void d.offsetWidth; d.classList.add('is-active'); }
      });
      var c = $('.hero-count b', heroEl); if (c) c.textContent = '0' + (heroIdx + 1);
      if (user) { restartHeroTimer(); }
    }
    function restartHeroTimer() {
      clearInterval(heroTimer);
      if (prefersReducedMotion()) return;
      heroTimer = setInterval(function () { goHero(heroIdx + 1); }, 7200);
    }
    heroEl.addEventListener('click', function (e) {
      var d = e.target.closest('[data-hero-dot]'); if (d) return goHero(parseInt(d.dataset.heroDot, 10), true);
      if (e.target.closest('[data-hero-prev]')) return goHero(heroIdx - 1, true);
      if (e.target.closest('[data-hero-next]')) return goHero(heroIdx + 1, true);
      if (e.target.closest('[data-popup-open]')) { openModal({ eyebrow: '2026 WINTER BRIEFING', title: '로고스 겨울방학 예비 고3 논술 2차 大설명회', size: 'lg', html: popupDetailHTML(), foot: '<span style="font-size:12px;color:var(--muted)">예약 ' + esc(D.popup.reserve) + '</span><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-outline btn-sm" href="' + esc(D.popup.video) + '" target="_blank" rel="noopener">1차 설명회 영상 ↗</a><button type="button" class="btn btn-gold btn-sm" data-modal-close-booking="briefing">설명회 예약하기</button></div>' }); }
    });
    heroEl.addEventListener('mouseenter', function () { heroEl.classList.add('is-paused'); });
    heroEl.addEventListener('mouseleave', function () { heroEl.classList.remove('is-paused'); });
    restartHeroTimer();

    // init home widgets
    homeState.uniFilter = 'all'; homeState.track = 0; homeState.tfilter = 'all';
    renderHomeTrack(0);
    drawHomeUniCards();
    drawHomeTeachers();
    renderBoardWidget('notice');
    reveal();
  }

  /* home delegated clicks (registered once) */
  main.addEventListener('click', function (e) {
    var uf = e.target.closest('[data-home-ufilter]');
    if (uf) { homeState.uniFilter = uf.dataset.homeUfilter; drawHomeUniCards(); return; }
    var tr = e.target.closest('[data-home-track]');
    if (tr) {
      homeState.track = parseInt(tr.dataset.homeTrack, 10) || 0;
      $all('[data-home-track]', main).forEach(function (b) { var on = b === tr; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      renderHomeTrack(homeState.track);
      return;
    }
    var tf = e.target.closest('[data-home-tfilter]');
    if (tf) { homeState.tfilter = tf.dataset.homeTfilter; drawHomeTeachers(); return; }
    var bw = e.target.closest('[data-bw-tab]');
    if (bw) {
      $all('[data-bw-tab]', main).forEach(function (b) { b.classList.toggle('is-active', b === bw); b.setAttribute('aria-selected', b === bw ? 'true' : 'false'); });
      renderBoardWidget(bw.dataset.bwTab);
      return;
    }
  });

  function renderBoardWidget(tab) {
    var el = document.getElementById('bwList');
    if (!el) return;
    if (tab === 'notice') {
      if (!D.notices.length) { el.innerHTML = '<div class="bw-empty">게시물이 없습니다.</div>'; return; }
      el.innerHTML = D.notices.map(function (p) {
        return '<button type="button" class="bw-item" data-open-notice="' + esc(p.wrId) + '">' +
          '<span class="b-title"><span class="dot"></span>' + esc(p.title) + '</span><time>' + esc(p.date) + '</time></button>';
      }).join('');
    } else {
      el.innerHTML = '<div class="bw-empty">게시물이 없습니다.<br><a href="#/news/presentation" style="color:var(--gold-2);font-weight:600">설명회자료 게시판 가기 →</a></div>';
    }
  }

  /* ==========================================================================
     Notice / post modals
     ========================================================================== */
  function tuitionTableHTML(t) {
    if (!t) return '';
    return '<div style="margin-top:8px">' +
      '<table class="tuition-table"><thead><tr>' +
      '<th>일련번호</th><th>교습과목</th><th>수강료(교습료)</th><th>징수단위(월/분기)</th><th colspan="2">수강료(교습료) 명세</th>' +
      '</tr><tr><th></th><th></th><th></th><th></th><th>월</th><th>주</th></tr></thead><tbody>' +
      t.rows.map(function (r) {
        return '<tr><td>' + esc(r.no) + '</td><td class="tl">' + esc(r.name) + '</td><td><b>' + esc(r.fee) + '</b></td><td>' + esc(r.period) + '</td><td>' + esc(r.monthly || '') + '</td>' + (r.monthly ? '<td>' + esc(r.weekly) + '</td>' : '<td colspan="2">' + esc(r.weekly) + '</td>') + '</tr>';
      }).join('') +
      '</tbody></table>' +
      '<p class="tuition-note">' + esc(t.legal || '') + '</p>' +
      '<p class="tuition-note">' + esc(t.note) + '</p>' +
      '<p class="tuition-note">' + esc(t.issuer) + '</p>' +
      '<p class="tuition-note">' + esc(t.rules.join(' ')) + '</p></div>';
  }

  function openNoticeModal(post) {
    var html = '<div class="post-detail">' +
      '<div class="pd-meta"><span>작성자 <b>' + esc(post.author || '관리자') + '</b></span><span>작성일 <b>' + esc(post.date) + '</b></span>' +
      (post.views ? '<span>조회 <b>' + esc(post.views) + '회</b></span>' : '') + '</div>' +
      '<div class="pd-body">' +
      (post.tuition ? '<p><b>' + esc(post.body) + '</b></p>' + tuitionTableHTML(post.tuition) : '<p>' + esc(post.text || '') + '</p>') +
      '</div>' +
      (post.image ? '<figure class="pd-img"><img src="' + esc(post.image) + '" alt="' + esc(post.title) + ' 이미지"><figcaption>원문 게시물에 첨부된 이미지 (수강료(교습료) 게시)</figcaption></figure>' : '') +
      (post.sourceUrl ? '<p style="margin-top:14px;font-size:12px;color:var(--muted)">원문 게시물: <a href="' + esc(post.sourceUrl) + '" target="_blank" rel="noopener" style="color:var(--gold-2);font-weight:600;border-bottom:1px solid var(--gold)">원문 사이트에서 보기 ↗</a></p>' : '') +
      '</div>';
    openModal({
      eyebrow: 'LOGOS NEWS · 공지사항', title: post.title, size: 'lg', html: html,
      foot: '<span style="font-size:12px;color:var(--muted)">수강료·운영 안내는 학원(02-552-3113) 확인 후 최종 확정됩니다.</span><button type="button" class="btn btn-navy btn-sm" data-modal-close>목록으로</button>'
    });
  }

  function openScholarshipModal(post) {
    var html = '<div class="post-detail">' +
      '<div class="pd-meta"><span>작성일 <b>' + esc(post.date) + '</b></span></div>' +
      (post.images.length ? post.images.map(function (src) {
        return '<figure class="pd-img"><img src="' + esc(src) + '" alt="' + esc(post.title) + ' 이미지"><figcaption>' + esc(post.title) + ' — 제16기 로고스 장학생 명단 이미지</figcaption></figure>';
      }).join('') : '') +
      (post.text ? '<div class="pd-body" style="margin-top:16px"><p>' + esc(post.text) + '</p></div>' : '') +
      (!post.images.length && !post.text ? '<div class="pd-body"><p>본문 내용이 없습니다.</p></div>' : '') +
      '</div>';
    openModal({
      eyebrow: 'ABOUT LOGOS · 로고스 장학사업', title: post.title, size: 'lg', html: html,
      foot: '<span style="font-size:12px;color:var(--muted)">로고스 장학회 · 2007학년도부터 이어온 나눔</span><button type="button" class="btn btn-navy btn-sm" data-modal-close>목록으로</button>'
    });
  }

  function popupDetailHTML() {
    var p = D.popup;
    return '<div style="display:grid;grid-template-columns:220px 1fr;gap:26px;align-items:start" class="popup-detail-grid">' +
      '<figure class="pd-img" style="margin:0"><img src="' + esc(p.poster) + '" alt="설명회 포스터"></figure>' +
      '<div><dl class="pp-dl" style="border-top:1px solid var(--line)">' +
      '<div><dt>일시</dt><dd>' + esc(p.date) + '</dd></div>' +
      '<div><dt>장소</dt><dd>' + esc(p.place) + '</dd></div>' +
      '<div><dt>대상</dt><dd>' + esc(p.target) + '</dd></div>' +
      '<div><dt>연사</dt><dd>' + esc(p.speakers.join(' · ')) + '</dd></div>' +
      '<div><dt>예약</dt><dd>' + esc(p.reserve) + '</dd></div>' +
      '</dl><p style="margin-top:12px;font-size:12.5px;color:var(--muted);line-height:1.6">' + esc(p.posterNote) + '</p></div>' +
      '</div>';
  }
  document.addEventListener('click', function (e) {
    var n = e.target.closest('[data-open-notice]');
    if (n) { var post = D.notices.find(function (p) { return p.wrId === n.dataset.openNotice; }); if (post) openNoticeModal(post); return; }
    var uo0 = e.target.closest('[data-uni-open]');
    if (uo0) { var uu0 = UNIS.find(function (x) { return x.id === uo0.dataset.uniOpen; }); if (uu0) openUniversityModal(uu0); return; }
    var td0 = e.target.closest('[data-tl-date]');
    if (td0) { openDateModal(td0.dataset.tlDate); return; }
    var s = e.target.closest('[data-open-sch]');
    if (s) { var sp = PAGES_WORK.scholarship.posts.find(function (p) { return p.wrId === s.dataset.openSch; }); if (sp) openScholarshipModal(sp); return; }
    var mb = e.target.closest('[data-modal-close-booking]');
    if (mb) { closeModal(); window.LogosBooking.open({ type: mb.dataset.modalCloseBooking }); return; }
    var mc = e.target.closest('[data-modal-close]');
    if (mc) closeModal();
    if (e.target.closest('[data-popup-open]')) { showPopup(); }
    if (e.target.closest('[data-copy-address]')) copyText(D.site.address + ' (' + D.site.jibun + ')', '주소가 복사되었습니다.');
  });
  var PAGES_WORK = { scholarship: D.pages.scholarship };

  /* ==========================================================================
     ABOUT / WHY static pages
     ========================================================================== */
  function renderIntroduction() {
    var p = D.pages.introduction;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('about', '/about/introduction') +
      '<div class="page-body"><div class="container">' +
      '<p class="lead-quote reveal">' + esc(p.lead) + '</p>' +
      '<div class="prose reveal" style="margin-top:32px">' + p.paragraphs.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      '<div class="card-grid-2 reveal" style="margin-top:44px">' + p.features.map(function (f) {
        return '<div class="info-card"><span class="ic-k">LOGOS SYSTEM</span><h3>' + esc(f.title) + '</h3><ul>' + f.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<div class="tt-cta reveal" style="margin-top:40px"><div><h3>‘Logos’에서 ‘Logic’으로 — 논술·구술의 핵심원리</h3><p>로고스의 수업 프로그램과 시간표를 확인해 보세요.</p></div>' +
      '<div class="tt-cta-btns"><a class="btn btn-gold" href="#/class/timetable2">수업시간표 보기</a><a class="btn btn-outline-light" href="#/why/total">왜 로고스인가?</a></div></div>' +
      '</div></div>';
    reveal();
  }

  function renderGreeting() {
    var p = D.pages.greeting;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('about', '/about/greeting') +
      '<div class="page-body"><div class="container greeting-grid">' +
      '<div class="greeting-photo reveal"><figure><img src="' + esc(p.photo) + '" alt="로고스 대표원장 오수정"><figcaption><b>오수정</b><span>代表 · 로고스논술구술학원 대표원장</span></figcaption></figure></div>' +
      '<div class="greeting-body reveal"><p class="eyebrow">GREETING</p><p class="g-lead">' + esc(p.lead) + '</p>' +
      '<div class="g-sub">' + p.paragraphs.map(function (t) { return '<p style="margin-top:14px">' + esc(t) + '</p>'; }).join('') + '</div>' +
      p.sections.map(function (s) { return '<div class="greeting-section"><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div>'; }).join('') +
      '<div class="greeting-section"><p>' + esc(p.closing[0]) + '</p><p style="margin-top:10px">' + esc(p.closing[1]) + '</p></div>' +
      '<div class="greeting-sign">' + esc(p.signature) + '</div>' +
      '</div></div></div>';
    reveal();
  }

  function renderPhilosophy() {
    var p = D.pages.philosophy;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('about', '/about/philosophy') +
      '<div class="page-body"><div class="container">' +
      '<p class="lead-quote reveal">' + esc(p.lead) + '</p>' +
      '<div class="pillar-grid reveal">' + p.pillars.map(function (x) { return '<div class="pillar"><span class="p-key">' + esc(x.key) + '</span><p>' + esc(x.text) + '</p></div>'; }).join('') + '</div>' +
      '<div class="why-section reveal"><h2>' + esc(p.directionsTitle) + '</h2><p class="ws-sub">과학적 소통교육 · 융합적 교양교육 · 전략적 자아실현교육</p>' +
      '<div class="direction-grid">' + p.directions.map(function (d, i) {
        return '<div class="direction"><span class="d-no">0' + (i + 1) + '</span><h3>' + esc(d.title) + '</h3><ul>' + d.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div></div>' +
      '</div></div>';
    reveal();
  }

  function renderScholarship() {
    var p = D.pages.scholarship;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('about', '/about/scholarship') +
      '<div class="page-body"><div class="container">' +
      '<p class="lead-quote reveal">' + esc(p.lead) + '</p>' +
      '<div class="prose reveal" style="margin-top:26px">' + p.paragraphs.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      '<div class="board-toolbar reveal" style="margin-top:40px"><span class="board-count">총 게시물 <b>' + String(p.posts.length).padStart(3, '0') + '</b></span>' +
      '<div class="uf-search" style="min-width:220px;max-width:320px"><span class="ic">⌕</span><input type="search" id="schSearch" placeholder="장학생 기수·연도로 검색" aria-label="장학사업 게시물 검색"></div></div>' +
      '<div class="sch-list reveal" id="schList"></div>' +
      '</div></div>';
    function draw(q) {
      q = (q || '').trim().toLowerCase();
      var list = p.posts.filter(function (x) { return !q || x.title.toLowerCase().indexOf(q) >= 0 || (x.text || '').toLowerCase().indexOf(q) >= 0; });
      document.getElementById('schList').innerHTML = list.length ? list.map(function (x) {
        return '<button type="button" class="sch-row" data-open-sch="' + esc(x.wrId) + '"><span class="s-t"><span class="n">' + String(p.posts.length - p.posts.indexOf(x)).padStart(2, '0') + '</span>' + esc(x.title) + '</span>' +
          '<span style="display:flex;align-items:center;gap:14px"><time>' + esc(x.date) + '</time><span class="arrow">→</span></span></button>';
      }).join('') : '<div class="board-empty">검색 결과가 없습니다.</div>';
    }
    draw('');
    document.getElementById('schSearch').addEventListener('input', function (e) { draw(e.target.value); });
    reveal();
  }

  function locationMarkup(compact) {
    var s = D.site;
    return '<div class="loc-card">' +
      '<dl>' +
      '<div class="loc-row"><dt>주소</dt><dd>' + esc(s.address) + '</dd></div>' +
      '<div class="loc-row"><dt>지번주소</dt><dd>' + esc(s.jibun) + '</dd></div>' +
      '<div class="loc-row"><dt>전화번호</dt><dd>' + s.phones.map(function (p) { return '<a class="tel-link" href="' + telHref(p) + '">' + esc(p) + '</a>'; }).join('') + '</dd></div>' +
      '<div class="loc-row"><dt>팩스·이메일</dt><dd>' + esc(s.fax) + '<small>' + esc(s.email) + '</small></dd></div>' +
      '<div class="loc-row"><dt>운영시간</dt><dd>' + esc(s.hoursWeekday) + '<small>' + esc(s.hoursWeekend) + '</small></dd></div>' +
      '</dl>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:18px">' +
      '<button type="button" class="btn btn-navy btn-sm" data-copy-address>주소 복사</button>' +
      '<a class="btn btn-outline btn-sm" href="' + esc(s.naverMap) + '" target="_blank" rel="noopener">네이버지도 열기 ↗</a>' +
      '<a class="btn btn-outline btn-sm" href="' + esc(s.kakaoMap) + '" target="_blank" rel="noopener">카카오맵 열기 ↗</a>' +
      '</div></div>';
  }

  function renderLocation() {
    var p = D.pages.location, s = D.site;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('about', '/about/location') +
      '<div class="page-body"><div class="container">' +
      '<div class="location-grid">' +
      '<div class="reveal">' + locationMarkup() +
      '<div class="transit-block"><h3><span class="t-ic">M</span> 대중교통안내 — 지하철 이용 시</h3><ul class="transit-list">' + p.subway.map(function (t) { return '<li><b>지하철</b><span>' + esc(t) + '</span></li>'; }).join('') + '</ul></div>' +
      '<div class="transit-block"><h3><span class="t-ic">B</span> 버스 이용 시</h3><ul class="transit-list">' + p.bus.map(function (b) { return '<li><b>' + esc(b.stop) + '</b><span>' + esc(b.lines) + '</span></li>'; }).join('') + '</ul></div>' +
      '</div>' +
      '<div class="reveal">' +
      '<div class="map-band" style="grid-template-columns:1fr"><div class="map-visual" aria-hidden="true"><div class="road r1"></div><div class="road r2"></div><div class="road r3"></div><div class="map-pin"><span class="dot"><i></i></span><span class="lbl"><b>LOGOS</b> · 태원리치타운상가 4층</span></div></div>' +
      '<div class="map-info"><p class="eyebrow">LOGOS 논술구술학원</p><h3>' + esc(p.lead) + '</h3><div class="mi-addr">' + esc(s.address) + '<small>' + esc(s.jibun) + '</small></div>' +
      '<div class="mi-actions"><a class="btn btn-navy btn-sm" href="' + esc(s.naverMap) + '" target="_blank" rel="noopener">네이버지도 길찾기 ↗</a><a class="btn btn-outline btn-sm" href="' + esc(s.kakaoMap) + '" target="_blank" rel="noopener">카카오맵 길찾기 ↗</a></div></div></div>' +
      '<div class="tt-cta reveal" style="margin-top:22px"><div><h3>상담·설명회 예약</h3><p>방문 상담을 원하시면 예약 후 방문해 주세요.</p></div><div class="tt-cta-btns"><button type="button" class="btn btn-gold" data-booking="consulting">1:1 컨설팅 예약</button><a class="btn btn-outline-light" href="' + telHref(s.phones[0]) + '">' + esc(s.phones[0]) + '</a></div></div>' +
      '</div></div></div></div>';
    reveal();
  }

  function renderTotal() {
    var p = D.pages.total;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb, desc: p.lead }) + subnavHTML('why', '/why/total') +
      '<div class="page-body"><div class="container">' +
      '<p class="lead-quote reveal">' + esc(p.lead) + '</p>' +
      '<div class="prose reveal" style="margin-top:26px">' + p.paragraphs.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      '<div class="grade-blocks reveal">' + p.grades.map(function (g) {
        return '<div class="grade-block"><div class="gb-head"><span class="g">' + esc(g.grade) + '</span><div class="gb-kw">' + g.keywords.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div></div>' +
          '<div class="gb-body"><h3>' + esc(g.summary) + '</h3><ul>' + g.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
          '<div class="gb-cur"><span class="k">CURRICULUM</span><p>' + esc(g.curriculum) + '</p></div></div>';
      }).join('') + '</div>' +
      '<div class="tt-cta reveal" style="margin-top:40px"><div><h3>학생에게 맞는 프로그램을 상담으로 찾아드립니다</h3><p>입시연구소 1:1 맞춤형 컨설팅 · 논술·구술 정규반</p></div><div class="tt-cta-btns"><button type="button" class="btn btn-gold" data-booking="consulting">1:1 컨설팅 예약</button><a class="btn btn-outline-light" href="#/why/essay">논술 프로그램</a></div></div>' +
      '</div></div>';
    reveal();
  }

  function renderOralstatement() {
    var p = D.pages.oralstatement;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('why', '/why/oralstatement') +
      '<div class="page-body"><div class="container">' +
      '<div class="why-section reveal"><div class="section-head" style="margin-bottom:16px"><div><p class="eyebrow">SNU ORAL</p><h2 style="font-family:var(--font-serif);font-size:30px;font-weight:700;letter-spacing:-.02em;margin-top:8px">' + esc(p.snu.title) + '</h2></div>' +
      '<a class="more" href="#/why/teachers/oral">로고스 구술 강사진 보기 <span>→</span></a></div>' +
      '<div class="card-grid-4">' + p.snu.teams.map(function (t) { return '<div class="info-card"><span class="ic-k">TEAM</span><h3>' + esc(t.name) + '</h3><p>' + esc(t.desc) + '</p></div>'; }).join('') + '</div>' +
      '<div class="soft-panel" style="margin-top:20px"><p class="eyebrow no-line">서울대 구술반의 이노베이션 4</p><ul class="prose-2col" style="margin-top:12px;gap:8px 30px">' + p.snu.innovation.map(function (x, i) { return '<li style="font-size:14.5px;line-height:1.65;position:relative;padding-left:22px"><b style="position:absolute;left:0;color:var(--gold-2);font-family:var(--font-serif)">' + ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][i] + '</b>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="flow">' + p.snu.flow.map(function (f, i) { return (i ? '<span class="flow-arrow">→</span>' : '') + '<span class="flow-step"><span class="n">0' + (i + 1) + '</span>' + esc(f) + '</span>'; }).join('') + '</div></div></div>' +

      '<div class="why-section reveal"><div class="section-head" style="margin-bottom:16px"><div><p class="eyebrow">YONSEI · KOREA</p><h2 style="font-family:var(--font-serif);font-size:30px;font-weight:700;letter-spacing:-.02em;margin-top:8px">' + esc(p.yongo.title) + '</h2></div></div>' +
      '<div class="card-grid-3">' + p.yongo.types.map(function (t) {
        return '<div class="info-card"><span class="ic-k">TYPE</span><h3>' + esc(t.name) + '</h3><p>' + esc(t.goal) + '</p><ul>' + t.targets.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<div class="soft-panel ivory" style="margin-top:20px"><p style="font-family:var(--font-serif);font-weight:700;font-size:17px">' + esc(p.yongo.note) + '</p><div class="flow">' + p.yongo.flow.map(function (f, i) { return (i ? '<span class="flow-arrow">→</span>' : '') + '<span class="flow-step">' + esc(f) + '</span>'; }).join('') + '</div></div></div>' +

      '<div class="why-section reveal"><div class="section-head" style="margin-bottom:16px"><div><p class="eyebrow">TOP UNIVERSITIES</p><h2 style="font-family:var(--font-serif);font-size:30px;font-weight:700;letter-spacing:-.02em;margin-top:8px">' + esc(p.top.title) + '</h2></div></div>' +
      '<div class="card-grid-2">' + p.top.groups.map(function (g) { return '<div class="info-card"><span class="ic-k">' + esc(g.name) + '</span><h3>' + esc(g.targets) + '</h3><p>' + esc(p.top.note) + '</p></div>'; }).join('') + '</div>' +
      '<div class="soft-panel ivory" style="margin-top:20px"><div class="flow">' + p.top.flow.map(function (f, i) { return (i ? '<span class="flow-arrow">→</span>' : '') + '<span class="flow-step">' + esc(f) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="tt-cta reveal" style="margin-top:40px"><div><h3>구술면접, 1:1 시뮬레이션으로 완성합니다</h3><p>서울대 · 연고대 · 명문대 · 교대 구술 프로그램</p></div><div class="tt-cta-btns"><a class="btn btn-gold" href="#/class/timetable3">고3 구술 시간표</a><a class="btn btn-outline-light" href="#/why/teachers/oral">구술 강사진</a></div></div>' +
      '</div></div>';
    reveal();
  }

  function renderEssay() {
    var p = D.pages.essay;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb, desc: p.lead }) + subnavHTML('why', '/why/essay') +
      '<div class="page-body"><div class="container">' +
      '<div class="card-grid-2 reveal" style="margin-bottom:24px">' + p.stages.map(function (s, i) {
        return '<div class="info-card" style="padding:32px 30px"><span class="ic-k">STAGE 0' + (i + 1) + '</span><h3 style="font-size:23px">' + esc(s.title) + '</h3><p style="font-size:14.5px;line-height:1.8;color:var(--charcoal)">' + esc(s.text) + '</p></div>';
      }).join('') + '</div>' +
      '<div class="tt-cta reveal"><div><h3>단계별 전문성을 갖춘 로고스 논술 프로그램</h3><p>고3 논술 · 고3 구술 · 고2·1 논술구술 시간표를 확인해 보세요.</p></div>' +
      '<div class="tt-cta-btns"><a class="btn btn-gold" href="#/class/timetable2">고3 논술 시간표</a><a class="btn btn-outline-light" href="#/why/teachers/essay">논술 강사진</a></div></div>' +
      '</div></div>';
    reveal();
  }

  function renderOthers() {
    var p = D.pages.others;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb, desc: p.lead }) + subnavHTML('why', '/why/others') +
      '<div class="page-body"><div class="container">' +
      '<p class="lead-quote reveal">' + esc(p.sub) + '</p>' +
      p.groups.map(function (g, gi) {
        return '<div class="why-section reveal"><h2>' + esc(g.title) + '</h2><div class="soft-panel" style="margin-top:16px"><div class="card-grid-2" style="gap:14px 28px">' +
          g.items.map(function (it) { return '<div style="border-top:1px solid var(--line);padding-top:12px"><h3 style="font-family:var(--font-serif);font-size:17px;font-weight:700;letter-spacing:-.01em">' + esc(it.name) + '</h3><p style="font-size:13.5px;color:var(--muted);line-height:1.65;margin-top:5px;word-break:keep-all">' + esc(it.desc) + '</p></div>'; }).join('') +
          '</div></div></div>';
      }).join('') +
      '<div class="tt-cta reveal" style="margin-top:40px"><div><h3>고2 · 고1 논술구술 특강 시간표</h3><p>예비 고2 논구술 겨울방학 특강반 (8주)</p></div><div class="tt-cta-btns"><a class="btn btn-gold" href="#/class/timetable4">고2·1 시간표</a><a class="btn btn-outline-light" href="#/class/timetable2">고3 시간표</a></div></div>' +
      '</div></div>';
    reveal();
  }

  function renderLaboratory() {
    var p = D.pages.laboratory;
    main.innerHTML = pageHero({ en: p.en, title: p.title, crumb: p.crumb }) + subnavHTML('why', '/why/laboratory') +
      '<div class="page-body"><div class="container">' +
      '<p class="lead-quote reveal">' + esc(p.lead) + '</p>' +
      '<div class="card-grid-2 reveal" style="margin-top:34px">' + p.programs.map(function (pr) {
        return '<div class="info-card" style="padding:32px 30px"><span class="ic-k">LOGOS LAB</span><h3 style="font-size:22px">' + esc(pr.title) + '</h3><ul>' + pr.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<div class="tt-cta reveal" style="margin-top:40px"><div><h3>로고스 입시연구소 1:1 맞춤형 컨설팅</h3><p>생기부 관리 · 수시 지원 전략 · 연구탐구활동(R&E)</p></div>' +
      '<div class="tt-cta-btns"><button type="button" class="btn btn-gold" data-booking="consulting">1:1 컨설팅 예약</button><a class="btn btn-outline-light" href="#/why/teachers/lab">입시연구소 강사진</a></div></div>' +
      '</div></div>';
    reveal();
  }

  /* ==========================================================================
     Teachers
     ========================================================================== */
  var teacherState = { cat: 'essay', filter: 'all' };
  var CATS = [
    { id: 'essay', label: '논술 강사진', short: '논술', count: 0 },
    { id: 'oral', label: '구술 강사진', short: '구술', count: 0 },
    { id: 'lab', label: '입시 연구소', short: '입시연구소', count: 0 }
  ];
  function teacherClass(t) {
    if (t.role.indexOf('대표') >= 0) return 'lead';
    if (/팀장|소장|부팀장|연구소장/.test(t.role)) return 'team';
    if (/컨설팅|자문|위원/.test(t.role)) return 'consult';
    return 'teacher';
  }
  var FILTERS = [
    { id: 'all', label: '전체' }, { id: 'lead', label: '대표강사' }, { id: 'team', label: '팀장·소장' },
    { id: 'teacher', label: '강사' }, { id: 'consult', label: '컨설팅·자문' }
  ];

  function renderTeachers(cat) {
    teacherState.cat = cat || 'essay';
    if (['essay', 'oral', 'lab'].indexOf(teacherState.cat) < 0) teacherState.cat = 'essay';
    teacherState.filter = 'all';
    var list = D.teachers[teacherState.cat] || [];
    CATS.forEach(function (c) { c.count = (D.teachers[c.id] || []).length; });
    main.innerHTML = pageHero({ en: 'WHY LOGOS', title: '강사진 소개', crumb: ['왜 로고스인가?', '강사진 소개'], desc: '로고스는 전공별 전문 강사진의 전문성과 개성을 극대화하여 학생 개개인의 목표와 수준에 맞는 수업을 제공합니다.' }) + subnavHTML('teachers', '/why/teachers/' + teacherState.cat) +
      '<div class="page-body"><div class="container">' +
      '<div class="tt-top"><div class="tabs-scroll"><div class="tabs" role="tablist" aria-label="강사진 분류">' +
      CATS.map(function (c) {
        return '<a class="tab' + (c.id === teacherState.cat ? ' is-active' : '') + '" href="#/why/teachers/' + c.id + '" role="tab" aria-selected="' + (c.id === teacherState.cat) + '">' + esc(c.label) + ' <span style="font-family:var(--font-serif);font-size:12px;opacity:.7">' + c.count + '</span></a>';
      }).join('') + '</div></div>' +
      '<a class="btn btn-outline btn-sm" href="#/why/total">왜 로고스인가? 보기</a></div>' +
      '<div class="filter-bar"><div class="filter-chips" id="teacherFilters"></div><span class="uf-count" id="teacherCount"></span></div>' +
      '<div class="teacher-grid" id="teacherList"></div>' +
      '<div class="tt-cta" style="margin-top:36px"><div><h3>강사진에게 직접 상담받아 보세요</h3><p>입시연구소 1:1 맞춤형 컨설팅 · 논술·구술 정규반</p></div><div class="tt-cta-btns"><button type="button" class="btn btn-gold" data-booking="consulting">1:1 컨설팅 예약</button><a class="btn btn-outline-light" href="#/class/timetable2">수업시간표</a></div></div>' +
      '</div></div>';
    drawTeacherFilters();
    drawTeacherList();
    reveal();
  }
  function drawTeacherFilters() {
    var list = D.teachers[teacherState.cat] || [];
    var counts = { all: list.length };
    list.forEach(function (t) { var c = teacherClass(t); counts[c] = (counts[c] || 0) + 1; });
    var box = document.getElementById('teacherFilters');
    if (!box) return;
    box.innerHTML = FILTERS.filter(function (f) { return f.id === 'all' || counts[f.id]; }).map(function (f) {
      return '<button type="button" class="chip' + (teacherState.filter === f.id ? ' is-active' : '') + '" data-tfilter="' + f.id + '">' + esc(f.label) + ' <span class="n">' + (counts[f.id] || 0) + '</span></button>';
    }).join('');
  }
  function drawTeacherList() {
    var list = (D.teachers[teacherState.cat] || []).filter(function (t) { return teacherState.filter === 'all' || teacherClass(t) === teacherState.filter; });
    var box = document.getElementById('teacherList');
    var cnt = document.getElementById('teacherCount');
    if (!box) return;
    if (cnt) cnt.innerHTML = '총 <b>' + list.length + '</b>명';
    box.innerHTML = list.map(function (t) {
      return '<button type="button" class="teacher-card" data-teacher="' + esc(t.id) + '">' +
        '<span class="tc-photo"><span class="tc-cat">' + esc(t.category) + '</span>' + (t.photo ? '<img src="' + esc(t.photo) + '" alt="' + esc(t.name) + ' 강사" loading="lazy">' : '') + '</span>' +
        '<span class="tc-body"><span class="tc-name">' + esc(t.name) + '</span><span class="tc-role">' + esc(t.role) + '</span>' +
        '<span class="tc-line">' + esc(t.lines[0] || '') + '</span>' +
        '<span class="tc-more">프로필 보기 <span>→</span></span></span></button>';
    }).join('') || '<div class="uni-empty">해당하는 강사가 없습니다.</div>';
    $all('.tc-photo img', box).forEach(function (img) { imgFallback(img, img.alt); });
  }
  main.addEventListener('click', function (e) {
    var f = e.target.closest('[data-tfilter]');
    if (f) { teacherState.filter = f.dataset.tfilter; drawTeacherFilters(); drawTeacherList(); return; }
    var card = e.target.closest('[data-teacher]');
    if (card) { openTeacherModal(card.dataset.teacher); }
  });
  function openTeacherModal(id) {
    var t = null;
    ['essay', 'oral', 'lab'].forEach(function (c) { (D.teachers[c] || []).forEach(function (x) { if (x.id === id) t = x; }); });
    if (!t) return;
    var html = '<div class="teacher-detail">' +
      '<div class="td-photo">' + (t.photo ? '<img src="' + esc(t.photo) + '" alt="' + esc(t.name) + ' 강사">' : '') + '</div>' +
      '<div><span class="td-cat">' + esc(t.category) + '</span><h3>' + esc(t.name) + '</h3><p class="td-role">' + esc(t.role) + '</p>' +
      '<ul>' + t.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
      (t.link ? '<a class="td-link" href="' + esc(t.link) + '" target="_blank" rel="noopener">' + esc(t.link) + ' ↗</a>' : '') +
      '<div style="margin-top:20px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-gold btn-sm" data-booking="consulting">상담·컨설팅 예약</button><a class="btn btn-outline btn-sm" href="#/class/timetable2">수업시간표 보기</a></div>' +
      '</div></div>';
    openModal({ eyebrow: 'FACULTY · 강사진 소개', title: t.name + ' 강사', size: 'lg', html: html, foot: '<span style="font-size:12px;color:var(--muted)">' + esc(t.category) + ' · 로고스논술구술학원</span><button type="button" class="btn btn-navy btn-sm" data-modal-close>닫기</button>' });
  }

  /* ==========================================================================
     Timetable
     ========================================================================== */
  var ttState = { g3essay: 'winter-2027', g3oral: 'winter-oral', g2: 'winter-g2' };
  var TT_IDS = ['g3essay', 'g3oral', 'g2'];
  var TT_ROUTES = { g3essay: '#/class/timetable2', g3oral: '#/class/timetable3', g2: '#/class/timetable4' };

  function renderTimetable(ttId, seasonId) {
    if (TT_IDS.indexOf(ttId) < 0) ttId = 'g3essay';
    var T = D.timetables[ttId];
    var seasons = T.seasons;
    if (seasonId && seasons.some(function (s) { return s.id === seasonId; })) ttState[ttId] = seasonId;
    var sid = ttState[ttId] || seasons[0].id;
    var season = seasons.find(function (s) { return s.id === sid; }) || seasons[0];

    main.innerHTML = pageHero({ en: T.en, title: T.title, crumb: T.crumb, desc: seasons.length > 1 ? '겨울방학 · 2차 파이널 · 1차 파이널 · 프리-파이널 · 추석특강 · 여름방학 — 시즌별 수업시간표.' : '시간표의 모든 강좌는 학원 사정에 따라 변동될 수 있으니 반드시 학원으로 확인해 주세요.' }) +
      subnavHTML('class', T.route.replace(/^#/, '')) +
      '<div class="page-body"><div class="container">' +
      '<div class="tt-top">' +
      '<div class="tabs-scroll"><div class="tabs" role="tablist" aria-label="수업 구분">' +
      TT_IDS.map(function (id) {
        var x = D.timetables[id];
        return '<a class="tab' + (id === ttId ? ' is-active' : '') + '" role="tab" aria-selected="' + (id === ttId) + '" href="' + TT_ROUTES[id] + '">' + esc(x.tabLabel) + '</a>';
      }).join('') + '</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-outline btn-sm" href="' + T.teacherLink + '">로고스 강사진 보기</a>' +
      '<a class="btn btn-outline btn-sm" href="' + esc(T.sourceUrl) + '" target="_blank" rel="noopener">원문 시간표 게시물 ↗</a></div>' +
      '</div>' +
      (seasons.length > 1 ? '<div class="season-bar" role="tablist" aria-label="시즌 선택">' + seasons.map(function (s) {
        return '<button type="button" class="season-chip' + (s.id === season.id ? ' is-active' : '') + '" data-tt-season="' + esc(s.id) + '" role="tab" aria-selected="' + (s.id === season.id) + '">' +
          '<span class="sc-l">' + esc(s.label) + (s.badge ? ' <span class="sc-b">' + esc(s.badge) + '</span>' : '') + '</span><span class="sc-p">' + esc(s.period) + '</span></button>';
      }).join('') + '</div>' : '') +
      '<div class="season-head reveal">' +
      '<div><h2>' + esc(season.title) + '</h2><div class="sh-meta"><span class="badge gold">' + esc(season.period) + '</span>' + (season.badge ? '<span class="badge navy">' + esc(season.badge) + '</span>' : '') +
      '<span class="badge">' + esc(T.title) + '</span></div>' +
      (season.intro && season.intro.length ? '<p class="sh-intro">' + esc(season.intro.join(' ')) + '</p>' : '') + '</div>' +
      '<div class="sh-actions"><button type="button" class="btn btn-outline btn-sm" data-tt-original="' + esc(season.id) + '">원본 시간표 보기</button>' +
      '<button type="button" class="btn btn-gold btn-sm" data-booking="course" data-course="' + ttId + '|' + esc(season.id) + '|0|0">수강 상담 예약</button></div>' +
      '</div>' +
      (season.notes && season.notes.length ? '<div class="season-note reveal"><div class="sn-title">등록 · 수강 안내</div><ul>' + season.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div id="ttSections">' + season.sections.map(function (sec, si) { return ttSectionHTML(ttId, season.id, sec, si); }).join('') + '</div>' +
      '<div class="tt-cta reveal"><div><h3>상담·설명회 예약</h3><p>수강 신청 전 상담을 원하시면 예약해 주세요. (결제 연동 준비중)</p></div>' +
      '<div class="tt-cta-btns"><button type="button" class="btn btn-gold" data-booking="course" data-course="' + ttId + '|' + esc(season.id) + '|0|0">수강 예약·결제 (준비중)</button>' +
      '<a class="btn btn-outline-light" href="' + telHref(D.site.phones[0]) + '">' + esc(D.site.phones[0]) + '</a></div></div>' +
      '<div class="season-note" style="margin-top:16px;background:var(--white)"><ul>' + T.notesFooter.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' +
      '</div></div>';
    reveal();
  }

  function ttSectionHTML(ttId, seasonId, sec, si) {
    var rows = sec.rows;
    var tableRows = rows.map(function (row, ri) {
      return '<tr>' +
        '<td><span class="tt-day">' + esc(row.day) + '</span></td>' +
        '<td class="tt-time">' + esc(row.time) + '</td>' +
        '<td class="tt-teacher">' + esc(row.teacher) + '</td>' +
        '<td class="tt-start">' + esc(row.start) + '</td>' +
        '<td><div class="tt-note is-clamp">' + esc(row.note) + '</div><button type="button" class="btn-text note-toggle" data-note-toggle>더보기</button></td>' +
        '<td class="tt-book"><button type="button" class="btn btn-gold btn-xs" data-booking="course" data-course="' + ttId + '|' + esc(seasonId) + '|' + si + '|' + ri + '">수강 예약·결제 (준비중)</button></td>' +
        '</tr>';
    }).join('');
    var cards = rows.map(function (row, ri) {
      return '<div class="tt-card">' +
        '<div class="tt-card-top"><div class="t-left"><span class="tt-day">' + esc(row.day) + '</span><span class="tt-time">' + esc(row.time) + '</span></div><span class="tt-start">' + esc(row.start) + '</span></div>' +
        '<div class="tt-card-meta"><span>강사 <b>' + esc(row.teacher) + '</b></span><span>개강·회차 <b>' + esc(row.start) + '</b></span></div>' +
        '<div class="tt-note">' + esc(row.note) + '</div>' +
        '<div class="tt-card-foot"><button type="button" class="toggle-note" data-note-toggle>자세히 보기</button>' +
        '<button type="button" class="btn btn-gold btn-xs" data-booking="course" data-course="' + ttId + '|' + esc(seasonId) + '|' + si + '|' + ri + '">수강 예약·결제 (준비중)</button></div>' +
        '</div>';
    }).join('');
    return '<section class="tt-section reveal">' +
      '<div class="tt-section-head"><span class="ts-no">' + String(si + 1).padStart(2, '0') + '</span><h3>' + esc(sec.name) + '</h3><span class="ts-count">' + rows.length + '개 강좌</span></div>' +
      '<div class="tt-table-wrap"><table class="tt-table"><thead><tr><th>요일</th><th>시간</th><th>강사</th><th>개강·회차</th><th>강의 안내</th><th style="text-align:right">예약</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      '<div class="tt-cards">' + cards + '</div>' +
      '</section>';
  }

  main.addEventListener('click', function (e) {
    var sc = e.target.closest('[data-tt-season]');
    if (sc) {
      var ttId = null;
      TT_IDS.forEach(function (id) { var a = $('.tabs .tab.is-active', main); });
      var activeTab = $('.tabs .tab.is-active', main);
      var route = activeTab ? activeTab.getAttribute('href') : null;
      ttId = TT_IDS.find(function (id) { return TT_ROUTES[id] === route; }) || 'g3essay';
      ttState[ttId] = sc.dataset.ttSeason;
      renderTimetable(ttId, sc.dataset.ttSeason);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    var og = e.target.closest('[data-tt-original]');
    if (og) {
      var T = D.timetables;
      var season = null;
      TT_IDS.forEach(function (id) { (T[id].seasons || []).forEach(function (s) { if (s.id === og.dataset.ttOriginal) season = s; }); });
      if (!season) return;
      var html = '<p style="font-size:13px;color:var(--muted);margin-bottom:14px">원문 사이트에 게시된 시간표 이미지 원본입니다. (학원 사정에 따라 변경될 수 있으니 반드시 학원으로 확인해 주세요.)</p>' +
        season.images.map(function (im) {
          return '<figure class="pd-img" style="margin:0 0 16px"><img src="' + esc(im.src) + '" alt="' + esc(im.caption) + '" loading="lazy"><figcaption>' + esc(im.caption) + '</figcaption></figure>';
        }).join('');
      openModal({ eyebrow: 'CLASS ORIENTATION · 원본 시간표', title: season.title, size: 'lg', html: html, foot: '<a class="btn btn-outline btn-sm" href="' + esc(T.g3essay.sourceUrl) + '" target="_blank" rel="noopener">원문 게시물 ↗</a><button type="button" class="btn btn-navy btn-sm" data-modal-close>닫기</button>' });
      return;
    }
    var nt = e.target.closest('[data-note-toggle]');
    if (nt) {
      var tableCell = nt.closest('td');
      var card = nt.closest('.tt-card');
      if (tableCell) {
        var note = tableCell.querySelector('.tt-note');
        var open = note.classList.toggle('is-clamp') === false;
        nt.textContent = open ? '접기' : '더보기';
      } else if (card) {
        var isOpen = card.classList.toggle('is-open');
        nt.textContent = isOpen ? '접기' : '자세히 보기';
      }
    }
  });

  /* ==========================================================================
     University dashboard
     ========================================================================== */
  var UNIS = D.universities || [];
  var uniState = { filter: 'all', q: '', sort: 'date' };

  function uniTimingShort(t) { return t === '수능 이전' ? '수능 이전' : t === '수능 이후' ? '수능 이후' : t === '혼합' ? '수능 이전·이후' : t; }
  var UNI_SHORT = { '연세대학교': '연세대', '고려대학교': '고려대', '서강대학교': '서강대', '성균관대학교': '성균관대', '한양대학교': '한양대', '이화여자대학교': '이화여대', '중앙대학교': '중앙대', '경희대학교': '경희대', '한국외국어대': '한국외대', '건국대학교': '건국대', '동국대학교': '동국대', '홍익대학교': '홍익대', '숙명여자대학교': '숙명여대', '국민대학교': '국민대', '숭실대학교': '숭실대', '세종대학교': '세종대', '성신여자대학교': '성신여대', '광운대학교': '광운대', '상명대학교': '상명대', '한국항공대학교': '한국항공대', '서울여자대학교': '서울여대', '덕성여자대학교': '덕성여대', '동덕여자대학교': '동덕여대', '가톨릭대학교': '가톨릭대', '아주대학교': '아주대', '인하대학교': '인하대', '단국대학교': '단국대', '경기대학교': '경기대', '가천대학교': '가천대', '고려대 세종': '고려대 세종', '연세대 미래': '연세대 미래', '수원대학교': '수원대', '삼육대학교': '삼육대' };
  function uniShort(u) { return UNI_SHORT[u.name] || u.name; }
  function minShort(u) {
    if (!u.hasMin) return '수능 최저 없음';
    if (u.minGradeSum == null) return '기준 있음 (확인 필요)';
    var t = ((u.minCriteria && u.minCriteria[0] && u.minCriteria[0].criterion) || '').replace(/\s+/g, '');
    if (t.indexOf('등급이내') >= 0 && t.indexOf('합') < 0) return u.minGradeSum + '등급 이내';
    if (t.indexOf('등급합') >= 0 || (t.indexOf('합') >= 0 && t.indexOf('등급이내') < 0)) return '등급 합 ' + u.minGradeSum + ' 이내';
    if (t.indexOf('등급이내') >= 0) return u.minGradeSum + '등급 이내';
    return '등급 합 ' + u.minGradeSum + ' 이내';
  }
  function minBucketLabel(key, unis) {
    var sample = unis.find(function (u) { return String(u.minGradeSum) === String(key); });
    var t = sample && sample.minCriteria && sample.minCriteria[0] ? sample.minCriteria[0].criterion : '';
    var tn = t.replace(/\s+/g, '');
    if (tn.indexOf('등급이내') >= 0 && tn.indexOf('합') < 0) return key + '등급 이내';
    if (tn.indexOf('등급합') >= 0 || (tn.indexOf('합') >= 0 && tn.indexOf('등급이내') < 0)) return '등급 합 ' + key + ' 이내';
    return key + '등급 이내';
  }
  function examLabel(u) {
    if (!u.examDates || !u.examDates.length) return '확인 필요';
    return u.examDates.map(function (d) { return d.month + '/' + d.day; }).join(' · ');
  }
  function examLabelFull(u) {
    if (!u.examDates || !u.examDates.length) return '확인 필요';
    return u.examDates.map(function (d) { return d.month + '/' + d.day + (d.weekday ? ' (' + d.weekday.replace('요일', '') + ')' : ''); }).join(' · ');
  }
  function ratioOf(u) {
    var r = u.ratio || {};
    var essay = r.essay == null ? 0 : r.essay;
    var subject = r.subject == null ? 0 : r.subject;
    var other = r.other == null ? 0 : r.other;
    if (essay === 100) { subject = 0; other = 0; }
    return { essay: essay, subject: subject, other: other };
  }
  function ratioTypeOf(u) {
    var r = ratioOf(u);
    if (r.essay === 100) return 'essay100';
    if (r.other > 0) return 'essaySubjectOther';
    if (r.subject > 0) return 'essaySubject';
    return 'other';
  }
  function ratioTypeLabel(t) {
    return { essay100: '논술 100%', essaySubject: '논술 + 교과', essaySubjectOther: '논술 + 교과 + 비교과', other: '기타' }[t] || '기타';
  }

  function summaryStats() {
    var total = UNIS.length;
    var students = UNIS.reduce(function (a, u) { return a + (u.students || 0); }, 0);
    var minYes = UNIS.filter(function (u) { return u.hasMin; }).length;
    var minNo = total - minYes;
    var essay100 = UNIS.filter(function (u) { return ratioTypeOf(u) === 'essay100'; }).length;
    var mix = total - essay100;
    var mathCount = UNIS.filter(function (u) { return u.mathType === '수리논술'; }).length;
    var absCount = UNIS.filter(function (u) { return u.mathType === '약술형 논술'; }).length;
    var langCount = total - mathCount - absCount;
    var timing = { '수능 이전': 0, '수능 이후': 0, '혼합': 0 };
    UNIS.forEach(function (u) { if (timing[u.timing] != null) timing[u.timing]++; else timing['혼합']++; });
    var khCount = UNIS.filter(function (u) { return u.koreanHistoryGrade; }).length;
    var engCount = UNIS.filter(function (u) { return u.englishRequired; }).length;
    return { total: total, students: students, minYes: minYes, minNo: minNo, essay100: essay100, mix: mix, mathCount: mathCount, absCount: absCount, langCount: langCount, timing: timing, khCount: khCount, engCount: engCount };
  }

  function renderUniversity() {
    var S = summaryStats();
    var ratioTypes = { essay100: 0, essaySubject: 0, essaySubjectOther: 0, other: 0 };
    UNIS.forEach(function (u) { ratioTypes[ratioTypeOf(u)]++; });
    // essay weight buckets
    var buckets = {};
    UNIS.forEach(function (u) { var e = ratioOf(u).essay; buckets[e] = (buckets[e] || 0) + 1; });
    var bucketKeys = Object.keys(buckets).map(Number).sort(function (a, b) { return b - a; });

    // min grade sum distribution
    var minDist = {};
    UNIS.forEach(function (u) {
      if (!u.hasMin) { minDist['none'] = (minDist['none'] || 0) + 1; return; }
      var key = u.minGradeSum == null ? 'etc' : String(u.minGradeSum);
      minDist[key] = (minDist[key] || 0) + 1;
    });
    var minRows = [{ key: 'none', label: '수능 최저 없음', count: minDist['none'] || 0 }];
    Object.keys(minDist).filter(function (k) { return k !== 'none' && k !== 'etc'; }).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) {
      minRows.push({ key: String(k), label: minBucketLabel(k, UNIS), count: minDist[String(k)] });
    });
    if (minDist['etc']) minRows.push({ key: 'etc', label: '기준 있음 (등급 합 외)', count: minDist['etc'] });
    var minMax = Math.max.apply(null, minRows.map(function (r) { return r.count; }));

    // timeline
    var tlMap = {};
    UNIS.forEach(function (u) {
      (u.examDates || []).forEach(function (d) {
        var k = d.month + '/' + d.day;
        if (!tlMap[k]) tlMap[k] = { key: k, month: d.month, day: d.day, weekday: d.weekday || '', unis: [] };
        if (!tlMap[k].unis.some(function (x) { return x.id === u.id; })) tlMap[k].unis.push(u);
      });
    });
    var tlKeys = Object.keys(tlMap).sort(function (a, b) { return (tlMap[a].month * 100 + tlMap[a].day) - (tlMap[b].month * 100 + tlMap[b].day); });

    var donutStops = (function () {
      var total = S.total || 1;
      var segs = [
        { key: 'essay100', color: '#B8935A' },
        { key: 'essaySubject', color: '#5C7096' },
        { key: 'essaySubjectOther', color: '#94A3B8' }
      ];
      var acc = 0, parts = [];
      segs.forEach(function (sg) {
        var v = ratioTypes[sg.key] || 0;
        if (!v) return;
        var start = (acc / total) * 100, end = ((acc + v) / total) * 100;
        parts.push(sg.color + ' ' + start.toFixed(2) + '% ' + end.toFixed(2) + '%');
        acc += v;
      });
      return parts.join(', ');
    })();

    var html =
      pageHero({ en: 'ENTRANCE INFORMATION', title: '대학별 모집요강', crumb: ['입시정보', '대학별 모집요강'], desc: '2027학년도 33개 대학 논술 모집요강 게시물을 구조화한 데이터 대시보드. 원문 게시물에 수록된 수치만 시각화했습니다.' }) +
      subnavHTML('admission', '/admission/university') +
      '<div class="page-body tight"><div class="container uni-wrap">' +

      // KPI
      '<section class="kpi-grid reveal" aria-label="핵심 요약">' +
      '<div class="kpi-card"><span class="k">등록 대학</span><div class="v">' + S.total + '<small>개 대학</small></div><div class="d">2027학년도 논술 모집요강 게시물 기준</div></div>' +
      '<div class="kpi-card"><span class="k">선발인원 합계</span><div class="v">' + num(S.students) + '<small>명</small></div><div class="d">각 대학 게시물에 표기된 선발인원 합산</div></div>' +
      '<div class="kpi-card"><span class="k">수능 최저 적용</span><div class="v">' + S.minYes + '<small>개 대학 · ' + pct(S.minYes, S.total) + '%</small></div>' +
      '<div class="kpi-bar"><i style="width:' + pct(S.minYes, S.total) + '%"></i><i class="dim" style="width:' + pct(S.minNo, S.total) + '%"></i></div>' +
      '<div class="d">적용 ' + S.minYes + '개 · 미적용(없음) ' + S.minNo + '개</div></div>' +
      '<div class="kpi-card"><span class="k">논술 100% 전형</span><div class="v">' + S.essay100 + '<small>개 대학 · ' + pct(S.essay100, S.total) + '%</small></div>' +
      '<div class="kpi-bar"><i style="width:' + pct(S.essay100, S.total) + '%"></i><i class="dim" style="width:' + pct(S.mix, S.total) + '%"></i></div>' +
      '<div class="d">논술 + 교과(학생부) 반영 ' + S.mix + '개 대학</div></div>' +
      '</section>' +

      // viz row 1
      '<section class="viz-grid reveal">' +
      '<div class="chart-panel"><h3>전형요소 반영 유형 <span class="cp-tag">DONUT</span></h3><p class="cp-desc">대학별 논술·학생부(교과) 반영 비율을 유형으로 묶었습니다.</p>' +
      '<div class="ud-ratio-vis" style="margin-top:18px;grid-template-columns:128px 1fr">' +
      '<div class="ud-donut" style="width:128px;height:128px;background:conic-gradient(' + donutStops + ')"><div class="dv"><b>' + S.total + '</b><span>개 대학</span></div></div>' +
      '<div class="ud-ratio-legend">' +
      '<div class="row"><i style="background:#B8935A"></i>논술 100% <b>' + ratioTypes.essay100 + '개</b></div>' +
      '<div class="row"><i style="background:#5C7096"></i>논술 + 교과 <b>' + ratioTypes.essaySubject + '개</b></div>' +
      '<div class="row"><i style="background:#94A3B8"></i>논술 + 교과 + 비교과 <b>' + ratioTypes.essaySubjectOther + '개</b></div>' +
      '</div></div>' +
      '<p class="cp-desc" style="margin-top:18px">논술 반영 비율 분포</p>' +
      '<div class="hbars" style="margin-top:10px">' + bucketKeys.map(function (k) {
        return '<div class="hbar-row"><span class="lbl">논술 ' + k + '%</span><span class="track"><span class="fill" style="width:' + pct(buckets[k], Math.max.apply(null, bucketKeys.map(function (x) { return buckets[x]; }))) + '%"></span></span><span class="val">' + buckets[k] + '개</span></div>';
      }).join('') + '</div></div>' +

      '<div class="chart-panel"><h3>수능 최저학력기준 <span class="cp-tag">BAR</span></h3><p class="cp-desc">게시물에 명시된 수능 최저 기준을 등급 기준으로 묶었습니다. (수능 최저 있음 ' + S.minYes + '개 · 없음 ' + S.minNo + '개)</p>' +
      '<div class="hbars">' + minRows.map(function (r) {
        return '<div class="hbar-row"><span class="lbl">' + esc(r.label) + '</span><span class="track"><span class="fill' + (r.key === 'none' ? ' alt' : '') + '" style="width:' + (minMax ? Math.round(r.count / minMax * 100) : 0) + '%"></span></span><span class="val">' + r.count + '개</span></div>';
      }).join('') + '</div>' +
      '<p class="cp-desc" style="margin-top:16px">* 각 대학의 세부 모집단위·계열별 기준은 카드를 눌러 확인해 주세요.</p></div>' +
      '</section>' +

      // viz row 2
      '<section class="viz-grid reveal">' +
      '<div class="chart-panel"><h3>시험 시기 &amp; 출제 유형 <span class="cp-tag">STAT</span></h3><p class="cp-desc">수능 전후 일정과 논술 유형(언어·수리·약술형) 분포입니다.</p>' +
      '<div class="mini-stats">' +
      '<div class="mini-stat"><div class="ms-head"><span>시험 시기</span></div><div class="ms-bar">' +
      '<span style="width:' + pct(S.timing['수능 이전'], S.total) + '%;background:var(--gold)"></span>' +
      '<span style="width:' + pct(S.timing['수능 이후'], S.total) + '%;background:#5C7096"></span>' +
      '<span style="width:' + pct(S.timing['혼합'], S.total) + '%;background:#94A3B8"></span></div>' +
      '<div class="ms-legend"><span><i style="background:var(--gold)"></i>수능 이전 ' + S.timing['수능 이전'] + '개</span><span><i style="background:#5C7096"></i>수능 이후 ' + S.timing['수능 이후'] + '개</span><span><i style="background:#94A3B8"></i>혼합(이전·이후) ' + S.timing['혼합'] + '개</span></div></div>' +
      '<div class="mini-stat"><div class="ms-head"><span>출제 유형</span></div><div class="ms-bar">' +
      '<span style="width:' + pct(S.langCount, S.total) + '%;background:#5C7096"></span>' +
      '<span style="width:' + pct(S.mathCount, S.total) + '%;background:var(--gold)"></span>' +
      '<span style="width:' + pct(S.absCount, S.total) + '%;background:#94A3B8"></span></div>' +
      '<div class="ms-legend"><span><i style="background:#5C7096"></i>언어논술 중심 ' + S.langCount + '개</span><span><i style="background:var(--gold)"></i>수리논술 반영 ' + S.mathCount + '개</span><span><i style="background:#94A3B8"></i>약술형 논술 ' + S.absCount + '개</span></div></div>' +
      '</div></div>' +

      '<div class="chart-panel"><h3>기준·자격 요소 <span class="cp-tag">CHECK</span></h3><p class="cp-desc">게시물에 명시된 한국사·영어 제시문·탐구 반영 정보입니다.</p>' +
      '<div class="mini-stats">' +
      '<div class="mini-stat"><div class="ms-head"><span>한국사 자격 기준 명시</span><b>' + S.khCount + ' / ' + S.total + '개</b></div><div class="ms-bar"><span style="width:' + pct(S.khCount, S.total) + '%;background:var(--gold)"></span><span style="width:' + pct(S.total - S.khCount, S.total) + '%;background:rgba(250,248,244,.12)"></span></div>' +
      '<div class="ms-legend"><span>4등급 ' + UNIS.filter(function (u) { return u.koreanHistoryGrade === 4; }).length + '개</span><span>5등급 ' + UNIS.filter(function (u) { return u.koreanHistoryGrade === 5; }).length + '개</span><span>그 외·미명시 ' + (S.total - S.khCount) + '개</span></div></div>' +
      '<div class="mini-stat"><div class="ms-head"><span>영어 제시문 출제</span><b>' + S.engCount + ' / ' + S.total + '개</b></div><div class="ms-bar"><span style="width:' + pct(S.engCount, S.total) + '%;background:#5C7096"></span><span style="width:' + pct(S.total - S.engCount, S.total) + '%;background:rgba(250,248,244,.12)"></span></div>' +
      '<div class="ms-legend"><span>' + (UNIS.filter(function (u) { return u.englishRequired; }).map(function (u) { return esc(u.name); }).join(' · ') || '-') + '</span></div></div>' +
      '</div></div>' +
      '</section>' +

      // timeline
      '<section class="chart-panel reveal"><h3>논술 시험 일정 타임라인 <span class="cp-tag">TIMELINE</span></h3><p class="cp-desc">원문 게시물의 시험일을 날짜순으로 정렬했습니다. 대학 이름을 누르면 상세 모집요강이 열립니다.</p>' +
      '<div class="timeline">' + tlKeys.map(function (k) {
        var d = tlMap[k];
        return '<div class="tl-day"><div class="d"><b>' + d.month + '/' + d.day + '</b><span>' + esc(d.weekday ? d.weekday.replace('요일', '') + '요일' : '') + '</span><em>' + d.unis.length + '개</em></div>' +
          '<div class="tl-chips">' + d.unis.map(function (u) {
            return '<button type="button" class="tl-chip" data-uni-open="' + esc(u.id) + '"><span>' + esc(uniShort(u)) + '</span><small>' + (ratioTypeOf(u) === 'essay100' ? '100%' : ratioOf(u).essay + '%') + '</small></button>';
          }).join('') + '</div></div>';
      }).join('') + '</div></section>' +

      // filter
      '<section class="uni-filter reveal" aria-label="대학 검색 및 필터">' +
      '<div class="uf-top">' +
      '<div class="uf-search"><span class="ic">⌕</span><input type="search" id="uniSearch" placeholder="대학 이름으로 검색 (예: 연세대, 고려대)" aria-label="대학 이름 검색"></div>' +
      '<div class="uf-sort"><label for="uniSort">정렬</label><select id="uniSort">' +
      '<option value="date">시험일 빠른 순</option><option value="students">선발인원 많은 순</option><option value="ratio">논술 반영 비율 높은 순</option><option value="name">대학명 가나다순</option></select></div>' +
      '</div>' +
      '<div class="uf-chips" id="uniChips"></div>' +
      '<div class="uf-count" id="uniCount"></div>' +
      '</section>' +
      '<div class="uni-grid" id="uniGrid"></div>' +
      '<p style="font-size:12px;color:var(--muted-2);line-height:1.65">※ 위 데이터는 로고스논술구술학원 원문 게시물(대학별 모집요강, 2027학년도) 33건에서 수집·구조화한 내용입니다. 사이트에 없는 수치는 지어내지 않았으며 값이 없는 항목은 ‘확인 필요’ 또는 ‘-’로 표시했습니다. 정확한 정보는 원서 접수 전 각 대학 입학처 홈페이지에서 반드시 공식요강을 확인하시기 바랍니다.</p>' +
      '</div></div>';

    main.innerHTML = html;
    drawUniChips();
    drawUniList();
    reveal();

    var search = document.getElementById('uniSearch');
    var sort = document.getElementById('uniSort');
    if (search) search.addEventListener('input', function (e) { uniState.q = e.target.value; drawUniList(); });
    if (sort) sort.addEventListener('change', function (e) { uniState.sort = e.target.value; drawUniList(); });
  }

  function uniFilterDefs() {
    var S = summaryStats();
    return [
      { id: 'all', label: '전체', n: S.total, fn: function () { return true; } },
      { id: 'minYes', label: '수능최저 있음', n: S.minYes, fn: function (u) { return u.hasMin; } },
      { id: 'minNo', label: '수능최저 없음', n: S.minNo, fn: function (u) { return !u.hasMin; } },
      { id: 'essay100', label: '논술 100%', n: S.essay100, fn: function (u) { return ratioTypeOf(u) === 'essay100'; } },
      { id: 'mix', label: '논술+교과', n: S.mix, fn: function (u) { return ratioTypeOf(u) !== 'essay100'; } },
      { id: 'math', label: '수리논술', n: S.mathCount, fn: function (u) { return u.mathType === '수리논술'; } },
      { id: 'abs', label: '약술형 논술', n: S.absCount, fn: function (u) { return u.mathType === '약술형 논술'; } },
      { id: 'before', label: '수능 이전', n: S.timing['수능 이전'] + S.timing['혼합'], fn: function (u) { return u.timing === '수능 이전' || u.timing === '혼합'; } },
      { id: 'after', label: '수능 이후', n: S.timing['수능 이후'] + S.timing['혼합'], fn: function (u) { return u.timing === '수능 이후' || u.timing === '혼합'; } }
    ];
  }
  function drawUniChips() {
    var box = document.getElementById('uniChips');
    if (!box) return;
    box.innerHTML = uniFilterDefs().map(function (f) {
      return '<button type="button" class="chip' + (uniState.filter === f.id ? ' is-active' : '') + '" data-unifilter="' + f.id + '">' + esc(f.label) + ' <span class="n">' + f.n + '</span></button>';
    }).join('');
  }
  function filteredUnis() {
    var f = uniFilterDefs().find(function (x) { return x.id === uniState.filter; }) || uniFilterDefs()[0];
    var q = (uniState.q || '').trim().toLowerCase();
    var list = UNIS.filter(function (u) { return f.fn(u) && (!q || u.name.toLowerCase().indexOf(q) >= 0); });
    var cmp = {
      date: function (a, b) { return ((a.examDates[0] ? a.examDates[0].sortKey : 9999) - (b.examDates[0] ? b.examDates[0].sortKey : 9999)) || a.name.localeCompare(b.name, 'ko'); },
      students: function (a, b) { return (b.students || 0) - (a.students || 0); },
      ratio: function (a, b) { return ratioOf(b).essay - ratioOf(a).essay || (b.students || 0) - (a.students || 0); },
      name: function (a, b) { return a.name.localeCompare(b.name, 'ko'); }
    }[uniState.sort] || null;
    if (cmp) list.sort(cmp);
    return list;
  }
  function drawUniList() {
    var grid = document.getElementById('uniGrid');
    var cnt = document.getElementById('uniCount');
    if (!grid) return;
    var list = filteredUnis();
    if (cnt) cnt.innerHTML = '검색 결과 <b>' + list.length + '</b> / ' + UNIS.length + '개 대학';
    if (!list.length) { grid.innerHTML = '<div class="uni-empty" style="grid-column:1/-1">조건에 맞는 대학이 없습니다. 검색어나 필터를 바꿔 보세요.</div>'; return; }
    grid.innerHTML = list.map(function (u) {
      var r = ratioOf(u);
      var type = ratioTypeOf(u);
      return '<button type="button" class="uni-card" data-uni-open="' + esc(u.id) + '">' +
        '<div class="uc-top"><span class="uc-name">' + esc(u.name) + '</span><span class="uc-timing' + (u.timing === '수능 이전' ? ' before' : '') + '">' + esc(uniTimingShort(u.timing)) + '</span></div>' +
        '<div class="uc-tags">' +
        (u.hasMin ? '<span class="badge gold">수능최저 적용</span>' : '<span class="badge green">수능최저 없음</span>') +
        '<span class="badge' + (type === 'essay100' ? ' navy' : '') + '">' + esc(ratioTypeLabel(type)) + '</span>' +
        (u.mathType && u.mathType !== '없음' ? '<span class="badge">' + esc(u.mathType) + '</span>' : '') +
        (u.koreanHistoryGrade ? '<span class="badge">한국사 ' + u.koreanHistoryGrade + '등급</span>' : '') +
        '</div>' +
        '<div class="uc-stats">' +
        '<div class="uc-stat"><div class="k">선발인원</div><div class="v">' + (u.students != null ? num(u.students) + '명' : esc(u.studentsRaw || '확인 필요')) + '</div></div>' +
        '<div class="uc-stat"><div class="k">논술 시험일</div><div class="v">' + esc(examLabelFull(u)) + '</div></div>' +
        '</div>' +
        '<div class="uc-ratio"><div class="r-lbl"><span>논술 ' + r.essay + '%' + (r.subject ? ' · 교과 ' + r.subject + '%' : '') + (r.other ? ' · 비교과 ' + r.other + '%' : '') + '</span><span>' + (u.hasMin ? '최저 ' + esc(minShort(u)) : '') + '</span></div>' +
        '<div class="ratio-stack"><span class="seg-essay" style="width:' + r.essay + '%"></span><span class="seg-subject" style="width:' + r.subject + '%"></span><span class="seg-other" style="width:' + r.other + '%"></span></div></div>' +
        '<div class="uc-foot"><span>모집요강 상세 보기</span><span>→</span></div>' +
        '</button>';
    }).join('');
  }

  main.addEventListener('click', function (e) {
    var f = e.target.closest('[data-unifilter]');
    if (f) { uniState.filter = f.dataset.unifilter; drawUniChips(); drawUniList(); return; }
  });

  function strategyPoints(u) {
    var out = [];
    var r = ratioOf(u);
    if (r.essay === 100) out.push('논술 100% 전형 — 학생부 없이 논술 성적으로 선발합니다.');
    else {
      var s = '논술 ' + r.essay + '%' + (r.subject ? ' + 교과 ' + r.subject + '%' : '') + (r.other ? ' + 비교과(출결) ' + r.other + '%' : '');
      out.push('전형요소 반영: ' + s + '.');
    }
    if (!u.hasMin) out.push('수능 최저학력기준 없음 — 수능 부담 없이 논술에 집중할 수 있습니다.');
    else if (u.minGradeSum != null) {
      var t = (u.minCriteria[0] && u.minCriteria[0].criterion) || '';
      if (t.indexOf('등급이내') >= 0 && t.indexOf('합') < 0) out.push('수능 최저학력기준 있음 — ' + u.minGradeSum + '등급 이내 기준.');
      else out.push('수능 최저학력기준 있음 — 등급 합 ' + u.minGradeSum + ' 이내 기준.');
    } else out.push('수능 최저학력기준 있음 — 세부 기준 확인 필요.');
    if (u.mathType === '수리논술') out.push('수리논술 실시 — 수학 준비가 필요합니다.');
    if (u.mathType === '약술형 논술') out.push('약술형 논술 — 국어·수학 단답형(약술형) 위주 출제.');
    if (u.englishRequired) out.push('영어 제시문 출제 — 영어 지문 독해 훈련이 필요합니다.');
    if (u.koreanHistoryGrade) out.push('한국사 ' + u.koreanHistoryGrade + '등급 자격 기준이 있습니다.');
    if (u.timing === '수능 이전') out.push('수능 이전 시험 — 비교적 이른 일정입니다.');
    else if (u.timing === '수능 이후') out.push('수능 이후 시험 — 수능 이후 논술에 집중하는 일정입니다.');
    else if (u.timing === '혼합') out.push('수능 이전·이후 시험이 함께 운영됩니다.');
    if ((u.examDates || []).length > 1) out.push('시험이 여러 차례(또는 여러 날짜) 실시됩니다.');
    return out;
  }

  function openUniversityModal(u) {
    var r = ratioOf(u);
    var critHTML = (u.minCriteria && u.minCriteria.length)
      ? '<ul>' + u.minCriteria.map(function (c) { return '<li>' + (c.target !== '전체' ? '<b>' + esc(c.target) + '</b> — ' : '') + esc(c.criterion) + '</li>'; }).join('') + '</ul>'
      : '<div class="v">확인 필요</div>';
    var schedHTML = '<ul>' + (u.schedule || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    var subjRatio = u.ratioSubjectRaw || '-';
    var mathVal = u.mathRequired ? (u.mathValue || 'O') : 'X (미실시)';
    var html =
      '<div class="ud-head">' +
      '<div class="ud-badges">' +
      '<span class="badge navy">' + esc(uniTimingShort(u.timing)) + '</span>' +
      (u.hasMin ? '<span class="badge gold">수능최저 적용</span>' : '<span class="badge green">수능최저 없음</span>') +
      '<span class="badge">' + esc(ratioTypeLabel(ratioTypeOf(u))) + '</span>' +
      (u.mathType && u.mathType !== '없음' ? '<span class="badge">' + esc(u.mathType) + '</span>' : '') +
      (u.englishRequired ? '<span class="badge">영어 제시문</span>' : '') +
      '</div>' +
      '<div class="ud-kpis">' +
      '<div class="ud-kpi"><div class="k">선발인원</div><div class="v">' + (u.students != null ? num(u.students) + '명' : '확인 필요') + '</div></div>' +
      '<div class="ud-kpi"><div class="k">논술 시험일</div><div class="v">' + esc(examLabelFull(u)) + '</div></div>' +
      '<div class="ud-kpi"><div class="k">수능 최저</div><div class="v small">' + (u.hasMin ? esc(minShort(u)) : '없음') + '</div></div>' +
      '</div></div>' +

      '<div class="ud-grid">' +
      '<div class="ud-block span2"><span class="k">전형요소 반영 비율</span>' +
      '<div class="ud-ratio-vis">' +
      '<div class="ud-donut" style="background:conic-gradient(var(--gold) 0 ' + r.essay + '%,#5C7096 ' + r.essay + '% ' + (r.essay + r.subject) + '%,#94A3B8 ' + (r.essay + r.subject) + '% 100%)"><div class="dv"><b>' + r.essay + '%</b><span>논술</span></div></div>' +
      '<div class="ud-ratio-legend">' +
      '<div class="row"><i style="background:var(--gold)"></i>논술 <b>' + r.essay + '%</b></div>' +
      (r.subject ? '<div class="row"><i style="background:#5C7096"></i>교과 <b>' + r.subject + '%</b></div>' : '') +
      (r.other ? '<div class="row"><i style="background:#94A3B8"></i>비교과(출결) <b>' + r.other + '%</b></div>' : '') +
      '<div class="row" style="color:var(--muted);font-size:12px">원문 표기: ' + esc(u.ratioText) + '</div>' +
      '</div></div>' +
      '<div class="ud-block" style="margin-top:12px;border:0;padding:0;background:transparent"><span class="k">반영 교과</span><div class="v" style="font-size:13px">' + esc(subjRatio) + '</div></div>' +
      '</div>' +

      '<div class="ud-block"><span class="k">수능 최저학력기준</span>' + critHTML + '</div>' +
      '<div class="ud-block"><span class="k">논술 시험 일정</span><div class="v">' + schedHTML + '</div></div>' +
      '<div class="ud-block"><span class="k">출제 형식</span><div class="v">' + esc(u.format) + '</div></div>' +
      '<div class="ud-block"><span class="k">수리논술 · 영어 제시문</span><div class="v">수리논술: ' + esc(mathVal) + (u.mathType === '약술형 논술' ? ' (약술형 논술)' : '') + '\n영어 제시문: ' + esc(u.englishValue || 'X') + '</div></div>' +
      '<div class="ud-block"><span class="k">한국사 · 탐구 · 영어 자격 기준</span><div class="v">한국사 자격 기준: ' + esc(u.koreanHistoryRaw || '-') + '\n탐구 반영 과목 수: ' + esc(u.inquiryCount || '-') + '\n탐구 대체 과목: ' + esc(u.inquiryAlt || '-') + '\n영어 자격 기준: ' + esc(u.englishCertRaw || '-') + '</div></div>' +
      (u.gpaTable ? '<div class="ud-block"><span class="k">내신 환산점수</span><div class="v" style="font-size:12.5px">' + esc(u.gpaTable) + '</div></div>' : '') +
      '<div class="ud-block"><span class="k">기타사항 (원문)</span><div class="v">' + esc(u.notes || '-') + '</div></div>' +
      '<div class="ud-block span2"><span class="k">지원 전략 포인트 (게시 데이터 기준)</span><ul class="ud-strategy">' + strategyPoints(u).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>' +
      '</div>' +

      '<div class="ud-source"><span>원문 게시물 기준 · 업데이트 ' + esc(u.updated || '-') + ' · 정확한 정보는 원서 접수 전 입학처 홈페이지에서 반드시 공식요강을 확인하시기 바랍니다.</span>' +
      '<a href="' + esc(u.sourceUrl) + '" target="_blank" rel="noopener">원문 모집요강 게시물 보기 ↗</a></div>' +
      '<div class="ud-cta"><button type="button" class="btn btn-gold" data-booking="consulting" data-university="' + esc(u.name) + '">이 대학 대비반 상담·예약</button>' +
      '<a class="btn btn-outline" href="' + telHref(D.site.phones[0]) + '">전화 상담 ' + esc(D.site.phones[0]) + '</a>' +
      '<a class="btn btn-outline" href="#/class/timetable2">수업시간표 보기</a></div>';

    openModal({
      eyebrow: '2027 대학별 모집요강 · ' + (u.updated || ''), title: u.name + ' 논술 모집요강', size: 'lg', html: html,
      foot: '<span style="font-size:12px;color:var(--muted)">데이터 출처: 로고스논술구술학원 대학별 모집요강 게시물 (wr_id=' + esc(u.wrId) + ')</span><button type="button" class="btn btn-navy btn-sm" data-modal-close>닫기</button>'
    });
  }

  /* ==========================================================================
     Boards (notice / presentation / freeboard)
     ========================================================================== */
  function renderBoard(key) {
    var B = D.boards[key];
    main.innerHTML = pageHero({ en: B.en, title: B.title, crumb: B.crumb }) + subnavHTML('news', '/' + key.replace(/^/, 'news/')) +
      '<div class="page-body"><div class="container">' +
      '<div class="board-toolbar reveal"><span class="board-count">총 게시물 <b>' + String(B.posts.length).padStart(3, '0') + '</b></span>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<div class="uf-search" style="min-width:220px"><span class="ic">⌕</span><input type="search" id="boardSearch" placeholder="제목·내용 검색" aria-label="게시물 검색"></div>' +
      '<button type="button" class="btn btn-navy btn-sm" data-board-write="' + key + '">글쓰기 (데모)</button></div></div>' +
      '<div class="board-table reveal" id="boardTable"></div>' +
      '</div></div>';
    drawBoard(key, '');
    var s = document.getElementById('boardSearch');
    if (s) s.addEventListener('input', function (e) { drawBoard(key, e.target.value); });
    reveal();
  }

  function drawBoard(key, q) {
    var B = D.boards[key];
    var box = document.getElementById('boardTable');
    if (!box) return;
    q = (q || '').trim().toLowerCase();
    var list = B.posts.filter(function (p) { return !q || p.title.toLowerCase().indexOf(q) >= 0 || (p.body || '').toLowerCase().indexOf(q) >= 0 || (p.text || '').toLowerCase().indexOf(q) >= 0; });
    var head = '<div class="board-row head"><span class="no">번호</span><span>제목</span><span class="au">작성자</span><span class="dt">작성일</span><span class="vw">조회</span></div>';
    if (!list.length) {
      box.innerHTML = head + '<div class="board-empty"><div class="be-icon">◇</div>' + (q ? '검색 결과가 없습니다.' : esc(B.empty)) + '</div>';
      return;
    }
    box.innerHTML = head + list.map(function (p) {
      if (key === 'notice') {
        return '<button type="button" class="board-row" data-open-notice="' + esc(p.wrId) + '">' +
          '<span class="no">' + esc(p.wrId) + '</span>' +
          '<span class="ttl">' + esc(p.title) + ' <span class="hot">HOT</span></span>' +
          '<span class="au">' + esc(p.author || '관리자') + '</span><span class="dt">' + esc(p.date) + '</span><span class="vw">' + esc(p.views) + '</span></button>';
      }
      return '<button type="button" class="board-row" data-open-notice="' + esc(p.wrId) + '"><span class="no">' + esc(p.wrId) + '</span><span class="ttl">' + esc(p.title) + '</span><span class="au">' + esc(p.author || '관리자') + '</span><span class="dt">' + esc(p.date) + '</span><span class="vw">-</span></button>';
    }).join('');
  }

  function openWriteModal(key) {
    var B = D.boards[key];
    var html = '<p class="bk-lead">' + esc(B.title) + ' 글쓰기 화면입니다. <b>데모 UI</b>로, 작성한 내용은 저장·전송되지 않습니다.</p>' +
      '<div class="bk-form"><div class="field full"><label for="wTitle">제목 <span class="req">*</span></label><input id="wTitle" class="input" placeholder="제목을 입력해 주세요"></div>' +
      '<div class="field"><label for="wName">작성자</label><input id="wName" class="input" placeholder="이름"></div>' +
      '<div class="field"><label for="wPw">비밀번호</label><input id="wPw" class="input" type="password" placeholder="비밀번호"></div>' +
      '<div class="field full"><label for="wBody">내용 <span class="req">*</span></label><textarea id="wBody" class="input" style="min-height:180px" placeholder="내용을 입력해 주세요"></textarea></div></div>' +
      '<p class="bk-disclaimer">이 글쓰기 화면은 리디자인 데모입니다. 실제 게시판(그누보드) 연동 시 비밀번호 확인·등록 API가 연결됩니다.</p>';
    openModal({
      eyebrow: 'BOARD · ' + esc(B.title), title: '글쓰기 (데모)', size: 'md', html: html,
      foot: '<span style="font-size:12px;color:var(--muted)">실제 저장·전송 없음 (데모)</span><div style="display:flex;gap:8px"><button type="button" class="btn btn-outline btn-sm" data-modal-close>취소</button><button type="button" class="btn btn-gold btn-sm" data-write-submit>등록 (데모)</button></div>'
    });
  }
  document.addEventListener('click', function (e) {
    var w = e.target.closest('[data-board-write]');
    if (w) { openWriteModal(w.dataset.boardWrite); return; }
    if (e.target.closest('[data-write-submit]')) {
      var title = (document.getElementById('wTitle') || {}).value || '';
      var body = (document.getElementById('wBody') || {}).value || '';
      if (!title.trim() || !body.trim()) { toast('제목과 내용을 입력해 주세요. (데모)'); return; }
      closeModal();
      toast('데모: 글이 등록되지 않았습니다. 실제 게시판 연동 후 저장됩니다.', 3200);
    }
  });

  function renderLegal(key) {
    var L = D.legal[key];
    main.innerHTML = pageHero({ en: L.en, title: L.title, crumb: ['법적 고지', L.title] }) +
      '<div class="page-body"><div class="container">' +
      '<div class="legal-card reveal"><div class="lg-note">' + esc(L.original) + '</div>' +
      '<h2>' + esc(L.title) + '</h2><div class="lg-body">' + esc(L.text) + '</div>' +
      '<div style="margin-top:28px"><a class="btn btn-outline btn-sm" href="#/">홈으로</a> <a class="btn btn-outline btn-sm" href="#/about/location">오시는 길</a></div></div>' +
      '</div></div>';
    reveal();
  }

  function renderNotFound(path) {
    main.innerHTML = pageHero({ en: '404', title: '페이지를 찾을 수 없습니다', crumb: ['NOT FOUND'] }) +
      '<div class="page-body"><div class="container"><div class="uni-empty" style="padding:70px 24px"><p style="font-family:var(--font-serif);font-size:20px;color:var(--navy);margin-bottom:8px">요청하신 주소(' + esc(path) + ')에 해당하는 페이지가 없습니다.</p>' +
      '<p style="margin-bottom:18px">아래 메뉴에서 원하시는 페이지를 선택해 주세요.</p>' +
      '<a class="btn btn-navy btn-sm" href="#/">홈으로 돌아가기</a></div></div></div>';
  }

  /* ==========================================================================
     Router
     ========================================================================== */
  function parsePath() {
    var h = location.hash || '';
    if (h.indexOf('#') === 0) h = h.slice(1);
    if (!h || h === '/') return '/';
    if (h.charAt(0) !== '/') h = '/' + h;
    return h.split('?')[0];
  }

  function route(path) {
    // static pages
    var pageMap = {
      '/about/introduction': renderIntroduction,
      '/about/greeting': renderGreeting,
      '/about/philosophy': renderPhilosophy,
      '/about/scholarship': renderScholarship,
      '/about/location': renderLocation,
      '/why/total': renderTotal,
      '/why/oralstatement': renderOralstatement,
      '/why/essay': renderEssay,
      '/why/others': renderOthers,
      '/why/laboratory': renderLaboratory
    };
    if (path === '/' || path === '') { renderHome(); return; }
    if (pageMap[path]) { pageMap[path](); return; }
    if (path === '/why/teachers') { renderTeachers('essay'); return; }
    if (path.indexOf('/why/teachers/') === 0) { renderTeachers(path.split('/')[3]); return; }
    if (path === '/class/timetable2') { renderTimetable('g3essay'); return; }
    if (path === '/class/timetable3') { renderTimetable('g3oral'); return; }
    if (path === '/class/timetable4') { renderTimetable('g2'); return; }
    if (path === '/admission/university') { renderUniversity(); return; }
    if (path === '/news/notice') { renderBoard('notice'); return; }
    if (path === '/news/presentation') { renderBoard('presentation'); return; }
    if (path === '/news/freeboard') { renderBoard('freeboard'); return; }
    if (path === '/legal/privacy') { renderLegal('privacy'); return; }
    if (path === '/legal/provision') { renderLegal('provision'); return; }
    renderNotFound(path);
  }

  var currentPath = null;
  function onRoute() {
    var path = parsePath();
    if (currentPath === path) return;
    currentPath = path;
    clearInterval(heroTimer);
    closeModal();
    var wasDrawerOpen = !drawer.hidden;
    if (wasDrawerOpen) closeDrawer();
    route(path);
    updateNav(path);
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = pageTitle(path) + ' — 로고스논술구술학원';
  }
  function pageTitle(path) {
    var titles = {
      '/': '홈', '/about/introduction': '로고스 소개', '/about/greeting': '인사말', '/about/philosophy': '로고스 교육철학',
      '/about/scholarship': '로고스 장학사업', '/about/location': '오시는 길', '/why/total': '로고스 Total caring system',
      '/why/oralstatement': '로고스 구술 프로그램', '/why/essay': '로고스 논술 프로그램', '/why/others': '로고스 고1, 고2 프로그램',
      '/why/laboratory': '로고스 입시연구소', '/why/teachers': '강사진 소개', '/class/timetable2': '인문계 고3 논술',
      '/class/timetable3': '인문계 고3 구술', '/class/timetable4': '고2, 1 논술구술', '/admission/university': '대학별 모집요강',
      '/news/notice': '공지사항', '/news/presentation': '로고스 설명회자료', '/news/freeboard': '자유게시판',
      '/legal/privacy': '개인정보 처리방침', '/legal/provision': '서비스 이용약관'
    };
    if (titles[path]) return titles[path];
    if (path.indexOf('/why/teachers/') === 0) return '강사진 소개';
    return '로고스논술구술학원';
  }

  /* ---------------- init ---------------- */
  renderChrome();
  window.addEventListener('hashchange', onRoute);
  onRoute();
  setTimeout(maybeShowPopup, 650);

  /* note: close popup before navigating when modal open on route change is already handled */
})();
