(() => {
  "use strict";

  const STORAGE_KEY = "jaac-selfstudy-progress-v1";
  const TOTAL_MISSIONS = 5;

  const MISSION_META = {
    1: { title: "まずは学習サイトにログイン！", desc: "GEC学習サイトにログインしてみよう" },
    2: { title: "自分の英語力をチェックしよう！", desc: "英語力測定テスト（CEFR Adaptive Test）を受験しよう" },
    3: { title: "自分の学習スケジュールを確認！", desc: "カレンダーでセルフスタディの予定をチェックしよう" },
    4: { title: "セルフスタディに挑戦！", desc: "実際にセルフスタディ課題に取り組んでみよう" },
    5: { title: "自分の成長をチェック！", desc: "提出状況・学習データを確認してみよう" },
  };

  const CHEER_MESSAGES = [
    { min: 0, max: 0, text: "さあ、留学準備を始めよう！" },
    { min: 1, max: 39, text: "いい調子！一つずつ進んでいます。" },
    { min: 40, max: 79, text: "あと少し！ここまでよく頑張りました。" },
    { min: 80, max: 99, text: "あと少し！ここまでよく頑張りました。" },
    { min: 100, max: 100, text: "準備完了！あとは学習を続けていこう！" },
  ];

  /* ---------------- State ---------------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { completed: {} };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return { completed: {} };
      return { completed: parsed.completed || {} };
    } catch (e) {
      return { completed: {} };
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* localStorage unavailable (private mode etc.) — fail silently */
    }
  }

  let state = loadState();

  function completedCount() {
    return Object.values(state.completed).filter(Boolean).length;
  }

  function percent() {
    return Math.round((completedCount() / TOTAL_MISSIONS) * 100);
  }

  /* ---------------- Render: progress ---------------- */
  function renderProgress() {
    const pct = percent();
    const fill = document.getElementById("progress-bar-fill");
    const label = document.getElementById("progress-percent");
    const cheer = document.getElementById("progress-cheer");

    if (fill) fill.style.width = pct + "%";
    if (label) label.textContent = pct;

    if (cheer) {
      const msg = CHEER_MESSAGES.find((m) => pct >= m.min && pct <= m.max);
      cheer.textContent = msg ? msg.text : "";
    }

    renderTodayMission();
  }

  function renderTodayMission() {
    const card = document.getElementById("today-card");
    const badge = document.getElementById("today-badge");
    const titleEl = document.getElementById("today-title");
    const descEl = document.getElementById("today-desc");
    const link = document.getElementById("today-link");
    if (!card) return;

    let nextMission = null;
    for (let i = 1; i <= TOTAL_MISSIONS; i++) {
      if (!state.completed[i]) { nextMission = i; break; }
    }

    if (nextMission === null) {
      card.classList.add("is-complete");
      badge.textContent = "🎉";
      titleEl.textContent = "全ミッション達成おめでとう！";
      descEl.textContent = "引き続きセルフスタディを進めていこう";
      link.setAttribute("href", "#mission");
    } else {
      card.classList.remove("is-complete");
      badge.textContent = "🚀";
      const meta = MISSION_META[nextMission];
      titleEl.textContent = `MISSION 0${nextMission}：${meta.title}`;
      descEl.textContent = meta.desc;
      link.setAttribute("href", "#mission-" + nextMission);
    }
  }

  /* ---------------- Render: mission cards ---------------- */
  function renderMissionCards() {
    document.querySelectorAll(".mission-card").forEach((card) => {
      const n = card.getAttribute("data-mission");
      const checkbox = card.querySelector('[data-mission-check="' + n + '"]');
      const isDone = !!state.completed[n];
      card.classList.toggle("is-done", isDone);
      if (checkbox) checkbox.checked = isDone;
      const head = card.querySelector(".mission-head");
      if (head) head.setAttribute("aria-expanded", card.getAttribute("data-open"));
    });
  }

  /* ---------------- Badge toast ---------------- */
  let toastTimer = null;
  function showBadgeToast(text, emoji) {
    const toast = document.getElementById("badge-toast");
    if (!toast) return;
    toast.querySelector("#badge-toast-text").textContent = text;
    toast.querySelector(".bt-emoji").textContent = emoji || "🏅";
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  }

  /* ---------------- Mission accordion ---------------- */
  function initAccordion() {
    document.querySelectorAll(".mission-card .mission-head").forEach((head) => {
      head.addEventListener("click", () => {
        const card = head.closest(".mission-card");
        const isOpen = card.getAttribute("data-open") === "true";
        // close others for a focused, uncluttered feel
        document.querySelectorAll(".mission-card").forEach((c) => {
          if (c !== card) c.setAttribute("data-open", "false");
        });
        card.setAttribute("data-open", isOpen ? "false" : "true");
        document.querySelectorAll(".mission-head").forEach((h) => {
          h.setAttribute("aria-expanded", h.closest(".mission-card").getAttribute("data-open"));
        });
      });
    });
  }

  /* ---------------- Mission checkboxes ---------------- */
  function initCheckboxes() {
    document.querySelectorAll("[data-mission-check]").forEach((input) => {
      input.addEventListener("change", () => {
        const n = input.getAttribute("data-mission-check");
        const wasCompleted = !!state.completed[n];
        state.completed[n] = input.checked;
        saveState(state);
        renderProgress();
        renderMissionCards();

        if (input.checked && !wasCompleted) {
          const meta = MISSION_META[n];
          showBadgeToast(`MISSION 0${n} 達成！「${meta.title}」`, "🏅");
          const pct = percent();
          if (pct === 100) {
            setTimeout(() => showBadgeToast("全ミッション達成！準備完了です 🎉", "🎉"), 1600);
          }
        }
      });
    });
  }

  /* ---------------- Today-mission link opens its card ---------------- */
  function initTodayLink() {
    const link = document.getElementById("today-link");
    if (!link) return;
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (href && href.startsWith("#mission-")) {
        const id = href.slice(1);
        const card = document.getElementById(id);
        if (card) {
          document.querySelectorAll(".mission-card").forEach((c) => {
            c.setAttribute("data-open", c === card ? "true" : "false");
          });
          document.querySelectorAll(".mission-head").forEach((h) => {
            h.setAttribute("aria-expanded", h.closest(".mission-card").getAttribute("data-open"));
          });
        }
      }
    });
  }

  /* ---------------- Bottom nav active state ---------------- */
  function initBottomNavScrollSpy() {
    const navLinks = document.querySelectorAll(".bottom-nav a[data-nav]");
    if (!navLinks.length) return;
    const sections = [
      { id: "top", el: document.getElementById("top") },
      { id: "mission", el: document.getElementById("mission") },
      { id: "types", el: document.getElementById("types") },
      { id: "howto", el: document.getElementById("howto") },
      { id: "faq", el: document.getElementById("faq") },
    ].filter((s) => s.el);

    function onScroll() {
      const scrollPos = window.scrollY + window.innerHeight * 0.3;
      let current = sections[0];
      sections.forEach((s) => {
        if (s.el.offsetTop <= scrollPos) current = s;
      });
      navLinks.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("data-nav") === current.id);
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- Reveal on scroll ---------------- */
  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in-view"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => io.observe(el));
  }

  /* ---------------- Init ---------------- */
  document.addEventListener("DOMContentLoaded", () => {
    renderProgress();
    renderMissionCards();
    initAccordion();
    initCheckboxes();
    initTodayLink();
    initBottomNavScrollSpy();
    initReveal();
  });
})();
