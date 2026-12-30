(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const pointer = { x: -999, y: -999 };

  $('#year').textContent = new Date().getFullYear();

  /* ---------- scroll: progress bar + nav ---------- */
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    $('.progress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    $('.nav').classList.toggle('solid', scrollY > 30);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el) => seen.observe(el));

  /* ---------- marquee: duplicate for a seamless loop ---------- */
  $$('.track').forEach((t) => { t.innerHTML += t.innerHTML; });

  /* ---------- voice wave ---------- */
  const wave = $('#wave');
  for (let i = 0; i < 34; i++) {
    const bar = document.createElement('i');
    bar.style.setProperty('--h', (0.2 + Math.abs(Math.sin(i * 0.7)) * 0.8).toFixed(2));
    bar.style.animationDelay = `${-(i % 9) * 0.13}s`;
    wave.appendChild(bar);
  }

  /* ---------- illustrative LCD readout ---------- */
  let tick = 0;
  const lcd = () => {
    tick++;
    $('#temp').textContent = (36 + Math.sin(tick / 3) * 2.4 + Math.random() * 0.4).toFixed(1);
    $('#sensor').textContent = String((Math.floor(tick / 4) % 4) + 1).padStart(2, '0');
    $('#clock').textContent = new Date().toLocaleTimeString('en-GB');
  };
  lcd();
  if (!still) setInterval(lcd, 1000);

  /* ---------- cursor, portrait tilt, magnetic buttons ---------- */
  const cursor = $('.cursor');
  const portrait = $('#portrait');
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (!finePointer || still) return;
    cursor.classList.add('on');
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    cursor.classList.toggle('big', !!e.target.closest('a, .portrait, .visual'));
    const r = portrait.getBoundingClientRect();
    if (r.bottom > 0) {
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      portrait.style.transform = `rotateY(${dx * 10}deg) rotateX(${-dy * 10}deg)`;
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('on'));

  if (finePointer && !still) {
    $$('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- hero: circuit traces with travelling signals ---------- */
  const canvas = $('#circuit');
  const ctx = canvas.getContext('2d');
  let traces = [];
  let width = 0;
  let height = 0;
  let visible = true;

  const build = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const step = 28;
    const snap = (v) => Math.round(v / step) * step;
    traces = Array.from({ length: Math.min(30, Math.round(width / 45)) }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const dir = fromLeft ? 1 : -1;
      let x = fromLeft ? 0 : width;
      let y = snap(Math.random() * height);
      const points = [{ x, y }];
      for (let k = 0; k < 3; k++) {
        x += dir * snap(40 + Math.random() * width * 0.11);
        points.push({ x, y });
        const jog = (Math.random() < 0.5 ? -1 : 1) * step * (1 + Math.floor(Math.random() * 3));
        x += dir * Math.abs(jog);
        y += jog;
        points.push({ x, y });
      }
      let length = 0;
      for (let k = 1; k < points.length; k++) {
        length += Math.hypot(points[k].x - points[k - 1].x, points[k].y - points[k - 1].y);
      }
      return { points, length, offset: Math.random() * length, speed: 40 + Math.random() * 70 };
    });
  };

  const along = (trace, distance) => {
    const p = trace.points;
    for (let k = 1; k < p.length; k++) {
      const seg = Math.hypot(p[k].x - p[k - 1].x, p[k].y - p[k - 1].y);
      if (distance <= seg) {
        const t = distance / seg;
        return { x: p[k - 1].x + (p[k].x - p[k - 1].x) * t, y: p[k - 1].y + (p[k].y - p[k - 1].y) * t };
      }
      distance -= seg;
    }
    return p[p.length - 1];
  };

  const draw = (time) => {
    ctx.clearRect(0, 0, width, height);
    const box = canvas.getBoundingClientRect();
    const mx = pointer.x - box.left;
    const my = pointer.y - box.top;

    traces.forEach((trace) => {
      const end = trace.points[trace.points.length - 1];
      const near = Math.max(0, 1 - Math.min(...trace.points.map((p) => Math.hypot(p.x - mx, p.y - my))) / 220);

      ctx.strokeStyle = `rgba(212,175,102,${0.09 + near * 0.45})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      trace.points.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(end.x, end.y, 3, 0, Math.PI * 2);
      ctx.stroke();

      if (still) return;
      const head = (trace.offset + (time / 1000) * trace.speed) % trace.length;
      for (let tail = 0; tail < 9; tail++) {
        const d = head - tail * 4;
        if (d < 0) break;
        const q = along(trace, d);
        ctx.fillStyle = `rgba(255,222,150,${(1 - tail / 9) * 0.75})`;
        ctx.fillRect(q.x - 1.2, q.y - 1.2, 2.4, 2.4);
      }
    });
  };

  const loop = (time) => {
    if (visible) draw(time);
    requestAnimationFrame(loop);
  };

  build();
  draw(0);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  new ResizeObserver(() => { build(); draw(performance.now()); }).observe(canvas);
  if (!still) requestAnimationFrame(loop);
})();
