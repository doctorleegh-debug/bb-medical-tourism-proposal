(function () {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide-card"));
  const navButtons = Array.from(document.querySelectorAll(".side-nav-btn"));
  const btnToggleSidebar = document.getElementById("btnToggleSidebar");
  const btnCloseSidebar = document.getElementById("btnCloseSidebar");
  const btnEdgeOpenSidebar = document.getElementById("btnEdgeOpenSidebar");
  const sidebarBackdrop = document.getElementById("sidebarBackdrop");
  const topbarCurrentSection = document.getElementById("topbarCurrentSection");
  const sidebarProgressBadge = document.getElementById("sidebarProgressBadge");
  const sidebarReadFill = document.getElementById("sidebarReadFill");

  // 1. Left Slide-Out Sidebar Menu & Scroll Spy
  let isPresentMode = false;
  let currentSlideIdx = 0;
  let isSidebarOpen = window.innerWidth >= 1280;
  let scrollSpyLockUntil = 0;

  function applySidebarState(open) {
    isSidebarOpen = open;
    document.body.classList.toggle("is-sidebar-open", isSidebarOpen);
    if (btnToggleSidebar) {
      btnToggleSidebar.setAttribute("aria-expanded", String(isSidebarOpen));
    }
  }

  applySidebarState(isSidebarOpen);

  if (btnToggleSidebar) {
    btnToggleSidebar.addEventListener("click", () => applySidebarState(!isSidebarOpen));
  }
  if (btnCloseSidebar) {
    btnCloseSidebar.addEventListener("click", () => applySidebarState(false));
  }
  if (btnEdgeOpenSidebar) {
    btnEdgeOpenSidebar.addEventListener("click", () => applySidebarState(true));
  }
  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener("click", () => applySidebarState(false));
  }

  function setActiveNavBySlideId(slideId) {
    const idx = slides.findIndex((s) => s.id === slideId);
    const displayNum = idx >= 0 ? String(idx + 1).padStart(2, "0") : "01";
    const totalNum = String(slides.length).padStart(2, "0");

    if (sidebarProgressBadge) {
      sidebarProgressBadge.textContent = `${displayNum} / ${totalNum}`;
    }
    if (sidebarReadFill && slides.length > 0 && idx >= 0) {
      const pct = Math.round(((idx + 1) / slides.length) * 100);
      sidebarReadFill.style.width = `${pct}%`;
    }

    navButtons.forEach((btn) => {
      const active = btn.dataset.slideTarget === slideId;
      btn.classList.toggle("is-active", active);
      if (active) {
        const numText = btn.querySelector(".side-nav-num")?.textContent?.trim() || "";
        const titleText = btn.querySelector(".side-nav-title")?.textContent?.trim() || "";
        if (topbarCurrentSection) {
          topbarCurrentSection.textContent = `${numText} · ${titleText}`;
        }
        btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.slideTarget;
      const idx = slides.findIndex((s) => s.id === targetId);
      if (idx === -1) return;

      if (isPresentMode) {
        goToSlide(idx);
      } else {
        scrollSpyLockUntil = Date.now() + 800;
        currentSlideIdx = idx;
        slides[idx].scrollIntoView({ behavior: "smooth", block: "start" });
        setActiveNavBySlideId(targetId);
      }

      if (window.innerWidth < 1480) {
        applySidebarState(false);
      }
    });
  });

  // TOC internal anchor links support in both scroll and presentation mode
  document.querySelectorAll(".contents-col").forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href") || "";
      if (!href.startsWith("#")) return;
      const targetId = href.slice(1);
      const idx = slides.findIndex((s) => s.id === targetId);
      if (idx !== -1 && isPresentMode) {
        e.preventDefault();
        goToSlide(idx);
      }
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (isPresentMode || Date.now() < scrollSpyLockUntil) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible && visible.target && visible.target.id) {
          currentSlideIdx = Number(visible.target.dataset.slideIndex || 0);
          setActiveNavBySlideId(visible.target.id);
        }
      },
      { threshold: [0.35, 0.6] }
    );
    slides.forEach((s) => observer.observe(s));
  }

  // 2. Presentation Slide Mode vs Scroll Mode
  const btnTogglePresent = document.getElementById("btnTogglePresent");
  const presentModeLabel = document.getElementById("presentModeLabel");
  const btnPrevSlide = document.getElementById("btnPrevSlide");
  const btnNextSlide = document.getElementById("btnNextSlide");
  const btnExitPresent = document.getElementById("btnExitPresent");
  const presentCounter = document.getElementById("presentCounter");

  function goToSlide(idx) {
    const bounded = Math.max(0, Math.min(slides.length - 1, idx));
    currentSlideIdx = bounded;
    slides.forEach((s, i) => {
      s.classList.toggle("is-current-slide", i === bounded);
    });
    setActiveNavBySlideId(slides[bounded].id);
    if (presentCounter) {
      presentCounter.textContent = `${bounded + 1} / ${slides.length}`;
    }
    if (btnPrevSlide) btnPrevSlide.disabled = bounded === 0;
    if (btnNextSlide) btnNextSlide.disabled = bounded === slides.length - 1;
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function setPresentMode(nextState) {
    isPresentMode = nextState;
    document.body.classList.toggle("is-present-mode", isPresentMode);
    if (btnTogglePresent) {
      btnTogglePresent.setAttribute("aria-pressed", String(isPresentMode));
    }
    if (presentModeLabel) {
      presentModeLabel.textContent = isPresentMode ? "전체 스크롤 보기" : "슬라이드 모드";
    }
    if (isPresentMode) {
      goToSlide(currentSlideIdx);
    } else if (slides[currentSlideIdx]) {
      slides[currentSlideIdx].scrollIntoView({ behavior: "auto", block: "start" });
    }
  }

  if (btnTogglePresent) {
    btnTogglePresent.addEventListener("click", () => setPresentMode(!isPresentMode));
  }
  if (btnExitPresent) {
    btnExitPresent.addEventListener("click", () => setPresentMode(false));
  }
  if (btnPrevSlide) {
    btnPrevSlide.addEventListener("click", () => goToSlide(currentSlideIdx - 1));
  }
  if (btnNextSlide) {
    btnNextSlide.addEventListener("click", () => goToSlide(currentSlideIdx + 1));
  }

  document.addEventListener("keydown", (e) => {
    if (!isPresentMode) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      goToSlide(currentSlideIdx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      goToSlide(currentSlideIdx - 1);
    } else if (e.key === "Escape") {
      setPresentMode(false);
    }
  });

  // PDF / Print button
  const btnPrintPdf = document.getElementById("btnPrintPdf");
  if (btnPrintPdf) {
    btnPrintPdf.addEventListener("click", () => {
      window.print();
    });
  }

  // 3. Slide 02 Market Chart Switcher
  const marketDataSets = {
    district: {
      title: "서울 자치구별 외국인 의료 카드결제 비중 (2026 상반기)",
      takeaway:
        "<strong>상권 해석:</strong> 전체 외국인 의료 소비의 <strong class=\"num\">92.8%</strong>가 서울에 집중되어 있으며, 마포구는 합리적인 비용의 피부·미용 시술 수요와 공항철도·숙박 상권을 흡수하며 강남·서초에 이은 <strong>서울 3대 의료관광 거점(19.7%)</strong>으로 자리 잡았습니다.",
      rows: [
        { label: "강남구 (1위)", val: "39.8%", width: 88, highlight: false },
        { label: "서초구 (2위)", val: "27.6%", width: 62, highlight: false },
        { label: "마포구 (3위)", val: "19.7%", width: 45, highlight: true },
        { label: "중구 (4위)", val: "7.5%", width: 18, highlight: false },
        { label: "기타 자치구", val: "5.4%", width: 13, highlight: false },
      ],
    },
    specialty: {
      title: "서울 외국인 의료관광 진료과목 소비 비중 변화 (2026 상반기)",
      takeaway:
        "<strong>진료과목 재편:</strong> 2024년 상반기 <strong class=\"num\">46.2%</strong>였던 성형외과 비중이 <strong class=\"num\">21.3%</strong>로 줄어든 반면, <strong>피부미용은 32.6%에서 67.5%로 두 배 이상 확대</strong>되어 한국 의료관광의 핵심 입문 상품이 되었습니다.",
      rows: [
        { label: "피부미용 (2026.H1)", val: "67.5%", width: 92, highlight: true },
        { label: "피부미용 (2025.H1)", val: "61.7%", width: 82, highlight: false },
        { label: "피부미용 (2024.H1)", val: "32.6%", width: 45, highlight: false },
        { label: "성형외과 (2026.H1)", val: "21.3%", width: 30, highlight: false },
        { label: "기타 진료과목", val: "11.2%", width: 17, highlight: false },
      ],
    },
    growth: {
      title: "방한 외국인 업종별 카드 이용금액 증가율 (2026 상반기, 전년비)",
      takeaway:
        "<strong>업종 성장성:</strong> 방한 외국인 전체 카드 소비가 <strong class=\"num\">53.6%</strong> 늘어나는 동안 <strong>의료기관 결제액은 98.0%(2,211억 원) 증가해 전 업종 1위</strong>를 기록했습니다. 병원 방문 자체가 한국 여행의 핵심 목적이 되고 있습니다.",
      rows: [
        { label: "의료기관 (1위)", val: "+98.0%", width: 96, highlight: true },
        { label: "의류·패션", val: "+56.3%", width: 56, highlight: false },
        { label: "외국인 전체 평균", val: "+53.6%", width: 54, highlight: false },
        { label: "보건·위생", val: "+50.5%", width: 51, highlight: false },
        { label: "숙박업", val: "+50.2%", width: 50, highlight: false },
      ],
    },
  };

  const marketChartTitle = document.getElementById("marketChartTitle");
  const marketBarContainer = document.getElementById("marketBarContainer");
  const marketChartTakeaway = document.getElementById("marketChartTakeaway");
  const chartTabs = Array.from(document.querySelectorAll("[data-chart-mode]"));

  chartTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const mode = tab.dataset.chartMode;
      const data = marketDataSets[mode];
      if (!data || !marketBarContainer) return;

      chartTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });

      if (marketChartTitle) marketChartTitle.textContent = data.title;
      if (marketChartTakeaway) marketChartTakeaway.innerHTML = data.takeaway;

      marketBarContainer.innerHTML = data.rows
        .map(
          (r) => `
          <div class="bar-row${r.highlight ? " is-highlight" : ""}">
            <span class="bar-label">${r.label}</span>
            <div class="bar-track"><div class="bar-fill" style="width: ${r.width}%"></div></div>
            <span class="bar-val num">${r.val}</span>
          </div>`
        )
        .join("");
    });
  });

  // 4. Slide 03 [widget] Business Structure A vs B Interactive View
  const planTabs = Array.from(document.querySelectorAll("[data-plan-view]"));
  const planTable = document.getElementById("planCompareTable");
  const planVerdictBox = document.getElementById("planVerdictBox");

  const planVerdicts = {
    all: "<strong>단계별 운용 전략:</strong> 비수기 타개와 2월 춘절·뗏 성수기 진입이 시급하므로 <strong>1단계는 초기 자본 지출이 없는 A안(등록 여행사 MOU)으로 1월 내 상품을 출시</strong>해 실제 국가별 수요와 객단가를 검증하고, 월간 환자 유입 규모가 안정화된 뒤 2단계로 B안 전환 타당성을 재검토하는 것이 안전합니다.",
    a: "<strong>[A안 집중 검토 결론]</strong> 자본금 1억 원이나 별도 사무실 없이 즉시 시작할 수 있으며, 실제 진료가 일어난 뒤에만 수수료를 정산하므로 <strong>비수기 리스크가 0에 가깝습니다.</strong> 핵심 관리 포인트는 계약 전 여행사의 '외국인환자 유치업자 등록증'과 '보험대리점 미겸업' 확인 두 가지입니다.",
    b: "<strong>[B안 집중 검토 결론]</strong> 상품 가격과 해외 판매 채널을 직접 통제하고 타워 내 타 병원으로부터도 적법하게 유치 수수료를 수취할 수 있습니다. <strong>종합여행업(5천만 원)과 외국인환자 유치업(1억 원)은 납입자본금 1억 원 하나로 동시 충족</strong>되며, 세부 5단계 인허가 절차·서류·특수관계 세무 주의사항은 바로 아래 <strong>[04 자체법인설립] 슬라이드</strong>에 상세 정리했습니다.",
  };

  planTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const view = tab.dataset.planView;
      planTabs.forEach((t) => t.classList.toggle("is-active", t === tab));
      if (planTable) {
        planTable.classList.remove("focus-a", "focus-b");
        if (view === "a") planTable.classList.add("focus-a");
        if (view === "b") planTable.classList.add("focus-b");
      }
      if (planVerdictBox && planVerdicts[view]) {
        planVerdictBox.innerHTML = planVerdicts[view];
      }
    });
  });

  // 5. Slide 04 Settlement & Commission Simulator
  const simBeautyFee = document.getElementById("simBeautyFee");
  const simPartnerFee = document.getElementById("simPartnerFee");
  const simCommRate = document.getElementById("simCommRate");
  const simBeautyFeeOut = document.getElementById("simBeautyFeeOut");
  const simPartnerFeeOut = document.getElementById("simPartnerFeeOut");
  const simCommRateOut = document.getElementById("simCommRateOut");
  const simTotalFee = document.getElementById("simTotalFee");
  const simBeautyNet = document.getElementById("simBeautyNet");
  const simBeautyComm = document.getElementById("simBeautyComm");

  function updateSimulator() {
    if (!simBeautyFee || !simPartnerFee || !simCommRate) return;
    const beauty = Number(simBeautyFee.value);
    const partner = Number(simPartnerFee.value);
    const rate = Number(simCommRate.value);

    const total = beauty + partner;
    const beautyComm = (beauty * rate) / 100;
    const beautyNet = beauty - beautyComm;

    if (simBeautyFeeOut) simBeautyFeeOut.textContent = `${beauty}만 원`;
    if (simPartnerFeeOut) simPartnerFeeOut.textContent = `${partner}만 원`;
    if (simCommRateOut) {
      simCommRateOut.textContent = rate === 30 ? "30% (의원 상한)" : `${rate}% (적법)`;
    }
    if (simTotalFee) simTotalFee.textContent = `${total}만 원`;
    if (simBeautyNet) simBeautyNet.textContent = `${beautyNet.toFixed(1)}만 원`;
    if (simBeautyComm) simBeautyComm.textContent = `${beautyComm.toFixed(1)}만 원`;
  }

  [simBeautyFee, simPartnerFee, simCommRate].forEach((input) => {
    if (input) input.addEventListener("input", updateSimulator);
  });
  updateSimulator();

  // 6. Slide 06 Package 1-Day Route Switcher
  const pkgRoutes = {
    checkup: {
      title: "선택 패키지 1-Day 메디컬타워 환자 동선 예시: [01. 뷰티 + 건강검진]",
      steps: [
        {
          time: "STEP 1 · 09:00–11:30",
          place: "타워 내과 (건강검진)",
          desc: "통역 코디네이터 동행 접수 · 혈액·초음파 등 검진 진행 및 내과 진료비 개별 수납",
        },
        {
          time: "STEP 2 · 11:30–13:00",
          place: "회복 식사 · 층간 이동",
          desc: "검진 후 인근 죽·가벼운 식사 및 휴식 (외부 차량 이동 없이 동일 건물 복귀)",
        },
        {
          time: "STEP 3 · 13:00–15:30",
          place: "뷰티블라썸의원 (피부 시술)",
          desc: "피부 정밀 진단 후 맞춤형 레이저·스킨부스터 시술 및 뷰티블라썸 개별 수납",
        },
        {
          time: "STEP 4 · 15:30–16:30",
          place: "타워 약국 · 사후 안내",
          desc: "처방전 조제·다국어 주의사항 안내 수령 후 호텔 복귀 또는 홍대·면세 관광 이동",
        },
      ],
    },
    pain: {
      title: "선택 패키지 1-Day 메디컬타워 환자 동선 예시: [02. 뷰티 + 통증·체형]",
      steps: [
        {
          time: "STEP 1 · 13:00–14:30",
          place: "타워 정형외과 (통증·체형)",
          desc: "비행·여행 피로 부위 진단, 도수·체외충격파·통증 치료 및 정형외과 개별 수납",
        },
        {
          time: "STEP 2 · 14:30–14:45",
          place: "엘리베이터 수직 이동",
          desc: "건물 밖 이동이나 날씨 영향 없이 엘리베이터로 뷰티블라썸의원 층 즉시 도착",
        },
        {
          time: "STEP 3 · 14:45–17:00",
          place: "뷰티블라썸의원 (리프팅·진정)",
          desc: "탄력 리프팅·보습 진정 관리 진행 및 뷰티블라썸 진료비 개별 수납",
        },
        {
          time: "STEP 4 · 17:00–17:30",
          place: "처방 수령 · 저녁 관광 연계",
          desc: "다국어 홈케어 가이드 수령 후 마포·홍대 저녁 식사 및 쇼핑 일정 바로 합류",
        },
      ],
    },
    tour: {
      title: "선택 패키지 1-Day 메디컬타워 환자 동선 예시: [03. 뷰티 + 숙박·관광]",
      steps: [
        {
          time: "STEP 1 · 10:30–11:00",
          place: "공항철도 · 호텔 체크인",
          desc: "인천·김포공항에서 마포·홍대권 제휴 호텔 짐 보관 후 메디컬타워 도보·단거리 방문",
        },
        {
          time: "STEP 2 · 11:00–13:30",
          place: "뷰티블라썸의원 (K-뷰티 시술)",
          desc: "2030 선호 저자극 광채·모공·스킨부스터 시술(짧은 다운타임) 및 진료비 수납",
        },
        {
          time: "STEP 3 · 13:30–14:00",
          place: "약국 더마케어 · 사후 채널 연결",
          desc: "재생크림·처방 약품 수령 및 위챗·라인·왓츠앱 다국어 사후 상담 채널 등록",
        },
        {
          time: "STEP 4 · 14:00 이후",
          place: "홍대·연남·면세점 자유 관광",
          desc: "시술 직후 일상 관광 가능한 코스로 여행사 제휴 쇼핑·미식 투어 진행",
        },
      ],
    },
  };

  const pkgCards = Array.from(document.querySelectorAll(".pkg-card"));
  const routeStripTitle = document.getElementById("routeStripTitle");
  const routeStepsContainer = document.getElementById("routeStepsContainer");

  function selectPackage(card) {
    const key = card.dataset.pkgKey;
    const route = pkgRoutes[key];
    if (!route || !routeStepsContainer) return;

    pkgCards.forEach((c) => {
      const active = c === card;
      c.classList.toggle("is-selected", active);
      c.setAttribute("aria-selected", String(active));
    });

    if (routeStripTitle) routeStripTitle.textContent = route.title;
    routeStepsContainer.innerHTML = route.steps
      .map(
        (s) => `
        <div class="route-step">
          <div class="route-time num">${s.time}</div>
          <div class="route-place">${s.place}</div>
          <div class="route-desc">${s.desc}</div>
        </div>`
      )
      .join("");
  }

  pkgCards.forEach((card) => {
    card.addEventListener("click", () => selectPackage(card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectPackage(card);
      }
    });
  });

  // 7. Slide 10 Pre-Contract Checklist with localStorage Persistence
  const STORAGE_KEY = "bb_medtour_proposal_checks_v1";
  const checkInputs = Array.from(
    document.querySelectorAll("#contractChecklist input[type='checkbox']")
  );
  const checkProgressText = document.getElementById("checkProgressText");
  const checkProgressFill = document.getElementById("checkProgressFill");
  const btnResetChecks = document.getElementById("btnResetChecks");

  let savedState = {};
  try {
    savedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
  } catch (_) {
    savedState = {};
  }

  function renderChecklistState() {
    let doneCount = 0;
    checkInputs.forEach((chk) => {
      const id = chk.dataset.checkId;
      const checked = Boolean(savedState[id]);
      chk.checked = checked;
      if (checked) doneCount += 1;
      const label = chk.closest(".check-label");
      if (label) label.classList.toggle("is-checked", checked);
    });

    const total = checkInputs.length || 1;
    const pct = Math.round((doneCount / total) * 100);
    if (checkProgressText) {
      checkProgressText.textContent = `${doneCount} / ${checkInputs.length} 완료`;
    }
    if (checkProgressFill) {
      checkProgressFill.style.width = `${pct}%`;
    }
  }

  checkInputs.forEach((chk) => {
    chk.addEventListener("change", () => {
      const id = chk.dataset.checkId;
      savedState[id] = chk.checked;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedState));
      } catch (_) {
        // ignore storage quota errors
      }
      renderChecklistState();
    });
  });

  if (btnResetChecks) {
    btnResetChecks.addEventListener("click", () => {
      savedState = {};
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        // ignore
      }
      renderChecklistState();
    });
  }

  renderChecklistState();
})();
