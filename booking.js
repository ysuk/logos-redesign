/* ==========================================================================
   LOGOS Booking Module (booking.js)
   - 향후 예약·결제(PG) 연동을 위해 독립 모듈로 분리
   - window.LogosBooking.open({ type, course, memo, university })
   - 실제 결제·외부 전송은 발생하지 않는 데모 플로우
   - 결제 연동 지점: state.paymentAdapter 자리 (paymentAdapter.charge(...) 예정)
   ========================================================================== */
(function () {
  'use strict';
  var D = window.LOGOS_DATA;
  var root = null;
  var lastFocus = null;

  var state = {
    open: false,
    step: 1,
    type: null,             // 'briefing' | 'consulting' | 'course'
    briefing: { attendees: 1 },
    consulting: { topic: '', date: '', slot: '', mode: '대면 상담' },
    course: { group: 'g3essay', seasonId: null, sectionIdx: 0, rowIdx: -1 },
    applicant: { studentName: '', grade: '', school: '', parentName: '', phone: '', email: '', memo: '' },
    university: '',
    submitted: null,
    // PG 결제 어댑터 슬롯 (추후 결제 모듈이 이 자리에 주입됨)
    paymentAdapter: null
  };

  var STEPS = [
    { no: 1, l: '유형 선택' },
    { no: 2, l: '강좌·일시 선택' },
    { no: 3, l: '정보 입력' },
    { no: 4, l: '결제 예정 요약' }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function tt() { return D.timetables; }

  function getGroup(g) { return tt()[g]; }
  function getSeason() {
    var g = getGroup(state.course.group);
    if (!g) return null;
    var s = g.seasons.find(function (x) { return x.id === state.course.seasonId; }) || g.seasons[0];
    return s;
  }
  function getSection() {
    var s = getSeason();
    if (!s) return null;
    return s.sections[state.course.sectionIdx] || s.sections[0] || null;
  }
  function getRow() {
    var sec = getSection();
    if (!sec) return null;
    return sec.rows[state.course.rowIdx] || null;
  }
  function currentCourse() {
    var g = getGroup(state.course.group);
    var s = getSeason();
    var sec = getSection();
    var row = getRow();
    if (!g || !s || !sec || !row) return null;
    return {
      groupId: g.id, groupTitle: g.title, seasonId: s.id, seasonLabel: s.label, seasonTitle: s.title,
      sectionName: sec.name, day: row.day, time: row.time, teacher: row.teacher, start: row.start, note: row.note
    };
  }

  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }

  function typeLabel() {
    var t = D.booking.types.find(function (x) { return x.id === state.type; });
    return t ? t.label : '';
  }

  function reset(prefill) {
    prefill = prefill || {};
    state.type = prefill.type || null;
    state.briefing = { attendees: 1 };
    state.consulting = { topic: '', date: '', slot: '', mode: '대면 상담' };
    state.course = { group: 'g3essay', seasonId: null, sectionIdx: 0, rowIdx: -1 };
    if (prefill.course) {
      state.course.group = prefill.course.group || 'g3essay';
      var g = getGroup(state.course.group);
      state.course.seasonId = prefill.course.seasonId || (g && g.seasons[0] ? g.seasons[0].id : null);
      var s = getSeason();
      if (s) {
        var secIdx = prefill.course.sectionIdx || 0;
        state.course.sectionIdx = Math.max(0, Math.min(secIdx, s.sections.length - 1));
        var sec = getSection();
        state.course.rowIdx = (typeof prefill.course.rowIdx === 'number' && sec && sec.rows[prefill.course.rowIdx]) ? prefill.course.rowIdx : -1;
      }
    }
    state.applicant = { studentName: '', grade: '', school: '', parentName: '', phone: '', email: '', memo: prefill.memo || '' };
    state.university = prefill.university || '';
    state.submitted = null;
    state.step = prefill.type ? 2 : 1;
  }

  function open(prefill) {
    prefill = prefill || {};
    lastFocus = document.activeElement;
    reset(prefill);
    state.open = true;
    document.body.classList.add('is-locked');
    render();
    var first = root.querySelector('.bk-option.is-selected, .bk-option, .modal-close');
    if (first) first.focus();
  }

  function close() {
    state.open = false;
    root.innerHTML = '';
    document.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function todayStr() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  /* ---------------- Steps rendering ---------------- */

  function headHTML() {
    return '<div class="booking-head">' +
      '<p class="bh-eyebrow">RESERVATION &amp; PAYMENT · 예약·결제</p>' +
      '<h2 id="bkTitle">상담·설명회 예약</h2>' +
      '<p>실제 결제·외부 전송 없는 데모 플로우입니다. (PG 결제 연동 준비 구조)</p>' +
      '<button type="button" class="modal-close" data-bk="close" aria-label="예약 창 닫기">✕</button>' +
      '</div>';
  }

  function stepsHTML() {
    if (state.step >= 5) return '';
    return '<div class="booking-steps" aria-label="예약 단계">' + STEPS.map(function (s) {
      var cls = s.no < state.step ? 'is-done' : (s.no === state.step ? 'is-active' : '');
      return '<button type="button" class="booking-step ' + cls + '" data-bk-step="' + s.no + '"' + (s.no > state.step ? ' disabled' : '') + '>' +
        '<span class="bs-n">' + (s.no < state.step ? '✓' : s.no) + '</span><span class="bs-l">' + s.l + '</span></button>';
    }).join('') + '</div>';
  }

  function step1() {
    var html = '<p class="bk-lead">어떤 예약을 원하시나요? 유형을 선택하면 다음 단계에서 일시와 강좌를 고를 수 있습니다.</p><div class="bk-options">';
    D.booking.types.forEach(function (t) {
      var sel = state.type === t.id ? 'is-selected' : '';
      html += '<button type="button" class="bk-option ' + sel + '" data-bk-type="' + t.id + '">' +
        '<span class="bo-en">' + esc(t.en) + '</span><span class="bo-l">' + esc(t.label) + '</span><span class="bo-d">' + esc(t.desc) + '</span>' +
        '<span class="bo-check">✓</span></button>';
    });
    html += '</div>';
    return html;
  }

  function seasonSelectOptions() {
    var g = getGroup(state.course.group);
    if (!g) return '';
    return g.seasons.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === state.course.seasonId ? ' selected' : '') + '>' + esc(s.label + ' (' + s.period + ')') + '</option>';
    }).join('');
  }

  function sectionSelectOptions() {
    var s = getSeason();
    if (!s) return '';
    return s.sections.map(function (sec, i) {
      return '<option value="' + i + '"' + (i === state.course.sectionIdx ? ' selected' : '') + '>' + esc(sec.name) + '</option>';
    }).join('');
  }

  function courseListHTML() {
    var s = getSeason();
    if (!s) return '';
    if (!state.course.seasonId) state.course.seasonId = s.id;
    var sec = s.sections[state.course.sectionIdx] || s.sections[0];
    if (!sec) return '';
    return sec.rows.map(function (row, i) {
      var sel = state.course.rowIdx === i ? 'is-selected' : '';
      return '<button type="button" class="bk-course ' + sel + '" data-bk-row="' + i + '">' +
        '<span class="bc-t">' + esc(row.day + ' · ' + row.time + ' · ' + row.teacher) + '</span>' +
        '<span class="bc-m">개강·회차: ' + esc(row.start) + ' — ' + esc(sec.name) + '</span></button>';
    }).join('');
  }

  function step2() {
    var html = '';
    if (state.type === 'briefing') {
      html += '<p class="bk-lead">로고스 겨울방학 예비 고3 논술 2차 大설명회 예약입니다.</p>' +
        '<div class="bk-options">' +
        '<div class="bk-option is-selected" role="group" aria-label="선택된 설명회">' +
        '<span class="bo-en">WINTER BRIEFING · 2차</span>' +
        '<span class="bo-l">' + esc(D.popup.title.replace(/\n/g, ' ')) + '</span>' +
        '<span class="bo-d">일시 ' + esc(D.popup.date) + ' · 장소 ' + esc(D.popup.place) + '</span>' +
        '<span class="bo-d">대상 ' + esc(D.popup.target) + ' · 연사 ' + esc(D.popup.speakers.join(' · ')) + ' · 예약 ' + esc(D.popup.reserve) + '</span>' +
        '</div></div>' +
        '<div class="bk-form" style="margin-top:14px">' +
        '<div class="field"><label for="bkAttend">참석 인원</label><select id="bkAttend" class="input" data-bk-field="attendees">' +
        [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (state.briefing.attendees === n ? ' selected' : '') + '>' + n + '명</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><span class="label">1차 설명회 영상</span><a class="btn btn-outline btn-sm" href="' + esc(D.popup.video) + '" target="_blank" rel="noopener">유튜브에서 보기 ↗</a></div>' +
        '</div>';
      return html;
    }
    if (state.type === 'consulting') {
      html += '<p class="bk-lead">입시연구소 1:1 맞춤형 컨설팅 — 상담 주제와 희망 일시를 선택해 주세요.</p>' +
        '<div class="field"><span class="label">상담 주제 <span class="req">*</span></span><div class="bk-options" style="margin-top:8px">' +
        D.booking.consultingTopics.map(function (t) {
          return '<button type="button" class="bk-option ' + (state.consulting.topic === t ? 'is-selected' : '') + '" data-bk-topic="' + esc(t) + '" style="padding:13px 16px"><span class="bo-l" style="font-size:15px;font-family:var(--font-sans);font-weight:600">' + esc(t) + '</span><span class="bo-check">✓</span></button>';
        }).join('') + '</div></div>' +
        '<div class="bk-form" style="margin-top:16px">' +
        '<div class="field"><label for="bkDate">희망 날짜 <span class="req">*</span></label><input id="bkDate" class="input" type="date" min="' + todayStr() + '" value="' + esc(state.consulting.date) + '" data-bk-field="cDate"></div>' +
        '<div class="field"><label for="bkSlot">희망 시간대 <span class="req">*</span></label><select id="bkSlot" class="input" data-bk-field="cSlot"><option value="">선택해 주세요</option>' +
        D.booking.timeSlots.map(function (s) { return '<option' + (state.consulting.slot === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field full"><label for="bkMode">상담 방식</label><select id="bkMode" class="input" data-bk-field="cMode">' +
        ['대면 상담 (학원 내방)', '전화 상담', '온라인 화상 상담 (협의)'].map(function (m) { return '<option' + (state.consulting.mode === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
        (state.university ? '<div class="field full"><span class="label">관심 대학</span><div class="badge gold" style="align-self:flex-start;padding:6px 10px">' + esc(state.university) + '</div></div>' : '') +
        '</div>';
      return html;
    }
    // course
    var g = getGroup(state.course.group);
    if (!state.course.seasonId) state.course.seasonId = g.seasons[0].id;
    html += '<p class="bk-lead">수업시간표의 강좌를 선택해 주세요. (정규수업 수강신청 · 결제 연동 준비중)</p>' +
      '<div class="bk-form">' +
      '<div class="field full"><label for="bkGroup">수업 구분</label><select id="bkGroup" class="input" data-bk-field="cGroup">' +
      Object.keys(tt()).map(function (k) { var gg = tt()[k]; return '<option value="' + k + '"' + (k === state.course.group ? ' selected' : '') + '>' + esc(gg.title) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="bkSeason">시즌 / 기간</label><select id="bkSeason" class="input" data-bk-field="cSeason">' + seasonSelectOptions() + '</select></div>' +
      '<div class="field"><label for="bkSection">반 선택</label><select id="bkSection" class="input" data-bk-field="cSection">' + sectionSelectOptions() + '</select></div>' +
      '</div>' +
      '<div class="field" style="margin-top:14px"><span class="label">강좌 선택 <span class="req">*</span></span><div class="bk-courses" id="bkCourses">' + courseListHTML() + '</div></div>';
    return html;
  }

  function step3() {
    var a = state.applicant;
    return '<p class="bk-lead">학생과 학부모(신청인) 정보를 입력해 주세요. <b>*</b>는 필수 항목입니다.</p>' +
      '<div class="bk-form">' +
      '<div class="field"><label for="bkStudent">학생 이름 <span class="req">*</span></label><input id="bkStudent" class="input" value="' + esc(a.studentName) + '" data-bk-field="studentName" placeholder="예: 홍길동" autocomplete="name"></div>' +
      '<div class="field"><label for="bkGrade">학년 <span class="req">*</span></label><select id="bkGrade" class="input" data-bk-field="grade"><option value="">선택</option>' +
      ['중3', '고1', '고2', '고3', '예비 고1', '예비 고2', '예비 고3', 'N수 / 졸업생', '학부모', '기타'].map(function (g) { return '<option' + (a.grade === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div>' +
      '<div class="field full"><label for="bkSchool">학교명 <span class="hint">(선택)</span></label><input id="bkSchool" class="input" value="' + esc(a.school) + '" data-bk-field="school" placeholder="예: 대원외고"></div>' +
      '<div class="field"><label for="bkParent">학부모(신청인) 성함 <span class="req">*</span></label><input id="bkParent" class="input" value="' + esc(a.parentName) + '" data-bk-field="parentName" placeholder="예: 홍학부모"></div>' +
      '<div class="field"><label for="bkPhone">연락처 <span class="req">*</span></label><input id="bkPhone" class="input" type="tel" value="' + esc(a.phone) + '" data-bk-field="phone" placeholder="010-0000-0000" autocomplete="tel"></div>' +
      '<div class="field full"><label for="bkEmail">이메일 <span class="hint">(선택)</span></label><input id="bkEmail" class="input" type="email" value="' + esc(a.email) + '" data-bk-field="email" placeholder="name@example.com" autocomplete="email"></div>' +
      '<div class="field full"><label for="bkMemo">문의사항 <span class="hint">(선택)</span></label><textarea id="bkMemo" class="input" data-bk-field="memo" placeholder="예: 수리논술 준비 방향을 상담받고 싶습니다.">' + esc(a.memo) + '</textarea></div>' +
      '</div>' +
      '<p class="bk-disclaimer" style="margin-top:14px">입력하신 정보는 이 데모 화면 안에서만 사용되며 외부로 전송·저장되지 않습니다. 실제 예약은 학원(02-552-3113) 확인 후 확정됩니다.</p>';
  }

  function summaryRows() {
    var rows = [];
    rows.push(['예약 유형', typeLabel()]);
    if (state.type === 'briefing') {
      rows.push(['일시', D.popup.date]);
      rows.push(['장소', D.popup.place]);
      rows.push(['참석 인원', state.briefing.attendees + '명']);
      rows.push(['연사', D.popup.speakers.join(' · ')]);
    } else if (state.type === 'consulting') {
      rows.push(['상담 주제', state.consulting.topic]);
      rows.push(['희망 일시', state.consulting.date + ' · ' + state.consulting.slot]);
      rows.push(['상담 방식', state.consulting.mode]);
      if (state.university) rows.push(['관심 대학', state.university]);
    } else if (state.type === 'course') {
      var c = currentCourse();
      if (c) {
        rows.push(['수업 구분', c.groupTitle]);
        rows.push(['시즌', c.seasonLabel + ' (' + c.seasonTitle + ')']);
        rows.push(['강좌', c.sectionName]);
        rows.push(['일시·강사', c.day + ' · ' + c.time + ' · ' + c.teacher]);
        rows.push(['개강·회차', c.start]);
      }
    }
    var a = state.applicant;
    rows.push(['학생', a.studentName + (a.grade ? ' (' + a.grade + ')' : '') + (a.school ? ' · ' + a.school : '')]);
    rows.push(['신청인', a.parentName + ' · ' + a.phone + (a.email ? ' · ' + a.email : '')]);
    if (a.memo) rows.push(['문의사항', a.memo]);
    return rows;
  }

  function feeReferenceHTML() {
    var tui = D.notices[0] && D.notices[0].tuition;
    if (!tui) return '';
    return '<div class="bk-pay" style="margin-top:14px">' +
      '<div class="bp-head"><h4>학원 공시 수강료 참고</h4><span class="badge ghost">' + esc(tui.effective) + '</span></div>' +
      '<p class="bp-note">선택 강좌의 최종 수강료는 학원 확인 후 확정됩니다. 아래는 공지사항에 게시된 수강료(교습료) 공시 자료입니다.</p>' +
      '<div class="table-like" style="margin-top:10px;border-top:1px solid var(--line)">' +
      tui.rows.map(function (r) {
        return '<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:12.5px"><span>' + esc(r.no + '. ' + r.name) + '</span><span style="font-weight:600;color:var(--navy);white-space:nowrap">' + esc(r.fee) + '원 <small style="font-weight:400;color:var(--muted)">(' + esc(r.period) + ')</small></span></div>';
      }).join('') + '</div>' +
      '<p class="bp-note" style="margin-top:8px">' + esc(tui.note) + '</p>' +
      '</div>';
  }

  function step4() {
    var rows = summaryRows();
    var pay = D.booking.paymentPlaceholder;
    var amountLine = '';
    if (state.type === 'course') {
      amountLine = '학원 확인 후 확정';
    } else {
      amountLine = '학원 상담 후 안내 (온라인 결제 없음)';
    }
    var html = '<div class="bk-summary"><h4>예약 요약</h4><dl>' +
      rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') +
      '</dl></div>' +
      '<div class="bk-pay">' +
      '<div class="bp-head"><h4>결제 예정 요약</h4><span class="bp-amount">' + esc(amountLine) + '</span></div>' +
      '<p class="bp-note">' + esc(pay.note) + '</p>' +
      '<div class="bp-slot" aria-label="결제 수단 (준비중)">' +
      pay.providers.map(function (p, i) {
        return '<label class="slot-opt"><input type="radio" name="bkPaySlot" disabled' + (i === 0 ? ' checked' : '') + '><span>' + esc(p) + '</span><span class="slot-tag">PG 연동 슬롯 · 준비중</span></label>';
      }).join('') +
      '</div>' +
      '<div class="bk-disclaimer">현재는 실제 결제가 발생하지 않습니다. 이 버튼은 예약 접수 데모이며, 결제 정보 입력·전송·청구는 이루어지지 않습니다. 정식 오픈 시 PG 결제 모듈이 이 슬롯에 연결됩니다.</div>' +
      '</div>' +
      feeReferenceHTML();
    return html;
  }

  function step5() {
    var s = state.submitted || { rows: [], id: '' };
    return '<div class="bk-done">' +
      '<div class="done-ic">✓</div>' +
      '<h3>예약 접수 데모가 완료되었습니다</h3>' +
      '<p>아래 접수 내역은 이 화면에서만 확인되는 데모입니다.<br>실제 예약 확정은 학원(<b>02-552-3113</b>) 확인 후 확정됩니다.</p>' +
      '<div class="bk-summary"><h4>접수 내역 · ' + esc(s.id) + '</h4><dl>' +
      s.rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') +
      '</dl></div>' +
      '<p class="bk-disclaimer" style="text-align:left">실제 접수·전송은 되지 않았습니다. 예약을 확정하려면 대표전화 02-552-3113으로 연락해 주세요.</p>' +
      '</div>';
  }

  function footHTML() {
    if (state.step >= 5) {
      return '<button type="button" class="btn btn-outline" data-bk="close">닫기</button>' +
        '<div class="bf-right"><button type="button" class="btn btn-gold" data-bk="copy">예약 요약 복사</button></div>';
    }
    var prev = state.step > 1 ? '<button type="button" class="btn btn-outline" data-bk="prev">이전</button>' : '<button type="button" class="btn btn-outline" data-bk="close">취소</button>';
    var nextLabel = state.step === 4 ? '예약 접수 (데모)' : '다음 단계';
    return prev + '<div class="bf-right"><a class="btn btn-outline btn-sm" href="tel:025523113">전화로 예약 02-552-3113</a><button type="button" class="btn btn-gold" data-bk="next">' + nextLabel + '</button></div>';
  }

  function bodyHTML() {
    switch (state.step) {
      case 1: return step1();
      case 2: return step2();
      case 3: return step3();
      case 4: return step4();
      default: return step5();
    }
  }

  function render() {
    if (!root) root = document.getElementById('bookingRoot');
    if (!state.open) { root.innerHTML = ''; return; }
    root.innerHTML = '<div class="booking-backdrop" data-bk="backdrop">' +
      '<aside class="booking-panel" role="dialog" aria-modal="true" aria-labelledby="bkTitle">' +
      headHTML() + stepsHTML() +
      '<div class="booking-body" id="bkBody">' + bodyHTML() + '</div>' +
      '<div class="booking-foot">' + footHTML() + '</div>' +
      '</aside></div>';
  }

  function syncScrollKeep() {
    var body = root.querySelector('#bkBody');
    if (body) body.scrollTop = 0;
  }

  /* ---------------- Validation ---------------- */
  function validate() {
    if (state.step === 1) {
      if (!state.type) return '예약 유형을 선택해 주세요.';
      return '';
    }
    if (state.step === 2) {
      if (state.type === 'consulting') {
        if (!state.consulting.topic) return '상담 주제를 선택해 주세요.';
        if (!state.consulting.date) return '희망 날짜를 선택해 주세요.';
        if (!state.consulting.slot) return '희망 시간대를 선택해 주세요.';
      }
      if (state.type === 'course') {
        if (state.course.rowIdx < 0) return '수강신청할 강좌를 선택해 주세요.';
      }
      return '';
    }
    if (state.step === 3) {
      var a = state.applicant;
      if (!a.studentName.trim()) return '학생 이름을 입력해 주세요.';
      if (!a.grade) return '학년을 선택해 주세요.';
      if (!a.parentName.trim()) return '학부모(신청인) 성함을 입력해 주세요.';
      if (!a.phone.trim()) return '연락처를 입력해 주세요.';
      if (!/^[0-9+\-\s()]{8,20}$/.test(a.phone.trim())) return '연락처 형식을 확인해 주세요.';
      return '';
    }
    return '';
  }

  function next() {
    var msg = validate();
    if (msg) { window.LogosApp && window.LogosApp.toast && window.LogosApp.toast(msg); return; }
    if (state.step === 4) {
      var id = 'DEMO-' + new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '') + '-' + String(Math.floor(Math.random() * 9000) + 1000);
      state.submitted = { id: id, rows: summaryRows() };
      // PG 결제 연동 지점(추후): state.paymentAdapter && state.paymentAdapter.charge({...})
      state.step = 5;
      render(); syncScrollKeep();
      return;
    }
    state.step += 1;
    render(); syncScrollKeep();
    var first = root.querySelector('.booking-body input:not([disabled]), .booking-body .bk-option, .booking-body .bk-course, .booking-body .modal-close');
    if (first) first.focus({ preventScroll: true });
  }

  function prev() {
    if (state.step > 1) { state.step -= 1; render(); syncScrollKeep(); }
  }

  function copySummary() {
    if (!state.submitted) return;
    var text = '[로고스논술구술학원 예약 요약 · ' + state.submitted.id + ']\n' +
      state.submitted.rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') +
      '\n※ 실제 예약 확정은 학원(02-552-3113) 확인 후 확정됩니다. (데모)';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { window.LogosApp.toast('예약 요약이 복사되었습니다.'); }, function () { window.LogosApp.toast('복사에 실패했습니다. 화면의 내용을 확인해 주세요.'); });
    } else {
      window.LogosApp.toast('이 환경에서는 클립보드 복사를 지원하지 않습니다.');
    }
  }

  /* ---------------- Event delegation ---------------- */
  document.addEventListener('click', function (e) {
    if (!state.open) return;
    var t = e.target.closest('[data-bk], [data-bk-type], [data-bk-step], [data-bk-topic], [data-bk-row]');
    if (!t) return;
    if (t.dataset.bk === 'close') { close(); return; }
    if (t.dataset.bk === 'backdrop') { if (e.target === t) close(); return; }
    if (t.dataset.bk === 'next') { next(); return; }
    if (t.dataset.bk === 'prev') { prev(); return; }
    if (t.dataset.bk === 'copy') { copySummary(); return; }
    if (t.dataset.bkType) {
      state.type = t.dataset.bkType;
      state.step = 2;
      render();
      syncScrollKeep();
      var firstIn2 = root.querySelector('.booking-body .bk-option, .booking-body .bk-course, .booking-body .modal-close');
      if (firstIn2) firstIn2.focus({ preventScroll: true });
      return;
    }
    if (t.dataset.bkStep) {
      var n = parseInt(t.dataset.bkStep, 10);
      if (n < state.step) { state.step = n; render(); syncScrollKeep(); }
      return;
    }
    if (t.dataset.bkTopic) {
      state.consulting.topic = t.dataset.bkTopic;
      render();
      return;
    }
    if (t.dataset.bkRow) {
      state.course.rowIdx = parseInt(t.dataset.bkRow, 10);
      render();
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (!state.open) return;
    var f = e.target.getAttribute && e.target.getAttribute('data-bk-field');
    if (!f) return;
    if (f === 'attendees') { state.briefing.attendees = parseInt(e.target.value, 10) || 1; return; }
    if (f === 'cDate') { state.consulting.date = e.target.value; return; }
    if (f === 'cSlot') { state.consulting.slot = e.target.value; return; }
    if (f === 'cMode') { state.consulting.mode = e.target.value; return; }
    if (f === 'cGroup') {
      state.course.group = e.target.value;
      var g = getGroup(state.course.group);
      state.course.seasonId = g.seasons[0].id;
      state.course.sectionIdx = 0; state.course.rowIdx = -1;
      render();
      return;
    }
    if (f === 'cSeason') {
      state.course.seasonId = e.target.value;
      state.course.sectionIdx = 0; state.course.rowIdx = -1;
      render();
      return;
    }
    if (f === 'cSection') {
      state.course.sectionIdx = parseInt(e.target.value, 10) || 0;
      state.course.rowIdx = -1;
      render();
      return;
    }
    if (f === 'memo') { state.applicant.memo = e.target.value; return; }
    if (f === 'cDate' || f === 'cSlot' || f === 'cMode') return;
    if (f in state.applicant) state.applicant[f] = e.target.value;
  });

  document.addEventListener('keydown', function (e) {
    if (!state.open) return;
    if (e.key === 'Escape') { close(); }
    if (e.key === 'Tab') {
      var panel = root.querySelector('.booking-panel');
      if (!panel) return;
      var f = panel.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select, textarea');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.LogosBooking = { open: open, close: close, isOpen: function () { return state.open; }, state: state };
})();
