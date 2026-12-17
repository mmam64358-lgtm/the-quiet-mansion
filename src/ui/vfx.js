// Layered 2D Dark Fantasy VFX Particle Engine for Victory & Defeat
window.MansionVFX = (() => {
  let victoryRAF = null;
  let defeatRAF = null;

  function resizeCanvas(canvas) {
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 1920;
    canvas.height = canvas.offsetHeight || 1080;
  }

  function startVictory() {
    const screen = document.getElementById('screen-victory');
    const canvas = document.getElementById('victoryCanvas');
    if (!canvas || !screen) return;

    screen.classList.remove('shake-victory');
    void screen.offsetWidth;
    screen.classList.add('shake-victory');

    resizeCanvas(canvas);
    const ctx = canvas.getContext('2d');
    const cx = canvas.width * 0.34;
    const cy = canvas.height * 0.52;

    const particles = [];
    // Initial golden burst from the jewel
    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 5.2;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.5 + Math.random() * 2.8,
        alpha: 0.95,
        decay: 0.006 + Math.random() * 0.008,
        swirl: (Math.random() - 0.5) * 0.03
      });
    }

    // Gentle ambient floating motes
    const ambient = Array.from({ length: 36 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vy: -0.25 - Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.3,
      size: 1 + Math.random() * 2,
      alpha: 0.2 + Math.random() * 0.55
    }));

    if (victoryRAF) cancelAnimationFrame(victoryRAF);

    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx += p.swirl;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 215, 140, ${p.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(240, 200, 110, 0.8)';
        ctx.fill();
      }

      ambient.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = canvas.height + 10;
          m.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 210, 138, ${m.alpha})`;
        ctx.shadowBlur = 6;
        ctx.shadowColor = 'rgba(240, 210, 138, 0.5)';
        ctx.fill();
      });

      if (screen.classList.contains('is-active')) {
        victoryRAF = requestAnimationFrame(render);
      }
    }

    render();
  }

  function startDefeat() {
    const screen = document.getElementById('screen-defeat');
    const canvas = document.getElementById('defeatCanvas');
    if (!canvas || !screen) return;

    screen.classList.remove('shake-defeat');
    void screen.offsetWidth;
    screen.classList.add('shake-defeat');

    resizeCanvas(canvas);
    const ctx = canvas.getContext('2d');

    const sparks = Array.from({ length: 40 }, () => ({
      x: Math.random() * canvas.width,
      y: canvas.height * (0.4 + Math.random() * 0.6),
      vx: (Math.random() - 0.5) * 0.6,
      vy: -0.4 - Math.random() * 0.9,
      size: 1.2 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.6
    }));

    if (defeatRAF) cancelAnimationFrame(defeatRAF);

    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      sparks.forEach((s) => {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y < -10) {
          s.y = canvas.height + 10;
          s.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210, 45, 55, ${s.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(180, 20, 30, 0.8)';
        ctx.fill();
      });

      if (screen.classList.contains('is-active')) {
        defeatRAF = requestAnimationFrame(render);
      }
    }

    render();
  }

  return { startVictory, startDefeat };
})();
