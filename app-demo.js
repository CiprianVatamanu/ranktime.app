(function () {
    "use strict";
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hasIO = "IntersectionObserver" in window;
    /* Colors.swift: work is systemLime-ish, rest and get ready are systemGray2 */
    var LIME = "#8bd706", GREY = "#636366";

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
    function mmss(s) {
      s = Math.max(0, Math.ceil(s - 1e-6));
      var m = Math.floor(s / 60), r = s % 60;
      return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
    }
    function onceVisible(el, cb, threshold) {
      if (!el) return;
      if (!hasIO) { cb(); return; }
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); cb(); }
      }, { threshold: threshold || 0.25 });
      io.observe(el);
    }
    /* rAF loop that only runs while el is on screen. step(dt, now) */
    function loopWhileVisible(el, step) {
      if (!el) return;
      var running = false, raf = 0, last = 0;
      function frame(now) {
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        step(dt, now);
        if (running) raf = requestAnimationFrame(frame);
      }
      function set(on) {
        if (on && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
        else if (!on && running) { running = false; cancelAnimationFrame(raf); }
      }
      if (!hasIO) { set(true); return; }
      new IntersectionObserver(function (es) { set(es[0].isIntersecting); }, { rootMargin: "60px" }).observe(el);
    }
    function retrigger(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

    /* ---------- Glyphs, drawn to match the SF Symbols the app uses ---------- */
    var S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ';
    function T(box, k) { return '<svg viewBox="' + box + '" style="--k:' + k + '" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" '; }
    var I = {
      menu: S + 'stroke-width="1.9"><path d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15"/></svg>',
      pencil: S + 'stroke-width="1.6"><path d="M4.6 19.4l1-4.1L15.9 5a2 2 0 0 1 2.8 0l.3.3a2 2 0 0 1 0 2.8L8.7 18.4z"/><path d="M14.1 6.8l3.1 3.1"/></svg>',
      chevL: S + 'stroke-width="2.4"><path d="M15 4.5L7.5 12l7.5 7.5"/></svg>',
      chevR: S + 'stroke-width="2.4"><path d="M9 4.5l7.5 7.5L9 19.5"/></svg>',
      chevD: S + 'stroke-width="2.4"><path d="M4.5 9l7.5 7.5L19.5 9"/></svg>',
      chevU: S + 'stroke-width="2.4"><path d="M4.5 15l7.5-7.5 7.5 7.5"/></svg>',
      plus: S + 'stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
      trash: S + 'stroke-width="1.8"><path d="M4 6.5h16M9.5 6.5V4.5h5v2M6 6.5l1 13.5h10l1-13.5M10 10.5v6M14 10.5v6"/></svg>',
      camera: S + 'stroke-width="1.8"><path d="M4 8h3l1.6-2.2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>',
      crown: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 7.5l4.6 3.8L12 4.5l4.4 6.8L21 7.5l-1.9 10.5H4.9z"/><rect fill="currentColor" x="5" y="19.2" width="14" height="1.8" rx=".9"/></svg>',
      bubble: S + 'stroke-width="1.8"><path d="M4 5.5h16v10H9.5L5 19v-3.5H4z"/></svg>',
      speaker: S + 'stroke-width="1.8"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
      speakerSlash: S + 'stroke-width="1.8"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
      updown: S + 'stroke-width="2.2"><path d="M8 9l4-4 4 4M8 15l4 4 4-4"/></svg>',
      playFill: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7.2 4.6c0-1 1.1-1.6 1.9-1.1l10.6 6.9c.8.5.8 1.7 0 2.2L9.1 19.5c-.8.5-1.9-.1-1.9-1.1z"/></svg>',
      /* the config tabs' symbols, drawn to their own bounds as a resizable SF Symbol is; --k is the
         share of a 19 pt font each one draws at in the mode buttons */
      clock: T('0 0 24 24', 1) + '><circle cx="12" cy="12" r="11.04" stroke-width="1.92"/><path stroke-width="1.44" d="M12 4.4v8H5.76"/></svg>',
      play: T('0 0 21.35 24', 0.825) + 'stroke-width="2.6"><path d="M1.3 3.3c0-1.7 1.8-2.6 3.2-1.8l14.6 8.6c1.3.8 1.3 2.6 0 3.4L4.5 22.1c-1.4.8-3.2-.1-3.2-1.8z"/></svg>',
      stairs: T('0 0 24 24', 0.93) + 'stroke-width="2"><path d="M1 23v-5.1h5.6v-5.65h5.6V6.6h5.7V1H23"/></svg>',
      pause: T('0 0 12 24', 1) + 'stroke-width="2.4"><path d="M1.2 1.2v21.6M10.8 1.2v21.6"/></svg>',
      repeat: T('0 0 28.8 24', 0.895) + 'stroke-width="2.25"><path d="M1.15 11.1v-1a5 5 0 0 1 5-5h11.6M27.65 12.9v1a5 5 0 0 1-5 5H11.1"/><path fill="currentColor" stroke-width="1.6" d="M17.7.8l5.3 4.3-5.3 4.3zM11.1 23.2l-5.3-4.3 5.3-4.3z"/></svg>',
      shuffle: T('0 0 30.45 24', 0.895) + 'stroke-width="2.25"><path d="M1.1 5.2h3.4c2.6 0 3.9 1.1 5.5 3.1l4.9 7.4c1.6 2 2.9 3.1 5.5 3.1h4M1.1 18.8h3.4c2.6 0 3.9-1.1 5.5-3.1l4.9-7.4c1.6-2 2.9-3.1 5.5-3.1h4"/><path fill="currentColor" stroke-width="1.6" d="M24.3.8l5.35 4.4-5.35 4.4zM24.3 23.2l5.35-4.4-5.35-4.4z"/></svg>',
      layers: T('0 0 22.1 24', 1) + 'stroke-width="2"><path d="M11.05 1 21.1 6.8 11.05 12.6 1 6.8z"/><path d="M2.75 11 1 12l10.05 5.8L21.1 12l-1.75-1M2.75 16.2 1 17.2 11.05 23l10.05-5.8-1.75-1"/></svg>',
      layersDown: T('0 0 20.8 24', 1) + 'stroke-width="2"><path d="M9.75 11.8 19.8 6v11.1L9.75 22.9z"/><path d="M5.35 9.3 15.45 3.5v2.1M5.35 9.3v11.1l1.6-.9M1 6.8 11.1 1v1.2M1 6.8v11.1l1.5-.85"/></svg>',
      run: T('0 0 18.4 24', 1) + '><circle cx="11.5" cy="2.4" r="2.36" fill="currentColor" stroke="none"/><path stroke-width="1.9" d="M3.4 10.9l.75-4.5 4.4-.3M10.6 6.8l3 4.2 3.85-1.6"/><path stroke-width="3.6" d="M6.6 6.5 9.9 6.4M9.4 7.2l-1.7 5.3"/><path stroke-width="2.1" d="M7 12.9l-1.3 5.5L1 22.9M8.3 13.1l5.6 3.5-4.4 3.7"/></svg>',
      /* REPS's time limit, and its finish button ("timer"): a dial open by the top, a tick at 12, the hand toward 11 */
      timer: T('0 0 24 24', 1) + 'stroke-width="2.2"><path d="M12 1.6a10.4 10.4 0 1 1-7.4 3.1"/><path d="M12 1.8v3.6"/><path stroke-width="3" d="M11.4 11.4 7.8 7.6"/></svg>',
      /* the Polar strap ("sensor.radiowaves.left.and.right"): a ring between two pairs of waves */
      sensor: '<svg viewBox="0 0 30 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><circle cx="15" cy="12" r="4.6"/><path d="M8.5 6.6a8.5 8.5 0 0 0 0 10.8M21.5 6.6a8.5 8.5 0 0 1 0 10.8M5.8 4.3a12 12 0 0 0 0 15.4M24.2 4.3a12 12 0 0 1 0 15.4"/></svg>',
      /* the picker's ticks ("circle", "checkmark.circle.fill") */
      tickOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10.2"/></svg>',
      tickOn: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.4l3.4 3.4L17.2 9" fill="none" stroke="#1c2a06" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      /* "chevron.compact.down": more rows below */
      chevCompact: '<svg viewBox="0 0 30 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5l10 5 10-5"/></svg>',
      mic: S + 'stroke-width="1.7"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
      micSlash: S + 'stroke-width="1.7"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M3 3l18 18"/></svg>',
      video: S + 'stroke-width="1.7"><path d="M15 10.5l6-3.5v10l-6-3.5"/><path d="M3.5 6.5h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/></svg>',
      videoSlash: S + 'stroke-width="1.9"><path d="M15 10.5l6-3.5v10l-6-3.5"/><path d="M3.5 6.5h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/><path d="M2 3l20 18"/></svg>',
      heartFill: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.6-4.7-9.7-9.3C.8 8.3 3 4.4 6.7 4.4c2.1 0 3.6 1.2 4.4 2.5.4.6 1.4.6 1.8 0 .8-1.3 2.3-2.5 4.4-2.5 3.7 0 5.9 3.9 4.4 7.3C19.6 16.3 12 21 12 21z"/></svg>',
      timer: S + 'stroke-width="2.2"><circle cx="12" cy="13.5" r="8"/><path d="M12 13.5V9.5M9.5 2.5h5"/></svg>',
      info: S + 'stroke-width="1.7"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
      x: S + 'stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>',
      check: S + 'stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
      share: S + 'stroke-width="2"><path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M6.5 11H6a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-.5"/></svg>',
      scope: S + 'stroke-width="1.9"><circle cx="12" cy="12" r="7.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>',
      plusCircle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7v10M7 12h10" stroke="#000" stroke-width="2.4" stroke-linecap="round"/></svg>',
      arrowR: S + 'stroke-width="2.4"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
      stopwatch: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9.5 1.5h5a1 1 0 0 1 0 2h-1.5v1.6A8.5 8.5 0 1 1 12 5a8 8 0 0 1 1 .1V3.5h-2v1.6a8.5 8.5 0 0 0-1 .1V3.5H9.5a1 1 0 0 1 0-2zM12 8a1 1 0 0 0-1 1v5a1 1 0 0 0 2 0V9a1 1 0 0 0-1-1z"/></svg>',
      cpu: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 3a1 1 0 0 1 2 0v2h4V3a1 1 0 0 1 2 0v2h1a2 2 0 0 1 2 2v1h2a1 1 0 0 1 0 2h-2v4h2a1 1 0 0 1 0 2h-2v1a2 2 0 0 1-2 2h-1v2a1 1 0 0 1-2 0v-2h-4v2a1 1 0 0 1-2 0v-2H7a2 2 0 0 1-2-2v-1H3a1 1 0 0 1 0-2h2v-4H3a1 1 0 0 1 0-2h2V7a2 2 0 0 1 2-2h1zm1 6v6h6V9z"/></svg>',
      chart: '<svg viewBox="0 0 24 24"><rect fill="currentColor" x="3" y="12" width="4.5" height="9" rx="1.2"/><rect fill="currentColor" x="9.75" y="6" width="4.5" height="15" rx="1.2"/><rect fill="currentColor" x="16.5" y="3" width="4.5" height="18" rx="1.2"/></svg>',
      figure: '<svg viewBox="0 0 24 24"><circle fill="currentColor" cx="12" cy="4" r="2.4"/><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M3.5 8.5c3 1.2 5.5 1.5 8.5 1.5s5.5-.3 8.5-1.5M12 10v5M12 15l-3 6.5M12 15l3 6.5"/></svg>',
      gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M10.3 2h3.4l.5 2.6c.7.2 1.3.6 1.9 1l2.5-.9 1.7 2.9-2 1.8c.1.4.1.7.1 1.1v.9l2 1.8-1.7 2.9-2.5-.9c-.6.4-1.2.8-1.9 1l-.5 2.6h-3.4l-.5-2.6c-.7-.2-1.3-.6-1.9-1l-2.5.9-1.7-2.9 2-1.8c-.1-.3-.1-.6-.1-.9s0-.7.1-1.1l-2-1.8 1.7-2.9 2.5.9c.6-.4 1.2-.8 1.9-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
      cloudSync: '<svg viewBox="0 0 26 22"><path fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" d="M19.5 9.2h-.9A7 7 0 1 0 8.5 19.5h11a5.2 5.2 0 0 0 0-10.3z"/><path fill="none" stroke="#8bd706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M10.5 13.2a3 3 0 0 1 5.3-1.6M16.6 10.4v1.9h-1.9M16 15.2a3 3 0 0 1-5.3 1.6M10 18v-1.9h1.9"/></svg>',
      cloudCheck: '<svg viewBox="0 0 26 22"><path fill="none" stroke="#8bd706" stroke-width="2" stroke-linejoin="round" d="M19.5 9.2h-.9A7 7 0 1 0 8.5 19.5h11a5.2 5.2 0 0 0 0-10.3z"/><path fill="none" stroke="#8bd706" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M10 14.3l2.3 2.3 4.5-4.8"/></svg>',
      trend: S + 'stroke-width="2"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
      film: S + 'stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/></svg>',
      rec: S + 'stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
      signal: '<svg viewBox="0 0 18 12"><rect fill="#fff" x="0" y="8" width="3" height="4" rx="1"/><rect fill="#fff" x="5" y="5.5" width="3" height="6.5" rx="1"/><rect fill="#fff" x="10" y="3" width="3" height="9" rx="1"/><rect fill="#fff" x="15" y="0" width="3" height="12" rx="1"/></svg>',
      wifi: '<svg viewBox="0 0 16 12"><path fill="#fff" d="M8 11.5l2.2-2.6a3.3 3.3 0 0 0-4.4 0zM8 5.6c1.6 0 3 .6 4.1 1.6l1.4-1.6A8.2 8.2 0 0 0 8 3.5 8.2 8.2 0 0 0 2.5 5.6l1.4 1.6C5 6.2 6.4 5.6 8 5.6zM8 .5c2.9 0 5.5 1.1 7.5 2.9L16 2.8 14.9 1.5A11 11 0 0 0 8 -1 11 11 0 0 0 1.1 1.5L0 2.8l.5.6C2.5 1.6 5.1.5 8 .5z"/></svg>',
      battery: '<svg viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="rgba(255,255,255,.4)"/><rect x="2" y="2" width="17" height="9" rx="2" fill="#fff"/><path d="M25 4.5v4a2 2 0 0 0 0-4z" fill="rgba(255,255,255,.4)"/></svg>'
    };
    $$("[data-icon]").forEach(function (el) { el.innerHTML = I[el.getAttribute("data-icon")] || ""; });
    var statusIcons = $("#statusIcons");
    if (statusIcons) statusIcons.innerHTML = I.signal + I.wifi + I.battery;

    /* Specular rim: the app moves it with phone tilt; here it follows the pointer */
    if (!reduced && window.matchMedia("(hover: hover)").matches) {
      var rimQueued = false, rimX = 0, rimY = 0;
      window.addEventListener("pointermove", function (e) {
        rimX = e.clientX; rimY = e.clientY;
        if (rimQueued) return;
        rimQueued = true;
        requestAnimationFrame(function () {
          rimQueued = false;
          var a = Math.atan2(rimX - window.innerWidth / 2, -(rimY - window.innerHeight / 2)) * 180 / Math.PI;
          document.documentElement.style.setProperty("--rim", (a - 180).toFixed(1) + "deg");
        });
      }, { passive: true });
    }

    /* ---------- Simulated heart rate, shared by every running screen ---------- */
    function HeartSim(start) {
      this.bpm = start || 96;
      this.round = 0;
    }
    HeartSim.prototype.step = function (dt, type) {
      var target = type === "work" ? Math.min(184, 150 + this.round * 4) : type === "rest" ? Math.min(160, 124 + this.round * 3) : 98;
      this.bpm += (target - this.bpm) * (1 - Math.exp(-dt * (type === "work" ? 0.16 : 0.12)));
      return this.bpm;
    };

    /* ---------- VerticalSegmentBar: the running pill ---------- */
    function Pill(root, opts) {
      opts = opts || {};
      root.innerHTML =
        '<div class="rp-mist"></div>' +
        '<div class="rp-clip"><div class="rp-under"></div><div class="rp-wash"></div><div class="rp-glass"></div>' +
        '<div class="rp-fill"></div><div class="rp-trail"></div><div class="rp-glow"></div><div class="rp-line"></div>' +
        '<div class="rp-flash"></div>' +
        '<div class="rp-row"><span class="rp-hr"><b></b></span><span class="rp-mid"><span class="rp-name"></span></span><span class="rp-reps"><b></b></span></div></div>' +
        '<svg class="rp-border" aria-hidden="true"><path pathLength="1"/></svg>';
      root.classList.add("rim");
      var fill = $(".rp-fill", root), trail = $(".rp-trail", root), glow = $(".rp-glow", root), line = $(".rp-line", root);
      var hr = $(".rp-hr b", root), name = $(".rp-name", root), reps = $(".rp-reps b", root);
      var flash = $(".rp-flash", root), mist = $(".rp-mist", root), border = $(".rp-border path", root);
      var last = { name: null, timer: null, reps: null, hr: null, color: null };
      /* pillBorderPath: from left-centre, up, across the top, round the right, back along the bottom */
      function layoutBorder() {
        var w = root.clientWidth, h = root.clientHeight, inset = 1.5;
        if (!w || !h) return;
        var x = inset, y = inset, ww = w - 2 * inset, hh = h - 2 * inset, r = Math.min(hh / 2, ww / 2);
        border.setAttribute("d", "M" + x + " " + (y + hh / 2) + "L" + x + " " + (y + r) +
          "A" + r + " " + r + " 0 0 1 " + (x + r) + " " + y + "L" + (x + ww - r) + " " + y +
          "A" + r + " " + r + " 0 0 1 " + (x + ww) + " " + (y + r) + "L" + (x + ww) + " " + (y + hh - r) +
          "A" + r + " " + r + " 0 0 1 " + (x + ww - r) + " " + (y + hh) + "L" + (x + r) + " " + (y + hh) +
          "A" + r + " " + r + " 0 0 1 " + x + " " + (y + hh - r) + "Z");
      }
      layoutBorder();
      if ("ResizeObserver" in window) new ResizeObserver(layoutBorder).observe(root);
      return {
        set: function (st) {
          if (st.color !== last.color) { root.style.setProperty("--pc", st.color); last.color = st.color; }
          var f = clamp(st.fraction, 0, 1), pct = (f * 100).toFixed(2) + "%";
          fill.style.width = pct;
          trail.style.left = "calc(" + pct + " - " + (st.work ? "55" : "20") + " * var(--u))";
          glow.style.left = "calc(" + pct + " - 6 * var(--u))";
          line.style.left = "calc(" + pct + " - 1.25 * var(--u))";
          root.classList.toggle("rest", !st.work);
          root.classList.toggle("no-edge", f <= 0.001 || f >= 0.999);
          var hrText = st.hr == null ? "" : String(Math.round(st.hr));
          if (hrText !== last.hr) { hr.textContent = hrText; last.hr = hrText; }
          if (st.name !== last.name || st.timer !== last.timer) {
            name.textContent = st.name;
            root.classList.toggle("timer", !!st.timer);
            if (last.timer !== null && st.timer !== last.timer) retrigger(name, "swap");
            last.name = st.name; last.timer = st.timer;
          }
          /* a run's distance (#335) takes the reps' place, without the pop a counted rep gets */
          var repsText = st.dist != null ? st.dist : st.reps == null ? "" : String(st.reps);
          if (repsText !== last.reps) {
            if (st.dist == null && last.reps !== null && repsText !== "" && +repsText > +last.reps) { retrigger(reps, "pop"); retrigger(flash, "go"); }
            reps.textContent = repsText; last.reps = repsText;
          }
          /* hidden, not a zero dash: a zero dash with round caps still paints a dot */
          if (st.border == null || st.border <= 0) border.style.display = "none";
          else { var b = clamp(st.border, 0, 1); border.style.display = ""; border.style.strokeDasharray = b.toFixed(4) + " " + (1 - b + 0.001).toFixed(4); }
        },
        beat: function () { retrigger(hr, "beat"); },
        mistFlash: function () { retrigger(mist, "go"); }
      };
    }

    /* A workout played back as intervals: [{type, secs, name, reps}] */
    function playhead(list, t) {
      var acc = 0;
      for (var i = 0; i < list.length; i++) {
        if (t < acc + list[i].secs || i === list.length - 1) return { i: i, e: Math.min(list[i].secs, t - acc), iv: list[i], next: list[i + 1] };
        acc += list[i].secs;
      }
      return null;
    }
    function totalOf(list) { return list.reduce(function (a, x) { return a + x.secs; }, 0); }

    /* ---------- Insignia (RankInsigniaView) ---------- */
    var RANKS = [
      { abbr: "PVT", name: "Private", reps: 0, kind: "text" },
      { abbr: "PV2", name: "Private Second Class", reps: 100, kind: "chev", c: 1, r: 0 },
      { abbr: "PFC", name: "Private First Class", reps: 250, kind: "chev", c: 1, r: 1 },
      { abbr: "CPL", name: "Corporal", reps: 500, kind: "chev", c: 2, r: 0 },
      { abbr: "SGT", name: "Sergeant", reps: 1000, kind: "chev", c: 3, r: 0 },
      { abbr: "SSG", name: "Staff Sergeant", reps: 2000, kind: "chev", c: 3, r: 1 },
      { abbr: "SFC", name: "Sergeant First Class", reps: 3000, kind: "chev", c: 3, r: 2 },
      { abbr: "MSG", name: "Master Sergeant", reps: 4000, kind: "chev", c: 3, r: 3 },
      { abbr: "SGM", name: "Sergeant Major", reps: 5000, kind: "chev", c: 3, r: 3, star: true },
      { abbr: "2LT", name: "Second Lieutenant", reps: 7500, kind: "img", src: "/assets/rank_2lt.svg" },
      { abbr: "1LT", name: "First Lieutenant", reps: 10000, kind: "img", src: "/assets/rank_1lt.svg" },
      { abbr: "CPT", name: "Captain", reps: 12500, kind: "img", src: "/assets/rank_captain.svg" },
      { abbr: "MAJ", name: "Major", reps: 15000, kind: "img", src: "/assets/rank_oakleaf_gold.png" },
      { abbr: "LTC", name: "Lieutenant Colonel", reps: 20000, kind: "img", src: "/assets/rank_oakleaf_silver.png" },
      { abbr: "COL", name: "Colonel", reps: 30000, kind: "img", src: "/assets/rank_eagle_silver.png" },
      { abbr: "BG", name: "Brigadier General", reps: 45000, kind: "img", src: "/assets/rank_bg.svg" },
      { abbr: "MG", name: "Major General", reps: 60000, kind: "img", src: "/assets/rank_mg.svg" },
      { abbr: "LTG", name: "Lieutenant General", reps: 80000, kind: "img", src: "/assets/rank_ltg.svg" },
      { abbr: "GEN", name: "General", reps: 100000, kind: "img", src: "/assets/rank_gen.svg" },
      { abbr: "GA", name: "General of the Army", reps: 125000, kind: "img", src: "/assets/rank_ga.svg" },
      { abbr: "GAS", name: "General of the Armies", reps: 150000, kind: "img", src: "/assets/rank_gas.svg" }
    ];
    /* FilledChevronShape and FilledRockerShape: 0.85 wide, 0.18 tall stripes, 0.04 apart, SGM star.
       The stack overflows the square frame exactly like the SwiftUI view does. */
    function stripesSVG(c, r, star) {
      var W = 85, SH = 18, SP = 4, x = 7.5, n = c + r, i;
      var h = n * SH + (n - 1) * SP + (r ? SP : 0), y = (100 - h) / 2, y0 = y, d = "";
      function f(v) { return +v.toFixed(2); }
      for (i = 0; i < c; i++) {
        d += "M" + x + " " + f(y + SH) + "L" + f(x + W / 2) + " " + f(y) + "L" + f(x + W) + " " + f(y + SH) +
             "L" + f(x + W * 0.82) + " " + f(y + SH) + "L" + f(x + W / 2) + " " + f(y + SH * 0.45) + "L" + f(x + W * 0.18) + " " + f(y + SH) + "Z";
        y += SH + SP;
      }
      if (r) y += SP;
      for (i = 0; i < r; i++) {
        d += "M" + x + " " + f(y) + "Q" + f(x + W / 2) + " " + f(y + SH * 1.5) + " " + f(x + W) + " " + f(y) +
             "L" + f(x + W * 0.9) + " " + f(y) + "Q" + f(x + W / 2) + " " + f(y + SH * 0.95) + " " + f(x + W * 0.1) + " " + f(y) + "Z";
        y += SH + SP;
      }
      var sp = "";
      if (star) {
        for (i = 0; i < 10; i++) {
          var rr = i % 2 ? 4.6 : 11, a = -Math.PI / 2 + i * Math.PI / 5;
          sp += (i ? "L" : "M") + f(50 + rr * Math.cos(a)) + " " + f(y0 + h / 2 + rr * Math.sin(a));
        }
        sp = '<path fill="#ffd60a" d="' + sp + 'Z"/>';
      }
      return '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#d9b340" d="' + d + '"/>' + sp + "</svg>";
    }
    function insignia(rk, px, h) {
      var inner;
      if (rk.kind === "text") inner = '<span class="ins-text" style="font-size:' + (px * 0.42).toFixed(1) + 'px">PVT</span>';
      else if (rk.kind === "chev") inner = stripesSVG(rk.c, rk.r, rk.star);
      else inner = '<img src="' + rk.src + '" alt="" loading="lazy">';
      return '<span class="ins" style="width:' + px + "px;height:" + (h || px) + 'px">' + inner + "</span>";
    }
    function rankIndex(reps) { var k = 0; for (var i = 0; i < RANKS.length; i++) if (RANKS[i].reps <= reps) k = i; return k; }
    /* ShareRankCard ETA units */
    function etaUnit(days) {
      if (days < 14) return days + "d";
      if (days < 60) return Math.round(days / 7) + "w";
      if (days < 730) return Math.round(days / 30) + "mo";
      return Math.round(days / 365) + "y";
    }
    function rankCol(el, rk, thr, dim) {
      el.classList.toggle("dim", !!dim);
      el.innerHTML = '<span class="abbr">' + rk.abbr + "</span>" + insignia(rk, 28) + '<span class="th">' + thr + "</span>";
    }
    function paintRankCard(card, reps, curEl, nextEl) {
      var k = rankIndex(reps), rk = RANKS[k], nx = RANKS[k + 1];
      var f = nx ? (reps - rk.reps) / (nx.reps - rk.reps) : 1;
      $(".rc-fill", card).style.width = (f * 100).toFixed(2) + "%";
      var edge = $(".rc-edge", card);
      edge.style.left = (f * 100).toFixed(2) + "%";
      edge.style.opacity = f > 0.001 && f < 0.999 ? 1 : 0;
      if (curEl) rankCol(curEl, rk, fmt(rk.reps));
      if (nextEl) rankCol(nextEl, nx || rk, nx ? fmt(nx.reps) : "MAX", !nx);
    }
    /* static PROGRESS card in the deep grid: pullups at 2LT, 7,808, as in the screenshots */
    (function () {
      var card = $("#progressCard");
      if (!card) return;
      var cols = $$(".rc-col", card);
      paintRankCard(card, 7808, cols[0], cols[1]);
    })();

    /* ---------- Rankings: achievements card, rank card and ladder sheet, driven by lifetime reps ---------- */
    var CITATIONS = [
      [[0, 2], ["%@ on duty. Reps counted.", "%@ in formation. Grind on.", "Every legend starts as a %@.", "%@ holding the line weekly."]],
      [[3, 8], ["A %@ leads by example.", "Steady as a %@ on watch.", "Respect, %@. Solid record.", "%@ discipline. Keep rank.", "Roll call answered, %@.", "The squad follows you, %@."]],
      [[9, 12], ["%@ on deck. Setting the tempo.", "Command suits you, %@.", "%@ leads from the front.", "Officer material, %@. Proven.", "Salute, %@. Mission on track.", "%@, record worth a medal."]],
      [[13, 14], ["%@ on the field. Line holds.", "Few streak like a %@.", "%@, field-grade discipline.", "Doctrine written weekly, %@.", "%@ never breaks formation.", "Command presence, %@.", "The brass salutes you, %@."]],
      [[15, 18], ["%@ on site. All salute.", "Stars earned weekly, %@.", "%@, the standard itself.", "History notes this, %@.", "War room quiet, %@.", "%@ leads. Proven weekly.", "Patience decorated, %@.", "Academy material, %@."]],
      [[19, 20], ["%@. Held by legends.", "Nations rest easy, %@.", "Beyond rank, %@.", "Still showing up, %@.", "Time itself salutes, %@.", "The flag dips, %@.", "Only examples left, %@.", "Eternal vigilance, %@.", "%@. The streak marches on."]]
    ];
    /* dailyRankCitation: same band, same day and exercise seed as the app */
    function citation(k) {
      var band = CITATIONS.filter(function (b) { return k >= b[0][0] && k <= b[0][1]; })[0][1];
      var day = Math.floor(Date.now() / 86400000), seed = 0, name = "PULLUPS";
      for (var i = 0; i < name.length; i++) seed += name.charCodeAt(i);
      return band[Math.abs(day + seed) % band.length];
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

    (function () {
      var sim = $("#promoSim");
      if (!sim) return;
      var slider = $("#psSlider"), out = $("#psOut");
      var achName = $("#achName"), achIns = $("#achIns"), achMedals = $("#achMedals"), achCite = $("#achCite");
      var card = $("#rankCard"), rcReps = $("#rcReps"), rcEta = $("#rcEta"), rcCur = $("#rcCur"), rcNext = $("#rcNext");
      var shIns = $("#shIns"), shName = $("#shName"), shReps = $("#shReps"), shTarget = $("#shTarget"), shFill = $("#shFill"), shCur = $("#shCur"), shNext = $("#shNext");
      var list = $("#ladderList");
      var PACE = 40, cur = -1, auto = null;
      var today = new Date(); today.setHours(12, 0, 0, 0);
      var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      function dateStr(daysFromNow) { var d = new Date(today); d.setDate(d.getDate() + daysFromNow); return MON[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }

      /* 30 weeks of medals, as on the real card: one Silver Star, three Bronze Stars, two Commendations */
      achMedals.innerHTML = ["medal_silver_star", "medal_bronze_star", "medal_bronze_star", "medal_bronze_star", "medal_commendation", "medal_commendation"]
        .map(function (m) { return '<img src="/assets/' + m + '.png" alt="">'; }).join("");

      list.innerHTML = RANKS.map(function (rk, i) {
        return '<div class="lad-row" data-i="' + i + '" role="button" tabindex="0" aria-label="' + rk.name + ", " + fmt(rk.reps) + ' reps">' +
               insignia(rk, 32) +
               '<div class="lad-mid"><b>' + rk.name + "</b><span>" + fmt(rk.reps) + " reps</span></div>" +
               '<div class="lad-end"><b></b><span></span></div></div>';
      }).join("");
      var rows = $$(".lad-row", list);

      function repsAt(v) { var p = v / 100; if (p >= 20) return 150000; var i = Math.floor(p); return Math.round(lerp(RANKS[i].reps, RANKS[i + 1].reps, p - i)); }
      function sliderFor(reps) { var k = rankIndex(reps); if (k >= 20) return 2000; return Math.round((k + (reps - RANKS[k].reps) / (RANKS[k + 1].reps - RANKS[k].reps)) * 100); }

      function sweep() {
        if (reduced) return;
        $$(".sweep", sim).forEach(function (s) { retrigger(s, "go"); });
      }
      function setReps(reps, animate) {
        var k = rankIndex(reps), rk = RANKS[k], nx = RANKS[k + 1];
        out.textContent = fmt(reps);
        slider.setAttribute("aria-valuetext", fmt(reps) + " reps, " + rk.name);
        slider.style.setProperty("--p", (slider.value / 20) + "%");
        /* rank card */
        rcReps.textContent = fmt(reps);
        var eta = nx ? etaUnit(Math.ceil((nx.reps - reps) / PACE)) : null;
        rcEta.textContent = eta ? "estimated promotion in " + eta : " ";
        paintRankCard(card, reps, null, null);
        /* sheet header */
        shReps.textContent = fmt(reps);
        shTarget.textContent = nx ? "/ " + fmt(nx.reps) + " reps" : "MAX RANK";
        shFill.style.width = ((nx ? (reps - rk.reps) / (nx.reps - rk.reps) : 1) * 100).toFixed(2) + "%";
        /* ladder rows: reached ranks carry a date, future ranks a projected date */
        rows.forEach(function (row, i) {
          var r = RANKS[i], reached = r.reps <= reps, end = row.lastChild;
          row.classList.toggle("reached", reached);
          row.classList.toggle("current", i === k);
          if (reached) {
            end.firstChild.textContent = dateStr(-Math.round((reps - r.reps) / PACE));
            var gap = i > 0 ? Math.round((r.reps - RANKS[i - 1].reps) / PACE) : null;
            end.lastChild.textContent = gap == null ? "" : gap < 1 ? "Promoted same day" : "Promoted in " + etaUnit(gap);
          } else {
            var days = Math.ceil((r.reps - reps) / PACE);
            end.firstChild.textContent = dateStr(days);
            end.lastChild.textContent = "Promotion in " + etaUnit(days);
          }
        });
        if (k !== cur) {
          achName.innerHTML = esc(rk.name.toUpperCase()) + '<span class="sweep" aria-hidden="true">' + esc(rk.name.toUpperCase()) + "</span>";
          achIns.innerHTML = insignia(rk, 44);
          var tpl = citation(k).split("%@");
          achCite.innerHTML = '<span class="sweep-host">' + esc(tpl[0]) + "<em>" + esc(rk.name) + "</em>" + esc(tpl[1] || "") +
            '<span class="sweep" aria-hidden="true">' + esc(tpl[0]) + "<em>" + esc(rk.name) + "</em>" + esc(tpl[1] || "") + "</span></span>";
          rankCol(rcCur, rk, fmt(rk.reps));
          rankCol(rcNext, nx || rk, nx ? fmt(nx.reps) : "MAX", !nx);
          shIns.innerHTML = insignia(rk, 64, 70);
          shName.textContent = rk.name;
          shCur.textContent = rk.name;
          shNext.innerHTML = nx ? I.arrowR + esc(nx.name) : "";
          if (animate && cur !== -1 && k > cur && !reduced) { retrigger($(".ins", achIns), "promote"); retrigger($(".ins", shIns), "promote"); }
          var row = rows[k];
          list.scrollTo({ top: row.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2, behavior: cur === -1 || reduced ? "auto" : "smooth" });
          cur = k;
        }
      }
      function stopAuto() { if (auto) { cancelAnimationFrame(auto); auto = null; } }
      slider.addEventListener("input", function () { stopAuto(); setReps(repsAt(+slider.value), true); });
      ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { slider.addEventListener(ev, stopAuto, { passive: true }); });
      function pick(e) {
        var row = e.target.closest(".lad-row");
        if (!row) return;
        stopAuto();
        var i = +row.getAttribute("data-i");
        slider.value = i * 100;
        setReps(RANKS[i].reps, true);
      }
      list.addEventListener("click", pick);
      list.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } });
      list.addEventListener("pointerdown", stopAuto, { passive: true });

      setReps(0, false);
      /* the analytics rank row opens this ladder on its own exercise and reps, like the app's long press */
      document.addEventListener("rt-rank", function (e) {
        stopAuto();
        $(".rc-title", card).textContent = e.detail.name;
        $(".sheet-nav", sim).firstChild.nodeValue = e.detail.name;
        slider.value = sliderFor(e.detail.reps);
        setReps(e.detail.reps, true);
        $("#ranks").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      });
      /* RankNameShimmer and RankCitationLine: a lime sweep every 10 seconds */
      if (!reduced) { setTimeout(sweep, 1500); setInterval(function () { if (!document.hidden) sweep(); }, 10000); }
      var goal = sliderFor(7808);
      if (reduced) { slider.value = goal; setReps(7808, false); return; }
      onceVisible(sim, function () {
        var start = performance.now(), dur = 4800;
        auto = requestAnimationFrame(function tick(now) {
          var t = clamp((now - start) / dur, 0, 1), v = Math.round(goal * easeInOut(t));
          slider.value = v;
          setReps(t >= 1 ? 7808 : repsAt(v), true);
          auto = t < 1 ? requestAnimationFrame(tick) : null;
          if (t >= 1) sweep();
        });
      }, 0.35);
    })();

    /* ---------- ExerciseFigureView (#352): a skeleton looping one rep, white bones and every joint in
       its group's colour. Drawn from the app's own ExerciseBody loops (#figData: per exercise, 40
       frames of 14 joints in body lengths x 1000, y up, exported from the app's source). A canvas
       says which exercise (data-fig), how many app points wide it is (data-pt) and its look (data-look,
       #355): bones always one even grey; camera (joints in colour), polar (grey joints, the strap's dot beating on the chest in its
       heart rate zone's colour) or both (each look for 5.5 s). The page has no strap, so the dot's heart
       rate walks through zones 1 to 5, as the app does with no live reading. ---------- */
    var Figures = (function () {
      var data = null;
      /* BodyJoint: 0 nose, 1 neck, 2/3 shoulders, 4/5 elbows, 6/7 wrists, 8/9 hips, 10/11 knees, 12/13 ankles (left, right) */
      var BONES = [[2, 4], [4, 6], [8, 10], [10, 12], [2, 8], [1, 2], [1, 3], [8, 9], [3, 9], [9, 11], [11, 13], [3, 5], [5, 7], [1, 0]];
      /* JointGroup order and colours: shoulders systemBlue, hips green, elbows purple, wrists orange, knees yellow, ankles pink */
      var GROUPS = [[[2, 3], "#0a84ff"], [[8, 9], "#30d158"], [[4, 5], "#bf5af2"], [[6, 7], "#ff9f0a"], [[10, 11], "#ffd60a"], [[12, 13], "#ff375f"]];
      var MARGIN = 0.09, boxes = {}, sets = {}, raf = 0, lastDraw = -1e9;
      function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
      GROUPS.forEach(function (g) { g.push(hex(g[1])); });
      /* HeartRateZone colours, dark mode: zone 1 systemBlue, 2 Colors.work, 3 systemYellow, 4 systemOrange, 5 systemRed */
      var ZONE_RGB = [null, "10,132,255", "139,215,6", "255,214,10", "255,159,10", "255,69,58"];
      /* HeartRateZoneSettings defaults: the top of zones 0 to 4 */
      var ZONE_TOP = [103, 114, 133, 152, 171];
      function zoneOf(bpm) { for (var z = 0; z < ZONE_TOP.length; z++) if (bpm <= ZONE_TOP[z]) return z; return 5; }
      /* FigureHeart.walkBPM: up from zone 1 to zone 5 and back, 4 s a zone, gliding middle to middle */
      var MIDS = [109, 124, 143, 162, 181], WALK = MIDS.concat(MIDS.slice(1, 4).reverse());
      function walkBPM(t) {
        var at = (t / 4) % WALK.length, i = Math.floor(at), x = at - i, e = x * x * (3 - 2 * x);
        return WALK[i] + (WALK[(i + 1) % WALK.length] - WALK[i]) * e;
      }
      function beatPulse(p) { return p < 0.08 ? p / 0.08 : Math.exp(-(p - 0.08) * 5); }
      /* FigureLook.polarAmount: 0 camera, 1 Polar; "both" holds each 5.5 s and crossfades in 0.45 s */
      function polarAmount(look, t) {
        if (look === "polar") return 1;
        if (look !== "both" || reduced) return 0;
        var c = t % 11, r = function (x) { var p = Math.min(1, Math.max(0, x / 0.45)); return p * p * (3 - 2 * p); };
        return c < 5.5 ? 1 - r(c) : r(c - 5.5);
      }
      function box(n) {
        if (boxes[n]) return boxes[n];
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        data[n].frames.forEach(function (fr) {
          for (var i = 0; i < fr.length; i += 2) { var x = fr[i], y = fr[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        });
        return (boxes[n] = { x: x0 / 1000 - MARGIN, y: y0 / 1000 - MARGIN, w: (x1 - x0) / 1000 + 2 * MARGIN, h: (y1 - y0) / 1000 + 2 * MARGIN });
      }
      /* RepMotion.pose(at:): straight between the two nearest frames */
      function pose(f, p) {
        var N = f.frames.length, at = p * N, a = Math.floor(at) % N, b = (a + 1) % N, t = at - Math.floor(at), A = f.frames[a], B = f.frames[b], q = {};
        f.joints.forEach(function (j, i) { q[j] = [(A[2 * i] + (B[2 * i] - A[2 * i]) * t) / 1000, (A[2 * i + 1] + (B[2 * i + 1] - A[2 * i + 1]) * t) / 1000]; });
        return q;
      }
      function draw(cv, now) {
        var n = cv.getAttribute("data-fig"), f = data && data[n];
        if (!f) return;
        var dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h) return;
        var W = Math.round(w * dpr), H = Math.round(h * dpr);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        var ctx = cv.getContext("2d"), pt = w / (+cv.getAttribute("data-pt") || w);   /* CSS px per app point */
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
        var bx = box(n), s = Math.min(w / bx.w, h / bx.h), ox = (w - bx.w * s) / 2, oy = (h + bx.h * s) / 2;
        function P(c) { return [ox + (c[0] - bx.x) * s, oy - (c[1] - bx.y) * s]; }
        function dot(c, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 2 * Math.PI); ctx.fill(); }
        function seg(a, b, col, width, cap) { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = cap; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
        var secs = Math.max(f.seconds, 0.1), q = pose(f, reduced ? 0.5 : (now / 1000 % secs) / secs);
        var line = Math.max(1.5 * pt, s * 0.022), joint = Math.max(1.5 * pt, s * 0.02), floorY = oy + bx.y * s;
        if (!f.hangs) seg([ox, floorY], [ox + bx.w * s, floorY], "rgba(255,255,255,0.2)", Math.max(pt, line * 0.6), "butt");
        if (f.prop === "bar" && (q[6] || q[7])) { var y = P(q[6] || q[7])[1]; seg([ox, y], [ox + bx.w * s, y], "rgba(255,255,255,0.45)", line, "round"); }
        /* parallel bars for dips (#360): seen from the side, one bar under each hand, 0.16 body lengths each way */
        if (f.prop === "dipBars") [6, 7].forEach(function (j) { if (q[j]) { var c = P(q[j]), r = 0.16 * s; seg([c[0] - r, c[1]], [c[0] + r, c[1]], "rgba(255,255,255,0.45)", line, "round"); } });
        /* bones and head one even grey on both sides, in both looks: only the joints, or the strap's
           dot, are vivid (#355) */
        var polar = polarAmount(cv.getAttribute("data-look"), now / 1000), BONE = "rgba(255,255,255,0.45)";
        BONES.forEach(function (bn) { if (q[bn[0]] && q[bn[1]]) seg(P(q[bn[0]]), P(q[bn[1]]), BONE, line, "round"); });
        if (q[0]) dot(P(q[0]), Math.max(2.5 * pt, s * 0.058), BONE);
        if (f.prop === "bell" && f.bell.length) {
          var mx = 0, my = 0;
          f.bell.forEach(function (j) { mx += q[j][0]; my += q[j][1]; });
          /* grey in the Polar look like the joints (#355): only the heart rate dot keeps a colour */
          var bellCol = polarAmount(cv.getAttribute("data-look"), now / 1000) > 0.5 ? "rgba(255,255,255,0.45)" : LIME;
          dot(P([mx / f.bell.length, my / f.bell.length]), Math.max(3 * pt, s * 0.05), bellCol);
        }
        GROUPS.forEach(function (g) {
          var c = g[2], col = polar <= 0 ? g[1] : "rgba(" + c.map(function (v) { return Math.round(v + (255 - v) * polar); }).join(",") + "," + (1 + (0.45 - 1) * polar).toFixed(3) + ")";
          g[0].forEach(function (j) { if (q[j]) dot(P(q[j]), joint, col); });
        });
        /* the strap's dot on the breastbone, a beat at the heart rate in its zone's colour (#355) */
        if (polar > 0 && q[2] && q[3] && q[8] && q[9]) {
          var sx = (q[2][0] + q[3][0]) / 2, sy = (q[2][1] + q[3][1]) / 2, hx = (q[8][0] + q[9][0]) / 2, hy = (q[8][1] + q[9][1]) / 2;
          var chest = P([sx + (hx - sx) * 0.3, sy + (hy - sy) * 0.3]), r = Math.max(2.2 * pt, s * 0.045);
          var bpm = walkBPM(now / 1000), rgb = ZONE_RGB[Math.max(1, zoneOf(Math.round(bpm)))];
          if (cv._t != null) cv._ph = ((cv._ph || 0) + Math.max(0, Math.min(0.2, (now - cv._t) / 1000)) * bpm / 60) % 1;
          cv._t = now;
          var pulse = reduced ? 0.5 : beatPulse(cv._ph || 0);
          dot(chest, r * (1.9 + 1.1 * pulse), "rgba(" + rgb + "," + ((0.14 + 0.3 * pulse) * polar).toFixed(3) + ")");
          dot(chest, r * (1 + 0.25 * pulse), "rgba(" + rgb + "," + ((0.7 + 0.3 * pulse) * polar).toFixed(3) + ")");
        }
      }
      function all() { var out = []; for (var k in sets) out = out.concat(sets[k]); return out; }
      /* 30 frames a second, as TimelineView(minimumInterval: 1/30); one still frame under Reduce Motion */
      function frame(now) {
        raf = 0;
        var list = all();
        if (!list.length) return;
        if (now - lastDraw >= 31) { lastDraw = now; list.forEach(function (cv) { draw(cv, now); }); }
        if (!reduced) raf = requestAnimationFrame(frame);
      }
      return {
        ok: false,
        setData: function (d) {
          data = d; this.ok = !!d; boxes = {};
          if (d && all().length) { lastDraw = -1e9; if (!raf) raf = requestAnimationFrame(frame); }
        },
        /* show(key, canvases): these draw until show(key, []) */
        show: function (key, list) { sets[key] = list || []; lastDraw = -1e9; if (data && !raf) raf = requestAnimationFrame(frame); }
      };
    })();

    /* The Trainer card: with scripts, the screen without its skeletons and the app's skeletons moving
       in their slots, only while the card is on screen */
    function initTrainerLive() {
      var live = $("#trLive");
      if (!live || !Figures.ok) return;
      live.hidden = false;
      var figs = $$(".fig", live);
      if (!hasIO) { Figures.show("trainer", figs); return; }
      new IntersectionObserver(function (es) { Figures.show("trainer", es[0].isIntersecting ? figs : []); }, { rootMargin: "60px" }).observe(live);
    }

    /* ---------- The phone: the app's first screen, playable ----------
       TimerConfigView (app 1.74: two pages, TIME and REPS (#373), REPS drawn as dots (#377), the RUN tab of #335 in the middle since #341)
       and TimerRunningView on an iPhone 17 Pro, 402 x 874 pt.
       Every control does what it does in the app. The first touch of each one explains itself in
       the app's own onboarding card, and "Take the tour" runs the app's welcome tour. */
    (function () {
      var phone = $("#phone"), screen = $("#screen");
      if (!phone) return;

      /* ---- workouts: the built in templates and presets (Models.swift) ---- */
      var RS = 0.8;                                    /* RingScale.current on a 402 pt phone (#332) */
      var SOLDIER = { PUSHUPS: 17029, SQUATS: 22204, PULLUPS: 7808 };   /* same soldier as the screenshots */
      /* the tab bar's order since #341: the run sits in the middle */
      var TABS = ["work", "rest", "run", "exercises", "rounds"];
      /* the config pages sideways (ConfigPageOrder, #373): TIME and REPS, the only two */
      var MODES = ["time", "reps"];
      var MODE_NAME = { time: "TIME", reps: "REPS" };
      /* What ends a workout (#373), as the last tab's two buttons say it: TIME its rounds or a target
         (FOR TIME: the sets keep their time until every target is done), REPS a target or a time limit
         (AMRAP). Here a REPS workout ending on time keeps mode "amrap", and a TIME one ending on its
         targets carries target: true. */
      function finishOf(c) { return c.mode === "time" ? (c.target ? "target" : "rounds") : c.mode === "amrap" ? "time" : "target"; }
      function forTime(c) { return c.mode === "time" && !!c.target; }
      /* ConfigTab.label(for:) */
      function label(t) {
        if (t === "work") return mode === "time" ? "Time/Set" : "Reps/Set";
        if (t === "rounds") return { rounds: "Rounds", target: "Target", time: "Time" }[finishOf(cfg)];
        return { rest: "Rest", exercises: "Exercises", run: "Run" }[t];
      }
      /* runs are in kilometers, the app's default unit; miles are a setting there */
      var RUN_HINT = "Run before or after the workout, measured by GPS";
      /* ConfigTab.explainer(for:) (#373) */
      function explain(t) {
        if (t === "work") return mode === "time" ? "How long each set of work lasts" : "How many reps you do in one set";
        if (t === "rest") return "How long you rest between sets";
        if (t === "exercises") return "Exercises done during this workout, in order";
        if (t === "run") return RUN_HINT;
        var f = finishOf(cfg);
        return f === "rounds" ? "How many times the circuit repeats" : f === "time" ? "As many reps as you can before the time runs out"
          : mode === "time" ? "For time: sets repeat until each target is done" : "Total reps to finish the workout";
      }
      /* ConfigLockMessage: the buttons a finish greys out say why */
      var LOCK = { amrapLadder: "AMRAP has no ladder: sets repeat until time is up", amrapContinuous: "AMRAP always rotates the exercises in order",
                   targetLadder: "A target has no ladder: sets repeat until it is reached" };
      /* the bundled starters (#306, #350), in the library's order */
      var LIBRARY = ["PULLUPS", "PUSHUPS", "SQUATS", "BURPEES", "SWINGS", "SNATCHES", "SITUPS", "LUNGES", "JUMPING JACKS"];
      var MAX_EX = 3;                                  /* WorkoutConfiguration.maxExercises (#336) */
      function builtIns() {
        /* page order (ConfigPageOrder.vertical, #373): TIME opens on its base page, then its presets;
           REPS on its presets, MURPH, CINDY and PUSHUP TEST, with its base page CENTURION last.
           CINDY and the PUSHUP TEST end on a time limit (AMRAP, #347): s is reps per set, 0 the one
           non-stop set (MAX), limit the time; t is kept for a switch to TARGET, as the app keeps it */
        return {
          time: [{ id: "tabata", name: "TABATA", base: true, cfg: { mode: "time", rest: 10, rounds: 8, mixed: false, ladder: null, ex: [{ n: "SQUATS", w: 20 }], run: [0, 0] } },
                 { id: "emom", name: "EMOM", cfg: { mode: "time", rest: 50, rounds: 20, mixed: false, ladder: null, ex: [{ n: "PULLUPS", w: 10 }], run: [0, 0] } }],
          reps: [{ id: "murph", name: "MURPH", cfg: { mode: "reps", rest: 10, rounds: 1, mixed: true, ladder: null, ex: [{ n: "PULLUPS", t: 100, s: 2 }, { n: "PUSHUPS", t: 200, s: 4 }, { n: "SQUATS", t: 300, s: 6 }], run: [0, 0] } },
                 { id: "cindy", name: "CINDY", cfg: { mode: "amrap", rest: 0, limit: 1200, mixed: true, ladder: null, ex: [{ n: "PULLUPS", t: 100, s: 5 }, { n: "PUSHUPS", t: 200, s: 10 }, { n: "SQUATS", t: 300, s: 15 }], run: [0, 0] } },
                 { id: "pushuptest", name: "PUSHUP TEST", cfg: { mode: "amrap", rest: 0, limit: 120, mixed: true, ladder: null, ex: [{ n: "PUSHUPS", t: 100, s: 0 }], run: [0, 0] } },
                 { id: "centurion", name: "CENTURION", base: true, cfg: { mode: "reps", rest: 30, rounds: 1, mixed: false, ladder: null, ex: [{ n: "PUSHUPS", t: 100, s: 5 }], run: [0, 0] } }]
        };
      }
      /* the visitor's own presets and settings stay in this browser only */
      var KEY = "rt-phone-1", store = (function () {
        try {
          var v = JSON.parse(localStorage.getItem(KEY));
          if (v && v.pages && v.pages.time && v.pages.reps) {
            /* saved before the RUN tab: no runs, as the app decodes a config without them */
            v.pages.time.concat(v.pages.reps).forEach(function (p) { if (!p.cfg.run) p.cfg.run = [0, 0]; });
            /* saved with an AMRAP page (#347): it folds into REPS (#373), its workouts above CENTURION
               and its base page, the PUSHUP TEST, a saved workout like the rest */
            var hadAmrap = !!v.pages.amrap, base = v.pages.reps.filter(function (p) { return p.base; }), own = v.pages.reps.filter(function (p) { return !p.base; });
            (v.pages.amrap || []).forEach(function (p) { delete p.base; p.cfg.ex.forEach(function (x) { if (!(x.t > 0)) x.t = 100; }); own.push(p); });
            delete v.pages.amrap;
            /* saved before AMRAP: its two built-ins arrive, as CINDY seeds for existing users */
            if (!hadAmrap) builtIns().reps.forEach(function (b) { if ((b.id === "cindy" || b.id === "pushuptest") && !own.some(function (p) { return p.id === b.id; })) own.push(b); });
            v.pages.reps = own.concat(base);
            /* saved before the cap of three exercises (#336) */
            v.pages.time.concat(v.pages.reps).forEach(function (p) { p.cfg.ex = p.cfg.ex.slice(0, MAX_EX); });
            return v;
          }
        } catch (e) {}
        return { pages: builtIns(), tips: true, sound: true };
      })();
      function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
      function clone(o) { return JSON.parse(JSON.stringify(o)); }
      function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
      function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

      var mode = "time", idx = { time: 0, reps: 0 };
      function pages() { return store.pages[mode]; }
      function page() { return pages()[idx[mode]]; }
      var cfg = clone(page().cfg), tab = null, pick = 0, naming = null, running = null, menuOpen = false;
      function dirty() { return !same(cfg, page().cfg); }

      /* ---- WorkoutViewModel.progressSegments ---- */
      function setsOf(c, e) {
        if (c.ladder) return c.ladder.slice();
        var x = c.ex[e], out = [], left = x.t;
        while (left > 0) { var k = Math.min(x.s, left); out.push(k); left -= k; }
        return out.length ? out : [1];
      }
      function segments(c) {
        var out = [], r, e;
        if (c.mode === "amrap") {
          /* one round, the sets that repeat until the time runs out, weighted by reps; a non-stop
             set (MAX) takes the largest set's weight, so it never draws as a sliver */
          var sizes = c.ex.map(function (x) { return x.s; }), largest = Math.max(1, Math.max.apply(null, sizes));
          var ws = sizes.map(function (k) { return k > 0 ? k : largest; }), rw = Math.max(1, sum(ws) / ws.length * 0.25);
          ws.forEach(function (w, i) {
            out.push({ type: "work", ex: i, set: 0, reps: c.ex[i].s, w: w, secs: c.ex[i].s * 2.2, name: c.ex[i].n });
            if (c.rest > 0) out.push({ type: "rest", ex: i, w: rw, secs: c.rest, name: c.ex[i].n });
          });
        } else if (c.mode === "time" && !c.target) {
          var rounds = c.ladder ? c.ladder.length : c.rounds;
          var push = function (e, r) {
            var w = c.ladder ? c.ladder[r] : c.ex[e].w;
            out.push({ type: "work", ex: e, round: r, secs: w, w: w, name: c.ex[e].n });
            if (c.rest > 0) out.push({ type: "rest", ex: e, round: r, secs: c.rest, w: c.rest, name: c.ex[e].n });
          };
          if (c.mixed) for (r = 0; r < rounds; r++) for (e = 0; e < c.ex.length; e++) push(e, r);
          else for (e = 0; e < c.ex.length; e++) for (r = 0; r < rounds; r++) push(e, r);
        } else {
          /* REPS, or a TARGET in TIME (#373): sets repeat until it is reached, so each exercise is one arc the size of its target */
          var per = c.ex.map(function (x, i) { return c.target ? [Math.max(1, x.t)] : setsOf(c, i); });
          var all = [].concat.apply([], per), restW = Math.max(1, sum(all) / all.length * 0.25);
          var add = function (k, e, n) {
            out.push({ type: "work", ex: e, set: n, reps: k, w: Math.max(1, k), secs: k * 2.2, name: c.ex[e].n });
            if (c.rest > 0) out.push({ type: "rest", ex: e, w: restW, secs: c.rest, name: c.ex[e].n });
          };
          if (!c.mixed) per.forEach(function (sz, e) { sz.forEach(function (k, n) { add(k, e, n); }); });
          else {
            var most = Math.max.apply(null, per.map(function (x) { return x.length; }));
            for (r = 0; r < most; r++) per.forEach(function (sz, e) { if (r < sz.length) add(sz[r], e, r); });
          }
        }
        var tot = sum(out.map(function (s) { return s.w; })), cum = 0;
        out.forEach(function (s) { s.t0 = cum / tot; cum += s.w; s.t1 = cum / tot; });
        return out;
      }
      function totalSecs(c) { return sum(segments(c).map(function (s) { return s.secs; })); }
      function targetOf(c, e) { return c.ladder ? sum(c.ladder) : c.ex[e].t; }
      function totalReps(c) { return sum(c.ex.map(function (x, e) { return targetOf(c, e); })); }
      function totalText(c) { return c.mode === "amrap" ? mmss(c.limit) : c.mode === "time" && !c.target ? mmss(totalSecs(c)) : String(totalReps(c)); }
      /* AMRAP's work chip and card read MAX for the one non-stop set */
      function perSet(x) { return x.s ? String(x.s) : "MAX"; }

      /* RunDistance (#335): meters, shown in tenths of a kilometer, 0 (no run) up to a marathon */
      function km(m) { return (m / 1000).toFixed(1); }
      function runStep(m, steps) { return clamp((Math.round(m / 100) + steps) * 100, 0, 42195); }
      /* the card a drag on the RUN tab edits: the first run with a distance, else BEFORE */
      function firstPick(t) { return t === "run" && !cfg.run[0] && cfg.run[1] ? 1 : 0; }

      /* tabDisplayValue and PickerValueView */
      function tabValue(t) {
        if (cfg.mode === "amrap") {
          if (t === "work") return cfg.ex.some(function (x) { return !x.s; }) ? "MAX" : String(sum(cfg.ex.map(function (x) { return x.s; })));
          if (t === "rounds") return mmss(cfg.limit);        /* AMRAP's last tab is its time limit */
        }
        if (t === "work") {
          if (cfg.ladder) return cfg.mode === "reps" ? String(sum(cfg.ladder)) : mmss(sum(cfg.ladder));
          return cfg.mode === "reps" ? String(sum(cfg.ex.map(function (x) { return x.s; }))) : mmss(sum(cfg.ex.map(function (x) { return x.w; })));
        }
        if (t === "rest") return mmss(cfg.rest);
        if (t === "exercises") return String(cfg.ex.length);
        if (t === "run") return km(cfg.run[0] + cfg.run[1]);     /* both runs together, no unit */
        return cfg.mode === "reps" || cfg.target ? String(totalReps(cfg)) : String(cfg.ladder ? cfg.ladder.length : cfg.rounds);
      }
      function pickerValue(t) {
        if (cfg.mode === "amrap") {
          if (t === "work") return perSet(cfg.ex[pick]);
          if (t === "rounds") return mmss(cfg.limit);
        }
        if (t === "work") {
          if (cfg.ladder) return cfg.mode === "reps" ? String(sum(cfg.ladder)) : mmss(sum(cfg.ladder));
          return cfg.mode === "reps" ? String(cfg.ex[pick].s) : mmss(cfg.ex[pick].w);
        }
        if (t === "rest") return mmss(cfg.rest);
        if (t === "exercises") return String(cfg.ex.length);
        if (t === "run") return km(cfg.run[pick]);
        return cfg.mode === "reps" || cfg.target ? String(cfg.ex[pick].t) : String(cfg.ladder ? cfg.ladder.length : cfg.rounds);
      }
      function locked(t) { return t === "rounds" && !!cfg.ladder; }
      function draggable(t) { return t !== "exercises" && !(t === "work" && cfg.ladder) && !locked(t); }

      /* ---- elements ---- */
      var el = {
        cfg: $("#cfg"), menu: $("#cfgMenu"), title: $("#cfgTitle"), mode: $("#cfgMode"), name: $("#cfgName"), edit: $("#cfgEdit"), plus: $("#cfgPlus"),
        dots: $("#cfgDots"), vdots: $("#cfgVdots"), banner: $("#cfgBanner"), preset: $("#cfgPreset"), ring: $("#cfgRing"), value: $("#cfgValue"),
        num: $("#cfgNum"), unit: $("#cfgUnit"), total: $("#cfgTotal"), modeLbl: $("#cfgModeLbl"), modes: $("#cfgModes"), cards: $("#cfgCards"),
        explain: $("#cfgExplain"), play: $("#cfgPlay"), tabs: $("#cfgTabs"), menuOv: $("#menuOv"), pickOv: $("#pickOv"), pickPanel: $("#pickPanel"),
        alertOv: $("#alertOv"), run: $("#run")
      };
      var chevL = $(".cfg-title .chev.l"), chevR = $(".cfg-title .chev.r");
      var glowCv = $("canvas.glow", el.ring), arcCv = $("canvas.arcs", el.ring), gctx = glowCv.getContext("2d"), actx = arcCv.getContext("2d");
      var rimCv = $("canvas.rimglow", el.value), rctx = rimCv.getContext("2d");
      var modeCards = $$(".mode-card"), chipsEl = $("#presetChips"), mistEl = $(".mist", screen);
      el.tabs.innerHTML = TABS.map(function (t) { return '<button type="button" class="g rim rim-grey tab" data-t="' + t + '"><span class="in"><span class="ic"></span><b></b></span></button>'; }).join("");
      var tabEls = $$(".tab", el.tabs);
      function px() { return screen.clientWidth / 402; }       /* one app point in CSS pixels */

      /* ---- RingDots.turns (#377): REPS draws its ring as dots, TIME as solid arcs. Every arc gets about
         as many dots as fit 1.75 line widths apart, at least one, each centred in an equal share of it,
         so a set's dots are even and the gap to the next set wider; a dot within 1.4 line widths of an
         earlier arc's last dot is left out (crowded rings, like MURPH), and the ring's last against its
         first. Laid out on the config ring (radius 160.5, line 9) for the config ring and the workout
         screen alike, so the dots never move between them. Turns run clockwise from 12 o'clock. ---- */
      function ringDots(arcs) {
        var circ = 2 * Math.PI * 160.5, step = 1.75 * 9 / circ, nearest = 1.4 * 9 / circ;
        var out = arcs.map(function () { return []; }), last = null, first = null;
        arcs.forEach(function (a, i) {
          if (!(a.to > a.from)) return;
          var n = Math.max(1, Math.floor((a.to - a.from) / step + 0.3)), share = (a.to - a.from) / n;
          for (var k = 0; k < n; k++) {
            var turn = a.from + (k + 0.5) * share;
            if (last && last.arc !== i && turn - last.turn < nearest) continue;
            out[i].push(turn); last = { arc: i, turn: turn };
            if (!first) first = last;
          }
        });
        if (last && first && last.arc !== first.arc && first.turn + 1 - last.turn < nearest) out[last.arc].pop();
        return out;
      }
      /* a segment's painted stretch: its share of the ring less its gaps (CircularSegmentedBar.idleArcs) */
      function stretch(sg) { var gap = Math.min(2 / 360, (sg.t1 - sg.t0) * 0.22), a = sg.t0 + gap, b = sg.t1 - gap; return { from: a, to: b > a ? b : a + 0.0005 }; }
      function dotsOf(c) { return ringDots(segments(c).map(stretch)); }

      /* ---- CircularSegmentedBar: idle, opening animation, and the tab highlights ---- */
      var ringState = { draw: 1, split: 1, fill: reduced ? 1 : 0 };
      function litSeg(sg) {
        if (!tab) return true;
        if (tab === "run") return false;             /* the runs are not segments of the ring */
        if (tab === "rest") return sg.type === "rest";
        if (sg.type !== "work") return false;
        if (cfg.mode === "amrap") return tab === "work" ? sg.ex === pick : true;
        if (tab === "exercises" || cfg.ladder) return true;
        if (cfg.mode === "reps" || cfg.target || (tab === "work" && cfg.ex.length > 1)) return sg.ex === pick;
        return true;
      }
      function drawRing() {
        var dpr = Math.min(2, window.devicePixelRatio || 1), size = el.ring.clientWidth;
        if (!size) return;
        [glowCv, arcCv].forEach(function (cv) { var want = Math.round(size * dpr); if (cv.width !== want) { cv.width = want; cv.height = want; } });
        var s = size / 360, lw = 9 * s, R = 160.5 * s, c = size / 2, segs = segments(cfg);
        [gctx, actx].forEach(function (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size); ctx.lineCap = "round"; ctx.globalAlpha = 1; ctx.setLineDash([]); });
        /* REPS paints its arcs as dots, each the line's width across (#377): a fill moves a dot at a time */
        var dotted = mode === "reps", dots = dotted ? ringDots(segs.map(stretch)) : null, all = dotted ? [].concat.apply([], dots) : null;
        function spots(ctx, list, a, b, color, width) {
          ctx.fillStyle = color;
          list.forEach(function (turn) {
            if (turn < a - 1e-9 || turn > b + 1e-9) return;
            var ang = -Math.PI / 2 + turn * 2 * Math.PI;
            ctx.beginPath(); ctx.arc(c + R * Math.cos(ang), c + R * Math.sin(ang), width / 2, 0, 2 * Math.PI); ctx.fill();
          });
        }
        function arc(ctx, a, b, color, width, i) {
          if (dotted) { spots(ctx, i == null ? all : dots[i], a, b, color, width); return; }
          ctx.strokeStyle = color; ctx.lineWidth = width;
          ctx.beginPath(); ctx.arc(c, c, R, -Math.PI / 2 + a * 2 * Math.PI, -Math.PI / 2 + b * 2 * Math.PI); ctx.stroke();
        }
        var st = ringState;
        if (st.split < 1 && st.draw > 0) {
          gctx.globalAlpha = actx.globalAlpha = 1 - st.split;
          arc(gctx, 0, st.draw, "rgba(255,255,255,0.07)", 15 * s);
          arc(actx, 0, st.draw, "rgba(255,255,255,0.15)", lw);
          gctx.globalAlpha = actx.globalAlpha = 1;
        }
        if (st.split <= 0) return;
        gctx.globalAlpha = actx.globalAlpha = st.split;
        /* drained arcs leave a dotted track behind */
        if (tab) {
          actx.save(); actx.setLineDash([0.01, 6 * s]); actx.strokeStyle = "rgba(255,255,255,0.22)"; actx.lineWidth = 2 * s;
          actx.beginPath(); actx.arc(c, c, R, 0, 2 * Math.PI); actx.stroke(); actx.restore();
        }
        var order = segs.map(function (x, i) { return i; }).sort(function (x, y) {
          var wx = segs[x].type === "work", wy = segs[y].type === "work";
          return wx === wy ? x - y : (wx ? 1 : -1);
        });
        order.forEach(function (i) {
          var sg = segs[i];
          if (!litSeg(sg)) return;
          var span = stretch(sg), a = span.from, b = span.to;
          var work = sg.type === "work", f = st.fill;
          if (f < 1) arc(actx, f > 0 ? a + (b - a) * f : a, b, "rgba(255,255,255,0.12)", lw, i);
          if (f > 0) {
            var e = a + (b - a) * f;
            arc(actx, a, e, work ? LIME : GREY, lw, i);
            arc(gctx, a, e, work ? "rgba(139,215,6,0.4)" : "rgba(99,99,102,0.4)", lw + 6 * s, i);
          }
        });
        /* exercise number badges on the exercises tab */
        if (tab === "exercises") {
          var works = segs.filter(function (x) { return x.type === "work"; });
          if (works.length <= 48) works.forEach(function (sg) {
            var ang = -Math.PI / 2 + (sg.t0 + sg.t1) * Math.PI, br = R + 16 * s, x = c + br * Math.cos(ang), y = c + br * Math.sin(ang);
            actx.fillStyle = "#24400a"; actx.strokeStyle = LIME; actx.lineWidth = 0.8 * s;
            actx.beginPath(); actx.arc(x, y, 7.5 * s, 0, 2 * Math.PI); actx.fill(); actx.stroke();
            actx.fillStyle = "#d9ff9c"; actx.font = "600 " + (9 * s).toFixed(1) + "px " + getComputedStyle(screen).fontFamily;
            actx.textAlign = "center"; actx.textBaseline = "middle"; actx.fillText(String(sg.ex + 1), x, y + 0.5 * s);
          });
        }
        gctx.globalAlpha = actx.globalAlpha = 1;
      }

      /* ---- RunningRimView (#333): a misty electric current laps the value box once every 5.5 s breath (#357) ----
         The app's layers one for one: a haze round the box, a mist and a glow along the trail, a hot
         core on its front half and sparks at the head. The box shrinks with the ring (#332) and its
         glow with it, so every size below is points times RS. */
      var rim = { pts: null };
      function rimPath() {
        var dpr = Math.min(2, window.devicePixelRatio || 1), s = RS * px(), bleed = 40 * s;
        var w = el.value.offsetWidth, h = el.value.offsetHeight, W = w + 2 * bleed, H = h + 2 * bleed;
        if (!w) return;
        if (rimCv.width !== Math.round(W * dpr) || rimCv.height !== Math.round(H * dpr)) { rimCv.width = Math.round(W * dpr); rimCv.height = Math.round(H * dpr); }
        var r = Math.min(28 * s, h / 2), lx = bleed, ty = bleed, rx = bleed + w, by = bleed + h, raw = [], pts = [], N = 360, i;
        function line(x0, y0, x1, y1, n) { for (i = 0; i < n; i++) raw.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); }
        function corner(cx, cy, a0) { for (i = 0; i < 12; i++) raw.push([cx + r * Math.cos(a0 + Math.PI / 2 * i / 12), cy + r * Math.sin(a0 + Math.PI / 2 * i / 12)]); }
        /* SwiftUI's rounded rectangle starts halfway down the right edge and runs clockwise */
        line(rx, ty + h / 2, rx, by - r, 12); corner(rx - r, by - r, 0);
        line(rx - r, by, lx + r, by, 24); corner(lx + r, by - r, Math.PI / 2);
        line(lx, by - r, lx, ty + r, 12); corner(lx + r, ty + r, Math.PI);
        line(lx + r, ty, rx - r, ty, 24); corner(rx - r, ty + r, -Math.PI / 2);
        line(rx, ty + r, rx, ty + h / 2, 12);
        var acc = [0];
        for (i = 1; i <= raw.length; i++) { var p = raw[i - 1], q = raw[i % raw.length]; acc.push(acc[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
        var total = acc[raw.length], j = 0;
        for (var k = 0; k < N; k++) {
          var d = total * k / N;
          while (acc[j + 1] < d) j++;
          var f = (d - acc[j]) / (acc[j + 1] - acc[j] || 1), a = raw[j], b = raw[(j + 1) % raw.length];
          pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
        }
        rim = { pts: pts, w: W, h: H, dpr: dpr, s: s };
      }
      function rimAt(f) { var n = rim.pts.length, x = ((f % 1) + 1) % 1 * n, i = Math.floor(x), t = x - i, a = rim.pts[i % n], b = rim.pts[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      /* the border from f0 to f1, as points */
      function rimArc(f0, f1) { var n = Math.ceil((f1 - f0) * rim.pts.length) + 1, out = []; for (var i = 0; i <= n; i++) out.push(rimAt(f0 + (f1 - f0) * i / n)); return out; }
      function hash(st, slot) { var x = Math.sin(st * 12.9898 + slot * 78.233) * 43758.5453; return x - Math.floor(x); }
      function noise(x, seed) { var i = Math.floor(x), f = x - i, e = f * f * (3 - 2 * f); return hash(i, seed) + (hash(i + 1, seed) - hash(i, seed)) * e; }
      var RIM = "139,215,6", HOT = "191,235,151";      /* Colors.work, and it mixed 45% toward white */
      function polyline(ctx, pts, width, style) {
        ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = style;
        ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
      }
      function disc(ctx, p, radius, style) { ctx.fillStyle = style; ctx.beginPath(); ctx.arc(p[0], p[1], radius, 0, 2 * Math.PI); ctx.fill(); }
      /* fadeIn: nothing at `from`, full at the head, dimmed unevenly by `shimmer` like a live current */
      function fadeIn(ctx, rgb, peak, from, to, t, shimmer, seed) {
        var g = ctx.createLinearGradient(from[0], from[1], to[0], to[1]);
        for (var k = 0; k <= 8; k++) {
          var at = k / 8, pulse = 1 - shimmer + shimmer * noise(t * 9 - at * 4, seed);
          g.addColorStop(at, "rgba(" + rgb + "," + (peak * Math.pow(at, 1.6) * pulse).toFixed(4) + ")");
        }
        return g;
      }
      /* A blurred layer: the shapes are drawn off canvas and only their shadow, in `rgb`, lands on it.
         Shadows ignore the canvas transform, so the offset and blur are in device pixels, and a
         shadow's blur is twice the Gaussian's deviation, which is what SwiftUI's blur radius is. */
      function blurred(ctx, rgb, radius, draw) {
        ctx.save();
        ctx.shadowColor = "rgb(" + rgb + ")"; ctx.shadowBlur = 2 * radius * rim.dpr; ctx.shadowOffsetX = 10000 * rim.dpr;
        ctx.translate(-10000, 0);
        draw(ctx);
        ctx.restore();
      }
      function drawRim(now) {
        if (!rim.pts) return;
        /* one 2.4 s lap, then a rest, every 5.5 s, whatever the heart rate (#357) */
        var LAP = 2.4, BREATH = 5.5;
        var ctx = rctx, s = rim.s, t = now / 1000, inC = t % BREATH, ring = rim.pts.concat([rim.pts[0]]);
        ctx.setTransform(rim.dpr, 0, 0, rim.dpr, 0, 0);
        ctx.clearRect(0, 0, rim.w, rim.h);
        if (tab || running || naming) return;
        if (reduced) {
          /* Reduce Motion: a calm haze round the whole box, nothing moving */
          blurred(ctx, RIM, 8 * s, function (c) { polyline(c, ring, 8 * s, "rgba(0,0,0,0.2)"); });
          blurred(ctx, RIM, 2 * s, function (c) { polyline(c, ring, 2.5 * s, "rgba(0,0,0,0.25)"); });
          polyline(ctx, ring, 1 * s, "rgba(" + RIM + ",0.3)");
          return;
        }
        if (inC >= LAP) return;
        var strength = Math.min(1, inC / 0.5, (LAP - inC) / 0.5) * (0.78 + 0.22 * noise(t * 18, 7));
        var arcLen = 0.28, head = (inC / LAP) % 1, hp = rimAt(head), tp = rimAt(head - arcLen), mp = rimAt(head - arcLen / 2);
        var trail = rimArc(head - arcLen, head), front = rimArc(head - arcLen / 2, head);
        /* the whole box breathes faintly, so the trail rises out of a haze */
        blurred(ctx, RIM, 10 * s, function (c) { polyline(c, ring, 10 * s, "rgba(0,0,0," + (0.12 * strength).toFixed(4) + ")"); });
        /* mist: wide and soft */
        blurred(ctx, RIM, 10 * s, function (c) {
          polyline(c, trail, 14 * s, fadeIn(c, "0,0,0", 0.85 * strength, tp, hp, t, 0, 0));
          disc(c, hp, 9 * s, "rgba(0,0,0," + (0.6 * strength).toFixed(4) + ")");
        });
        /* glow: the body of the current, shimmering, with a flare at the head */
        blurred(ctx, RIM, 4 * s, function (c) { polyline(c, trail, 5 * s, fadeIn(c, "0,0,0", strength, tp, hp, t, 0.5, 3)); });
        blurred(ctx, HOT, 4 * s, function (c) { disc(c, hp, 6 * s, "rgba(0,0,0," + (0.9 * strength).toFixed(4) + ")"); });
        /* core: front half only, so the trail ends in haze rather than in a line */
        polyline(ctx, front, 1.4 * s, fadeIn(ctx, HOT, 0.9 * strength, mp, hp, t, 0.35, 5));
        disc(ctx, hp, 1.6 * s, "rgba(255,255,255," + (0.95 * strength).toFixed(4) + ")");
        /* sparks: a few specks crackling just off the path near the head, re-rolled 24 times a second */
        var tick = Math.floor(t * 24);
        for (var i = 0; i < 3; i++) {
          var along = hash(tick, i), across = hash(tick, i + 10) - 0.5, sz = hash(tick, i + 20), f = head - along * arcLen * 0.45;
          var p = rimAt(f), q = rimAt(f - 0.002), dx = p[0] - q[0], dy = p[1] - q[1], L = Math.max(Math.hypot(dx, dy), 0.001);
          disc(ctx, [p[0] - dy / L * across * 10 * s, p[1] + dx / L * across * 10 * s], (0.5 + sz * 0.9) * s, "rgba(255,255,255," + ((0.25 + 0.6 * sz) * (1 - along) * strength).toFixed(4) + ")");
        }
      }

      /* ---- one render for the whole config screen ---- */
      var lastValue = "";
      function setValue(text, roll) {
        if (el.num.textContent === text) return;
        el.num.textContent = text;
        if (roll && !reduced) retrigger(el.num, "roll");
        rimPath();
      }
      function tabIcon(t) {
        if (t === "work") return cfg.ladder ? I.stairs : cfg.mode === "time" ? I.clock : I.play;
        if (t === "rest") return I.pause;
        if (t === "exercises") return cfg.mixed ? I.shuffle : I.repeat;
        if (t === "run") return I.run;
        /* the last tab shows what ends the workout (#373): rounds, a target, or REPS's time limit */
        if (cfg.mode === "amrap") return I.timer;
        return cfg.mode === "time" && !cfg.target ? I.layers : I.layersDown;
      }
      function render(opts) {
        opts = opts || {};
        var isDirty = dirty(), p = page();
        screen.classList.toggle("tabbed", !!tab);
        el.cfg.classList.toggle("tabopen", !!tab);
        el.cfg.classList.toggle("naming", !!naming);
        el.cfg.classList.toggle("drag", !!tab && draggable(tab));
        el.cfg.classList.toggle("runoff", tab === "run" && !cfg.run[pick]);
        /* header */
        if (tab) {
          var at = TABS.indexOf(tab), prev = TABS.slice(0, at).filter(function (t) { return !locked(t); }).length, next = TABS.slice(at + 1).filter(function (t) { return !locked(t); }).length;
          el.mode.textContent = label(tab).toUpperCase();
          chevL.className = "chev l" + (prev ? "" : " off"); chevR.className = "chev r" + (next ? "" : " off");
          el.edit.innerHTML = isDirty ? I.check : I.x;
          el.edit.classList.toggle("lit", isDirty);
          el.edit.setAttribute("aria-label", isDirty ? "Save current workout" : "Close tab");
        } else {
          /* the mode name alone, as the app's pill since #377 (v1.74.2): no stopwatch or # before it */
          el.mode.textContent = MODE_NAME[mode] + " MODE";
          chevL.className = "chev l" + (mode === MODES[0] ? " gone" : ""); chevR.className = "chev r" + (mode === MODES[MODES.length - 1] ? " gone" : "");
          el.edit.innerHTML = naming || isDirty ? I.check : I.pencil;
          el.edit.classList.toggle("lit", !naming && isDirty);
          el.edit.setAttribute("aria-label", naming ? "Confirm name" : isDirty ? "Save current workout" : "Rename workout");
        }
        el.plus.classList.toggle("on", isDirty && !naming);
        var canDelete = naming === "rename" && !p.base;
        el.menu.innerHTML = canDelete ? I.trash : I.menu;
        el.menu.classList.toggle("trash", canDelete);
        el.dots.innerHTML = (tab ? TABS : MODES).map(function (k) { return "<i" + ((tab ? k === tab : k === mode) ? ' class="on"' : "") + "></i>"; }).join("");
        el.vdots.innerHTML = pages().length > 1 ? pages().map(function (q, i) { return '<i data-i="' + i + '"' + (i === idx[mode] ? ' class="on"' : "") + "></i>"; }).join("") : "";
        /* preset label: name, or UNSAVED */
        el.preset.textContent = isDirty ? "UNSAVED" : p.name;
        el.preset.classList.toggle("unsaved", isDirty);
        banner(isDirty && !naming && !running ? "confirm" : null);
        /* centre */
        var big = tab ? pickerValue(tab) : totalText(cfg);
        setValue(big, opts.roll);
        /* the time limit is AMRAP's big value, the reps to do FOR TIME's; the word says what it is for */
        el.unit.textContent = cfg.mode === "reps" ? "reps" : cfg.mode === "amrap" ? "AMRAP" : cfg.target ? "FOR TIME" : "min:sec";
        el.total.textContent = totalText(cfg);
        var ml = tab === "exercises" ? (cfg.mixed ? "MIXED" : "CONTINUOUS") : tab === "work" ? (cfg.ladder ? "LADDER" : "NORMAL") : tab === "run" ? (pick ? "AFTER" : "BEFORE")
          : tab === "rounds" ? { rounds: "ROUNDS", target: "TARGET", time: "TIME" }[finishOf(cfg)] : "";
        el.modeLbl.textContent = ml;
        el.modeLbl.classList.toggle("on", !!ml);
        /* mode buttons */
        var mb = $$("button", el.modes), amrap = cfg.mode === "amrap";
        el.modes.classList.toggle("on", tab === "exercises" || tab === "work" || tab === "rounds");
        /* AMRAP always rotates mixed and has no ladder, a target in TIME has no ladder: those buttons grey out and say why */
        mb[1].classList.toggle("locked", (tab === "exercises" && amrap) || (tab === "work" && (amrap || forTime(cfg))));
        if (tab === "exercises") {
          mb[0].innerHTML = I.shuffle; mb[0].classList.toggle("on", cfg.mixed || amrap); mb[0].setAttribute("aria-label", "Mixed");
          mb[1].innerHTML = I.repeat; mb[1].classList.toggle("on", !cfg.mixed && !amrap); mb[1].setAttribute("aria-label", "Continuous");
        } else if (tab === "work") {
          mb[0].innerHTML = cfg.mode === "time" ? I.clock : I.play; mb[0].classList.toggle("on", !cfg.ladder); mb[0].setAttribute("aria-label", "Normal");
          mb[1].innerHTML = I.stairs; mb[1].classList.toggle("on", !!cfg.ladder); mb[1].setAttribute("aria-label", "Ladder");
        } else if (tab === "rounds") {
          /* what ends the workout (#373): TIME its ROUNDS or a TARGET, REPS a TARGET or a TIME */
          var fin = finishOf(cfg), left = mode === "time" ? ["rounds", I.layers, "Rounds"] : ["target", I.layersDown, "Target"], right = mode === "time" ? ["target", I.layersDown, "Target"] : ["time", I.timer, "Time"];
          mb[0].innerHTML = left[1]; mb[0].classList.toggle("on", fin === left[0]); mb[0].setAttribute("aria-label", left[2]);
          mb[1].innerHTML = right[1]; mb[1].classList.toggle("on", fin === right[0]); mb[1].setAttribute("aria-label", right[2]);
        }
        renderCards();
        el.explain.textContent = tab ? explain(tab) : "";
        /* tab circles */
        tabEls.forEach(function (b) {
          var t = b.getAttribute("data-t");
          $(".ic", b).innerHTML = tabIcon(t);
          $("b", b).textContent = tabValue(t);
          b.classList.toggle("active", t === tab);
          b.classList.toggle("zero", (t === "run" && !cfg.run[0] && !cfg.run[1]) || (t === "rest" && !cfg.rest));
          b.style.opacity = locked(t) ? 0.5 : "";
          b.setAttribute("aria-label", label(t) + " " + tabValue(t));
        });
        /* the copy next to the phone follows along */
        modeCards.forEach(function (b) { var on = b.getAttribute("data-mode") === mode; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
        if (chipsEl) chipsEl.innerHTML = pages().map(function (q, i) {
          return '<button type="button" class="chip g rim' + (i === idx[mode] ? " is-active" : "") + '" data-k="' + i + '" aria-pressed="' + (i === idx[mode]) + '">' + esc(q.name) + "</button>";
        }).join("");
        /* the mist moves by the page (#377): turning slowly on TIME, pulsing on REPS */
        mistEl.classList.toggle("pulse", mode === "reps");
        drawRing();
      }
      function renderCards() {
        var html = "", on = false;
        if (tab === "exercises") {
          on = true;
          html = cfg.ex.map(function (x, i) {
            return '<button type="button" class="g rim cfg-card cfg-chip" data-chip="' + i + '"><span class="row">' + insignia(RANKS[rankIndex(SOLDIER[x.n] || 0)], 16) + (x.m === "polar" ? I.sensor : I.camera) + '</span><span class="nm">' + x.n + "</span></button>";
          }).join("");
        } else if (tab === "work" && cfg.ladder) {
          on = true;
          html = '<button type="button" class="g rim cfg-card cfg-ladder" data-ladder="1">' + cfg.ladder.map(function (v) { return "<i>" + (cfg.mode === "time" ? mmss(v) : v) + "</i>"; }).join("") + "</button>";
        } else if (tab === "run") {
          /* RunLegCardsView: the selected card full, a set run dimmed, no run fainter still */
          on = true;
          html = ["before", "after"].map(function (leg, i) {
            var m = cfg.run[i];
            return '<button type="button" class="g rim cfg-card cfg-run' + (i === pick ? "" : m ? " dim" : " off") + '" data-card="' + i + '" aria-label="' + (i ? "After" : "Before") + " workout run, " + km(m) + " km" + (m ? "" : ", off") + '"><span class="km"><b>' + km(m) + "</b><i>km</i></span><small>" + leg + "</small></button>";
          }).join("");
        } else if ((tab === "work" && (cfg.mode === "time" || !cfg.ladder)) || (tab === "rounds" && (cfg.mode === "reps" || cfg.target))) {
          on = true;
          html = cfg.ex.map(function (x, i) {
            var v = tab === "rounds" ? x.t : cfg.mode === "time" ? mmss(x.w) : cfg.mode === "amrap" ? perSet(x) : x.s;
            return '<button type="button" class="g rim cfg-card' + (i === pick ? "" : " dim") + '" data-card="' + i + '"><b>' + v + "</b><small>" + x.n.toLowerCase() + "</small></button>";
          }).join("");
        }
        el.cards.innerHTML = html;
        el.cards.classList.toggle("on", on);
      }

      /* banners: the confirm hint, or a short red warning */
      var bannerTimer = 0, warned = null;
      function banner(kind, text) {
        if (kind === "warn") {
          warned = text; clearTimeout(bannerTimer);
          bannerTimer = setTimeout(function () { warned = null; banner(dirty() && !naming && !running ? "confirm" : null); }, 2400);
        }
        if (warned) { el.banner.textContent = warned; el.banner.classList.add("on"); return; }
        if (kind === "confirm") { el.banner.innerHTML = "Press " + I.check + " to confirm new setup"; el.banner.classList.add("on"); }
        else el.banner.classList.remove("on");
      }

      /* ---- navigation: modes sideways, presets up and down (page swipes) ---- */
      function swap(dx, dy, apply) {
        closeTab(true);
        hideTip();
        if (reduced || !el.ring.animate) { apply(); after(); return; }
        var moving = [el.ring, el.value, el.preset].concat(dx ? [el.mode] : []);
        var outT = "translate(" + (-dx * 60) + "%, " + (-dy * 40) + "%)", inT = "translate(" + (dx * 60) + "%, " + (dy * 40) + "%)";
        var anims = moving.map(function (m) { var keep = getComputedStyle(m).transform; return m.animate([{ transform: keep === "none" ? "none" : keep, opacity: 1 }, { transform: (keep === "none" ? "" : keep + " ") + outT, opacity: 0 }], { duration: 200, easing: "ease-in", fill: "forwards" }); });
        anims[0].onfinish = function () {
          apply(); after();
          moving.forEach(function (m, k) {
            anims[k].cancel();
            var keep = getComputedStyle(m).transform;
            m.animate([{ transform: (keep === "none" ? "" : keep + " ") + inT, opacity: 0 }, { transform: keep === "none" ? "none" : keep, opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
          });
        };
        function after() { cfg = clone(page().cfg); pick = 0; render({ roll: true }); ringState = { draw: 1, split: 1, fill: 1 }; drawRing(); }
      }
      function bounce(dx, dy) {
        if (reduced || !el.ring.animate) return;
        var keep = getComputedStyle(el.ring).transform;
        el.ring.animate([{ transform: keep }, { transform: keep + " translate(" + (dx * 20) + "px, " + (dy * 20) + "px)" }, { transform: keep }], { duration: 320, easing: "cubic-bezier(0.3, 1.4, 0.5, 1)" });
      }
      function setMode(m) {
        if (m === mode) { bounce(m === MODES[0] ? 1 : -1, 0); return; }
        var dx = MODES.indexOf(m) > MODES.indexOf(mode) ? 1 : -1;
        swap(dx, 0, function () { mode = m; });
      }
      /* one mode sideways; past either end the ring bounces */
      function stepMode(d) {
        var i = MODES.indexOf(mode) + d;
        if (i < 0 || i >= MODES.length) { bounce(-d, 0); return; }
        setMode(MODES[i]);
      }
      function setPage(i) {
        if (i < 0 || i >= pages().length) { bounce(0, i < 0 ? 1 : -1); return; }
        if (i === idx[mode]) return;
        var dy = i > idx[mode] ? 1 : -1;
        swap(0, dy, function () { idx[mode] = i; });
      }

      /* ---- tabs: open, switch, close ---- */
      function openTab(t) {
        if (running) return;
        if (locked(t)) { banner("warn", "Ladder mode is active in Work"); return; }
        if (tab === t) { closeTab(); return; }
        tab = t;
        pick = firstPick(t);
        render({ roll: true });
      }
      function closeTab(silent) {
        if (!tab) return;
        tab = null;
        if (!silent) render({ roll: true });
      }
      function stepTab(dir) {
        if (!tab) return;
        var i = TABS.indexOf(tab) + dir;
        while (i >= 0 && i < TABS.length && locked(TABS[i])) i += dir;
        if (i < 0 || i >= TABS.length) { bounce(-dir, 0); return; }
        tab = TABS[i]; pick = firstPick(tab); render({ roll: true });
      }

      /* ---- editing values: drag up or down, 40 pt per step (20 pt for reps and runs), like PickerSliderView ---- */
      var drag = null;
      function changeBy(steps, from) {
        var c = cfg, t = tab;
        if (!t || !draggable(t)) return;
        if (t === "run") c.run[pick] = runStep(from, steps);    /* tenths of a kilometer, down to 0 = no run */
        else if (t === "rest") c.rest = clamp(from + steps * 5, 5, 600);
        /* AmrapRules: the time limit in whole minutes, 1:00 to 60:00; reps per set from 0 (MAX), no goal to stay under */
        else if (t === "rounds" && c.mode === "amrap") c.limit = clamp(from + steps * 60, 60, 3600);
        else if (t === "work" && c.mode === "amrap") c.ex[pick].s = clamp(from + steps, 0, 999);
        else if (t === "rounds" && c.mode === "time" && !c.target) c.rounds = clamp(from + steps, 1, 60);
        else if (t === "rounds") c.ex[pick].t = clamp(from + steps, 1, 999);
        else if (t === "work" && c.mode === "time") c.ex[pick].w = clamp(from + steps * 5, 5, 600);
        else if (t === "work") {
          var want = Math.max(1, from + steps), cap = Math.max(1, c.ex[pick].t);
          if (want > cap && c.ex[pick].s === cap) { if (!drag || !drag.capped) banner("warn", "Reps/set can't exceed the goal"); if (drag) drag.capped = true; }
          c.ex[pick].s = Math.min(cap, want);
        }
        render();
      }
      function currentEditable() {
        var c = cfg, t = tab;
        if (t === "run") return c.run[pick];
        if (t === "rest") return c.rest;
        if (t === "rounds") return c.mode === "amrap" ? c.limit : c.mode === "time" && !c.target ? c.rounds : c.ex[pick].t;
        if (t === "work") return c.mode === "time" ? c.ex[pick].w : c.ex[pick].s;
        return 0;
      }

      /* ---- naming: rename this workout, or save it as a new one ---- */
      function startNaming(kind) {
        naming = kind;
        el.name.value = kind === "rename" ? page().name : "";
        el.name.placeholder = kind === "new" ? "NEW WORKOUT" : "";
        render();
        setTimeout(function () { el.name.focus(); el.name.select(); }, 30);
      }
      function commitNaming() {
        if (!naming) return;
        var name = el.name.value.trim().toUpperCase().slice(0, 18), kind = naming;
        naming = null;
        el.name.blur();
        if (name) {
          if (kind === "rename") { page().name = name; persist(); }
          else {
            var np = { id: "own-" + Date.now(), name: name, cfg: clone(cfg) };
            /* new presets join the end of TIME, and sit above the base page in REPS */
            var list = store.pages[mode];
            if (mode === "time") { list.push(np); idx.time = list.length - 1; }
            else { list.splice(list.length - 1, 0, np); idx[mode] = list.length - 2; }
            persist();
          }
        }
        render();
      }
      function saveInPlace() { page().cfg = clone(cfg); persist(); render(); }
      function revert() { cfg = clone(page().cfg); pick = 0; render({ roll: true }); }

      /* ---- exercise picker (ExercisePickerOverlay): one list of single exercises, a tick each,
         up to three in tap order (#336); a camera and a Polar icon per row (#348); every row loops
         its exercise as a skeleton (#352). Here every exercise is trained both ways, so either icon can
         be its pick, and a Polar pick shows the Polar look (#355). The pick is `m` on the exercise. ---- */
      var pickBase = null;
      function openPicker() {
        pickBase = clone(cfg.ex);                      /* the workout as the card found it */
        el.pickPanel.innerHTML = '<div class="pick-list" id="pickList">' + LIBRARY.map(function (n) {
          return '<div class="pick-row" data-ex="' + n + '" role="button" tabindex="0">' +
            '<span class="pr-ins">' + insignia(RANKS[rankIndex(SOLDIER[n] || 0)], 22) + "</span>" +
            '<canvas class="pr-fig" data-fig="' + n + '" data-pt="46" aria-hidden="true"></canvas>' +
            '<span class="pr-m cam" data-m="camera" role="button" aria-label="Count with the camera">' + I.camera + "</span>" +
            '<span class="pr-m pol" data-m="polar" role="button" aria-label="Count with the Polar strap">' + I.sensor + "</span>" +
            '<span class="pr-n">' + n + "</span>" +
            '<span class="pr-tick"></span></div>';
        }).join("") + '</div><span class="pick-more" aria-hidden="true">' + I.chevCompact + "</span>";
        var list = $("#pickList");
        list.addEventListener("scroll", function () { el.pickPanel.classList.toggle("end", list.scrollTop + list.clientHeight >= list.scrollHeight - 1); }, { passive: true });
        paintPicker();
        el.pickOv.classList.add("on");
        Figures.show("picker", $$(".pr-fig", el.pickPanel));
      }
      function closePicker() { el.pickOv.classList.remove("on"); Figures.show("picker", []); }
      function paintPicker() {
        $$(".pick-row", el.pickPanel).forEach(function (row) {
          var x = cfg.ex.filter(function (e) { return e.n === row.getAttribute("data-ex"); })[0], polar = !!x && x.m === "polar";
          row.classList.toggle("on", !!x);
          row.setAttribute("aria-pressed", !!x);
          $(".pr-tick", row).innerHTML = x ? I.tickOn : I.tickOff;
          /* the icon counting it in this workout is lime and larger (#348) */
          $(".pr-m.cam", row).classList.toggle("picked", !!x && !polar);
          $(".pr-m.pol", row).classList.toggle("picked", polar);
          $(".pr-fig", row).setAttribute("data-look", polar ? "polar" : "camera");
        });
      }
      /* an icon picks how this exercise counts; one not in the workout yet is ticked in first */
      function pickMethod(n, row, method) {
        if (!cfg.ex.some(function (e) { return e.n === n; }) && !tick(n, row)) return;
        cfg.ex.forEach(function (e) { if (e.n === n) { if (method === "polar") e.m = "polar"; else delete e.m; } });
        render();
        paintPicker();
      }
      /* the numbers a newly ticked exercise starts with: its own if it was in the workout when the
         card opened, else a slot no kept exercise owns, else the mode's defaults */
      function numbersFor(n) {
        var own = pickBase.filter(function (x) { return x.n === n; })[0];
        if (own) return clone(own);
        var kept = cfg.ex.map(function (x) { return x.n; });
        var free = pickBase.filter(function (x) { return kept.indexOf(x.n) < 0 && LIBRARY.indexOf(x.n) >= 0; })[0];
        var x = free ? clone(free) : cfg.mode === "time" ? { w: cfg.ex[0] ? cfg.ex[0].w : 30 } : { t: 100, s: 10 };
        if (cfg.target && !(x.t > 0)) x.t = Math.max(5, Math.floor((x.w || 30) * Math.max(1, cfg.rounds) / 2 / 5) * 5);
        x.n = n;
        delete x.m;                                   /* a pick stays with its own exercise, never a slot */
        return x;
      }
      function shakeRow(row) { retrigger(row, "wiggle"); if (navigator.vibrate) navigator.vibrate([30, 40, 30]); }
      function tick(n, row) {
        var i = cfg.ex.map(function (x) { return x.n; }).indexOf(n);
        if (i >= 0) {
          /* the app leaves an empty slot that refuses to start; here the last one simply stays */
          if (cfg.ex.length === 1) { shakeRow(row); return false; }
          cfg.ex.splice(i, 1);
        } else {
          if (cfg.ex.length >= MAX_EX) { shakeRow(row); banner("warn", "Up to 3 exercises per workout"); return false; }
          cfg.ex.push(numbersFor(n));
        }
        pick = 0;
        render();
        paintPicker();
        return true;
      }

      /* ---- ladder (#301): the work tab's stairs, each step one round (TIME) or one set (REPS) ---- */
      var rememberedLadder = null;
      function setLadder(on) {
        if (on) cfg.ladder = rememberedLadder || (cfg.mode === "time" ? [20, 30, 40, 50, 40, 30, 20] : [1, 2, 3, 4, 5, 4, 3, 2, 1]);
        else { if (cfg.ladder) rememberedLadder = cfg.ladder; cfg.ladder = null; }
        render();
      }

      /* ---- WorkoutConfiguration.setFinish (#373): a target in TIME gives each exercise what its rounds
         would (a rep every two seconds), a time limit in REPS comes back as it was, 20:00 the first time;
         both clear a ladder ---- */
      var rememberedLimit = 1200;
      function setFinish(f) {
        if (f === finishOf(cfg)) return;
        if ((f === "target" && mode === "time") || f === "time") { if (cfg.ladder) rememberedLadder = cfg.ladder; cfg.ladder = null; }
        if (mode === "time") {
          if (f === "target") { cfg.target = true; cfg.ex.forEach(function (x) { if (!(x.t > 0)) x.t = Math.max(5, Math.floor(x.w * Math.max(1, cfg.rounds) / 2 / 5) * 5); }); }
          else delete cfg.target;
        } else if (f === "time") { cfg.mode = "amrap"; cfg.limit = clamp(rememberedLimit, 60, 3600); }
        else {
          rememberedLimit = cfg.limit || rememberedLimit; cfg.mode = "reps"; delete cfg.limit;
          cfg.ex.forEach(function (x) { if (!(x.t > 0)) x.t = 100; if (!x.s) x.s = Math.min(10, x.t); x.s = Math.min(x.s, x.t); });
        }
        render({ roll: true });
      }

      /* ---- menu (MenuView): items open the matching part of this page ---- */
      var MENU_GO = { trainer: "#featTrainer", analytics: "#analytics", progress: "#progressCard", settings: "#featHealth" };
      function toggleMenu(on) { menuOpen = on == null ? !menuOpen : on; el.menuOv.classList.toggle("on", menuOpen); }

      /* ---- the alert (delete a preset) ---- */
      function confirmDelete() {
        var p = page();
        $("#alertTitle").textContent = "Delete this preset?";
        $("#alertText").textContent = p.name + " will be removed from this phone and from iCloud. Your workout history stays.";
        $("#alertYes").textContent = "Delete";
        el.alertOv.classList.add("on");
        $("#alertYes").onclick = function () {
          el.alertOv.classList.remove("on");
          naming = null;
          pages().splice(idx[mode], 1);
          idx[mode] = Math.min(idx[mode], pages().length - 1);
          persist(); cfg = clone(page().cfg); render({ roll: true });
        };
        $("#alertNo").onclick = function () { el.alertOv.classList.remove("on"); };
      }

      /* ---- TimerRunningView, in real time, with the app's beeps and spoken cues ---- */
      var pill = Pill($("#runPill"));
      var runBg = $("#runBg"), runNext = $("#runNext"), ringArc = $(".run-ring .arc", el.run), ringGlow = $(".run-ring .glow", el.run);
      var digits = $("#runDigits"), runStatus = $("#runStatus"), recEl = $("#runRec"), camBtn = $("#runCam"), micBtn = $("#runMic"), recBtn = $("#runRecBtn");
      var audio = null, muted = false;
      function sound() { return store.sound && !muted; }
      function beep(freq, dur) {
        if (!sound()) return;
        try {
          audio = audio || new (window.AudioContext || window.webkitAudioContext)();
          var o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime;
          o.type = "sine"; o.frequency.value = freq;
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.22, t0 + 0.01);
          g.gain.setValueAtTime(0.22, t0 + dur - 0.01); g.gain.linearRampToValueAtTime(0, t0 + dur);
          o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.02);
        } catch (e) {}
      }
      function say(text) {
        if (!sound() || !("speechSynthesis" in window)) return;
        try { window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; window.speechSynthesis.speak(u); } catch (e) {}
      }
      /* AMRAP (#347): the round's sets, always mixed, again and again until the time limit runs out,
         mid-set included. A set of reps takes 2.2 s a rep here; a non-stop set (0, MAX) lasts the rest
         of the time. Only work and rest spend the clock, never the Get Ready. */
      var REP_SECS = 2.2;
      function amrapTimeline() {
        var list = [{ type: "getReady", secs: 10, name: cfg.ex[0].n }], left = cfg.limit, perEx = {}, k = 0, n = cfg.ex.length;
        while (left > 1e-6) {
          var e = k % n, x = cfg.ex[e], full = x.s ? x.s * REP_SECS : left, secs = Math.min(full, left);
          perEx[e] = (perEx[e] || 0) + 1;
          list.push({ type: "work", secs: secs, reps: x.s ? (secs < full ? Math.floor(secs / REP_SECS + 1e-6) : x.s) : Math.floor(secs / REP_SECS + 1e-6), full: x.s, set: perEx[e], name: x.n, nextName: cfg.ex[(e + 1) % n].n });
          left -= secs;
          if (left > 1e-6 && cfg.rest > 0) { var rs = Math.min(cfg.rest, left); list.push({ type: "rest", secs: rs, reps: 0, set: 0, name: cfg.ex[(e + 1) % n].n, nextName: cfg.ex[(e + 1) % n].n }); left -= rs; }
          k++;
        }
        return list;
      }
      /* FOR TIME (#373): TIME's sets keep their time and repeat, mixed or continuous, until every exercise
         reaches its target. A set fits a rep every 2.2 s here; the set that reaches the last target ends
         the workout at once. */
      function fitOf(e) { return Math.max(1, Math.floor(cfg.ex[e].w / REP_SECS + 1e-6)); }
      function forTimeTimeline() {
        var n = cfg.ex.length, left = cfg.ex.map(function (x) { return Math.max(1, x.t); }), seq = [], e, more = true;
        if (cfg.mixed) while (more) { more = false; for (e = 0; e < n; e++) if (left[e] > 0) { seq.push(e); left[e] -= fitOf(e); more = true; } }
        else for (e = 0; e < n; e++) while (left[e] > 0) { seq.push(e); left[e] -= fitOf(e); }
        left = cfg.ex.map(function (x) { return Math.max(1, x.t); });
        var list = [{ type: "getReady", secs: 10, name: cfg.ex[seq[0]].n }], perEx = {};
        seq.forEach(function (e, k) {
          var reps = Math.min(fitOf(e), left[e]), end = k === seq.length - 1, nx = seq[k + 1];
          left[e] -= reps; perEx[e] = (perEx[e] || 0) + 1;
          list.push({ type: "work", secs: end ? reps * REP_SECS : cfg.ex[e].w, reps: reps, full: reps, set: perEx[e], name: cfg.ex[e].n, nextName: end ? null : cfg.ex[nx].n });
          if (!end && cfg.rest > 0) list.push({ type: "rest", secs: cfg.rest, reps: 0, set: 0, name: cfg.ex[nx].n, nextName: cfg.ex[nx].n });
        });
        return list;
      }
      function timeline() {
        if (cfg.mode === "amrap") return amrapTimeline();
        if (forTime(cfg)) return forTimeTimeline();
        var segs = segments(cfg), list = [{ type: "getReady", secs: 10, name: segs[0].name }], perEx = {};
        segs.forEach(function (sg, i) {
          var next = segs[i + 1], setNo = 0;
          if (sg.type === "work") {
            perEx[sg.ex] = (perEx[sg.ex] || 0) + 1;
            setNo = cfg.mode === "reps" ? perEx[sg.ex] : cfg.mixed ? sg.round * cfg.ex.length + sg.ex + 1 : sg.round + 1;
          }
          list.push({ type: sg.type, secs: sg.secs, reps: sg.reps || 0, set: setNo, name: sg.type === "rest" ? (next ? next.name : "WORKOUT COMPLETE") : sg.name, nextName: next ? next.name : null });
        });
        return list;
      }
      function stopRun(spoken) {
        if (!running) return;
        cancelAnimationFrame(running.raf);
        running = null;
        if (spoken) say(spoken);
        el.run.classList.remove("on", "paused", "cam", "recording", "runleg");
        runStatus.classList.remove("on");
        el.run.setAttribute("aria-hidden", "true");
        el.cfg.classList.remove("morph");
        render();
        openAnimation();
      }
      function setCam(on) {
        if (!running) return;
        running.cam = on;
        el.run.classList.toggle("cam", on);
        camBtn.innerHTML = on ? I.video : I.videoSlash;
        camBtn.setAttribute("aria-label", on ? "Turn off camera" : "Turn on camera");
        $("#runPill").classList.toggle("large", on);
        if (!on) { running.recording = false; el.run.classList.remove("recording"); }
      }
      /* ---- runs before and after the workout (#335, #353): a Get Ready, the run, then a break while
         the phone goes back on the floor for the camera, then the workout's own Get Ready. After the
         workout only a Get Ready, then the last run. In the app setting the phone down ends that
         break by itself; here a tap does, as it does there too. A run ends on distance: a 5:00 per
         kilometer pace played ten times faster stands in for the phone's GPS. Runs and the break
         count up, in TIME too. ---- */
      var RUN_PACE = 1000 / 300, RUN_FF = 10;
      /* the ring's progress arc; hidden at zero, where a zero-length dash with round caps paints a dot */
      function ringTo(prog) {
        ringArc.style.strokeDasharray = ringGlow.style.strokeDasharray = prog.toFixed(4) + " 1";
        ringArc.style.visibility = ringGlow.style.visibility = prog > 0.0005 ? "" : "hidden";
        /* REPS: the dots up to the progress light, one at a time (RingDotsShape upTo) */
        if (runDots) {
          var lit = 0;
          while (lit < runDots.turns.length && runDots.turns[lit] <= prog + 1e-9) lit++;
          if (lit !== runDots.lit) {
            for (var i = Math.min(lit, runDots.lit); i < Math.max(lit, runDots.lit); i++) runDots.glow[i].style.display = runDots.on[i].style.display = i < lit ? "" : "none";
            runDots.lit = lit;
          }
        }
      }
      /* the config ring's own dots, in the same places on the workout screen (RingDots.layout, #377) */
      var runDots = null, runRingEl = $(".run-ring", el.run);
      function buildRunDots() {
        runDots = null;
        runRingEl.classList.toggle("dotted", mode === "reps");
        var groups = ["dtrack", "dglow", "dlit"].map(function (k) { var g = $("." + k, runRingEl); g.innerHTML = ""; return g; });
        if (mode !== "reps") return;
        var turns = [].concat.apply([], dotsOf(cfg)), made = [[], [], []];
        turns.forEach(function (turn) {
          /* the svg is turned a quarter back, so 12 o'clock is its +x */
          var x = (180 + 160.5 * Math.cos(turn * 2 * Math.PI)).toFixed(2), y = (180 + 160.5 * Math.sin(turn * 2 * Math.PI)).toFixed(2);
          groups.forEach(function (g, k) {
            var d = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            d.setAttribute("cx", x); d.setAttribute("cy", y); d.setAttribute("r", k === 1 ? 9 : 4.5);
            if (k) d.style.display = "none";
            g.appendChild(d); made[k].push(d);
          });
        });
        runDots = { turns: turns, glow: made[1], on: made[2], lit: 0 };
      }
      function runName(leg) { return "RUN " + km(cfg.run[leg]) + " KM"; }
      function enterExtra(r, x) {
        r.x = x ? { type: x.type, leg: x.leg, e: 0 } : null;
        r.lastSec = -1;
        el.run.classList.toggle("runleg", !!x && x.type === "run");
        if (!x) return;
        if (x.type === "run") { setCam(false); beep(1320, 0.18); say("Run " + km(cfg.run[x.leg]) + " kilometers"); showTip("runLive"); }
        else if (x.type === "handoff") { say("Run complete. Set your phone down"); runStatus.textContent = "SET YOUR PHONE DOWN"; showTip("handoff"); }
        else if (x.type === "getReady" && x.leg === 1) say("Get ready to run");
      }
      function nextExtra(r) {
        pill.mistFlash();
        enterExtra(r, r.queue.shift());
        if (r.x) return;
        if (r.after) { stopRun("Workout complete! Great job!"); showTip("done"); }
        else r.lastI = -1;                              /* on to the workout's own Get Ready */
      }
      function extraFrame(r, dt) {
        var x = r.x, live = !r.paused, target = x.leg != null ? cfg.run[x.leg] : 0;
        if (live) {
          var step = x.type === "run" ? dt * RUN_FF : dt;
          x.e += step;
          if (x.type !== "getReady") r.up += step;
        }
        var rem = 10 - x.e, meters = x.type === "run" ? Math.min(target, x.e * RUN_PACE) : 0;
        if (x.type === "getReady") {
          var whole = Math.ceil(rem - 1e-6);
          if (live && whole !== r.lastSec) { r.lastSec = whole; if (whole >= 1 && whole <= 3) beep(880, 0.12); }
          if (rem <= 0) { nextExtra(r); return; }
        } else if (x.type === "run" && meters >= target) { nextExtra(r); return; }
        var color = x.type === "run" ? LIME : GREY;
        runBg.style.background = color;
        runNext.style.background = LIME;
        runNext.style.opacity = x.type === "getReady" ? clamp((3 - rem) / 3, 0, 1) : 0;
        var bpm = r.hr.step(live ? dt : 0, x.type === "run" ? "work" : x.type === "handoff" ? "rest" : "getReady");
        r.beat += dt;
        if (r.beat >= 60 / bpm) { r.beat = 0; pill.beat(); }
        var clock = x.type === "getReady" ? mmss(rem) : mmss(Math.floor(cfg.mode === "reps" ? r.up : x.e));
        digits.textContent = clock;
        runStatus.classList.toggle("on", x.type === "handoff");
        /* the workout's own progress: none before it, all of it after it */
        var prog = x.type === "run" ? meters / target : r.after ? 1 : 0;
        ringTo(prog);
        var showTimer = Math.floor(r.wall / 5) % 2 === 1;
        pill.set({
          color: color, work: x.type === "run",
          fraction: x.type === "run" ? meters / target : x.type === "getReady" ? rem / 10 : 1,
          hr: bpm, name: showTimer ? clock : x.leg != null ? runName(x.leg) : r.list[0].name, timer: showTimer,
          reps: x.type === "handoff" && x.leg == null && cfg.mode !== "time" ? 0 : null,
          dist: x.type === "run" ? (meters / 1000).toFixed(2) : null,
          border: (r.cam || cfg.mode !== "time") && r.after ? 1 : null
        });
        if (r.recording) recEl.textContent = "00:" + mmss(Math.floor(r.recT));
      }
      function startRun() {
        if (running) return;
        if (dirty()) {
          /* the app refuses to start an unsaved setup and shakes the label instead */
          retrigger(el.preset, "wiggle");
          if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
          return;
        }
        closeTab(true);
        toggleMenu(false);
        hideTip();
        render();
        try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.resume) audio.resume(); } catch (e) {}
        var list = timeline(), total = totalOf(list), repsTotal = totalReps(cfg), workTotal = total - list[0].secs;
        buildRunDots();
        running = { t: 0, last: performance.now(), list: list, hr: new HeartSim(98), beat: 0, lastI: -1, raf: 0, paused: false, cam: false, recording: false, recT: 0, wall: 0, lastSec: -1, x: null, queue: [], up: 0, after: false };
        setCam(false);
        el.cfg.classList.add("morph");
        el.run.classList.add("on");
        el.run.removeAttribute("aria-hidden");
        banner(null);
        say("Let's begin");
        var r = running;
        if (cfg.run[0]) { r.queue = [{ type: "run", leg: 0 }, { type: "handoff", leg: null }]; enterExtra(r, { type: "getReady", leg: 0 }); }
        (function frame(now) {
          if (running !== r) return;
          var dt = Math.min(0.05, (now - r.last) / 1000);
          r.last = now;
          if (!r.paused) { r.wall += dt; if (!r.x) r.t += dt; }
          if (r.recording) r.recT += dt;
          if (r.x) { extraFrame(r, dt); if (running === r) r.raf = requestAnimationFrame(frame); return; }
          if (r.t >= total) {
            /* the run after the workout comes first, after a Get Ready to pick the phone up (#353) */
            if (cfg.run[1] && !r.after) {
              r.after = true; r.up += total - list[0].secs; r.queue = [{ type: "run", leg: 1 }];
              pill.mistFlash(); enterExtra(r, { type: "getReady", leg: 1 });
              r.raf = requestAnimationFrame(frame); return;
            }
            stopRun("Workout complete! Great job!"); showTip("done"); return;
          }
          var ph = playhead(list, r.t), iv = ph.iv, rem = iv.secs - ph.e;
          if (ph.i !== r.lastI) {
            if (r.lastI !== -1) pill.mistFlash();
            r.lastI = ph.i; r.lastSec = -1;
            if (iv.type === "work") { r.hr.round++; beep(1320, 0.18); say(iv.name + ", Set " + iv.set); }
            else if (iv.type === "rest" && r.lastI > 0) say("Rest");
          }
          /* countdown beeps at 3, 2, 1 (not while a set of reps runs: it ends on reps, not time);
             AMRAP also beeps out the last 3 seconds of its clock */
          var amrap = cfg.mode === "amrap", clockLeft = amrap ? cfg.limit - (r.t - list[0].secs) : 0;
          var whole = Math.ceil(rem - 1e-6), wholeClock = Math.ceil(clockLeft - 1e-6);
          if (!r.paused && whole !== r.lastSec) {
            r.lastSec = whole;
            if (whole >= 1 && whole <= 3 && !(cfg.mode !== "time" && iv.type === "work")) beep(880, 0.12);
            if (whole === 10 && iv.type === "rest" && iv.secs >= 20) say(iv.nextName ? "10 seconds until " + iv.nextName : "10 seconds until end of workout");
          }
          if (amrap && iv.type !== "getReady" && !r.paused && wholeClock !== r.lastClock) {
            r.lastClock = wholeClock;
            if (wholeClock >= 1 && wholeClock <= 3 && iv.type === "work") beep(880, 0.12);
          }
          var color = iv.type === "work" ? LIME : GREY;
          runBg.style.background = color;
          var nx = ph.next, nextColor = nx ? (nx.type === "work" ? LIME : GREY) : color;
          runNext.style.background = nextColor;
          runNext.style.opacity = nx && nextColor !== color ? clamp((3 - rem) / 3, 0, 1) : 0;
          var bpm = r.hr.step(r.paused ? 0 : dt, iv.type);
          r.beat += dt;
          if (r.beat >= 60 / bpm) { r.beat = 0; pill.beat(); }
          var repsDone = 0, setDone = 0, ft = forTime(cfg), counting = cfg.mode !== "time" || ft;
          if (counting) {
            for (var k = 1; k < ph.i; k++) repsDone += list[k].reps || 0;
            if (iv.type === "work") {
              setDone = amrap || ft ? Math.min(iv.reps, Math.floor(ph.e / REP_SECS + 1e-6)) : Math.floor(ph.e / iv.secs * iv.reps + 1e-6);
              repsDone += setDone;
            }
          }
          /* AMRAP counts its time limit down, with the reps so far under it (AmrapRepsLabel) */
          if (amrap && iv.type !== "getReady") { runStatus.textContent = repsDone + " REPS"; runStatus.classList.add("on"); }
          else runStatus.classList.remove("on");
          /* REPS and FOR TIME count the time taken up, TIME counts down, AMRAP its limit */
          var up = cfg.mode === "reps" || ft;
          var shown = iv.type === "getReady" ? rem : amrap ? clockLeft : up ? r.up + r.t - list[0].secs : total - r.t;
          var clock = mmss(up && iv.type !== "getReady" ? Math.floor(shown) : shown);
          digits.textContent = clock;
          var prog = iv.type === "getReady" ? 0 : amrap ? (r.t - list[0].secs) / cfg.limit : up ? repsDone / repsTotal : (r.t - list[0].secs) / workTotal;
          ringTo(prog);
          var showTimer = Math.floor(r.wall / 5) % 2 === 1;
          pill.set({
            color: color, work: iv.type === "work",
            /* a set fills with its reps; AMRAP's non-stop set has no size, so it fills with the clock */
            fraction: amrap && iv.type === "work" ? (iv.full ? setDone / iv.full : prog) : cfg.mode === "reps" && iv.type === "work" ? setDone / iv.reps : (iv.type === "work" ? ph.e / iv.secs : rem / iv.secs),
            hr: bpm, name: showTimer ? clock : iv.name, timer: showTimer,
            reps: counting ? repsDone : null,
            border: (r.cam || counting) ? prog : null
          });
          if (r.recording) recEl.textContent = "00:" + mmss(Math.floor(r.recT));
          r.raf = requestAnimationFrame(frame);
        })(r.last);
      }
      el.run.addEventListener("click", function (e) {
        if (!running || e.target.closest("button")) return;
        /* a break before or after a run waits for this tap: it starts the next part (#335) */
        if (running.x && running.x.type === "handoff" && !running.paused) { nextExtra(running); return; }
        running.paused = !running.paused;
        el.run.classList.toggle("paused", running.paused);
        if (!running.paused) say("Continue");
        showTip(running.paused ? "paused" : "running");
      });
      $("#runX").addEventListener("click", function () { stopRun("Workout stopped. See you on the next one!"); });
      camBtn.addEventListener("click", function () { if (running && !running.paused && !running.recording) { setCam(!running.cam); showTip("camera"); } });
      micBtn.addEventListener("click", function () { muted = micBtn.classList.toggle("muted"); micBtn.innerHTML = muted ? I.micSlash : I.mic; });
      recBtn.addEventListener("click", function () {
        if (!running || !running.cam) return;
        running.recording = !running.recording;
        if (running.recording) { running.recT = 0; recEl.textContent = "00:00:00"; }
        el.run.classList.toggle("recording", running.recording);
        showTip("record");
      });
      $("#runFb").addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b || !running || running.recording) return;
        $$("button", $("#runFb")).forEach(function (x) { x.classList.toggle("on", x === b); });
      });

      /* ---- LoadingView's opening: grey circle draws, splits, fills, value counts up ---- */
      function openAnimation() {
        if (reduced) { ringState = { draw: 1, split: 1, fill: 1 }; drawRing(); return; }
        var clock = cfg.mode === "amrap" || (cfg.mode === "time" && !cfg.target), start = performance.now(), target = cfg.mode === "amrap" ? cfg.limit : clock ? totalSecs(cfg) : totalReps(cfg);
        (function tick(now) {
          if (running || tab) return;
          var t = Math.min(1.1, (now - start) / 1000);
          ringState = { draw: Math.min(1, t / 0.4), split: t <= 0.4 ? 0 : Math.min(1, (t - 0.4) / 0.25), fill: t <= 0.65 ? 0 : Math.min(1, (t - 0.65) / 0.45) };
          drawRing();
          var v = Math.round(target * Math.min(1, t / 1.1));
          setValue(clock ? mmss(v) : String(v), false);
          if (t < 1.1) requestAnimationFrame(tick); else render();
        })(start);
      }

      /* ---- tips: the app's onboarding card, once per control ---- */
      var TIPS = {
        title: ["Two pages", "Swipe sideways to switch between TIME and REPS, and up or down for your saved workouts. On TIME the clock ends each set, on REPS your reps do."],
        tabs: ["Shape your workout", "Five tabs cover work, rest, an optional run before or after, exercises, and what ends the workout: its rounds, a target, or a time limit. Tap one to open its editor, tap it again to close."],
        work: ["Time per set", "Drag up or down anywhere on the screen to change it, 5 seconds a step. Tap an empty spot to close."],
        workReps: ["Reps per set", "How many reps you do in one set. Pick an exercise below, then drag up or down. With a time limit, 0 means one non-stop set: MAX."],
        rest: ["Rest", "How long you rest between sets. Drag up or down to change it."],
        exercises: ["Exercises", "Tap an exercise to tick up to 3 for this workout, in the order you want them. The buttons switch mixed and continuous order."],
        rounds: ["Rounds", "How many times the circuit repeats. Drag up or down to change it. The two buttons pick what ends the workout."],
        target: ["Target", "What each exercise has to reach to finish the workout. Pick one below and drag to change it. In TIME the sets keep their time: finish as fast as you can, that is FOR TIME."],
        limit: ["Time", "How long you have. Do as many reps as you can before it runs out: that is AMRAP. Drag up or down, a minute a step."],
        run: ["Run before or after", "Add a run before or after the workout, like the two miles of MURPH. Tap before or after, then drag up or down to set the distance. In the app the phone's GPS measures it, even locked in a pocket."],
        runLive: ["Run", "The ring and the bar fill with the distance. In the app the phone's GPS measures it. Here the run plays at ten times speed."],
        handoff: ["Set your phone down", "In the app the workout carries on by itself once the phone is down where the camera can see you. Here, tap the screen."],
        polar: ["Camera or Polar", "Each exercise counts with the camera or a Polar H10 strap, your pick. Counted by the strap, its skeleton turns white and the strap's dot on the chest beats with your heart rate, in its zone's colour."],
        ring: ["Your workout at a glance", "The ring shows the workout: bright parts are work, dark ones rest. On TIME it is solid, on REPS a line of dots. The number in the middle is the total time, the reps to do, or the time limit."],
        edit: ["Rename or save", "This button changes with what you do. Pencil: rename your workout. Checkmark: save the changes you made, or confirm a name you typed. A plus appears underneath it to save your changes as a separate new workout."],
        plus: ["Save as new", "Type a name and the setup becomes its own workout, one swipe away."],
        unsaved: ["Unsaved changes", "Press the checkmark to keep them, the plus to save a new workout, or double tap this label to undo."],
        preset: ["Your workouts", "Swipe up or down for the saved workouts on this page: TABATA and EMOM in TIME, MURPH, CINDY, the PUSHUP TEST and CENTURION in REPS."],
        menu: ["Everything else", "Trainer, analytics, progress photos and settings all live in the menu."],
        play: ["Press play", "A 10 second get ready, then every interval runs with color, sound and the live bar. Tap the screen to pause."],
        finish: ["What ends the workout", "Rounds: the workout ends after the rounds you set. Target: when every exercise reaches its target. Time: when the time runs out, as many reps as you can."],
        mixed: ["Mixed or continuous", "Mixed runs one set of each exercise per round. Continuous finishes every set of one exercise before the next."],
        ladder: ["Normal or ladder", "A ladder changes the length step by step: every round in TIME, every set in REPS. The rounds follow the steps."],
        cards: ["Per exercise", "Each exercise keeps its own number. Pick one, then drag up or down to change it."],
        chip: ["Pick your exercises", "Every exercise here comes ready to count, with its rank and a skeleton doing the move. Tick up to 3, in the order you want them."],
        running: ["Running", "Lime is work, grey is rest. The bar shows heart rate, the exercise and your reps. Tap anywhere to pause."],
        paused: ["Paused", "Tap again to carry on, or the red X to end the workout."],
        camera: ["Camera", "With the camera on, the app records your set with the timer and reps burned into the video and counts reps by watching you."],
        record: ["Recording", "The recording keeps the live bar and the RankTime mark, ready to share."],
        done: ["Workout complete! Great job!", "In the app this lands in Analytics, adds to your rank and counts toward this week's medal."],
        trainer: ["The Trainer", "Fourteen exercises come ready to count, and six holds like the plank. Teach it any other with 20 seconds of your own reps."],
        analytics: ["Analytics", "Every workout you finish lands here, charted and analyzed."],
        progress: ["Progress", "Track your body over time with guided photos and stats."],
        settings: ["Settings", "Connections, notifications, Apple Health, heart rate zones and sound."]
      };
      var tipCard = $("#tipCard"), tipTitle = $("#tipTitle"), tipText = $("#tipText"), tipStep = $("#tipStep");
      var tipSkip = $("#tipSkip"), tipBack = $("#tipBack"), tipNext = $("#tipNext"), shown = {}, tipTimer = 0, typer = 0, tour = null;
      function typeText(text) {
        clearInterval(typer);
        if (reduced) { tipText.textContent = text; return; }
        var i = 0; tipText.textContent = "";
        typer = setInterval(function () { i = Math.min(text.length, i + 3); tipText.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typer); }, 22);
      }
      function placeCard(target, below) {
        var sr = screen.getBoundingClientRect(), u = px(), y = 400 * u;
        if (target) {
          var r = target.getBoundingClientRect(), mid = (r.top + r.bottom) / 2 - sr.top;
          if (below || mid < sr.height * 0.5) { tipCard.style.top = (r.bottom - sr.top + 22 * u) + "px"; tipCard.style.bottom = "auto"; return; }
          tipCard.style.top = "auto"; tipCard.style.bottom = (sr.bottom - r.top + 22 * u) + "px"; return;
        }
        tipCard.style.top = y + "px"; tipCard.style.bottom = "auto";
      }
      function showTip(key, target, force, below) {
        if (tour || !TIPS[key] || (!store.tips && !force) || (shown[key] && !force)) return;
        shown[key] = true;
        tipTitle.textContent = TIPS[key][0];
        typeText(TIPS[key][1]);
        tipSkip.hidden = tipBack.hidden = true; tipStep.textContent = ""; tipNext.textContent = "Got it";
        placeCard(target, below);
        tipCard.classList.add("on");
        clearTimeout(tipTimer);
        tipTimer = setTimeout(hideTip, 7000);
      }
      function hideTip() { if (tour) return; clearTimeout(tipTimer); tipCard.classList.remove("on"); }

      /* the app's tour: welcome card, then five spotlights */
      var STEPS = [
        { keys: [el.title], tip: "title", glow: true },
        { keys: [el.tabs], tip: "tabs", anchor: tabEls[0] },
        { keys: [el.ring.parentNode, el.value], tip: "ring", anchor: el.ring, text: "The ring previews your workout: bright segments are work, dark gaps are rest. The number in the middle is the total time, or total reps in REPS mode. With a tab open, drag up or down to change the value." },
        { keys: [el.edit, el.plus], tip: "edit", glow: true },
        { keys: [el.menu], tip: "menu", glow: true }
      ];
      var welcome = $("#welcome");
      function startTour() {
        if (running) stopRun();
        closeTab(true); toggleMenu(false); hideTip(); render();
        tour = { step: -1 };
        screen.classList.add("touring");
        welcome.classList.add("on");
      }
      function tourStep(i) {
        $$(".lit", el.cfg).forEach(function (x) { x.classList.remove("lit", "glowring"); });
        if (i < 0 || i >= STEPS.length) { endTour(); return; }
        tour.step = i;
        welcome.classList.remove("on");
        var st = STEPS[i];
        st.keys.forEach(function (k) { k.classList.add("lit"); if (st.glow) k.classList.add("glowring"); });
        tipTitle.textContent = TIPS[st.tip][0];
        typeText(st.text || TIPS[st.tip][1]);
        tipSkip.hidden = false; tipBack.hidden = i === 0; tipStep.textContent = (i + 1) + " of " + STEPS.length;
        tipNext.textContent = i === STEPS.length - 1 ? "Done" : "Next";
        placeCard(st.anchor || st.keys[0]);
        tipCard.classList.add("on");
      }
      function endTour() {
        tour = null;
        screen.classList.remove("touring");
        welcome.classList.remove("on");
        tipCard.classList.remove("on");
        $$(".lit", el.cfg).forEach(function (x) { x.classList.remove("lit", "glowring"); });
      }
      $("#welcomeGo").addEventListener("click", function () { tourStep(0); });
      $("#welcomeSkip").addEventListener("click", endTour);
      tipNext.addEventListener("click", function (e) { e.stopPropagation(); if (tour) tourStep(tour.step + 1); else hideTip(); });
      tipBack.addEventListener("click", function (e) { e.stopPropagation(); if (tour) tourStep(tour.step - 1); });
      tipSkip.addEventListener("click", function (e) { e.stopPropagation(); endTour(); });

      /* ---- wiring ---- */
      var suppressClick = false;
      el.menu.addEventListener("click", function () {
        if (naming === "rename" && !page().base) { confirmDelete(); return; }
        toggleMenu();
        if (menuOpen) showTip("menu", $(".menu-sync", el.menuOv), false, true);
      });
      el.menuOv.addEventListener("click", function (e) {
        var item = e.target.closest(".menu-item");
        if (!item) { if (!e.target.closest(".menu-panel")) toggleMenu(false); return; }
        var go = item.getAttribute("data-go");
        toggleMenu(false);
        if (go === "workout") return;
        showTip(go, null, true);
        var target = $(MENU_GO[go]);
        if (target) setTimeout(function () { target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); }, 900);
      });
      var holdTimer = 0;
      el.title.addEventListener("pointerdown", function () { clearTimeout(holdTimer); holdTimer = setTimeout(function () { suppressClick = true; startTour(); }, 5000); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { el.title.addEventListener(ev, function () { clearTimeout(holdTimer); }); });
      el.title.addEventListener("click", function (e) {
        if (suppressClick) { suppressClick = false; return; }
        if (naming) return;
        var r = el.title.getBoundingClientRect(), left = e.clientX - r.left < r.width / 2;
        if (tab) { stepTab(left ? -1 : 1); return; }
        /* a keyboard press goes round the two pages; a tap goes the way of its half */
        if (e.detail === 0) setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); else stepMode(left ? -1 : 1);
        showTip("title", el.title);
      });
      el.edit.addEventListener("click", function () {
        if (tab) { if (dirty()) saveInPlace(); closeTab(); return; }
        if (naming) { commitNaming(); return; }
        if (dirty()) { saveInPlace(); return; }
        startNaming("rename");
        showTip("edit", el.edit);
      });
      el.plus.addEventListener("click", function () { closeTab(true); startNaming("new"); showTip("plus", el.plus); });
      el.name.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); commitNaming(); }
        else if (e.key === "Escape") { naming = null; el.name.blur(); render(); }
      });
      el.name.addEventListener("click", function (e) { e.stopPropagation(); });
      el.vdots.addEventListener("click", function (e) { var d = e.target.closest("i[data-i]"); if (d) { setPage(+d.getAttribute("data-i")); showTip("preset", el.vdots); } });
      el.preset.addEventListener("click", function () { showTip(dirty() ? "unsaved" : "preset", el.preset); });
      el.preset.addEventListener("dblclick", function () { if (dirty()) revert(); });
      el.play.addEventListener("click", function () { if (dirty()) showTip("unsaved", el.preset, true); else showTip("play", el.play); startRun(); });
      el.tabs.addEventListener("click", function (e) {
        var b = e.target.closest(".tab");
        if (!b) return;
        var t = b.getAttribute("data-t");
        openTab(t);
        var key = t === "work" && cfg.mode !== "time" ? "workReps" : t === "rounds" ? { rounds: "rounds", target: "target", time: "limit" }[finishOf(cfg)] : t;
        /* anchored to the tab itself: the tabs layer spans the whole screen and pushed the card off it */
        if (tab) showTip(shown.tabs ? key : "tabs", b); else showTip("tabs", b);
      });
      el.modes.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var a = b.getAttribute("data-m") === "a";
        if (tab === "rounds") { setFinish(a ? (mode === "time" ? "rounds" : "target") : (mode === "time" ? "target" : "time")); showTip("finish", el.modes); return; }
        if (!a && cfg.mode === "amrap") { banner("warn", tab === "work" ? LOCK.amrapLadder : LOCK.amrapContinuous); retrigger(b, "wiggle"); return; }
        if (!a && tab === "work" && forTime(cfg)) { banner("warn", LOCK.targetLadder); retrigger(b, "wiggle"); return; }
        if (tab === "exercises") { if (cfg.mode !== "amrap") cfg.mixed = a; render(); showTip("mixed", el.modes); }
        else if (tab === "work") { setLadder(!a); showTip("ladder", el.modes); }
      });
      el.cards.addEventListener("click", function (e) {
        var card = e.target.closest("[data-card]"), chip = e.target.closest("[data-chip]");
        if (card) { pick = +card.getAttribute("data-card"); render(); if (tab !== "run") showTip("cards", el.cards); }
        if (chip) { openPicker(); showTip("chip", el.cards); }
        if (e.target.closest("[data-ladder]")) setLadder(false);
      });
      el.pickOv.addEventListener("click", function (e) {
        var row = e.target.closest(".pick-row");
        if (!row) { if (!e.target.closest(".pick-panel")) closePicker(); return; }
        var m = e.target.closest(".pr-m"), n = row.getAttribute("data-ex");
        if (m) { pickMethod(n, row, m.getAttribute("data-m")); if (m.getAttribute("data-m") === "polar") showTip("polar", el.pickPanel, false, true); return; }
        tick(n, row);
      });
      el.pickOv.addEventListener("keydown", function (e) {
        var row = e.target.closest(".pick-row");
        if (row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tick(row.getAttribute("data-ex"), row); }
        else if (e.key === "Escape") closePicker();
      });
      modeCards.forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); }); });
      if (chipsEl) chipsEl.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) setPage(+b.getAttribute("data-k")); });
      el.value.style.pointerEvents = "auto";
      el.value.addEventListener("click", function () { if (!tab) showTip("ring", el.value); });

      /* swipes and drags on the screen itself */
      el.cfg.addEventListener("pointerdown", function (e) {
        if (running || tour || e.button > 0) return;
        if (e.target.closest("button, input, .cfg-vdots, .cfg-preset")) return;
        drag = { x: e.clientX, y: e.clientY, from: tab ? currentEditable() : 0, moved: false, id: e.pointerId };
        try { el.cfg.setPointerCapture(e.pointerId); } catch (err) {}
      });
      el.cfg.addEventListener("pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y, u = px();
        if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
        if (tab && drag.moved && Math.abs(dy) > Math.abs(dx) && draggable(tab)) {
          /* counts move every 20 pt, times every 40 (AMRAP's reps per set are a count, its limit a time) */
          var counts = tab === "run" || (cfg.mode === "reps" && tab !== "rest") || (cfg.mode === "amrap" && tab === "work") || (!!cfg.target && tab === "rounds");
          var per = (counts ? 20 : 40) * u;
          changeBy(Math.trunc(-dy / per), drag.from);
          if (e.cancelable) e.preventDefault();
        }
      });
      function endDrag(e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        var d = drag; drag = null;
        if (!e) return;
        var dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved) { if (tab) closeTab(); else if (menuOpen) toggleMenu(false); else showTip("ring", el.ring); return; }
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          if (tab) stepTab(dx < 0 ? 1 : -1); else stepMode(dx < 0 ? 1 : -1);
        } else if (!tab && Math.abs(dy) > 50) setPage(idx[mode] + (dy < 0 ? 1 : -1));
      }
      el.cfg.addEventListener("pointerup", endDrag);
      el.cfg.addEventListener("pointercancel", function () { drag = null; });
      /* a mouse wheel over the phone turns the open tab's value */
      screen.addEventListener("wheel", function (e) {
        if (!tab || !draggable(tab) || running) return;
        e.preventDefault();
        changeBy(e.deltaY < 0 ? 1 : -1, currentEditable());
      }, { passive: false });
      screen.addEventListener("keydown", function (e) {
        if (naming || running) return;
        if (e.key === "ArrowUp" && tab) { e.preventDefault(); changeBy(1, currentEditable()); }
        else if (e.key === "ArrowDown" && tab) { e.preventDefault(); changeBy(-1, currentEditable()); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); if (tab) stepTab(-1); else stepMode(-1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); if (tab) stepTab(1); else stepMode(1); }
        else if (e.key === "Escape") { closeTab(); toggleMenu(false); }
      });
      /* any other tap hides the last tip */
      screen.addEventListener("pointerdown", function (e) { if (!e.target.closest(".tip-card")) hideTip(); }, true);

      /* the buttons under the phone */
      var tipsBtn = $("#tipsBtn"), soundBtn = $("#soundBtn");
      function paintCtrls() {
        tipsBtn.lastChild.nodeValue = store.tips ? "Tips on" : "Tips off";
        tipsBtn.classList.toggle("off", !store.tips); tipsBtn.setAttribute("aria-pressed", store.tips);
        soundBtn.lastChild.nodeValue = store.sound ? "Sound on" : "Sound off";
        soundBtn.classList.toggle("off", !store.sound); soundBtn.setAttribute("aria-pressed", store.sound);
        $("i", soundBtn).innerHTML = store.sound ? I.speaker : I.speakerSlash;
      }
      $("#tourBtn").addEventListener("click", function () { phone.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); startTour(); });
      tipsBtn.addEventListener("click", function () { store.tips = !store.tips; persist(); paintCtrls(); if (!store.tips) hideTip(); });
      soundBtn.addEventListener("click", function () { store.sound = !store.sound; persist(); paintCtrls(); if (!store.sound && "speechSynthesis" in window) window.speechSynthesis.cancel(); });

      /* ---- start ---- */
      paintCtrls();
      render();
      ringState = reduced ? { draw: 1, split: 1, fill: 1 } : { draw: 0, split: 0, fill: 0 };
      drawRing();
      if (!reduced) setValue("00:00", false);
      onceVisible(el.ring, openAnimation, 0.4);
      loopWhileVisible(phone, function (dt, now) { drawRim(now); });
      var redraw = function () { drawRing(); rimPath(); };
      if ("ResizeObserver" in window) new ResizeObserver(redraw).observe(screen); else window.addEventListener("resize", redraw);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
    })();

    /* ---------- Achievement cards: tilt with a glass glare ---------- */
    if (!reduced) {
      $$(".tilt-card").forEach(function (card) {
        var box = null;
        card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") box = card.getBoundingClientRect(); });
        card.addEventListener("pointermove", function (e) {
          if (e.pointerType !== "mouse" || !box) return;
          var x = clamp((e.clientX - box.left) / box.width, 0, 1), y = clamp((e.clientY - box.top) / box.height, 0, 1);
          card.classList.add("is-tilting");
          card.style.setProperty("--ry", ((x - 0.5) * 18).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(2) + "deg");
          card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        });
        card.addEventListener("pointerleave", function () {
          box = null;
          card.classList.remove("is-tilting");
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      });
    }
    window.addEventListener("load", function () {
      var gal = $(".card-gallery"), mid = $(".gallery-center");
      if (gal && mid && window.innerWidth <= 640) {
        var g = gal.getBoundingClientRect(), m = mid.getBoundingClientRect();
        gal.scrollLeft += (m.left + m.width / 2) - (g.left + g.width / 2);
      }
    });

    /* ---------- Decorations: StreakBadgeLegendView's YOU HAVE card, same maths as CoachReport ---------- */
    (function () {
      var root = $("#medalSim");
      if (!root) return;
      var slider = $("#weeksSlider"), out = $("#weeksOut"), badges = $("#haveBadges"), total = $("#haveTotal");
      var nextImg = $("#nextImg"), nextText = $("#nextText"), nextSub = $("#nextSub"), legend = $$(".legend-row", root);
      var shown = "";
      function weeksLabel(w) {
        var y = Math.floor(w / 52), r = w % 52;
        function ww(n) { return n + (n === 1 ? " week" : " weeks"); }
        function yy(n) { return n + (n === 1 ? " year" : " years"); }
        if (!y) return ww(w);
        if (!r) return yy(y);
        return yy(y) + " and " + ww(r);
      }
      function cluster(asset, count, fresh) {
        if (!count) return "";
        var img = '<img src="/assets/' + asset + '.png" alt=""' + (fresh ? ' class="new"' : "") + ">";
        if (count <= 3) { var s = ""; for (var i = 0; i < count; i++) s += img; return s; }
        return img + '<span class="x">x' + count + "</span>";
      }
      function set(w) {
        out.textContent = w;
        slider.style.setProperty("--p", (w / 136 * 100) + "%");
        slider.setAttribute("aria-valuetext", weeksLabel(w));
        var honor = Math.floor(w / 64), r = w % 64, silver = Math.floor(r / 16), r2 = r % 16, bronze = Math.floor(r2 / 4), comm = r2 % 4;
        var key = [honor, silver, bronze, comm].join(",");
        if (key !== shown) {
          badges.innerHTML = w === 0
            ? '<span class="have-empty">No streak weeks yet. Work out on 3 different days this week to earn your first Commendation Medal.</span>'
            : cluster("medal_of_honor", honor, true) + cluster("medal_silver_star", silver, true) + cluster("medal_bronze_star", bronze, true) + cluster("medal_commendation", comm, true);
          shown = key;
        }
        total.textContent = w === 0 ? "" : weeksLabel(w) + " total";
        var toB = 4 - (w % 4), boundary = w + toB;
        var tier = boundary % 64 === 0 ? "Medal of Honor" : boundary % 16 === 0 ? "Silver Star" : "Bronze Star";
        nextImg.src = "/assets/" + (tier === "Medal of Honor" ? "medal_of_honor" : tier === "Silver Star" ? "medal_silver_star" : "medal_bronze_star") + ".png";
        nextText.textContent = tier + " in " + toB + " qualifying " + (toB === 1 ? "week" : "weeks");
        var days = w % 3;
        nextSub.textContent = days + " of 3 days done this week.";
        /* HOW IT WORKS: light each tier the record has reached */
        var reached = [w > 0, w >= 1, w >= 4, w >= 16, w >= 64];
        legend.forEach(function (row, i) { row.classList.toggle("hit", reached[i]); });
      }
      var auto = null;
      function stopAuto() { if (auto) { cancelAnimationFrame(auto); auto = null; } }
      slider.addEventListener("input", function () { stopAuto(); set(+slider.value); });
      ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { slider.addEventListener(ev, stopAuto, { passive: true }); });
      set(0);
      if (reduced) { slider.value = 30; set(30); return; }
      onceVisible(root, function () {
        var start = performance.now(), dur = 5200, goal = 72;
        auto = requestAnimationFrame(function tick(now) {
          var t = clamp((now - start) / dur, 0, 1), w = Math.round(goal * easeInOut(t));
          slider.value = w;
          set(w);
          auto = t < 1 ? requestAnimationFrame(tick) : null;
        });
      }, 0.35);
    })();

    /* ---------- Analytics: ExerciseReportView, live, on the same demo history as the screenshots ----------
       Ported from activityCalendar, chartCard, drawBarChart and singleExerciseEstimate. Days are
       counted from 1970 and frozen at the day the screenshots were taken, so the numbers agree. */
    function initAnalytics(DATA) {
      var app = $("#anApp");
      if (!app || !DATA) return;
      var TODAY = DATA.today, DAY = 86400000;
      var NAMES = ["PUSHUPS", "SQUATS", "PULLUPS"];
      var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      var WIN = { daily: 30, weekly: 13, monthly: 12 }, VISIBLE_WEEKS = 30;

      function ymd(n) { var d = new Date(n * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; }
      function dow(n) { return ((n + 3) % 7 + 7) % 7; }            /* Monday = 0 */
      function monday(n) { return n - dow(n); }
      function monthStart(y, m) { return Math.round(Date.UTC(y, m, 1) / DAY); }
      function dM(n) { var t = ymd(n); return t.d + " " + MON[t.m]; }
      function dMY(n) { var t = ymd(n); return t.d + " " + MON[t.m] + " " + t.y; }
      /* weekOfYear with Monday first and the week holding 1 January as week 1 */
      function weekOfYear(n) {
        var t = ymd(n), next = monthStart(t.y + 1, 0);
        if (monday(n) === monday(next)) return 1;
        return Math.floor((monday(n) - monday(monthStart(t.y, 0))) / 7) + 1;
      }

      /* One model per exercise: workouts are [day, reps, work seconds, workout seconds] */
      function model(name) {
        var list = DATA.ex[name] || [], byDay = {}, workouts = 0, total = 0, oldest = Infinity;
        list.forEach(function (w) {
          var d = byDay[w[0]] || (byDay[w[0]] = { reps: 0, secs: 0, n: 0 });
          d.reps += w[1]; d.secs += w[2];
          if (w[1] > 0) { d.n += 1; workouts++; oldest = Math.min(oldest, w[0]); }
          total += w[1];
        });
        return { name: name, list: list, byDay: byDay, workouts: workouts, total: total, oldest: oldest,
                 st: { period: "daily", page: 0, sel: null, pace: "reps", second: false, metric: "w" } };
      }
      var models = NAMES.map(model), cur = 0;

      function bucket(M, a, b) {
        var reps = 0, secs = 0;
        for (var d = a; d < b; d++) { var x = M.byDay[d]; if (x) { reps += x.reps; secs += x.secs; } }
        return { date: a, end: b, reps: reps, minutes: secs / 60 };
      }
      function series(M) {
        var st = M.st, n = WIN[st.period], shift = st.page * n, out = [], i;
        if (st.period === "daily") for (i = n - 1; i >= 0; i--) { var d = TODAY - (i + shift); out.push(bucket(M, d, d + 1)); }
        else if (st.period === "weekly") for (i = n - 1; i >= 0; i--) { var s = monday(TODAY) - 7 * (i + shift); out.push(bucket(M, s, s + 7)); }
        else { var t = ymd(TODAY); for (i = n - 1; i >= 0; i--) out.push(bucket(M, monthStart(t.y, t.m - i - shift), monthStart(t.y, t.m - i - shift + 1))); }
        return out;
      }
      function perMin(p) { return p.minutes > 0 ? Math.round(p.reps / p.minutes) : 0; }
      function intAvg(a) { return a.length ? Math.floor(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : 0; }

      /* every number the chart card shows, exactly as ExerciseReportPage derives it */
      function derive(M) {
        var st = M.st, data = series(M);
        var values = data.map(function (p) { return st.pace === "pace" ? perMin(p) : p.reps; });
        var dataMax = Math.max.apply(null, values.concat([0]));
        var sel = st.sel != null && data[st.sel] ? st.sel : null;
        var inSel = sel == null ? [] : M.list.filter(function (w) { return w[0] >= data[sel].date && w[0] < data[sel].end; });
        var perWorkout = st.pace === "pace"
          ? inSel.filter(function (w) { return w[1] > 0 && w[3] > 0; }).map(function (w) { return Math.round(w[1] / (w[3] / 60)); })
          : inSel.filter(function (w) { return w[1] > 0; }).map(function (w) { return w[1]; });
        var avg = sel != null ? intAvg(perWorkout) : intAvg(values.filter(function (v) { return v > 0; }));
        var pillReps = sel != null ? data[sel].reps : st.second ? Math.max.apply(null, data.map(function (p) { return p.reps; })) : intAvg(data.map(function (p) { return p.reps; }).filter(function (v) { return v > 0; }));
        var paceVals = data.filter(function (p) { return p.minutes > 0 && p.reps > 0; }).map(perMin);
        var pillPace = sel != null ? perMin(data[sel]) : st.second ? Math.max.apply(null, paceVals.concat([0])) : intAvg(paceVals);
        return { data: data, values: values, dataMax: dataMax, chartMax: Math.max(Math.ceil(dataMax * 1.2), 1), sel: sel,
                 linesPeak: sel != null ? values[sel] || 0 : dataMax, avg: avg, pillReps: pillReps, pillPace: pillPace };
      }

      /* ---- elements ---- */
      var nameEl = $("#anName"), dotsEl = $("#anDots"), chevs = $$(".an-title .chev", app);
      var heatTitle = $("#heatTitle"), heatSub = $("#heatSub"), heatScroll = $("#heatScroll"), heatGrid = $("#heatGrid");
      var canvas = $("#chartCanvas"), ctx = canvas.getContext("2d"), box = $("#chartBox"), mark = $("#chartMark"), xEl = $("#chartX");
      var rangeEl = $("#chartRange"), older = $("#pageOlder"), newer = $("#pageNewer"), paceReps = $("#paceReps"), pacePace = $("#pacePace");
      var periodSeg = $("#periodSeg"), paceSeg = $("#paceSeg"), heatSeg = $("#heatSeg");
      var cells = [], cellDay = [], grow = reduced ? 1 : 0, D = null, pulseTimer = 0;
      dotsEl.innerHTML = NAMES.map(function (n) { return '<button type="button" aria-label="' + n.toLowerCase() + '"></button>'; }).join("");

      /* ---- activityCalendar: the whole history, 30 weeks visible, today at the right edge ---- */
      function buildHeat(M) {
        var thisMon = monday(TODAY), back = isFinite(M.oldest) ? (thisMon - monday(M.oldest)) / 7 + 1 : VISIBLE_WEEKS;
        var weeks = Math.max(VISIBLE_WEEKS, back), start = thisMon - (weeks - 1) * 7, html = "";
        cellDay = [];
        for (var c = 0; c < weeks; c++) {
          var first = start + c * 7, t = ymd(first);
          html += '<div class="heat-col"><span class="mo">' + (t.d <= 7 ? MON[t.m] : "") + "</span>";
          for (var r = 0; r < 7; r++) {
            var d = first + r;
            html += d <= TODAY ? '<i data-k="' + cellDay.length + '"></i>' : '<i class="f"></i>';
            if (d <= TODAY) cellDay.push(d);
          }
          html += "</div>";
        }
        heatGrid.innerHTML = html;
        cells = $$("i[data-k]", heatGrid);
        heatGrid.dataset.weeks = weeks;
      }
      function sizeHeat() {
        var vw = heatScroll.clientWidth, u = app.clientWidth / 362, gap = 2 * u;
        if (!vw) return;
        app.style.setProperty("--cell", Math.max(6 * u, (vw - gap * (VISIBLE_WEEKS - 1)) / VISIBLE_WEEKS).toFixed(3) + "px");
      }
      function paintHeat(M) {
        var st = M.st, w = st.metric === "w", max = 0;
        Object.keys(M.byDay).forEach(function (k) { var x = M.byDay[k]; max = Math.max(max, w ? x.n : x.reps); });
        cells.forEach(function (el, i) {
          var x = M.byDay[cellDay[i]], v = x ? (w ? x.n : x.reps) : 0, l = 0;
          if (v > 0 && max > 0) { var q = Math.min(v / max, 1); l = q < 0.25 ? 1 : q < 0.5 ? 2 : q < 0.75 ? 3 : 4; }
          el.setAttribute("data-l", l);
        });
        heatTitle.textContent = w ? M.workouts + " WORKOUTS" : fmt(M.total) + " REPS";
        heatSub.textContent = M.name;
      }
      function markSelection() {
        var a = D.sel != null ? D.data[D.sel].date : 0, b = D.sel != null ? D.data[D.sel].end : 0;
        cells.forEach(function (el, i) { el.classList.toggle("sel", cellDay[i] >= a && cellDay[i] < b); });
      }
      /* the chart's visible window flashes on the calendar after a period or page change */
      function pulse() {
        if (reduced) return;
        var a = D.data[0].date, b = D.data[D.data.length - 1].end;
        clearTimeout(pulseTimer);
        cells.forEach(function (el, i) { el.classList.toggle("pulse", cellDay[i] >= a && cellDay[i] < b); });
        pulseTimer = setTimeout(function () { cells.forEach(function (el) { el.classList.remove("pulse"); }); }, 900);
      }
      /* tandem scroll: the week holding the chart's last bar sits at the right edge */
      function scrollHeat(smooth) {
        var weeks = +heatGrid.dataset.weeks, last = D.data[D.data.length - 1].date;
        var col = clamp(weeks - 1 - (monday(TODAY) - monday(Math.min(last, TODAY))) / 7, 0, weeks - 1);
        var colEl = heatGrid.children[col];
        if (!colEl) return;
        var left = colEl.offsetLeft + colEl.offsetWidth - heatScroll.clientWidth;
        heatScroll.scrollTo({ left: Math.max(0, left), behavior: smooth && !reduced ? "smooth" : "auto" });
      }

      /* ---- chartCard ---- */
      function rangeLabel() {
        var st = models[cur].st, sel = D.sel, f = D.data[0].date, l = D.data[D.data.length - 1].date;
        if (sel != null) {
          var s = D.data[sel].date;
          if (st.period === "daily") return dMY(s);
          if (st.period === "weekly") return dM(s) + " – " + dM(s + 6);
          var t = ymd(s); return MONTH[t.m] + " " + t.y;
        }
        if (st.period === "daily") return (ymd(f).y === ymd(l).y ? dM(f) : dMY(f)) + " – " + dMY(l);
        if (st.period === "weekly") return (ymd(f).y === ymd(l + 6).y ? dM(f) : dMY(f)) + " – " + dMY(l + 6);
        var a = ymd(f), b = ymd(l);
        return (a.y === b.y ? MON[a.m] : MON[a.m] + " " + a.y) + " – " + MONTH[b.m] + " " + b.y;
      }
      function geometry(w) {
        var u = app.clientWidth / 362, count = D.data.length, right = models[cur].st.period === "daily" ? 2 : 1;
        var slot = w / (count + 2 + right), side = slot * 2, sp = 2 * u;
        return { u: u, count: count, side: side, sp: sp, bw: ((w - side - slot * right) - sp * (count - 1)) / count };
      }
      function drawChart() {
        var dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h || !D) return;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        var st = models[cur].st, g = geometry(w), u = g.u, vals = D.values, maxV = D.chartMax, sel = D.sel, hasSel = sel != null;
        var secondary = function (a) { return "rgba(235,235,245," + (0.6 * a).toFixed(3) + ")"; };
        function yPos(v) { return h * (1 - Math.min(v, maxV) / maxV); }
        ctx.font = "500 " + (11 * u).toFixed(2) + "px " + getComputedStyle(app).fontFamily;
        ctx.textBaseline = "bottom";
        var maxLit = st.second || hasSel;
        /* threshold lines at 50% (dotted) and 100% of the peak, or of the selected bar */
        if (D.linesPeak > 0) [[0.5, 0.35, true], [1, 0.55, false]].forEach(function (th) {
          var value = Math.ceil(D.linesPeak * th[0]), y = yPos(value), lit = th[0] === 1 && maxLit;
          ctx.strokeStyle = lit ? LIME : secondary(th[1]);
          ctx.lineWidth = Math.max(0.5, 0.5 * u);
          ctx.setLineDash(th[2] ? [3 * u, 3 * u] : []);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = lit ? LIME : secondary(th[1] + 0.1);
          ctx.textAlign = "left"; ctx.fillText(th[0] === 1 && hasSel ? "TOTAL" : Math.round(th[0] * 100) + "%", 3 * u, y - 2 * u);
          ctx.textAlign = "right"; ctx.fillText(fmt(value), w - 3 * u, y - 2 * u);
        });
        var thisWeek = monday(TODAY), t = ymd(TODAY), thisMonth = monthStart(t.y, t.m);
        vals.forEach(function (v, i) {
          var p = D.data[i], x = g.side + i * (g.bw + g.sp);
          var isCur = st.period === "daily" ? p.date === TODAY : st.period === "weekly" ? p.date === thisWeek : p.date === thisMonth;
          if (v === 0) { ctx.fillStyle = secondary(sel === i ? 0.4 : 0.12); roundRect(x, h - 2 * u, g.bw, 2 * u, u); ctx.fill(); return; }
          var bh = Math.max(v / maxV * h * grow, 2 * u), pct = D.dataMax > 0 ? Math.min(v / D.dataMax, 1) : 1, inten = 0.25 + 0.75 * pct;
          roundRect(x, h - bh, g.bw, bh, Math.min(g.bw / 4, 3 * u));
          ctx.fillStyle = sel === i ? LIME : hasSel ? "rgba(142,142,147," + (inten * 0.45).toFixed(3) + ")" : "rgba(139,215,6," + (isCur ? inten : inten * 0.8).toFixed(3) + ")";
          ctx.fill();
          if (sel === i) { ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = u; ctx.stroke(); }
        });
        /* average line: lime, grey in totals mode, hidden while a bar is selected */
        if (!hasSel && D.avg > 0) {
          var ay = yPos(D.avg), col = st.second ? secondary(0.55) : LIME;
          ctx.strokeStyle = col; ctx.lineWidth = 0.7 * u; ctx.setLineDash([3 * u, 3 * u]);
          ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(w, ay); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = st.second ? secondary(0.65) : LIME;
          ctx.textAlign = "left"; ctx.fillText("avg", 3 * u, ay - 2 * u);
          ctx.textAlign = "right"; ctx.fillText(fmt(D.avg), w - 3 * u, ay - 2 * u);
        }
        /* least squares trend through the bar centres: lime rising, red falling */
        var n = vals.length, sx = 0, sy = 0, sxy = 0, sxx = 0;
        vals.forEach(function (v, i) { sx += i; sy += v; sxy += i * v; sxx += i * i; });
        var den = n * sxx - sx * sx;
        if (n >= 2 && den !== 0) {
          var m = (n * sxy - sx * sy) / den, c = (sy - m * sx) / n;
          ctx.strokeStyle = m >= 0 ? "rgba(139,215,6,0.55)" : "rgba(255,69,58,0.55)";
          ctx.lineWidth = u; ctx.setLineDash([2 * u, 3 * u]);
          ctx.beginPath();
          ctx.moveTo(g.side + g.bw / 2, h * (1 - c * grow / maxV));
          ctx.lineTo(g.side + (n - 1) * (g.bw + g.sp) + g.bw / 2, h * (1 - (m * (n - 1) + c) * grow / maxV));
          ctx.stroke(); ctx.setLineDash([]);
        }
        /* x axis: every count/6 bars, day numbers, week numbers or month names */
        var step = Math.max(1, Math.floor(n / 6)), xs = "";
        for (var i = 0; i < n; i += step) {
          var d = D.data[i].date, label = st.period === "daily" ? ymd(d).d : st.period === "weekly" ? weekOfYear(d) : MON[ymd(d).m];
          xs += '<span style="left:' + ((g.side + i * (g.bw + g.sp) + g.bw / 2) / w * 100).toFixed(2) + '%">' + label + "</span>";
        }
        xEl.innerHTML = xs;
      }
      function roundRect(x, y, w, h, r) {
        r = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
        ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
        ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
        ctx.closePath();
      }

      /* ---- singleExerciseEstimate: 8 week window from the first active week, rounded up ---- */
      function paintRank(M) {
        var k = rankIndex(M.total), rk = RANKS[k], nx = RANKS[k + 1], thisMon = monday(TODAY), weeks = [];
        for (var i = 7; i >= 0; i--) weeks.push(bucket(M, thisMon - 7 * i, thisMon - 7 * i + 7).reps);
        var first = weeks.findIndex(function (r) { return r > 0; }), active = first < 0 ? 0 : weeks.length - first;
        var perWeek = active ? Math.floor(weeks.reduce(function (a, b) { return a + b; }, 0) / active) : 0;
        var toNext = nx ? nx.reps - M.total : null, eta = toNext != null && perWeek > 0 ? Math.ceil(toNext / (perWeek / 7)) : null;
        $("#rrName").textContent = M.name;
        $("#rrReps").innerHTML = nx ? "<em>" + fmt(M.total) + "</em> / " + fmt(nx.reps) : "<em>" + fmt(M.total) + " reps</em>";
        $("#rrEta").textContent = !nx ? "Top rank reached" : eta != null ? nx.abbr + " in about " + eta + " days (" + toNext + " reps)" : toNext + " reps to " + nx.abbr;
        $("#rrAbbr").textContent = rk.abbr;
        $("#rrIns").innerHTML = insignia(rk, 32);
      }

      /* ---- one render for everything on the page ---- */
      function segState(el, value, longLabels) {
        $$("button", el).forEach(function (b) {
          var on = b.getAttribute("data-v") === value;
          b.classList.toggle("is-active", on);
          if (longLabels) b.textContent = on ? b.getAttribute("data-v").toUpperCase() : b.getAttribute("data-v").charAt(0).toUpperCase();
        });
      }
      function render(opts) {
        opts = opts || {};
        var M = models[cur], st = M.st;
        D = derive(M);
        if (opts.exercise) { buildHeat(M); sizeHeat(); }
        paintHeat(M);
        markSelection();
        segState(heatSeg, st.metric);
        segState(periodSeg, st.period, true);
        segState(paceSeg, st.pace);
        paceReps.textContent = fmt(D.pillReps) + " reps";
        pacePace.textContent = fmt(D.pillPace) + " reps/min";
        rangeEl.textContent = rangeLabel();
        older.disabled = !(M.oldest < D.data[0].date);
        newer.disabled = st.page === 0;
        mark.textContent = M.name;
        nameEl.textContent = M.name;
        chevs[0].style.opacity = cur > 0 ? 1 : 0;
        chevs[1].style.opacity = cur < NAMES.length - 1 ? 1 : 0;
        $$("button", dotsEl).forEach(function (b, i) { b.classList.toggle("on", i === cur); });
        paintRank(M);
        drawChart();
        if (opts.scroll) scrollHeat(opts.smooth);
        if (opts.pulse) pulse();
      }
      function regrow(ms) {
        if (reduced) { grow = 1; drawChart(); return; }
        var t0 = performance.now();
        (function tick(now) { grow = easeOut(clamp((now - t0) / ms, 0, 1)); drawChart(); if (grow < 1) requestAnimationFrame(tick); })(t0);
      }

      /* ---- interactions, as in the app ---- */
      function st() { return models[cur].st; }
      heatSeg.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { st().metric = b.getAttribute("data-v"); render(); } });
      periodSeg.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b || b.getAttribute("data-v") === st().period) return;
        var s = st(); s.period = b.getAttribute("data-v"); s.sel = null; s.page = 0; s.second = false;
        render({ scroll: true, smooth: true, pulse: true }); regrow(300);
      });
      /* the selected pill toggles average and totals; the other one switches reps and reps/min */
      paceSeg.addEventListener("click", function (e) {
        var b = e.target.closest("button"), s = st();
        if (!b) return;
        if (b.getAttribute("data-v") === s.pace) { if (s.sel == null) s.second = !s.second; }
        else { s.pace = b.getAttribute("data-v"); s.second = false; }
        render();
      });
      older.addEventListener("click", function () { var s = st(); s.page++; s.sel = null; s.second = false; render({ scroll: true, smooth: true, pulse: true }); regrow(250); });
      newer.addEventListener("click", function () { var s = st(); if (!s.page) return; s.page--; s.sel = null; s.second = false; render({ scroll: true, smooth: true, pulse: true }); regrow(250); });
      box.addEventListener("click", function (e) {
        var r = canvas.getBoundingClientRect(), g = geometry(r.width);
        var i = clamp(Math.floor((e.clientX - r.left - g.side) / (g.bw + g.sp)), 0, g.count - 1), s = st();
        s.sel = s.sel === i ? null : i;
        render();
      });
      function go(i) {
        if (i < 0 || i >= NAMES.length || i === cur) return;
        cur = i;
        render({ exercise: true, scroll: true });
        regrow(350);
      }
      $("#anTitle").addEventListener("click", function (e) {
        var r = e.currentTarget.getBoundingClientRect();
        go(e.clientX - r.left < r.width / 2 ? (cur > 0 ? cur - 1 : cur + 1) : (cur < NAMES.length - 1 ? cur + 1 : cur - 1));
      });
      dotsEl.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go($$("button", dotsEl).indexOf(b)); });
      /* swipe sideways between exercises, like the report's pager (the calendar keeps its own scroll) */
      var sx = 0, sy = 0, swiping = false;
      app.addEventListener("pointerdown", function (e) { if (e.target.closest(".heat-scroll")) return; swiping = true; sx = e.clientX; sy = e.clientY; });
      app.addEventListener("pointerup", function (e) {
        if (!swiping) return;
        swiping = false;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
      });
      app.addEventListener("pointercancel", function () { swiping = false; });
      /* tapping the rank row opens the ladder (the app's long press) on this soldier's reps */
      $("#anRank").addEventListener("click", function () {
        var M = models[cur];
        document.dispatchEvent(new CustomEvent("rt-rank", { detail: { name: M.name, reps: M.total } }));
      });

      buildHeat(models[cur]);
      sizeHeat();
      render({ scroll: true });
      onceVisible(app, function () { regrow(700); }, 0.3);
      var resize = function () { sizeHeat(); scrollHeat(false); drawChart(); };
      if ("ResizeObserver" in window) new ResizeObserver(resize).observe(app); else window.addEventListener("resize", resize);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawChart);
    }

    /* ---------- Live heart rate chart: HRDetailView, the screen the app shows sideways ----------
       A port of its drawChart, scrub readouts and toggles, drawn from #hrData (the same workout as
       the heart rate export). Lengths are app points: the plot is 780 x 262 (card widened to fill the screen, 14 pt from every edge). */
    function initHR(D) {
      var app = $("#hrApp");
      if (!app || !D) return;
      var PW = 780, PH = 262, TOP = 14;
      var ZONE = ["#ffffff", "#0a84ff", "#8bd706", "#ffd60a", "#ff9f0a", "#ff453a"], WORK = "#8bd706", REST = "#636366";
      var ZONES = [103, 114, 133, 152, 171];   /* recorded then and current now are the same for this soldier */
      var pts = D.bpm.map(function (b, i) { return { t: D.t0 + i * D.dt, bpm: b }; });
      var total = pts[pts.length - 1].t, duration = 0, segs = [];
      D.iv.forEach(function (v) { duration += v[1]; segs.push({ work: v[0] === 1, w: v[1], ex: v[2] }); });
      var hMin = Math.min.apply(null, D.bpm), hMax = Math.max.apply(null, D.bpm);
      var workTotal = 0, brk = 0, counted = 0;
      segs.forEach(function (s) { if (s.work && counted < D.ex.length) { workTotal += s.w; counted++; } else if (!s.work && !brk) brk = s.w; });
      var st = { auto: false, strips: true, current: false, scrub: -1 };

      function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
      function mmss(s) { return (s < 600 ? "0" : "") + Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
      function zone(bpm) { for (var i = 0; i < 5; i++) if (bpm <= ZONES[i]) return i; return 5; }

      /* SF Symbols as the app draws them, each sized to its glyph in points */
      function svg(w, h, body, attrs) {
        return '<svg viewBox="0 0 ' + w + " " + h + '" style="width:calc(' + w + " * var(--u));height:calc(" + h + ' * var(--u))"' + (attrs || "") + ">" + body + "</svg>";
      }
      var LINE = ' fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
      var HEART = "M5.5 9.7C2.6 7.6 0 5.6 0 3.1 0 1.3 1.3 0 3 0c1.2 0 2 .7 2.5 1.6C6 .7 6.8 0 8 0c1.7 0 3 1.3 3 3.1 0 2.5-2.6 4.5-5.5 6.6z";
      var G = {
        auto: svg(15, 12, '<rect x=".65" y=".65" width="13.7" height="10.7" rx="2.6"/><path d="M3.6 2.9l2.7 2.15M3.6 2.9h2.6M3.6 2.9v2.3M11.4 9.1L8.7 6.95M11.4 9.1H8.8M11.4 9.1V6.8" stroke-width="1.2"/>', LINE + ' stroke-width="1.3"'),
        strips: svg(15, 12, '<rect x=".75" y=".75" width="13.5" height="10.5" rx="2.3"/><path d="M5.25 .75v10.5M9.75 .75v10.5"/>', LINE + ' stroke-width="1.5"'),
        close: svg(10.33, 10.33, '<path d="M.7.7l8.93 8.93M9.63.7L.7 9.63"/>', LINE + ' stroke-width="1.4"'),
        recorded: svg(11, 10, '<path fill="currentColor" d="' + HEART + '"/><path d="M5.5 7.9V3.7M3.9 5.2l1.6-1.6 1.6 1.6"' + LINE.replace("currentColor", "#1b1b1b") + ' stroke-width="1.3"/>'),
        current: svg(11, 10, '<path d="' + HEART + '" transform="translate(.55 .5) scale(.9)" stroke-width="1.25"/><path d="M5.5 7.6V3.9M4 5.3l1.5-1.5L7 5.3" stroke-width="1.1"/>', LINE),
        play: svg(7, 8, '<path d="M.6.6L6.4 4 .6 7.4z"/>', LINE + ' stroke-width="1.2"'),
        pause: svg(4.33, 7.67, '<rect width="1.33" height="7.67" rx=".66"/><rect x="3" width="1.33" height="7.67" rx=".66"/>', ' fill="currentColor"'),
        shuffle: svg(10.67, 8.67, '<path d="M.6 1.7h1.4c1.7 0 2.6 1.4 3.2 2.65S6.8 7 8.6 7M.6 7h1.4c1.7 0 2.6-1.4 3.2-2.65S6.8 1.7 8.6 1.7"/><path d="M8.3 0l2.37 1.7-2.37 1.7zM8.3 5.27l2.37 1.7-2.37 1.7z" fill="currentColor" stroke="none"/>', LINE + ' stroke-width="1.15"'),
        layers: svg(9.33, 10.33, '<path d="M4.67.55l4.1 2.35-4.1 2.35L.55 2.9z"/><path d="M.9 5.15l3.77 2.15 3.77-2.15"/><path d="M.9 7.45l3.77 2.3 3.77-2.3"/>', LINE + ' stroke-width="1.05"'),
        heart: svg(12, 11, '<path fill="currentColor" d="' + HEART + '"/>', ' preserveAspectRatio="none"').replace('viewBox="0 0 12 11"', 'viewBox="0 0 11 10"'),
        timer: svg(12.33, 12.33, '<path d="M6.17.68A5.49 5.49 0 1 1 2.29 2.29"/><path d="M4.5 3.7l1.67 2.47" stroke-width="1.9"/>', LINE + ' stroke-width="1.35"')
      };

      var fig = app.closest(".device"), plot = $("#hrPlot"), canvas = $("#hrCanvas"), ctx = canvas.getContext("2d");
      var autoBtn = $("#hrAuto"), stripsBtn = $("#hrStrips"), zonesBtn = $("#hrZones"), yEl = $("#hrY");
      var bpmEl = $("#hrBpm"), timeEl = $("#hrTime");
      autoBtn.innerHTML = G.auto; stripsBtn.innerHTML = G.strips; $("#hrClose").innerHTML = G.close;
      $("i", bpmEl).innerHTML = G.heart; $("i", timeEl).innerHTML = G.timer;
      $("#hrTitle").textContent = D.name.toUpperCase();
      /* config chips (work, break, order, rounds) then one pill per exercise */
      function chip(icon, frame, label) {
        return '<span class="hr-chip"><i style="width:calc(' + frame + ' * var(--u))">' + icon + "</i><span>" + label + "</span></span>";
      }
      $("#hrFoot").innerHTML = '<span class="hr-chips">' + chip(G.play, 8.6, mmss(workTotal)) +
        (brk > 0 ? chip(G.pause, 6.4, mmss(brk)) : "") + chip(G.shuffle, 13.2, D.ex.length) +
        chip(G.layers, 11.2, D.rounds) + "</span>" + D.ex.map(function (n) { return '<span class="hr-pill">' + n + "</span>"; }).join("");
      var chips = $$(".hr-chip", app), pills = $$(".hr-pill", app);
      var exLabel = $("span", chips[brk > 0 ? 2 : 1]);

      function bounds() {
        if (st.auto) { var pad = Math.max(3, Math.floor((hMax - hMin) / 10)); return [Math.max(30, hMin - pad), hMax + pad]; }
        return [Math.max(30, Math.min(50, hMin) - 5), Math.max(ZONES[4] + 20, Math.max(hMax, ZONES[4]) + 10)];
      }
      function yPos(bpm, b) { var range = b[1] - b[0]; return range > 0 ? TOP + (1 - (bpm - b[0]) / range) * (PH - TOP) : PH / 2; }
      /* interpolate(fraction:): the two samples around that second, truncated like Int() */
      function at(f) {
        f = Math.max(0, Math.min(1, f));
        var target = f * total, lo = 0;
        for (var i = 0; i < pts.length - 1; i++) { lo = i; if (pts[i + 1].t >= target) break; }
        var p0 = pts[lo], p1 = pts[Math.min(lo + 1, pts.length - 1)], span = p1.t - p0.t;
        var bpm = Math.trunc(p0.bpm + (span > 0 ? (target - p0.t) / span : 0) * (p1.bpm - p0.bpm));
        return { bpm: bpm, elapsed: Math.trunc(f * duration), zone: zone(bpm) };
      }
      function segAt(f) { var cum = 0; for (var i = 0; i < segs.length; i++) { cum += segs[i].w / duration; if (f <= cum) return segs[i]; } return segs[segs.length - 1]; }

      function draw() {
        var r = plot.getBoundingClientRect();
        if (!r.width) return;
        var dpr = window.devicePixelRatio || 1, cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        ctx.setTransform(cw / PW, 0, 0, ch / PH, 0, 0);
        ctx.clearRect(0, 0, PW, PH);
        var b = bounds(), x = 0, i;
        /* 1. phase strips */
        if (st.strips) segs.forEach(function (s) { var w = s.w / duration * PW; ctx.fillStyle = rgba(s.work ? WORK : REST, 0.13); ctx.fillRect(x, 0, w, PH); x += w; });
        /* 2. zone boundary dashes */
        ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
        ZONES.forEach(function (z, k) {
          if (z < b[0] || z > b[1]) return;
          var y = yPos(z, b); ctx.strokeStyle = rgba(ZONE[k], 0.18); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PW, y); ctx.stroke();
        });
        ctx.setLineDash([]);
        /* 4. the heart rate line, one run per zone, each over its own fading fill */
        function px(k) { return Math.min(1, Math.max(0, pts[k].t / total)) * PW; }
        function py(k) { return yPos(pts[k].bpm, b); }
        function color(z) { return z === 0 ? "#8c8c8c" : ZONE[z]; }
        function run(path, from, to, c) {
          var g = ctx.createLinearGradient(0, 0, 0, PH);
          g.addColorStop(0, rgba(c, 0.35)); g.addColorStop(1, rgba(c, 0.02));
          ctx.beginPath(); path.forEach(function (p, k) { k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
          ctx.lineTo(to, PH); ctx.lineTo(from, PH); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
          ctx.beginPath(); path.forEach(function (p, k) { k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
          ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = c; ctx.stroke();
        }
        var cur = zone(pts[0].bpm), from = px(0), path = [[from, py(0)]];
        for (i = 0; i < pts.length - 1; i++) {
          var z = zone(pts[i].bpm);
          if (z !== cur) { run(path, from, px(i), color(cur)); from = px(i); path = [[from, py(i)]]; cur = z; }
          path.push([px(i + 1), py(i + 1)]);
        }
        run(path, from, px(pts.length - 1), color(cur));
        /* 4.5 auto scale: this workout's own max and min */
        if (st.auto) {
          ctx.lineWidth = 1; ctx.setLineDash([6, 4]); ctx.strokeStyle = "rgba(255,255,255,0.5)";
          [hMax, hMin].forEach(function (v) { var y = yPos(v, b); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PW, y); ctx.stroke(); });
          ctx.setLineDash([]);
        }
        /* 5. scrubber */
        if (st.scrub < 0) return;
        var sx = Math.max(0, Math.min(st.scrub, PW)), p = at(sx / PW), dy = yPos(p.bpm, b), dc = ZONE[p.zone];
        ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, PH); ctx.stroke();
        [[10, rgba(dc, 0.3)], [5, dc], [2.5, "#fff"]].forEach(function (d) { ctx.beginPath(); ctx.arc(sx, dy, d[0], 0, Math.PI * 2); ctx.fillStyle = d[1]; ctx.fill(); });
      }

      function render() {
        var b = bounds(), on = st.scrub >= 0, f = on ? st.scrub / PW : -1, p = on ? at(f) : null, s = on ? segAt(f) : null;
        var work = on && s.work, phase = on ? (s.work ? WORK : REST) : null;
        autoBtn.classList.toggle("on", st.auto); autoBtn.setAttribute("aria-pressed", st.auto);
        stripsBtn.classList.toggle("on", st.strips); stripsBtn.setAttribute("aria-pressed", st.strips);
        zonesBtn.classList.toggle("on", st.current);
        $("i", zonesBtn).innerHTML = st.current ? G.current : G.recorded;
        $("span", zonesBtn).textContent = st.current ? "Current" : "Recorded";
        /* y axis: MAX, the zone boundaries in range, and with auto scale this workout's max and min */
        var html = "";
        function label(v, y, cls, color) { html += "<span" + (cls ? ' class="' + cls + '"' : "") + ' style="top:calc(' + (y - 6).toFixed(2) + " * var(--u))" + (color ? ";color:" + color : "") + '">' + v + "</span>"; }
        if (!st.auto) label("MAX", yPos(b[1], b), "max");
        ZONES.forEach(function (z, k) { if (z >= b[0] && z <= b[1]) label(z, yPos(z, b), "", rgba(ZONE[k], 0.7)); });
        if (st.auto) { label(hMax, yPos(hMax, b), "ext"); label(hMin, yPos(hMin, b), "ext"); }
        yEl.innerHTML = html;
        /* chips light up for the phase under the finger, the exercise pill for its work set */
        chips.forEach(function (c, k) { c.classList.toggle("off", on && (brk > 0 && k === 1 ? s.work : !s.work)); });
        exLabel.textContent = work ? s.ex + 1 : D.ex.length;
        pills.forEach(function (el, k) {
          var hi = work && D.ex[s.ex] === D.ex[k];
          el.classList.toggle("hi", hi); el.classList.toggle("dim", on && !hi);
        });
        bpmEl.classList.toggle("val", on); timeEl.classList.toggle("val", on);
        $("i", bpmEl).style.color = on ? rgba(ZONE[p.zone], 0.8) : "";
        $("b", bpmEl).textContent = on ? p.bpm : "HR";
        $("b", bpmEl).style.color = on ? ZONE[p.zone] : "";
        $("i", timeEl).style.color = on ? rgba(phase, 0.8) : "";
        $("b", timeEl).textContent = on ? Math.floor(p.elapsed / 60) + ":" + ("0" + p.elapsed % 60).slice(-2) : "TIME";
        $("b", timeEl).style.color = on ? phase : "";
        plot.setAttribute("aria-valuetext", on ? p.bpm + " beats per minute at " + $("b", timeEl).textContent + (work ? ", " + D.ex[s.ex] : on ? ", rest" : "") : "No point selected");
        draw();
      }
      function setScrub(x) { if (x !== st.scrub) { st.scrub = x; render(); } }

      /* drag to read any second, like the app; a tap without a drag clears it. A mouse reads on hover. */
      var drag = null;
      function plotX(e) { var r = plot.getBoundingClientRect(); return Math.max(0, Math.min(PW, (e.clientX - r.left) / r.width * PW)); }
      plot.addEventListener("pointerdown", function (e) {
        if (e.button > 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, prev: st.scrub, k: PW / plot.getBoundingClientRect().width };
        if (e.pointerType === "mouse") try { plot.setPointerCapture(e.pointerId); } catch (err) {}
        setScrub(plotX(e));
      });
      plot.addEventListener("pointermove", function (e) {
        if (drag ? e.pointerId === drag.id : e.pointerType === "mouse" && !e.buttons) setScrub(plotX(e));
      });
      plot.addEventListener("pointerup", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) * drag.k;
        drag = null;
        if (moved < 4) setScrub(-1);
      });
      plot.addEventListener("pointercancel", function () { if (drag) { var prev = drag.prev; drag = null; setScrub(prev); } });
      plot.addEventListener("keydown", function (e) {
        var step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key], t;
        if (e.key === "Escape") { setScrub(-1); return; }
        if (e.key === "Home" || e.key === "End") t = e.key === "Home" ? 0 : duration;
        else if (step) t = (st.scrub < 0 ? 0 : st.scrub / PW * duration) + step * (e.shiftKey ? 60 : D.dt);
        else return;
        e.preventDefault();
        setScrub(Math.max(0, Math.min(duration, t)) / duration * PW);
      });
      autoBtn.addEventListener("click", function () { st.auto = !st.auto; render(); });
      stripsBtn.addEventListener("click", function () { st.strips = !st.strips; render(); });
      zonesBtn.addEventListener("click", function () { st.current = !st.current; render(); });
      /* there is nothing behind it on a web page, so closing starts the screen over */
      var card = $(".hr-card", app);
      $("#hrClose").addEventListener("click", function () {
        card.classList.add("closing");
        setTimeout(function () { st = { auto: false, strips: true, current: false, scrub: -1 }; render(); card.classList.remove("closing"); }, reduced ? 0 : 220);
      });
      /* the spotlight steps aside once someone reaches for the chart */
      ["pointerdown", "focusin"].forEach(function (ev) { app.addEventListener(ev, function () { fig.classList.add("touched"); }); });
      app.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") fig.classList.add("touched"); });

      plot.setAttribute("aria-valuemin", 0); plot.setAttribute("aria-valuemax", duration);
      app.hidden = false; fig.classList.add("live");
      render();
      if ("ResizeObserver" in window) new ResizeObserver(draw).observe(plot); else window.addEventListener("resize", draw);
    }

    /* ---------- Rotating quotes, straight from the app, decoded like a transmission ---------- */
    var quotes = [
      "Weeks of duty logged. Command salutes your service.",
      "Every week a completed tour. Carry on, soldier.",
      "Consistency is your chain of command. Keep obeying it.",
      "Decorated for showing up. That is how campaigns are won.",
      "Service record clean. March on.",
      "Held the line week after week. Veteran material.",
      "Boots on the ground, no leave requested. Salute.",
      "That is a campaign, not a hobby. Press forward.",
      "Earned in sweat, awarded in steel. Continue mission.",
      "Your record speaks for itself at roll call. Stay sharp.",
      "Enlisted for the long haul. The brass has noticed.",
      "Discipline like this gets soldiers promoted. Keep rank.",
      "Mission streak active. Do not break formation.",
      "This is what dedication looks like on parade.",
      "Tour of duty extended by choice. Highest respect."
    ];
    (function () {
      var vis = $("#quoteVis"), sr = $("#quoteText"), band = $(".quote-band");
      if (!vis || reduced) return;
      var qi = Math.floor(Math.random() * quotes.length), GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&";
      function decode(text) {
        sr.textContent = text;
        var n = text.length, start = performance.now(), dur = 1200, at = [];
        for (var i = 0; i < n; i++) at.push(i / n * 0.6 + Math.random() * 0.4);
        (function frame(now) {
          var t = (now - start) / dur, s = "";
          for (var i = 0; i < n; i++) { var ch = text.charAt(i); s += (t >= at[i] || ch === " ") ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0); }
          vis.textContent = s;
          if (t < 1) requestAnimationFrame(frame); else vis.textContent = text;
        })(start);
      }
      var visible = false;
      if (hasIO) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(band);
      sr.textContent = vis.textContent = quotes[qi];
      onceVisible(band, function () { decode(quotes[qi]); }, 0.5);
      setInterval(function () {
        if (!visible || document.hidden) return;
        qi = (qi + 1) % quotes.length;
        decode(quotes[qi]);
      }, 6000);
    })();
    fetch("/assets/demo-data.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.fig) { Figures.setData(d.fig); initTrainerLive(); }
        if (d.an) initAnalytics(d.an);
        if (d.hr) initHR(d.hr);
      })
      .catch(function () {});

  })();
