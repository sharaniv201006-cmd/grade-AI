/* ── stars.js — generates the twinkling star background ── */
(function createStars() {
  const container = document.getElementById('stars');
  if (!container) return;

  for (let i = 0; i < 100; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 2.2 + 0.4;
    star.style.cssText = [
      `width:${size}px`,
      `height:${size}px`,
      `top:${Math.random() * 100}%`,
      `left:${Math.random() * 100}%`,
      `animation-duration:${2.5 + Math.random() * 5}s`,
      `animation-delay:${Math.random() * 5}s`,
    ].join(';');
    container.appendChild(star);
  }
})();
