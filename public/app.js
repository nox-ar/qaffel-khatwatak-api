(() => {
  "use strict";

  const STORE = "qaffel-khatwatak-v1";
  const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const WEEKDAYS = ["أحد","اثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
  const STRIDE_M = 184200 / 248650;
  const KCAL_PER_STEP = 8940 / 248650;

  const demoMonth = {
    1:10040,2:13740,3:10120,4:12880,5:10240,6:13700,7:10060,
    8:10420,9:14080,10:10040,11:10260,12:14181,13:10400,14:10800,
    15:5200,16:10200,17:4600,18:4300,19:4449,20:10840,21:6240,
    22:2960,23:10240,24:10120,25:11700,26:6840
  };

  const demo = {
    name: "عقيل",
    inviteCode: "QF-4829",
    goal: 10000,
    streak: 14,
    height: 174,
    weight: 72,
    today: 6840,
    todayDate: "2026-12-26",
    history: {},
    friendsDay: "today",
    statsTab: "compare",
    range: "week",
    monthOffset: 0,
    workoutType: "مشي سريع",
    workout: { running: false, elapsed: 24 * 60 + 18, steps: 2940, startedAt: 0, baseElapsed: 24 * 60 + 18, baseSteps: 2940 },
    friendsToday: [
      { id: "khalid", name: "خالد", steps: 9420, streak: 21, synced: "الآن", color: "#f59e0b", letter: "خ" },
      { id: "me", name: "عقيل", steps: 6840, streak: 14, synced: "الآن", color: "#3b82f6", letter: "ع", me: true },
      { id: "noura", name: "نورة", steps: 5160, streak: 8, synced: "قبل 3 دقائق", color: "#8b5cf6", letter: "ن" },
      { id: "fahad", name: "فهد", steps: 3280, streak: 5, synced: "قبل 12 دقيقة", color: "#ef4444", letter: "ف" }
    ],
    friendsYesterday: [
      { id: "me", name: "عقيل", steps: 11700, streak: 14, synced: "أمس", color: "#3b82f6", letter: "ع", me: true },
      { id: "khalid", name: "خالد", steps: 10840, streak: 21, synced: "أمس", color: "#f59e0b", letter: "خ" },
      { id: "fahad", name: "فهد", steps: 8420, streak: 5, synced: "أمس", color: "#ef4444", letter: "ف" },
      { id: "noura", name: "نورة", steps: 7150, streak: 8, synced: "أمس", color: "#8b5cf6", letter: "ن" }
    ],
    sessions: [
      { type: "مشي سريع", when: "اليوم", time: "00:24:18", steps: 2940, km: "2.18", kcal: 142 },
      { type: "جري", when: "أمس", time: "00:32:10", steps: 4680, km: "3.46", kcal: 286 },
      { type: "مشي عادي", when: "الخميس", time: "00:41:05", steps: 3920, km: "2.90", kcal: 178 }
    ],
    cheers: {},
    lastSync: "الآن",
    tab: "steps"
  };

  for (const [d, v] of Object.entries(demoMonth)) {
    demo.history["2026-12-" + String(d).padStart(2, "0")] = v;
  }
  const nov = [9800,12100,11040,8600,10440,13200,7600,10120,9900,11500,10880,6400,12340,10020,8700,11110,10500,9200,11840,7340,10220,10990,8450,12600,9700,10150,11300,6800,10480,9900];
  nov.forEach((v, i) => { demo.history["2026-11-" + String(i + 1).padStart(2, "0")] = v; });
  const oct = [8900,10200,9400,11100,7600,10800,9900,12100,8700,10400,9600,11300,7800,10050,10900,9200,11600,8400,10700,9900,11200,7300,10100,9800,10500,9100,11800,8600,10300,9700,8900];
  oct.forEach((v, i) => { demo.history["2026-10-" + String(i + 1).padStart(2, "0")] = v; });
  const sep = [7600,9100,8800,10200,6900,9700,8400,11000,7900,9300,8600,10100,7200,9500,9900,8100,10400,7700,9600,9000,10800,6800,9400,8700,9900,8200,10600,7500,9200,8800];
  sep.forEach((v, i) => { demo.history["2026-09-" + String(i + 1).padStart(2, "0")] = v; });

  let state = load();
  let preview = false;

  function localDateKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function freshState() {
    return {
      name: "أنا",
      inviteCode: "",
      deviceId: "",
      avatarColor: "#3b82f6",
      goal: 10000,
      streak: 0,
      height: 170,
      weight: 70,
      today: 0,
      todayDate: localDateKey(),
      history: {},
      friendsDay: "today",
      statsTab: "compare",
      range: "week",
      monthOffset: 0,
      workoutType: "مشي سريع",
      workout: { running: false, elapsed: 0, steps: 0, startedAt: 0, baseElapsed: 0, baseSteps: 0 },
      friendsToday: [],
      friendsYesterday: [],
      sessions: [],
      cheers: {},
      lastSync: "",
      tab: "steps"
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (!raw) return freshState();
      const saved = JSON.parse(raw);
      return Object.assign(freshState(), saved);
    } catch (e) {
      return freshState();
    }
  }
  function save() {
    if (preview) return;
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
  }

  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function kmOf(steps) { return steps * STRIDE_M / 1000; }
  function kcalOf(steps) {
    const w = Number(state.weight) || 72;
    return steps * KCAL_PER_STEP * (w / 72);
  }
  function minutesOf(steps) { return Math.max(0, Math.round(steps / 110)); }
  function floorsOf(steps) { return Math.max(0, Math.round(steps / 380)); }
  function paceOf(steps) {
    const km = kmOf(steps);
    const min = minutesOf(steps);
    if (km < 0.05) return "00:00";
    const pace = min / km;
    let m = Math.floor(pace);
    let s = Math.round((pace - m) * 60);
    if (s === 60) { m += 1; s = 0; }
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function parseKey(k) {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function dateKey(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDays(key, n) {
    const d = parseKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }
  function stepsOn(key) {
    if (key === state.todayDate) return state.today;
    return Number(state.history[key] || 0);
  }

  function ringSVG(size, stroke, pct, gid) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const p = clamp(pct, 0, 1);
    const dash = c * p;
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#9be7ff"/>' +
      '<stop offset="55%" stop-color="#38bdf8"/>' +
      '<stop offset="100%" stop-color="#3b82f6"/>' +
      '</linearGradient></defs>' +
      '<circle cx="' + (size/2) + '" cy="' + (size/2) + '" r="' + r + '" fill="none" stroke="rgba(125,211,252,0.10)" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + (size/2) + '" cy="' + (size/2) + '" r="' + r + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + (c - dash) + '" transform="rotate(-90 ' + (size/2) + ' ' + (size/2) + ')"/>' +
      '</svg>';
  }

  function icon(name) {
    const icons = {
      gear: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.4 13a7.7 7.7 0 0 0 .1-2l2-1.5-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.5a7.7 7.7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a7.6 7.6 0 0 0 1.7 1L11 21h4l.4-2.6a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.4-2.1-1.5zM13 15.2A3.2 3.2 0 1 1 13 8.8a3.2 3.2 0 0 1 0 6.4z"/></svg>',
      cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3.5v3M16 3.5v3M3.5 10h17"/></svg>',
      clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/></svg>',
      stairs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19h4v-4h4v-4h4V7h4"/></svg>',
      flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.2 2.2c.3 2.4-.6 3.8-1.8 5.2C9.2 8.8 8 10.2 8 12.6c0 .5.1 1 .2 1.4C7.4 13.2 7 12.2 7 11c-1.6 1.6-2.5 3.3-2.5 5.2A7.5 7.5 0 0 0 12 23a7.5 7.5 0 0 0 7.5-6.6c0-3.6-2.2-5.8-3.6-7.6-.8 1.6-1.8 2.3-1.8 2.3.4-2.8-.2-5.6-1.9-8.9z"/></svg>',
      pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="11" r="2"/></svg>',
      gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 16a8 8 0 1 1 14 0"/><path d="M12 16l4-5"/></svg>',
      share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="6" cy="12" r="2.2"/><circle cx="17" cy="6.5" r="2.2"/><circle cx="17" cy="17.5" r="2.2"/><path d="M8 11l7-3.4M8 13l7 3.4"/></svg>'
    };
    return icons[name] || "";
  }

  function lifetime() {
    let s = state.today;
    for (const [k, v] of Object.entries(state.history)) if (k !== state.todayDate) s += Number(v) || 0;
    return s;
  }
  function maxSteps() {
    let m = state.today;
    for (const v of Object.values(state.history)) m = Math.max(m, Number(v) || 0);
    return m;
  }
  function monthTotal(year, monthIndex) {
    let s = 0;
    const prefix = year + "-" + String(monthIndex + 1).padStart(2, "0");
    for (const [k, v] of Object.entries(state.history)) if (k.startsWith(prefix) && k !== state.todayDate) s += Number(v) || 0;
    if (state.todayDate.startsWith(prefix)) s += state.today;
    return s;
  }


  const RUCKUS_URL = "https://ruckusar.site";

  function ruckusAdHTML() {
    return '<aside class="ruckus-ad">' +
      '<img src="assets/ruckus-logo.png" alt="Ruckus" />' +
      '<div class="ruckus-copy"><span class="ad-pill">إعلان</span><p>انضم لمجتمعات الرياضة والألعاب وتحدّى غيرك في Ruckus</p></div>' +
      '<button class="ruckus-btn" type="button" data-ruckus="1">جرّب Ruckus</button>' +
    '</aside>';
  }

  function openExternalUrl(url) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.openExternalUrl === "function") {
        window.AndroidBridge.openExternalUrl(url);
        return;
      }
    } catch (e) {}
    window.open(url, "_blank", "noopener");
  }

  function bindRuckusAds(root) {
    (root || document).querySelectorAll("[data-ruckus]").forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openExternalUrl(RUCKUS_URL);
      };
    });
  }

  function showWorkoutAd() {
    const box = document.getElementById("workout-ad");
    if (!box) return;
    box.innerHTML = '<div class="workout-ad">' +
      '<button class="ad-close" id="ad-close" aria-label="إغلاق">✕</button>' +
      '<span class="ad-pill">إعلان</span>' +
      '<img src="assets/ruckus-logo.png" alt="Ruckus" />' +
      '<p>انضم لمجتمعات الرياضة والألعاب وتحدّى غيرك في Ruckus</p>' +
      '<button class="ruckus-btn" type="button" data-ruckus="1">جرّب Ruckus</button>' +
    '</div>';
    box.classList.add("open");
    box.setAttribute("aria-hidden", "false");
    document.getElementById("ad-close").onclick = () => hideWorkoutAd();
    box.onclick = (e) => { if (e.target === box) hideWorkoutAd(); };
    bindRuckusAds(box);
  }

  function hideWorkoutAd() {
    const box = document.getElementById("workout-ad");
    if (!box) return;
    box.classList.remove("open");
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = "";
  }

  function renderSteps() {
    const goal = state.goal || 10000;
    const steps = state.today;
    const pct = steps / goal;
    const recent = [1, 2, 3, 4].map((n) => {
      const key = addDays(state.todayDate, -n);
      const names = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
      return { label: n === 1 ? "أمس" : names[parseKey(key).getDay()], key };
    });

    const badges = [
      { cls: "gold", mark: "5K", cap: "5 آلاف", ok: maxSteps() >= 5000 },
      { cls: "silver", mark: "10K", cap: "10 آلاف", ok: maxSteps() >= 10000 },
      { cls: "cyan", mark: "7", cap: "سلسلة 7 أيام", ok: state.streak >= 7 },
      { cls: "bronze", mark: "100K", cap: "100 ألف", ok: lifetime() >= 100000 }
    ];

    document.getElementById("screen-steps").innerHTML =
      '<div class="topbar">' +
        '<div class="streak-pill" title="سلسلة الأيام"><span class="flame">🔥</span><span>' + fmt(state.streak) + '</span></div>' +
        '<div class="brand">قفّل خطواتك</div>' +
        '<button class="icon-btn" id="btn-settings" aria-label="الإعدادات">' + icon("gear") + '</button>' +
      '</div>' +
      '<div class="ring-wrap">' +
        ringSVG(318, 16, pct, "gMain") +
        '<div class="ring-center">' +
          '<div class="today-label"><span>اليوم</span>' + icon("cal") + '</div>' +
          '<div class="steps-num">' + fmt(steps) + '</div>' +
          '<button class="goal-pill" id="btn-goal">الهدف <b>' + fmt(goal) + '</b> خطوة</button>' +
        '</div>' +
      '</div>' +
      '<div class="metrics">' +
        '<div class="metric">' + icon("gauge") + '<div class="v">' + paceOf(steps) + '</div><div class="k">دقيقة/كم</div></div>' +
        '<div class="metric">' + icon("pin") + '<div class="v">' + kmOf(steps).toFixed(2) + '</div><div class="k">كم</div></div>' +
        '<div class="metric">' + icon("flame") + '<div class="v">' + fmt(kcalOf(steps)) + '</div><div class="k">ك.سعرة</div></div>' +
        '<div class="metric">' + icon("stairs") + '<div class="v">' + fmt(floorsOf(steps)) + '</div><div class="k">طابق</div></div>' +
        '<div class="metric">' + icon("clock") + '<div class="v">' + fmt(minutesOf(steps)) + '</div><div class="k">دقيقة</div></div>' +
      '</div>' +
      '<div class="days">' +
        recent.map((r, i) => {
          const v = stepsOn(r.key);
          return '<div class="day"><div class="name">' + r.label + '</div><div class="mini">' + ringSVG(78, 6.5, v / goal, "gm" + i) + '<span>' + fmt(v) + '</span></div></div>';
        }).join("") +
      '</div>' +
      '<div class="badges-card">' +
        '<div class="badges-head"><h2>الشارات</h2><button id="btn-badges">عرض الكل</button></div>' +
        '<div class="badge-row">' +
          badges.map(b => '<div class="badge"><div class="medal ' + b.cls + '" style="' + (b.ok ? "" : "filter:grayscale(.45);opacity:.72") + '"><span>' + b.mark + '</span></div><div class="cap">' + b.cap + '</div></div>').join("") +
        '</div>' +
      '</div>' +
      ruckusAdHTML();

    document.getElementById("btn-settings").onclick = () => openSettings();
    document.getElementById("btn-goal").onclick = () => openGoalPicker();
    document.getElementById("btn-badges").onclick = () => openBadges();
    bindRuckusAds(document.getElementById("screen-steps"));
  }

  function ranked(list) {
    return list.slice().sort((a, b) => b.steps - a.steps).map((f, i) => Object.assign({}, f, { rank: i + 1 }));
  }
  function medalFor(rank) {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return "";
  }

  function rankTitle() {
    ensureSelfOnBoard();
    const list = ranked(state.friendsDay === "yesterday" ? state.friendsYesterday : state.friendsToday);
    const me = list.find(f => f.me);
    const label = state.friendsDay === "yesterday" ? "ترتيبك أمس" : "ترتيبك اليوم";
    if (!me) return label;
    const names = { 1: "الأول", 2: "الثاني", 3: "الثالث", 4: "الرابع", 5: "الخامس" };
    return label + ": " + (names[me.rank] || String(me.rank));
  }

  function ensureSelfOnBoard() {
    if (preview) return;
    const letter = (state.name || "أ").trim().charAt(0) || "أ";
    const selfToday = { id: state.deviceId || "me", name: state.name, steps: state.today, streak: state.streak, synced: "الآن", color: state.avatarColor || "#3b82f6", letter, avatar: state.avatar || "", me: true };
    const yKey = addDays(state.todayDate, -1);
    const selfY = Object.assign({}, selfToday, { steps: stepsOn(yKey), synced: "أمس" });
    if (!state.friendsToday.some(f => f.me)) state.friendsToday = [selfToday].concat(state.friendsToday || []);
    else state.friendsToday.forEach(f => { if (f.me) { f.steps = state.today; f.name = state.name; f.streak = state.streak; } });
    if (!state.friendsYesterday.some(f => f.me)) state.friendsYesterday = [selfY].concat(state.friendsYesterday || []);
  }


  function openProfileEditor() {
    let picked = state.avatar || "";
    const letter = (state.name || "أ").trim().charAt(0) || "أ";
    openModal(
      '<h3>الاسم والصورة</h3>' +
      '<div class="pf-edit"><button type="button" class="pf-photo" id="pf-photo" style="background:' + (state.avatarColor || "#2563eb") + '">' +
        '<img id="pf-img" alt="" style="display:' + (picked ? "block" : "none") + '"' + (picked ? ' src="' + picked + '"' : "") + '>' +
        '<span id="pf-letter" style="display:' + (picked ? "none" : "block") + '">' + letter + '</span><i>✎</i></button>' +
      '<input type="file" id="pf-file" accept="image/*" style="display:none">' +
      '<input id="pf-name" maxlength="40" value="' + state.name + '" placeholder="اسمك">' +
      '<input id="pf-user" maxlength="30" autocomplete="username" value="' + (state.username || "") + '" placeholder="يوزر الحساب">' +
      '<input id="pf-pass" type="password" autocomplete="current-password" placeholder="كلمة المرور">' +
      '<div class="row-btns"><button class="btn ghost" id="pf-login">تسجيل دخول</button><button class="btn ghost" id="pf-register">إنشاء حساب</button></div></div>' +
      '<div class="row-btns"><button class="btn ghost" id="pf-cancel">إلغاء</button><button class="btn" id="pf-save">حفظ</button></div>'
    );
    const file = document.getElementById("pf-file");
    document.getElementById("pf-photo").onclick = function () { file.click(); };
    file.onchange = function () {
      const f = file.files && file.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          const c = document.createElement("canvas"); c.width = c.height = 256;
          const x = c.getContext("2d"); const s = Math.min(img.width, img.height);
          x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
          picked = c.toDataURL("image/jpeg", 0.82);
          const im = document.getElementById("pf-img"); im.src = picked; im.style.display = "block";
          document.getElementById("pf-letter").style.display = "none";
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
    };
    async function auth(path, okMsg) {
      const username = document.getElementById("pf-user").value.trim();
      const password = document.getElementById("pf-pass").value;
      if (!username || !password) { toast("اكتب اليوزر وكلمة المرور"); return; }
      try {
        const r = await fetch(apiBase() + path, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password, deviceId: state.deviceId, name: state.name, avatar: picked }) });
        const d = await r.json();
        if (!d.ok) { toast(d.error === "username taken" ? "اليوزر مأخوذ" : d.error === "wrong password" ? "كلمة المرور غلط" : d.error === "user not found" ? "اليوزر مو موجود، أنشئ حساب" : "ما ضبط، حاول مرة ثانية"); return; }
        state.username = username;
        if (d.user) { state.deviceId = d.user.deviceId; state.inviteCode = d.user.inviteCode; if (d.user.name) state.name = d.user.name; if (d.user.avatar) state.avatar = d.user.avatar; }
        save(); closeModal(); renderFriends(); syncFriends();
        toast(okMsg);
      } catch (e) { toast("ما وصل للسيرفر، حاول مرة ثانية"); }
    }
    document.getElementById("pf-register").onclick = function () { auth("/api/auth/register", "انشأ حسابك وانحفظ"); };
    document.getElementById("pf-login").onclick = function () { auth("/api/auth/login", "سجلت دخولك"); };
    document.getElementById("pf-cancel").onclick = closeModal;
    document.getElementById("pf-save").onclick = function () {
      state.name = document.getElementById("pf-name").value.trim() || state.name;
      state.avatar = picked;
      [state.friendsToday, state.friendsYesterday].forEach(list => list.forEach(f => { if (f.me) { f.name = state.name; f.avatar = state.avatar; } }));
      save(); closeModal(); renderFriends(); syncFriends();
      toast("انحفظ اسمك وصورتك");
    };
  }

  function renderFriends() {
    ensureSelfOnBoard();
    const list = ranked(state.friendsDay === "yesterday" ? state.friendsYesterday : state.friendsToday);
    const myLetter = (state.name || "أ").trim().charAt(0) || "أ";
    document.getElementById("screen-friends").innerHTML =
      '<div class="fr-head">' +
        '<button class="fr-bell" id="sync-chip" aria-label="مزامنة"><svg width="26" height="26" viewBox="0 0 24 24" fill="#cbd5e1"><path d="M12 22c1.2 0 2.2-1 2.2-2.2H9.8C9.8 21 10.8 22 12 22zm7-6v-5c0-3.1-1.6-5.6-4.5-6.3V4a2.5 2.5 0 0 0-5 0v.7C6.6 5.4 5 7.9 5 11v5l-2 2v1h18v-1l-2-2z"/></svg></button>' +
        '<button class="fr-profile" id="btn-profile"><span class="fr-myavatar" style="background:' + (state.avatarColor || "#2563eb") + '">' + (state.avatar ? '<img src="' + state.avatar + '" alt="">' : myLetter) + '<i class="fr-pen">✎</i></span><span class="fr-ptext"><b>' + state.name + '</b><small>تغيير الاسم والصورة</small></span></button>' +
      '</div>' +
      '<div class="fr-toprow">' +
        '<div class="count-pill"><svg width="24" height="24" viewBox="0 0 24 24" fill="#38bdf8"><circle cx="9" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c.5-3.4 2.8-5 6-5s5.5 1.6 6 5H3zm13.5.2c-.2-2.4-1.2-4.2-3-5.3 2.9.2 4.8 1.8 5.3 5.1l-2.3.2z"/></svg><span>الأصدقاء</span><span class="n">' + list.length + '</span></div>' +
        '<div class="fr-runner">🏃</div>' +
        '<button class="plus-btn" id="btn-add" aria-label="إضافة صديق">+</button>' +
      '</div>' +
      '<div class="seg" id="friends-seg">' +
        '<button data-day="today" class="' + (state.friendsDay === "today" ? "on" : "") + '">اليوم</button>' +
        '<button data-day="yesterday" class="' + (state.friendsDay === "yesterday" ? "on" : "") + '">أمس</button>' +
      '</div>' +
      '<button class="invite" id="btn-invite">' +
        '<span class="invite-link">🔗</span><span>دعوة أصدقاء</span>' +
        '<span class="side">' + icon("share") + '</span>' +
      '</button>' +
      '<div class="board">' +
        list.map(f =>
          '<article class="friend ' + (f.me ? "me" : "") + '">' +
            '<div class="rank">' + (medalFor(f.rank) ? '<span class="medal">' + medalFor(f.rank) + '</span>' : '<span class="ranknum">' + f.rank + '</span>') + '</div>' +
            '<div class="avatar" style="background:' + f.color + '">' + (f.avatar ? '<img src="' + f.avatar + '" alt="">' : f.letter) + '<i class="dot"></i></div>' +
            '<div class="fmeta">' +
              '<div class="fname">' + (f.me ? '<span class="you">أنت</span>' : '<span class="streak-mini"><span>' + f.streak + '</span><span class="flame">🔥</span></span>') + '<b>' + f.name + '</b></div>' +
              '<div class="fsteps"><b>' + fmt(f.steps) + '</b> <span>خطوة</span></div>' +
            '</div>' +
            (f.me ? '' : '<div class="fsync">' + (f.synced || "") + '</div><button class="cheer" data-cheer="' + f.id + '" aria-label="تشجيع"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.8"><path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12z"/></svg></button>') +
          '</article>'
        ).join("") +
      '</div>' +
      '<div class="friend-note">' +
        '<h3>' + rankTitle() + '</h3>' +
        '<p>الخطوات بينكم تتحدث أول ما تفتح التطبيق أو تدخل قائمة الأصدقاء</p>' +
        '<div class="code-inline">' + state.inviteCode + '</div>' +
      '</div>' +
      ruckusAdHTML();

    document.getElementById("btn-add").onclick = () => openAddFriend();
    const bp=document.getElementById("btn-profile"); if(bp) bp.onclick=openProfileEditor;
    bindRuckusAds(document.getElementById("screen-friends"));
    const chip = document.getElementById("sync-chip");
    if (chip) chip.onclick = () => syncFriends();
    document.getElementById("btn-invite").onclick = () => {
      const text = "أضفني في قفّل خطواتك بضغطة: https://qaffel-khatwatak-api.onrender.com/ui/?add=" + (state.inviteCode || "");
      try {
        if (window.AndroidBridge && typeof window.AndroidBridge.shareInvite === "function") {
          window.AndroidBridge.shareInvite(text);
          return;
        }
      } catch (e) {}
      openInvite();
    };
    document.querySelectorAll("#friends-seg button").forEach(b => {
      b.onclick = () => { state.friendsDay = b.dataset.day; save(); renderFriends(); };
    });
    document.querySelectorAll("[data-cheer]").forEach(b => {
      b.onclick = () => {
        const id = b.dataset.cheer;
        state.cheers[id] = (state.cheers[id] || 0) + 1;
        save();
        const person = (state.friendsDay === "yesterday" ? state.friendsYesterday : state.friendsToday).find(f => f.id === id);
        sendCheer(person);
        toast("وصل التشجيع 👏");
      };
    });
  }

  function weekSeries() {
    const today = parseKey(state.todayDate);
    const dow = today.getDay();
    const start = addDays(state.todayDate, -dow);
    const labels = ["أحد","اثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
    const out = [];
    for (let i = 0; i < 7; i++) {
      const key = addDays(start, i);
      const future = key > state.todayDate;
      out.push({
        key,
        label: key === state.todayDate ? "اليوم" : labels[i],
        steps: future ? 0 : stepsOn(key),
        future
      });
    }
    return out;
  }

  function hourlySeries() {
    const total = state.today;
    const weights = [0,0,0,0,0,0.02,0.06,0.12,0.1,0.08,0.07,0.09,0.11,0.08,0.07,0.06,0.05,0.04,0.03,0.02,0,0,0,0];
    const sumW = weights.reduce((a, b) => a + b, 0);
    const labels = ["12ص","","","","","6ص","","","9ص","","","12م","","","3م","","","6م","","","9م","","",""];
    return weights.map((w, h) => ({ label: labels[h] || "", steps: Math.round(total * w / sumW) }));
  }

  function renderStats() {
    const el = document.getElementById("screen-stats");
    if (state.statsTab === "log") {
      el.innerHTML = monthlyHTML();
      bindMonthly();
    } else {
      el.innerHTML = weeklyHTML();
      bindWeekly();
    }
  }

  function weeklyHTML() {
    const goal = state.goal || 10000;
    const week = weekSeries();
    const counted = week.filter(d => !d.future);
    const avg = counted.length ? Math.round(counted.reduce((a, d) => a + d.steps, 0) / counted.length) : 0;
    const maxScale = 15000;
    const remain = Math.max(0, goal - state.today);
    const insightTitle = remain > 0 ? "🚀 قريب تقفّل هدفك اليوم" : "🚀 قفّلت هدفك اليوم";
    const insightText = remain > 0
      ? "باقي لك " + fmt(remain) + " خطوة وتكمّل الـ " + fmt(goal) + "!"
      : "وصلت " + fmt(state.today) + " خطوة، هدف اليوم مقفول.";

    const thisWeek = counted.reduce((a, d) => a + d.steps, 0);
    const prevStart = addDays(week[0].key, -7);
    let lastWeek = 0;
    for (let i = 0; i < 7; i++) lastWeek += stepsOn(addDays(prevStart, i));
    const delta = lastWeek ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : 0;
    const deltaTxt = (delta > 0 ? "+" : "") + delta + "%";

    const dayMode = state.range === "day";
    const series = dayMode ? hourlySeries() : week;
    const scale = dayMode ? Math.max(800, ...series.map(s => s.steps)) * 1.2 : maxScale;

    return '<div class="subtabs">' +
        '<button data-stats="compare" class="on">مقارنة</button>' +
        '<button data-stats="log">السجل</button>' +
      '</div>' +
      '<h1 class="page-title">ملخص النشاط</h1>' +
      '<div class="insight"><h3>' + insightTitle + '</h3><p>' + insightText + '</p></div>' +
      '<div class="chart-card">' +
        '<div class="seg" id="range-seg">' +
          '<button data-range="week" class="' + (state.range === "week" ? "on" : "") + '">أسبوع</button>' +
          '<button data-range="day" class="' + (state.range === "day" ? "on" : "") + '">اليوم</button>' +
        '</div>' +
        '<div class="avg">' +
          '<div class="lbl">' + (dayMode ? "خطوات اليوم" : "المتوسط") + '</div>' +
          '<div><span class="num">' + fmt(dayMode ? state.today : avg) + '</span><span class="unit">خطوة</span></div>' +
        '</div>' +
        '<div class="bars">' +
          (dayMode ? "" :
            '<div class="gridline" style="bottom: calc(22px + (100% - 22px) * ' + (10000 / maxScale) + ')"><span>10,000</span></div>' +
            '<div class="gridline" style="bottom: calc(22px + (100% - 22px) * ' + (5000 / maxScale) + ')"><span>5,000</span></div>' +
            '<div class="gridline" style="bottom: 22px; border-top-style: solid;"><span>0</span></div>') +
          '<div class="base"></div>' +
          '<div class="bar-cols">' +
            series.map(d => {
              const h = clamp(d.steps / scale, 0, 1) * 100;
              const star = !dayMode && d.steps >= goal;
              return '<div class="bar-col"><div class="bar" style="height:' + h + '%">' + (star ? '<span class="star">★</span>' : "") + '</div><div class="x">' + d.label + '</div></div>';
            }).join("") +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="compare-card">' +
        '<h2>مقارنة النشاط</h2>' +
        '<div class="cmp-grid">' +
          '<div class="cmp-box"><div class="lbl">الأسبوع الماضي</div><div class="num">' + fmt(lastWeek) + '</div></div>' +
          '<div class="delta" dir="ltr">' + deltaTxt + '</div>' +
          '<div class="cmp-box"><div class="lbl">هذا الأسبوع</div><div class="num">' + fmt(thisWeek) + '</div></div>' +
        '</div>' +
        '<div class="cmp-note">' + (delta >= 0 ? "نشاطك هذا الأسبوع أعلى من الأسبوع اللي قبله" : "الأسبوع الماضي كان أعلى، وتقدر تعوّض اليوم") + '</div>' +
      '</div>';
  }

  function bindWeekly() {
    document.querySelectorAll("[data-stats]").forEach(b => {
      b.onclick = () => { state.statsTab = b.dataset.stats; save(); renderStats(); };
    });
    document.querySelectorAll("#range-seg button").forEach(b => {
      b.onclick = () => { state.range = b.dataset.range; save(); renderStats(); };
    });
  }

  function viewedMonth() {
    const base = parseKey(state.todayDate);
    const d = new Date(base.getFullYear(), base.getMonth() + state.monthOffset, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  }

  function monthlyHTML() {
    const { y, m } = viewedMonth();
    const goal = state.goal || 10000;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstDow = new Date(y, m, 1).getDay();
    let total = 0, hit = 0;
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push('<div class="cell empty"></div>');
    for (let d = 1; d <= daysInMonth; d++) {
      const key = y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      const future = key > state.todayDate;
      const v = future ? 0 : stepsOn(key);
      if (!future) { total += v; if (v >= goal) hit++; }
      const cls = future ? "future" : (v >= goal ? "hit" : "miss");
      const today = key === state.todayDate ? " today" : "";
      cells.push('<div class="cell ' + cls + today + '"><div class="d">' + d + '</div><div class="s">' + (future ? "—" : fmt(v)) + '</div></div>');
    }

    const months = [];
    for (let off = 3; off >= 0; off--) {
      const dt = new Date(y, m - off, 1);
      months.push({ label: MONTHS[dt.getMonth()], total: monthTotal(dt.getFullYear(), dt.getMonth()), current: off === 0 });
    }
    const maxM = Math.max(1, ...months.map(x => x.total));

    return '<div class="subtabs">' +
        '<button data-stats="compare">مقارنة</button>' +
        '<button data-stats="log" class="on">السجل</button>' +
      '</div>' +
      '<div class="title-row">' +
        '<h1>إحصائيات الخطوات الشهرية</h1>' +
        '<span class="free-pill">مجاني بالكامل 🔓</span>' +
      '</div>' +
      '<div class="month-nav">' +
        '<button id="month-next" aria-label="الشهر التالي">‹</button>' +
        '<b>' + MONTHS[m] + ' ' + y + '</b>' +
        '<button id="month-prev" aria-label="الشهر السابق">›</button>' +
      '</div>' +
      '<div class="totals">' +
        '<div class="total"><div class="lbl">إجمالي الخطوات</div><div class="num">' + fmt(total) + ' <small>خطوة</small></div></div>' +
        '<div class="total"><div class="lbl">المسافة</div><div class="num">' + kmOf(total).toFixed(1) + ' <small>كم</small></div></div>' +
        '<div class="total"><div class="lbl">السعرات</div><div class="num">' + fmt(kcalOf(total)) + ' <small>سعرة</small></div></div>' +
        '<div class="total"><div class="lbl">أيام الهدف</div><div class="num">' + fmt(hit) + ' <small>يوم مقفّل</small></div></div>' +
      '</div>' +
      '<div class="cal-card">' +
        '<div class="cal-head">' + WEEKDAYS.map(w => '<span>' + w + '</span>').join("") + '</div>' +
        '<div class="cal-grid">' + cells.join("") + '</div>' +
      '</div>' +
      '<div class="month-card month-bars">' +
        '<h3>مقارنة الأشهر</h3>' +
        '<div class="mbars">' +
          months.map(x => '<div class="mbar"><b>' + (x.total ? fmt(Math.round(x.total / 1000)) + "K" : "—") + '</b><i style="height:' + Math.max(6, (x.total / maxM) * 68) + 'px;' + (x.current ? "" : "opacity:.72") + '"></i><span>' + x.label + '</span></div>').join("") +
        '</div>' +
      '</div>';
  }

  function bindMonthly() {
    document.querySelectorAll("[data-stats]").forEach(b => {
      b.onclick = () => { state.statsTab = b.dataset.stats; save(); renderStats(); };
    });
    document.getElementById("month-prev").onclick = () => { state.monthOffset -= 1; renderStats(); };
    document.getElementById("month-next").onclick = () => {
      if (state.monthOffset < 0) state.monthOffset += 1;
      renderStats();
    };
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map(n => String(n).padStart(2, "0")).join(":");
  }

  function renderWorkouts() {
    const w = state.workout;
    const km = kmOf(w.steps);
    const kcal = kcalOf(w.steps);
    const status = w.running ? "التمرين شغال" : (w.elapsed > 0 ? "التمرين متوقف مؤقتًا" : "جاهز تبدأ");
    document.getElementById("screen-workouts").innerHTML =
      '<h1 class="work-title">تمارين المشي والجري</h1>' +
      '<div class="pills" id="type-pills">' +
        ["مشي سريع","جري","مشي عادي"].map(t => '<button data-type="' + t + '" class="' + (state.workoutType === t ? "on" : "") + '">' + t + '</button>').join("") +
      '</div>' +
      '<div class="workout-card">' +
        '<div class="w-status">' + status + ' · ' + state.workoutType + '</div>' +
        '<div class="w-timer" id="w-timer">' + fmtTime(w.elapsed) + '</div>' +
        '<div class="w-steps">' + fmt(w.steps) + ' <span>خطوة</span></div>' +
        '<div class="w-metrics">' +
          '<div><b>' + km.toFixed(2) + '</b><span>كم</span></div>' +
          '<div><b>' + fmt(kcal) + '</b><span>سعرة</span></div>' +
          '<div><b>' + paceOf(w.steps) + '</b><span>دقيقة/كم</span></div>' +
        '</div>' +
        '<div class="w-actions">' +
          '<button class="primary" id="w-start">' + (w.running ? "شغال" : (w.elapsed ? "استئناف" : "ابدأ")) + '</button>' +
          '<button id="w-pause">إيقاف مؤقت</button>' +
          '<button class="danger" id="w-stop">إنهاء</button>' +
        '</div>' +
      '</div>' +
      '<div class="sessions-card">' +
        '<h2>آخر التمارين</h2>' +
        state.sessions.map(s =>
          '<div class="session">' +
            '<div><div class="t">' + s.type + '</div><div class="m">' + s.when + ' · ' + s.time + '</div></div>' +
            '<div class="r"><b>' + fmt(s.steps) + ' خطوة</b><span>' + kmOf(s.steps).toFixed(2) + ' كم · ' + fmt(kcalOf(s.steps)) + ' سعرة</span></div>' +
          '</div>'
        ).join("") +
      '</div>';

    document.querySelectorAll("#type-pills button").forEach(b => {
      b.onclick = () => { state.workoutType = b.dataset.type; save(); renderWorkouts(); };
    });
    document.getElementById("w-start").onclick = () => startWorkout();
    document.getElementById("w-pause").onclick = () => pauseWorkout();
    document.getElementById("w-stop").onclick = () => stopWorkout();
  }

  let tick = null;
  function startWorkout() {
    const w = state.workout;
    if (w.running) return;
    w.running = true;
    w.startedAt = Date.now();
    w.baseElapsed = w.elapsed;
    w.baseSteps = w.steps;
    save();
    renderWorkouts();
    ensureTick();
    nativeCall("startWorkout", state.workoutType);
  }
  function pauseWorkout() {
    const w = state.workout;
    if (!w.running) return;
    w.elapsed = w.baseElapsed + (Date.now() - w.startedAt) / 1000;
    w.running = false;
    save();
    renderWorkouts();
    nativeCall("pauseWorkout");
  }
  function stopWorkout() {
    const w = state.workout;
    if (w.running) w.elapsed = w.baseElapsed + (Date.now() - w.startedAt) / 1000;
    if (w.elapsed >= 30 && w.steps > 0) {
      state.sessions.unshift({
        type: state.workoutType,
        when: "اليوم",
        time: fmtTime(w.elapsed),
        steps: w.steps,
        km: kmOf(w.steps).toFixed(2),
        kcal: Math.round(kcalOf(w.steps))
      });
      state.sessions = state.sessions.slice(0, 6);
    }
    state.workout = { running: false, elapsed: 0, steps: 0, startedAt: 0, baseElapsed: 0, baseSteps: 0 };
    save();
    renderWorkouts();
    nativeCall("stopWorkout");
    showWorkoutAd();
  }
  function ensureTick() {
    if (tick) return;
    tick = setInterval(() => {
      const w = state.workout;
      if (!w.running || preview) return;
      w.elapsed = w.baseElapsed + (Date.now() - w.startedAt) / 1000;
      const t = document.getElementById("w-timer");
      if (t) t.textContent = fmtTime(w.elapsed);
    }, 500);
  }

  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.dataset.screen === tab));
    document.querySelectorAll(".nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    if (tab === "steps") renderSteps();
    if (tab === "friends") { renderFriends(); syncFriends(); }
    if (tab === "stats") renderStats();
    if (tab === "workouts") renderWorkouts();
  }

  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._id);
    toast._id = setTimeout(() => t.classList.remove("show"), 1600);
  }

  function closeModal() {
    const m = document.getElementById("modal");
    m.classList.remove("open");
    m.innerHTML = "";
  }
  function openModal(html) {
    const m = document.getElementById("modal");
    m.innerHTML = '<div class="modal">' + html + '</div>';
    m.classList.add("open");
    m.onclick = (e) => { if (e.target === m) closeModal(); };
  }


  function openGoalPicker() {
    const goals = [];
    for (let g = 1000; g <= 15000; g += 500) goals.push(g);
    openModal(
      '<h3 style="text-align:center">اختر هدفك اليومي</h3>' +
      '<div class="goal-wheel" id="goal-wheel">' +
        goals.map(g => '<div class="goal-opt" data-goal="' + g + '">' + fmt(g) + ' خطوة</div>').join("") +
      '</div>' +
      '<p class="hint">الستريك ينحسب بس إذا حققت هدفك</p>' +
      '<div class="row">' +
        '<button id="goal-cancel">إلغاء</button>' +
        '<button class="primary" id="goal-save">تم</button>' +
      '</div>');
    const wheel = document.getElementById("goal-wheel");
    const opts = Array.from(wheel.children);
    const current = goals.reduce((a, b) => Math.abs(b - state.goal) < Math.abs(a - state.goal) ? b : a, goals[0]);
    const idx = goals.indexOf(current);
    requestAnimationFrame(() => { wheel.scrollTop = idx * 48; markGoal(); });
    function markGoal() {
      const i = Math.round(wheel.scrollTop / 48);
      opts.forEach((el, j) => el.classList.toggle("on", j === i));
    }
    wheel.onscroll = markGoal;
    opts.forEach((el, j) => { el.onclick = () => wheel.scrollTo({ top: j * 48, behavior: "smooth" }); });
    document.getElementById("goal-cancel").onclick = closeModal;
    document.getElementById("goal-save").onclick = () => {
      const i = Math.min(goals.length - 1, Math.max(0, Math.round(wheel.scrollTop / 48)));
      state.goal = goals[i];
      recomputeStreak();
      save();
      closeModal();
      setTab(state.tab);
      toast("هدفك اليومي " + fmt(state.goal) + " خطوة");
      syncFriends();
    };
  }

  function openSettings(focus) {
    openModal(
      '<h3>الإعدادات</h3>' +
      '<label>الاسم</label>' +
      '<input id="in-name" value="' + state.name + '" />' +
      '<label>الهدف اليومي (خطوة)</label>' +
      '<input id="in-goal" type="number" inputmode="numeric" value="' + state.goal + '" />' +
      '<label>الطول (سم)</label>' +
      '<input id="in-height" type="number" inputmode="numeric" value="' + state.height + '" />' +
      '<label>الوزن (كجم)</label>' +
      '<input id="in-weight" type="number" inputmode="numeric" value="' + state.weight + '" />' +
      '<div class="row">' +
        '<button id="set-cancel">إلغاء</button>' +
        '<button class="primary" id="set-save">حفظ</button>' +
      '</div>');
    document.getElementById("set-cancel").onclick = closeModal;
    document.getElementById("set-save").onclick = () => {
      state.name = document.getElementById("in-name").value.trim() || state.name;
      state.goal = clamp(Number(document.getElementById("in-goal").value) || state.goal, 1000, 50000);
      state.height = clamp(Number(document.getElementById("in-height").value) || state.height, 100, 230);
      state.weight = clamp(Number(document.getElementById("in-weight").value) || state.weight, 30, 250);
      [state.friendsToday, state.friendsYesterday].forEach(list => list.forEach(f => { if (f.me) f.name = state.name; }));
      save();
      closeModal();
      setTab(state.tab);
      toast("تم حفظ الإعدادات");
    };
    if (focus === "goal") setTimeout(() => { const el = document.getElementById("in-goal"); if (el) el.focus(); }, 30);
  }

  function openAddFriend() {
    openModal(
      '<h3>إضافة صديق</h3>' +
      '<p class="hint">اكتب كود صديقك، أو شارك كودك معه</p>' +
      '<label>كود الصديق</label>' +
      '<input id="in-code" placeholder="QF-0000" dir="ltr" style="text-align:center" />' +
      '<div class="code">' + state.inviteCode + '</div>' +
      '<p class="hint">كود دعوتك</p>' +
      '<div class="row">' +
        '<button id="add-cancel">إلغاء</button>' +
        '<button class="primary" id="add-save">إضافة</button>' +
      '</div>');
    document.getElementById("add-cancel").onclick = closeModal;
    document.getElementById("add-save").onclick = async () => {
      const code = document.getElementById("in-code").value.trim().toUpperCase();
      if (!/^QF-\d{4}$/.test(code)) { toast("الكود يكون مثل QF-4829"); return; }
      await addFriendByCode(code);
      closeModal();
    };
  }

  function openInvite() {
    openModal(
      '<h3>دعوة أصدقاء</h3>' +
      '<p class="hint">شارك كودك وخله يضيفك في قفّل خطواتك</p>' +
      '<div class="code">' + state.inviteCode + '</div>' +
      '<div class="row">' +
        '<button id="inv-copy">نسخ الكود</button>' +
        '<button class="primary" id="inv-share">مشاركة</button>' +
      '</div>');
    document.getElementById("inv-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(state.inviteCode); toast("تم نسخ الكود"); }
      catch (e) { toast(state.inviteCode); }
    };
    document.getElementById("inv-share").onclick = async () => {
      const text = "أضفني في قفّل خطواتك بضغطة: https://qaffel-khatwatak-api.onrender.com/ui/?add=" + state.inviteCode;
      try {
        if (window.AndroidBridge && typeof window.AndroidBridge.shareInvite === "function") {
          window.AndroidBridge.shareInvite(text);
          return;
        }
      } catch (e) {}
      if (navigator.share) {
        try { await navigator.share({ title: "قفّل خطواتك", text }); } catch (e) {}
      } else {
        try { await navigator.clipboard.writeText(text); toast("تم نسخ الدعوة"); }
        catch (e) { toast(state.inviteCode); }
      }
    };
  }

  function openBadges() {
    const items = [
      ["gold", "5K", "5 آلاف"],
      ["silver", "10K", "10 آلاف"],
      ["cyan", "7", "سلسلة 7 أيام"],
      ["bronze", "100K", "100 ألف"],
      ["gold", "20K", "20 ألف"],
      ["silver", "14", "سلسلة 14 يوم"],
      ["cyan", "50K", "50 ألف"],
      ["bronze", "250K", "250 ألف"]
    ];
    openModal(
      '<h3>كل الشارات</h3>' +
      '<p class="hint">كل الشارات مفتوحة ومجانية، بدون اشتراك</p>' +
      '<div class="badge-grid">' +
        items.map(([cls, mark, cap]) => '<div class="badge"><div class="medal ' + cls + '"><span>' + mark + '</span></div><div class="cap">' + cap + '</div></div>').join("") +
      '</div>' +
      '<div class="row"><button class="primary" id="badges-close">تم</button></div>');
    document.getElementById("badges-close").onclick = closeModal;
  }

  function nativeCall(method) {
    const args = Array.prototype.slice.call(arguments, 1);
    try {
      const b = window.StepBridge;
      if (b && typeof b[method] === "function") return b[method].apply(b, args);
    } catch (e) {}
    return undefined;
  }

  function apiBase() {
    if (window.QAFFEL_API_BASE) return window.QAFFEL_API_BASE;
    return "https://qaffel-khatwatak-api.onrender.com";
  }

  function ensureDeviceId() {
    if (state.deviceId) return state.deviceId;
    let id = "";
    try { id = localStorage.getItem("qaffel-device-id") || ""; } catch (e) {}
    if (!id) {
      id = "d-" + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(16) + Math.random().toString(16).slice(2)));
      try { localStorage.setItem("qaffel-device-id", id); } catch (e) {}
    }
    state.deviceId = id;
    return id;
  }

  function rolloverIfNeeded() {
    if (preview) return;
    const today = localDateKey();
    if (state.todayDate && state.todayDate !== today) {
      state.history[state.todayDate] = state.today;
      state.todayDate = today;
      state.today = Number(state.history[today] || 0);
    } else if (!state.todayDate) {
      state.todayDate = today;
    }
  }

  function recomputeStreak() {
    if (preview) return;
    const goal = state.goal || 10000;
    let streak = 0;
    let key = state.todayDate;
    if (stepsOn(key) < goal) key = addDays(key, -1);
    for (let i = 0; i < 400; i++) {
      if (stepsOn(key) >= goal) { streak++; key = addDays(key, -1); }
      else break;
    }
    state.streak = streak;
  }

  async function registerUser() {
    if (preview) return;
    ensureDeviceId();
    const base = apiBase();
    try {
      const res = await fetch(base.replace(/\/$/, "") + "/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: state.deviceId,
          name: state.name,
          avatarColor: state.avatarColor || "#3b82f6",
          avatar: state.avatar || "",
          goal: state.goal
        })
      });
      if (!res.ok) throw new Error("register " + res.status);
      const data = await res.json();
      if (data.user && data.user.inviteCode) state.inviteCode = data.user.inviteCode;
      save();
    } catch (e) {}
  }

  async function syncFriends() {
    const chip = document.getElementById("sync-chip");
    if (preview) {
      if (chip) chip.textContent = "متزامن تلقائيًا ✓";
      return { ok: true, demo: true };
    }
    rolloverIfNeeded();
    recomputeStreak();
    ensureDeviceId();
    const base = apiBase();
    try {
      if (chip) chip.textContent = "جاري المزامنة…";
      if (!state.inviteCode) await registerUser();
      const yKey = addDays(state.todayDate, -1);
      const res = await fetch(base.replace(/\/$/, "") + "/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: state.deviceId,
          name: state.name,
          avatarColor: state.avatarColor || "#3b82f6",
          avatar: state.avatar || "",
          goal: state.goal,
          date: state.todayDate,
          todaySteps: state.today,
          yesterdaySteps: stepsOn(yKey),
          streak: state.streak
        })
      });
      if (!res.ok) throw new Error("sync " + res.status);
      const data = await res.json();
      if (data.user && data.user.inviteCode) state.inviteCode = data.user.inviteCode;
      applyFriendsPayload(data.leaderboard || data);
      save();
      const chip2 = document.getElementById("sync-chip");
      if (chip2) chip2.textContent = "متزامن تلقائيًا ✓";
      return { ok: true };
    } catch (e) {
      const chip3 = document.getElementById("sync-chip");
      if (chip3) chip3.textContent = "تعذرت المزامنة";
      return { ok: false, error: String(e) };
    }
  }

  async function pushSteps() {
    if (preview) return;
    return syncFriends();
  }

  async function addFriendByCode(code) {
    if (preview) {
      toast("تم إرسال طلب الصداقة");
      return;
    }
    ensureDeviceId();
    const base = apiBase();
    try {
      if (!state.inviteCode) await registerUser();
      const res = await fetch(base.replace(/\/$/, "") + "/api/friends/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: state.deviceId, inviteCode: code, date: state.todayDate })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        applyFriendsPayload(data.leaderboard || data);
        if (state.tab === "friends") renderFriends();
        toast("تمت إضافة الصديق");
        return;
      }
      toast(data.error === "invite code not found" ? "الكود غير موجود" : "تعذرت إضافة الصديق");
    } catch (e) {
      toast("تعذرت إضافة الصديق");
    }
  }

  async function sendCheer(friend) {
    if (preview || !friend || friend.me) return;
    const code = friend.code;
    if (!code) return;
    try {
      await fetch(apiBase().replace(/\/$/, "") + "/api/friends/cheer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: state.deviceId, friendCode: code })
      });
    } catch (e) {}
  }

  function applyFriendsPayload(data) {
    if (!data) return;
    const mapList = (arr) => (arr || []).map(f => ({
      id: f.id || f.code || f.name,
      code: f.code || "",
      name: f.name,
      steps: Number(f.steps) || 0,
      streak: Number(f.streak) || 0,
      synced: f.synced || f.lastSynced || "الآن",
      color: f.color || "#3b82f6",
      letter: (f.name || "؟").trim().charAt(0),
      avatar: f.avatar || "",
      me: !!f.me || f.code === state.inviteCode
    }));
    if (Array.isArray(data.today)) state.friendsToday = mapList(data.today);
    if (Array.isArray(data.yesterday)) state.friendsYesterday = mapList(data.yesterday);
    if (Array.isArray(data.friends)) state.friendsToday = mapList(data.friends);
    save();
    if (state.tab === "friends") renderFriends();
  }

  function applyHistory(historyJson) {
    if (historyJson == null) return;
    let hist = historyJson;
    if (typeof hist === "string") {
      try { hist = JSON.parse(hist); } catch (e) { return; }
    }
    if (Array.isArray(hist)) {
      hist.forEach(row => {
        if (row && row.date) state.history[row.date] = Number(row.steps) || 0;
      });
    } else if (typeof hist === "object") {
      for (const [k, v] of Object.entries(hist)) state.history[k] = Number(v) || 0;
    }
  }

  window.QaffelBridge = {
    version: 1,
    onStepsUpdate(todaySteps, historyJson) {
      const n = Number(todaySteps);
      if (Number.isFinite(n)) {
        state.today = Math.max(0, Math.round(n));
        state.history[state.todayDate] = state.today;
        const me = state.friendsToday.find(f => f.me);
        if (me) { me.steps = state.today; me.synced = "الآن"; }
        if (state.workout && state.workout.running) {
          state.workout.steps = state.workout.baseSteps + Math.max(0, state.today - (state.workout.startToday || state.today));
        }
      }
      applyHistory(historyJson);
      save();
      if (state.tab === "steps") renderSteps();
      if (state.tab === "stats") renderStats();
      if (state.tab === "friends") renderFriends();
      if (state.tab === "workouts") renderWorkouts();
      pushSteps();
    },
    onAppResume() {
      nativeCall("requestSteps");
      syncFriends();
      pushSteps();
      if (state.tab === "friends") renderFriends();
    },
    onFriendsUpdate(payload) {
      applyFriendsPayload(typeof payload === "string" ? JSON.parse(payload) : payload);
    },
    setProfile(profile) {
      if (!profile) return;
      if (profile.name) state.name = profile.name;
      if (profile.goal) state.goal = Number(profile.goal) || state.goal;
      if (profile.height) state.height = Number(profile.height) || state.height;
      if (profile.weight) state.weight = Number(profile.weight) || state.weight;
      if (profile.inviteCode) state.inviteCode = profile.inviteCode;
      save();
      setTab(state.tab);
    },
    getState() { return structuredClone(state); },
    showScreen(name) {
      if (name === "steps") setTab("steps");
      else if (name === "friends") setTab("friends");
      else if (name === "workouts") setTab("workouts");
      else if (name === "stats-weekly") { state.statsTab = "compare"; state.range = "week"; setTab("stats"); }
      else if (name === "stats-monthly") { state.statsTab = "log"; state.monthOffset = 0; setTab("stats"); }
    }
  };

  document.getElementById("nav").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tab]");
    if (!b) return;
    setTab(b.dataset.tab);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") window.QaffelBridge.onAppResume();
  });

  function pullNativeSteps() {
    try {
      const b = window.AndroidBridge;
      if (!b) return;
      let steps = null;
      let hist = null;
      if (typeof b.getInitialSteps === "function") steps = b.getInitialSteps();
      if (typeof b.getHistoryJson === "function") hist = b.getHistoryJson();
      if (steps != null || hist != null) window.QaffelBridge.onStepsUpdate(steps == null ? state.today : steps, hist);
    } catch (e) {}
  }

  function boot() {
    const params = new URLSearchParams(location.search);
    const screen = params.get("screen");
    if (params.get("demo") === "1" || screen) {
      preview = true;
      state = structuredClone(demo);
      try { localStorage.removeItem(STORE); } catch (e) {}
    } else {
      preview = false;
      rolloverIfNeeded();
      recomputeStreak();
      ensureDeviceId();
    }
    if (screen) window.QaffelBridge.showScreen(screen);
    else setTab("steps");
    ensureTick();
    if (!preview) {
      pullNativeSteps();
      const addParam = new URLSearchParams(location.search).get("add");
      const hadAccount = !!state.inviteCode;
      registerUser().then(async () => {
        if (addParam && addParam.toUpperCase() !== String(state.inviteCode || "").toUpperCase()) {
          if (hadAccount) {
            await addFriendByCode(addParam.toUpperCase());
            setTab("friends");
          } else {
            const c = addParam.toUpperCase();
            openModal(
              '<h3>دعوة صديق</h3>' +
              '<p class="hint">انسخ الكود، وافتح تطبيق قفّل خطواتك، والصقه في إضافة صديق</p>' +
              '<div class="code">' + c + '</div>' +
              '<div class="row"><button class="primary" id="inv-link-copy">نسخ الكود</button></div>');
            document.getElementById("inv-link-copy").onclick = async () => {
              try { await navigator.clipboard.writeText(c); toast("تم نسخ الكود"); }
              catch (e) { toast(c); }
            };
          }
          try { history.replaceState(null, "", location.pathname); } catch (e) {}
        }
        syncFriends();
      });
    }
  }


  (function splashNda() {
    var d = document.createElement("div");
    d.id = "splash-nda";
    d.innerHTML = '<div class="splash-nda-card">التطبيق ده<br>عشان ندى الجربوعة<br><span>( تنحف )</span></div>';
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add("hide"); setTimeout(function () { d.remove(); }, 400); }, 5000);
  })();

  boot();
})();
