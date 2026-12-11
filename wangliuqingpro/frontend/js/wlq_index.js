/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：首页脚本。canvas 粒子连线背景动画 + 健康检查接口调用结果输出到控制台。
 */

(function () {
  'use strict';

  /* ==================== canvas 粒子背景动画 ==================== */
  const wlq_canvas = document.getElementById('wlq_canvas');
  const wlq_ctx = wlq_canvas.getContext('2d');

  let wlq_width = 0;
  let wlq_height = 0;
  let wlq_particles = [];
  let wlq_mouse = { x: null, y: null };

  const wlq_particleCount = 90;      // 粒子数量
  const wlq_linkDistance = 130;      // 粒子连线距离
  const wlq_mouseDistance = 180;     // 鼠标吸引距离

  // 初始化画布尺寸
  function wlq_resize() {
    wlq_width = wlq_canvas.width = window.innerWidth;
    wlq_height = wlq_canvas.height = window.innerHeight;
  }

  // 创建粒子
  function wlq_createParticles() {
    wlq_particles = [];
    for (let i = 0; i < wlq_particleCount; i++) {
      wlq_particles.push({
        x: Math.random() * wlq_width,
        y: Math.random() * wlq_height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        r: Math.random() * 2 + 1
      });
    }
  }

  // 绘制并更新一帧
  function wlq_draw() {
    wlq_ctx.clearRect(0, 0, wlq_width, wlq_height);

    for (let i = 0; i < wlq_particles.length; i++) {
      const p = wlq_particles[i];

      // 移动
      p.x += p.vx;
      p.y += p.vy;

      // 边界反弹
      if (p.x < 0 || p.x > wlq_width) p.vx *= -1;
      if (p.y < 0 || p.y > wlq_height) p.vy *= -1;

      // 鼠标轻微吸引
      if (wlq_mouse.x !== null) {
        const dx = wlq_mouse.x - p.x;
        const dy = wlq_mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < wlq_mouseDistance && dist > 30) {
          p.x += dx * 0.002;
          p.y += dy * 0.002;
        }
      }

      // 绘制粒子
      wlq_ctx.beginPath();
      wlq_ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      wlq_ctx.fillStyle = 'rgba(126, 232, 250, 0.8)';
      wlq_ctx.fill();

      // 粒子之间连线
      for (let j = i + 1; j < wlq_particles.length; j++) {
        const q = wlq_particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < wlq_linkDistance) {
          const alpha = (1 - dist / wlq_linkDistance) * 0.35;
          wlq_ctx.beginPath();
          wlq_ctx.moveTo(p.x, p.y);
          wlq_ctx.lineTo(q.x, q.y);
          wlq_ctx.strokeStyle = 'rgba(126, 232, 250, ' + alpha + ')';
          wlq_ctx.lineWidth = 1;
          wlq_ctx.stroke();
        }
      }
    }

    requestAnimationFrame(wlq_draw);
  }

  window.addEventListener('resize', function () {
    wlq_resize();
    wlq_createParticles();
  });

  window.addEventListener('mousemove', function (e) {
    wlq_mouse.x = e.clientX;
    wlq_mouse.y = e.clientY;
  });

  window.addEventListener('mouseout', function () {
    wlq_mouse.x = null;
    wlq_mouse.y = null;
  });

  wlq_resize();
  wlq_createParticles();
  wlq_draw();

  /* ==================== 健康检查：接口数据输出到浏览器控制台 ==================== */
  fetch('/api/wlq_health')
    .then(function (res) { return res.json(); })
    .then(function (data) {
      console.log('[wlq] 健康检查接口返回：', data);
    })
    .catch(function (err) {
      console.error('[wlq] 健康检查接口请求失败：', err);
    });
})();
