(function () {
  "use strict";

  // Matches tulip_bouquet.py timing: 4.0s intro + 11.0s seamless loop
  const INTRO_SECONDS = 4.0;

  const body = document.body;
  const introScreen = document.getElementById("intro-screen");
  const bouquetScreen = document.getElementById("bouquet-screen");
  const openBtn = document.getElementById("open-btn");
  const backBtn = document.getElementById("back-btn");
  const errorBackBtn = document.getElementById("error-back-btn");
  const replayBtn = document.getElementById("replay-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const pauseLabel = document.getElementById("pause-label");
  const iconPause = document.getElementById("icon-pause");
  const iconPlay = document.getElementById("icon-play");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const fullscreenLabel = document.getElementById("fullscreen-label");
  const iconExpand = document.getElementById("icon-expand");
  const iconCompress = document.getElementById("icon-compress");
  const video = document.getElementById("tulip-video");
  const videoLoading = document.getElementById("video-loading");
  const videoError = document.getElementById("video-error");
  const petalBurst = document.getElementById("petal-burst");
  const canvas = document.getElementById("particle-canvas");
  const ctx = canvas.getContext("2d");

  let inBouquet = false;
  let controlsTimer = null;
  let isSeekingLoop = false;

  // ---------- Ambient dust & soft petals on landing screen ----------
  const glyphs = [".", "+", "*"];
  const dust = [];
  let width = 0;
  let height = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initDust() {
    dust.length = 0;
    const count = Math.min(68, Math.max(32, Math.floor((window.innerWidth * window.innerHeight) / 22000)));
    for (let i = 0; i < count; i++) {
      const isPetal = i < 12;
      dust.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        speed: isPetal ? 0.35 + Math.random() * 0.45 : 0.2 + Math.random() * 0.45,
        swayAmp: isPetal ? 18 + Math.random() * 24 : 8 + Math.random() * 14,
        swayFreq: 0.4 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        size: isPetal ? 5 + Math.random() * 5 : 10 + Math.random() * 11,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.025,
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
        isPetal,
        alpha: isPetal ? 0.26 + Math.random() * 0.28 : 0.22 + Math.random() * 0.5,
      });
    }
  }

  let rafId = null;
  function animateDust(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < dust.length; i++) {
      const p = dust[i];
      if (p.isPetal) {
        p.y += p.speed;
        p.angle += p.spin;
        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        const px = p.x + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
        ctx.save();
        ctx.translate(px, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = "rgba(246, 112, 146, " + p.alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        p.y -= p.speed;
        if (p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        const px = p.x + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
        const twinkle = Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + p.phase), 2);
        const a = p.alpha * (0.25 + 0.75 * twinkle);
        ctx.font = p.size + 'px Consolas, "Courier New", monospace';
        ctx.fillStyle = "rgba(255, 206, 130, " + a.toFixed(3) + ")";
        ctx.fillText(p.glyph, px, p.y);
      }
    }

    rafId = requestAnimationFrame(animateDust);
  }

  // ---------- Petal burst transition on click ----------
  function spawnPetalBurst(originX, originY) {
    petalBurst.innerHTML = "";
    const colors = ["#f67092", "#ff9db5", "#ffe6e2", "#ce1e56", "#ffb0b4"];
    const total = 26;

    for (let i = 0; i < total; i++) {
      const el = document.createElement("span");
      el.className = "burst-petal";
      const size = 9 + Math.random() * 14;
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
      const distance = 90 + Math.random() * Math.max(window.innerWidth, window.innerHeight) * 0.42;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance - 40;
      const rot = (Math.random() - 0.5) * 520;
      const duration = 780 + Math.random() * 480;

      el.style.width = size + "px";
      el.style.height = (size * 1.45) + "px";
      el.style.background = colors[i % colors.length];
      el.style.boxShadow = "0 0 12px rgba(246, 112, 146, 0.45)";
      el.style.left = originX + "px";
      el.style.top = originY + "px";

      petalBurst.appendChild(el);

      if (el.animate) {
        el.animate(
          [
            { transform: "translate(-50%, -50%) scale(0.35) rotate(0deg)", opacity: 0.95 },
            { transform: `translate(calc(-50% + ${dx * 0.65}px), calc(-50% + ${dy * 0.65}px)) scale(1.05) rotate(${rot * 0.6}deg)`, opacity: 0.85, offset: 0.45 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.55) rotate(${rot}deg)`, opacity: 0 },
          ],
          {
            duration,
            easing: "cubic-bezier(0.16, 1, 0.3, 1)",
            fill: "forwards",
          }
        );
      }
    }

    setTimeout(() => {
      petalBurst.innerHTML = "";
    }, 1350);
  }

  // ---------- Controls visibility helper ----------
  function pokeControls() {
    if (!inBouquet) return;
    body.classList.add("show-controls");
    clearTimeout(controlsTimer);
    controlsTimer = setTimeout(() => {
      body.classList.remove("show-controls");
    }, 2600);
  }

  function updatePauseUI() {
    const paused = video.paused;
    iconPause.hidden = paused;
    iconPlay.hidden = !paused;
    pauseLabel.textContent = paused ? "Putar" : "Jeda";
  }

  function updateFullscreenUI() {
    const fs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    iconExpand.hidden = fs;
    iconCompress.hidden = !fs;
    fullscreenLabel.textContent = fs ? "Keluar" : "Layar Penuh";
  }

  // ---------- Screen transitions ----------
  function showBouquet(event) {
    const rect = openBtn.getBoundingClientRect();
    const ox = event && event.clientX ? event.clientX : rect.left + rect.width / 2;
    const oy = event && event.clientY ? event.clientY : rect.top + rect.height / 2;

    spawnPetalBurst(ox, oy);

    inBouquet = true;
    videoError.hidden = true;
    body.classList.add("is-bouquet");
    introScreen.classList.remove("is-active");
    introScreen.setAttribute("aria-hidden", "true");
    bouquetScreen.classList.add("is-active");
    bouquetScreen.setAttribute("aria-hidden", "false");
    pokeControls();

    // Start tulip_bouquet.py video from intro (0s) right inside the click gesture
    try {
      video.currentTime = 0;
    } catch (_) {
      // Metadata may not be loaded yet; will start from 0 automatically
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        updatePauseUI();
      });
    }
    updatePauseUI();
  }

  function showIntro() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    inBouquet = false;
    body.classList.remove("is-bouquet", "show-controls");
    bouquetScreen.classList.remove("is-active");
    bouquetScreen.setAttribute("aria-hidden", "true");
    introScreen.classList.add("is-active");
    introScreen.setAttribute("aria-hidden", "false");
    video.pause();
    videoLoading.classList.remove("is-visible");
    updatePauseUI();
  }

  function replayIntro() {
    videoError.hidden = true;
    try {
      video.currentTime = 0;
    } catch (_) {}
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
    updatePauseUI();
    pokeControls();
  }

  function togglePause() {
    if (!inBouquet) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    updatePauseUI();
    pokeControls();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const target = bouquetScreen;
      const req = target.requestFullscreen || target.webkitRequestFullscreen;
      if (req) req.call(target).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
    }
    pokeControls();
  }

  // ---------- Seamless loop: jump from end (15s) straight to loop start (4s) ----------
  video.addEventListener("ended", () => {
    if (!inBouquet) return;
    isSeekingLoop = true;
    video.currentTime = INTRO_SECONDS;
    const p = video.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
    setTimeout(() => {
      isSeekingLoop = false;
    }, 150);
  });

  video.addEventListener("play", updatePauseUI);
  video.addEventListener("pause", updatePauseUI);

  video.addEventListener("waiting", () => {
    if (inBouquet && !isSeekingLoop) {
      videoLoading.classList.add("is-visible");
    }
  });

  video.addEventListener("playing", () => {
    videoLoading.classList.remove("is-visible");
    videoError.hidden = true;
  });

  video.addEventListener("canplay", () => {
    videoLoading.classList.remove("is-visible");
  });

  video.addEventListener("error", () => {
    videoLoading.classList.remove("is-visible");
    if (inBouquet) {
      videoError.hidden = false;
    }
  });

  // Tap video to show controls (helpful on mobile)
  video.addEventListener("click", pokeControls);
  bouquetScreen.addEventListener("mousemove", pokeControls, { passive: true });
  bouquetScreen.addEventListener("touchstart", pokeControls, { passive: true });

  // Button listeners
  openBtn.addEventListener("click", showBouquet);
  backBtn.addEventListener("click", showIntro);
  errorBackBtn.addEventListener("click", showIntro);
  replayBtn.addEventListener("click", replayIntro);
  pauseBtn.addEventListener("click", togglePause);
  fullscreenBtn.addEventListener("click", toggleFullscreen);

  document.addEventListener("fullscreenchange", updateFullscreenUI);
  document.addEventListener("webkitfullscreenchange", updateFullscreenUI);

  // Keyboard shortcuts matching tulip_bouquet.py
  document.addEventListener("keydown", (event) => {
    if (!inBouquet) return;
    if (event.code === "Space") {
      event.preventDefault();
      togglePause();
    } else if (event.key === "r" || event.key === "R") {
      replayIntro();
    } else if (event.key === "f" || event.key === "F") {
      toggleFullscreen();
    } else if (event.key === "Escape" && !document.fullscreenElement) {
      showIntro();
    }
  });

  // Init
  resizeCanvas();
  initDust();
  window.addEventListener("resize", () => {
    resizeCanvas();
    initDust();
  });

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    rafId = requestAnimationFrame(animateDust);
  }
})();
