(() => {
  const canvas = document.getElementById("sky-canvas");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const chargeFill = document.getElementById("charge-fill");
  const chargePct = document.getElementById("charge-pct");
  const statsEl = document.getElementById("stats");
  const beacon = document.getElementById("beacon-tower");
  const ribbon = document.getElementById("aurora-ribbon");
  const droidsLayer = document.getElementById("droids-layer");
  const giftsLayer = document.getElementById("gifts-layer");
  const btnDash = document.getElementById("btn-dash");
  const btnAurora = document.getElementById("btn-aurora");
  const btnSound = document.getElementById("btn-sound");

  let width = 0;
  let height = 0;
  let soundOn = true;
  let dashActive = false;
  let dashTimer = null;
  let charge = 0;
  let giftsCaught = 0;
  const lit = new Set();
  const total = document.querySelectorAll(".cottage").length;

  let audioCtx = null;
  function chime(freq = 587.33, dur = 0.2) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function updateHUD() {
    const pct = Math.min(100, Math.round(charge));
    chargeFill.style.width = `${pct}%`;
    chargePct.textContent = `${pct}%`;
    statsEl.textContent = `Lit: ${lit.size}/${total} · Gifts Caught: ${giftsCaught}`;
    if (pct >= 100 && !beacon.classList.contains("lit")) {
      beacon.classList.add("lit");
      toast.textContent = "100% Aurora Charge! The North Pole Beacon is lit!";
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => setTimeout(() => chime(f, 0.28), i * 100));
    }
  }

  function addCharge(n) {
    charge = Math.min(100, charge + n);
    updateHUD();
  }

  const notes = [523.25, 587.33, 659.25, 783.99];
  document.querySelectorAll(".cottage").forEach((el, idx) => {
    const activate = () => {
      const first = !el.classList.contains("lit");
      el.classList.add("lit");
      lit.add(el.dataset.name);
      chime(notes[idx % notes.length]);
      toast.textContent = `${el.dataset.name}: ${el.dataset.note}`;
      addCharge(first ? 20 : 3);
      if (droidsLayer.children.length < 3) {
        const d = document.createElement("div");
        d.className = "snow-droid";
        d.style.animationDuration = `${8 + Math.random() * 5}s`;
        droidsLayer.appendChild(d);
      }
    };
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.addEventListener("click", activate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  const toggleBeacon = () => {
    beacon.classList.toggle("lit");
    chime(880);
    toast.textContent = beacon.classList.contains("lit")
      ? "Aurora Beacon lit!"
      : "Aurora Beacon dimmed.";
  };

  beacon.tabIndex = 0;
  beacon.setAttribute("role", "button");
  beacon.addEventListener("click", toggleBeacon);
  beacon.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleBeacon();
    }
  });

  const icons = ["🎁", "❄️", "🌟", "🍪", "🔔"];
  function spawnGift() {
    if (!dashActive) return;
    const g = document.createElement("span");
    g.className = "gift";
    g.textContent = icons[Math.floor(Math.random() * icons.length)];
    g.style.left = `${10 + Math.random() * 80}%`;
    const dur = 3200 + Math.random() * 1800;
    const start = performance.now();

    g.addEventListener("click", () => {
      giftsCaught += 1;
      addCharge(10);
      chime(987.77, 0.14);
      g.remove();
    });
    giftsLayer.appendChild(g);

    function drop(now) {
      if (!g.isConnected) return;
      const t = (now - start) / dur;
      if (t >= 1) { g.remove(); return; }
      g.style.top = `${-40 + t * (window.innerHeight - 50)}px`;
      requestAnimationFrame(drop);
    }
    requestAnimationFrame(drop);
  }

  btnDash.addEventListener("click", () => {
    dashActive = !dashActive;
    btnDash.textContent = dashActive ? "Stop Gift Dash" : "Start Gift Dash";
    if (dashActive) {
      toast.textContent = "Gift Dash active! Click falling gifts to charge the Aurora Beacon!";
      spawnGift();
      dashTimer = setInterval(spawnGift, 800);
    } else {
      clearInterval(dashTimer);
      giftsLayer.innerHTML = "";
    }
  });

  btnAurora.addEventListener("click", () => {
    ribbon.classList.toggle("dim");
    btnAurora.textContent = ribbon.classList.contains("dim") ? "Aurora: Soft" : "Aurora: Bright";
  });

  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });

  let flakes = [];
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    flakes = Array.from({ length: Math.min(140, Math.floor(width / 9)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.2,
      s: 0.5 + Math.random() * 1.2,
    }));
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(238, 246, 255, 0.72)";
    for (const f of flakes) {
      f.y += f.s;
      f.x += 0.2;
      if (f.y > height) { f.y = -4; f.x = Math.random() * width; }
      if (f.x > width) f.x = 0;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  tick();
  updateHUD();
})();
