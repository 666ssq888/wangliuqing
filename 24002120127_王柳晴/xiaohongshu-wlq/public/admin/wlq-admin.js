/**
 * 姓名：wlq | 学号：24002120127 ／ 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-admin.js  后台管理面板逻辑
 * 说明：hash 路由（#/dashboard #/notes #/goods #/users）+ 左侧导航高亮
 *       + 仪表盘统计卡片数字滚动 + canvas 折线/渐变柱状图（requestAnimationFrame 逐帧动画）
 *       + 笔记/商品/用户 增删改查（搜索/分页/居中弹窗/confirm 删除/右上角 toast）
 */

/* ==================== 常量与全局状态 ==================== */
const wlq_size = 10;                       // 每页条数
const wlq_views = ['dashboard', 'notes', 'goods', 'users'];
const wlq_logged = { ok: false };          // 登录态标记
let wlq_stats_data = null;                 // 仪表盘统计缓存
let wlq_modal_on_save = null;              // 弹窗保存回调

// 各实体管理视图的运行状态（搜索词 / 页码 / 总数）
const wlq_state = {
  notes: { kw: '', page: 1, total: 0 },
  goods: { kw: '', page: 1, total: 0 },
  users: { kw: '', page: 1, total: 0 }
};

/* 实体配置：中文标题 / 表格列 / 可编辑表单字段（type: num=数字 area=长文本 full=占满整行） */
const wlq_cfg = {
  notes: {
    label: '笔记',
    cols: [
      { f: 'id', t: 'ID' },
      { f: 'wlq_cover', t: '封面', thumb: true },
      { f: 'wlq_title', t: '标题' },
      { f: 'wlq_channel', t: '频道', tag: '' },
      { f: 'wlq_city', t: '城市' },
      { f: 'wlq_author_name', t: '作者' },
      { f: 'wlq_likes', t: '点赞' },
      { f: 'wlq_created_at', t: '创建时间' }
    ],
    fields: {
      wlq_title: { t: '标题' },
      wlq_channel: { t: '频道' },
      wlq_city: { t: '城市' },
      wlq_author_name: { t: '作者昵称' },
      wlq_author_avatar: { t: '作者头像路径' },
      wlq_cover: { t: '封面路径' },
      wlq_content: { t: '正文', type: 'area', full: true },
      wlq_likes: { t: '点赞数', type: 'num' },
      wlq_video: { t: '视频笔记(0/1)', type: 'num' }
    }
  },
  goods: {
    label: '商品',
    cols: [
      { f: 'id', t: 'ID' },
      { f: 'wlq_cover', t: '图片', thumb: true },
      { f: 'wlq_title', t: '标题' },
      { f: 'wlq_price', t: '现价' },
      { f: 'wlq_coupon', t: '优惠券' },
      { f: 'wlq_final_price', t: '券后价' },
      { f: 'wlq_sold', t: '已售' },
      { f: 'wlq_channel', t: '频道', tag: 'blue' }
    ],
    fields: {
      wlq_title: { t: '标题' },
      wlq_cover: { t: '商品图路径' },
      wlq_price: { t: '现价', type: 'num' },
      wlq_coupon: { t: '券信息（如 满15减10）' },
      wlq_final_price: { t: '券后价', type: 'num' },
      wlq_sold: { t: '已售数量', type: 'num' },
      wlq_channel: { t: '频道' },
      wlq_comment: { t: '买家评论', type: 'area', full: true }
    }
  },
  users: {
    label: '用户',
    cols: [
      { f: 'id', t: 'ID' },
      { f: 'wlq_avatar', t: '头像', thumb: true, round: true },
      { f: 'wlq_username', t: '用户名' },
      { f: 'wlq_nickname', t: '昵称' },
      { f: 'wlq_red_id', t: '小红书号' },
      { f: 'wlq_follows', t: '关注' },
      { f: 'wlq_fans', t: '粉丝' },
      { f: 'wlq_likes', t: '获赞' }
    ],
    fields: {
      wlq_username: { t: '用户名' },
      wlq_nickname: { t: '昵称' },
      wlq_red_id: { t: '小红书号' },
      wlq_bio: { t: '简介', type: 'area', full: true },
      wlq_avatar: { t: '头像路径' },
      wlq_follows: { t: '关注数', type: 'num' },
      wlq_fans: { t: '粉丝数', type: 'num' },
      wlq_likes: { t: '获赞数', type: 'num' }
    }
  }
};

/* ==================== 小工具 ==================== */
/* HTML 转义（表格/弹窗回填防注入） */
function wlq_esc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* #ff2442 + 透明度 → rgba 串（柱状图渐变用） */
function wlq_hex_rgba(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')';
}

/* 数字滚动（统计卡片，ease-out 逐帧动画） */
function wlq_count_up(el, target) {
  const dur = 700, t0 = performance.now();
  (function step(now) {
    const t = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    el.textContent = wlq_fmt_num(Math.round(target * e));
    if (t < 1) requestAnimationFrame(step);
  })(t0);
}

/* ==================== 登录态管理 ==================== */
function wlq_enter_app() {
  wlq_logged.ok = true;
  document.getElementById('wlq_login').hidden = true;
  document.getElementById('wlq_layout').hidden = false;
  wlq_apply_route();
}

function wlq_show_login(msg) {
  wlq_logged.ok = false;
  document.getElementById('wlq_layout').hidden = true;
  document.getElementById('wlq_login').hidden = false;
  wlq_toast(msg || '请先登录');
}

async function wlq_do_login(form) {
  const username = form.wlq_username.value.trim();
  const password = form.wlq_password.value;
  if (!username || !password) return wlq_toast('请输入用户名和密码');
  const btn = form.querySelector('.wlq_login-btn');
  btn.disabled = true;
  btn.textContent = '登录中…';
  const r = await wlq_api('/api/wlq/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wlq_username: username, wlq_password: password, role: 'admin' })
  });
  btn.disabled = false;
  btn.textContent = '登 录';
  if (r.code !== 0) return wlq_toast(r.msg || '登录失败');
  wlq_enter_app();
}

async function wlq_do_logout() {
  await wlq_api('/api/wlq/auth/logout', { method: 'POST' });
  if (location.hash) location.hash = '#/dashboard';   // 重置路由
  wlq_show_login('已退出登录');
}

/* ==================== hash 路由 ==================== */
function wlq_current_route() {
  const m = location.hash.match(/^#\/([a-z]+)/);
  return m && wlq_views.includes(m[1]) ? m[1] : 'dashboard';
}

function wlq_apply_route() {
  if (!wlq_logged.ok) return;                          // 未登录不响应路由
  const view = wlq_current_route();
  /* 侧边导航高亮 */
  document.querySelectorAll('#wlq_sidebar-nav .wlq_nav-item').forEach(a =>
    a.classList.toggle('wlq_active', a.dataset.view === view));
  /* 视图切换（display 切换会重放入场动画 → 平滑过渡） */
  document.querySelectorAll('.wlq_content .wlq_view').forEach(s => {
    s.hidden = s.id !== 'wlq_view-' + view;
  });
  if (view === 'dashboard') {
    wlq_stats_data ? wlq_render_dashboard() : wlq_load_stats();
  } else {
    wlq_load_list(view);
  }
}

/* ==================== 仪表盘 ==================== */
async function wlq_load_stats() {
  const r = await wlq_api('/api/wlq/admin/stats');
  if (r.code === 401) return wlq_show_login();
  if (r.code !== 0) return wlq_toast(r.msg);
  wlq_stats_data = r.data;
  if (!document.getElementById('wlq_view-dashboard').hidden) wlq_render_dashboard();
}

function wlq_render_dashboard() {
  const s = wlq_stats_data;
  if (!s) return;
  /* 四张统计卡片（红/蓝/绿/橙 圆形图标底） */
  const cards = [
    { label: '用户数', val: s.users, color: 'wlq_c-red',
      icon: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.3-3.8 4.4-5.4 7-5.4s5.7 1.6 7 5.4"/>' },
    { label: '笔记数', val: s.notes, color: 'wlq_c-blue',
      icon: '<path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5M9 13h6M9 16.5h6"/>' },
    { label: '商品数', val: s.goods, color: 'wlq_c-green',
      icon: '<path d="M5.5 8h13L17.3 20.5H6.7z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>' },
    { label: '总点赞', val: s.totalLikes, color: 'wlq_c-orange',
      icon: '<path d="M12 20.3C7.4 16.4 3.8 13.3 3.8 9.8 3.8 7.3 5.7 5.4 8 5.4c1.6 0 3 .9 4 2.3 1-1.4 2.4-2.3 4-2.3 2.3 0 4.2 1.9 4.2 4.4 0 3.5-3.6 6.6-8.2 10.5z"/>' }
  ];
  document.getElementById('wlq_stat-cards').innerHTML = cards.map(c => `
    <div class="wlq_stat-card">
      <span class="wlq_stat-icon ${c.color}"><svg viewBox="0 0 24 24">${c.icon}</svg></span>
      <div><b class="wlq_stat-num" data-target="${c.val}">0</b><span class="wlq_stat-label">${c.label}</span></div>
    </div>`).join('');
  document.querySelectorAll('#wlq_stat-cards .wlq_stat-num').forEach(el =>
    wlq_count_up(el, Number(el.dataset.target)));

  /* 折线图数据：近7天新增笔记（本地时区补齐缺失日期） */
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const hit = (s.trend || []).find(t => t.d === key);
    days.push({ d: key.slice(5).replace('-', '/'), n: hit ? hit.n : 0 });
  }
  wlq_draw_line_chart(document.getElementById('wlq_chart-line'), days);
  /* 柱状图数据：各频道笔记分布 */
  wlq_draw_bar_chart(document.getElementById('wlq_chart-bar'), s.channels || []);
}

/* ==================== canvas 图表 ==================== */
/* 高清屏适配：按 devicePixelRatio 设定画布物理像素 */
function wlq_setup_canvas(cv) {
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || 560;
  const h = 260;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/* rAF 逐帧动画驱动：ease-out，cv.wlq_seq 保证新动画接管后旧帧循环终止 */
function wlq_run_anim(cv, frame) {
  const seq = (cv.wlq_seq = (cv.wlq_seq || 0) + 1);
  const dur = 800, t0 = performance.now();
  (function step(now) {
    if (cv.wlq_seq !== seq) return;
    const t = Math.min(1, (now - t0) / dur);
    frame(1 - Math.pow(1 - t, 3));
    if (t < 1) requestAnimationFrame(step);
  })(t0);
}

/* 网格 + 纵轴刻度（折线/柱状共用） */
function wlq_draw_grid(ctx, w, h, pad, max) {
  const ih = h - pad.t - pad.b;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (ih * i) / 4;
    ctx.strokeStyle = i === 4 ? '#e3e8f0' : '#f0f3f8';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    ctx.fillStyle = '#a5adc0';
    ctx.fillText(String(Math.round((max * (4 - i)) / 4)), pad.l - 8, y);
  }
}

/* 折线图：红色线条 + 渐变填充，折线随进度逐段绘出 */
function wlq_draw_line_chart(cv, list) {
  const { ctx, w, h } = wlq_setup_canvas(cv);
  const pad = { l: 42, r: 24, t: 28, b: 34 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = Math.max(...list.map(x => x.n), 1);
  const pts = list.map((x, i) => ({
    x: pad.l + (list.length > 1 ? (i * iw) / (list.length - 1) : iw / 2),
    y: pad.t + ih * (1 - x.n / max),
    n: x.n, d: x.d
  }));
  const base = pad.t + ih;

  wlq_run_anim(cv, p => {
    ctx.clearRect(0, 0, w, h);
    wlq_draw_grid(ctx, w, h, pad, max);
    /* 横轴日期 */
    ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#a5adc0';
    pts.forEach(pt => ctx.fillText(pt.d, pt.x, h - 12));

    /* 折线渐显进度：整数段 + 当前段插值 */
    const prog = p * (pts.length - 1);
    const full = Math.floor(prog), frac = prog - full;
    const drawn = pts.slice(0, full + 1).map(pt => ({ x: pt.x, y: pt.y }));
    if (full < pts.length - 1 && frac > 0) {
      const a = pts[full], b = pts[full + 1];
      drawn.push({ x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac });
    }
    if (drawn.length > 1) {
      /* 红色渐变填充 */
      const grad = ctx.createLinearGradient(0, pad.t, 0, base);
      grad.addColorStop(0, 'rgba(255,36,66,.26)');
      grad.addColorStop(1, 'rgba(255,36,66,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(drawn[0].x, base);
      drawn.forEach(pt => ctx.lineTo(pt.x, pt.y));
      ctx.lineTo(drawn[drawn.length - 1].x, base);
      ctx.closePath(); ctx.fill();
      /* 红色线条 */
      ctx.strokeStyle = '#ff2442'; ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      drawn.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.stroke();
    }
    /* 数据点圆点 + 数值标签（随进度出现） */
    pts.forEach((pt, i) => {
      if (i <= full) {
        ctx.beginPath();
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#ff2442'; ctx.lineWidth = 2;
        ctx.arc(pt.x, pt.y, 4, 0, 7); ctx.fill(); ctx.stroke();
      }
      if (p >= 1 || i < full || (i === full && frac > 0.4)) {
        ctx.fillStyle = '#ff2442';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(String(pt.n), pt.x, pt.y - 10);
      }
    });
  });
}

/* 圆角柱（顶部圆角，高度不足时自动收缩半径） */
function wlq_round_bar(ctx, x, y, bw, bh, r) {
  if (bh <= 0.5) return;
  const rr = Math.min(r, bw / 2, bh);
  ctx.beginPath();
  ctx.moveTo(x, y + bh);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.arcTo(x + bw, y, x + bw, y + rr, rr);
  ctx.lineTo(x + bw, y + bh);
  ctx.closePath();
  ctx.fill();
}

/* 柱状图：彩色渐变柱，逐根错峰生长 */
function wlq_draw_bar_chart(cv, list) {
  const { ctx, w, h } = wlq_setup_canvas(cv);
  const pad = { l: 42, r: 24, t: 28, b: 34 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = Math.max(...list.map(x => x.n), 1);
  const colors = ['#ff2442', '#4d9bef', '#34c77b', '#f5b940', '#7b5cff', '#ff7d9c', '#2fb3c9', '#f08c4d'];
  const n = Math.max(1, list.length);
  const slot = iw / n;
  const bw = Math.min(44, slot * 0.5);

  wlq_run_anim(cv, p => {
    ctx.clearRect(0, 0, w, h);
    wlq_draw_grid(ctx, w, h, pad, max);
    if (!list.length) {
      ctx.fillStyle = '#a5adc0'; ctx.font = '13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('暂无频道数据', w / 2, pad.t + ih / 2);
      return;
    }
    list.forEach((x, i) => {
      const delay = (i * 0.15) / Math.max(1, list.length - 1);
      const bp = Math.max(0, Math.min(1, (p - delay) / 0.85));
      const bh = (x.n / max) * ih * bp;
      const cx = pad.l + slot * i + slot / 2;
      const top = pad.t + ih - bh;
      const color = colors[i % colors.length];
      const grad = ctx.createLinearGradient(0, top, 0, pad.t + ih);
      grad.addColorStop(0, color);
      grad.addColorStop(1, wlq_hex_rgba(color, 0.25));
      ctx.fillStyle = grad;
      wlq_round_bar(ctx, cx - bw / 2, top, bw, bh, 6);
      /* 频道名 + 数值 */
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#a5adc0';
      ctx.fillText(String(x.wlq_channel), cx, h - 12);
      if (bp > 0.6) {
        ctx.fillStyle = color;
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(String(x.n), cx, top - 6);
      }
    });
  });
}

/* ==================== 实体管理视图 ==================== */
/* 生成 白卡片(工具栏+表格+分页条) 骨架并绑定工具栏事件 */
function wlq_build_entity_view(entity) {
  const cfg = wlq_cfg[entity];
  const root = document.getElementById('wlq_view-' + entity);
  root.innerHTML = `
    <div class="wlq_view-head">
      <h2>${cfg.label}管理</h2>
      <p>支持关键字搜索、新增、修改、删除</p>
    </div>
    <div class="wlq_card">
      <div class="wlq_toolbar">
        <h4 class="wlq_toolbar-title">${cfg.label}列表</h4>
        <div class="wlq_toolbar-ops">
          <input class="wlq_search-input" id="wlq_kw-${entity}" placeholder="搜索${cfg.label}关键字…">
          <button class="wlq_btn wlq_btn-ghost" id="wlq_search-${entity}" type="button">搜索</button>
          <button class="wlq_btn wlq_btn-primary" id="wlq_add-${entity}" type="button">+ 新增</button>
        </div>
      </div>
      <table class="wlq_table">
        <thead><tr>
          ${cfg.cols.map(c => `<th>${c.t}</th>`).join('')}
          <th class="wlq_th-op">操作</th>
        </tr></thead>
        <tbody id="wlq_tbody-${entity}"></tbody>
      </table>
      <div class="wlq_pagebar" id="wlq_page-${entity}"></div>
    </div>`;

  document.getElementById('wlq_search-' + entity).onclick = () => {
    wlq_state[entity].kw = document.getElementById('wlq_kw-' + entity).value.trim();
    wlq_state[entity].page = 1;
    wlq_load_list(entity);
  };
  document.getElementById('wlq_kw-' + entity).addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('wlq_search-' + entity).click();
  });
  document.getElementById('wlq_add-' + entity).onclick = () => wlq_open_modal(entity, null);
}

/* 渲染表格（封面/头像缩略图、频道标签、行操作按钮） */
function wlq_render_table(entity, list) {
  const cfg = wlq_cfg[entity];
  const tb = document.getElementById('wlq_tbody-' + entity);
  if (!list.length) {
    tb.innerHTML = `<tr><td class="wlq_empty" colspan="${cfg.cols.length + 1}">暂无数据</td></tr>`;
    return;
  }
  tb.innerHTML = list.map(row => `
    <tr>
      ${cfg.cols.map(c => {
        if (c.thumb) {
          return `<td><img class="wlq_thumb ${c.round ? 'wlq_thumb-round' : ''}" src="${wlq_esc(row[c.f])}" alt=""></td>`;
        }
        if (c.tag !== undefined) {
          const v = String(row[c.f] ?? '').trim();
          return `<td>${v ? `<span class="wlq_tag ${c.tag === 'blue' ? 'wlq_tag-blue' : ''}">${wlq_esc(v)}</span>` : '-'}</td>`;
        }
        return `<td>${wlq_esc(row[c.f]) || '-'}</td>`;
      }).join('')}
      <td>
        <button class="wlq_op wlq_op-edit" data-id="${row.id}" type="button">改</button>
        <button class="wlq_op wlq_op-del" data-id="${row.id}" type="button">删</button>
      </td>
    </tr>`).join('');

  /* 缩略图加载失败隐藏；行操作绑定 */
  tb.querySelectorAll('img.wlq_thumb').forEach(im => im.onerror = () => im.classList.add('wlq_thumb-fail'));
  tb.querySelectorAll('.wlq_op-edit').forEach(b =>
    b.onclick = () => wlq_open_modal(entity, list.find(x => x.id == b.dataset.id)));
  tb.querySelectorAll('.wlq_op-del').forEach(b =>
    b.onclick = () => wlq_del(entity, b.dataset.id, cfg.label));
}

/* 渲染分页条（页码窗口最多5个 + 省略号 + 上/下一页） */
function wlq_render_pagebar(entity) {
  const st = wlq_state[entity];
  const pages = Math.max(1, Math.ceil(st.total / wlq_size));
  const box = document.getElementById('wlq_page-' + entity);
  const start = Math.max(1, Math.min(st.page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  let nums = '';
  for (let p = start; p <= end; p++) {
    nums += `<button class="wlq_page-btn ${p === st.page ? 'wlq_page-on' : ''}" data-p="${p}" type="button">${p}</button>`;
  }
  if (start > 1) nums = `<button class="wlq_page-btn" data-p="1" type="button">1</button><span class="wlq_page-gap">…</span>` + nums;
  if (end < pages) nums += `<span class="wlq_page-gap">…</span><button class="wlq_page-btn" data-p="${pages}" type="button">${pages}</button>`;
  box.innerHTML = `
    <span class="wlq_page-info">共 ${st.total} 条 · 每页 ${wlq_size} 条</span>
    <button class="wlq_page-btn" id="wlq_prev-${entity}" type="button" ${st.page <= 1 ? 'disabled' : ''}>‹ 上一页</button>
    ${nums}
    <button class="wlq_page-btn" id="wlq_next-${entity}" type="button" ${st.page >= pages ? 'disabled' : ''}>下一页 ›</button>`;

  box.querySelectorAll('.wlq_page-btn[data-p]').forEach(b =>
    b.onclick = () => { st.page = Number(b.dataset.p); wlq_load_list(entity); });
  document.getElementById('wlq_prev-' + entity).onclick = () => {
    if (st.page > 1) { st.page--; wlq_load_list(entity); }
  };
  document.getElementById('wlq_next-' + entity).onclick = () => {
    if (st.page < pages) { st.page++; wlq_load_list(entity); }
  };
}

/* 列表加载（搜索 kw + 分页 page/size，响应 401 回登录视图） */
async function wlq_load_list(entity) {
  const st = wlq_state[entity];
  const params = new URLSearchParams({ kw: st.kw, page: st.page, size: wlq_size });
  const r = await wlq_api('/api/wlq/admin/' + entity + '?' + params.toString());
  if (r.code === 401) return wlq_show_login();
  if (r.code !== 0) return wlq_toast(r.msg);
  st.total = r.data.total;
  wlq_render_table(entity, r.data.list);
  wlq_render_pagebar(entity);
}

/* 删除（confirm 确认 → DELETE → toast + 刷新列表与统计） */
function wlq_del(entity, id, label) {
  if (!confirm(`确认删除该${label}（ID:${id}）？删除后不可恢复。`)) return;
  wlq_api(`/api/wlq/admin/${entity}/${id}`, { method: 'DELETE' }).then(r => {
    if (r.code === 401) return wlq_show_login();
    wlq_toast(r.msg);
    if (r.code === 0) { wlq_load_list(entity); wlq_load_stats(); }
  });
}

/* ==================== 弹窗（新增 / 修改） ==================== */
function wlq_open_modal(entity, row) {
  const cfg = wlq_cfg[entity];
  document.getElementById('wlq_modal-title').textContent =
    (row ? '修改' : '新增') + cfg.label + (row ? `（ID:${row.id}）` : '');
  document.getElementById('wlq_modal-fields').innerHTML = Object.entries(cfg.fields).map(([f, d]) => {
    const val = wlq_esc(row ? row[f] : (d.type === 'num' ? '0' : ''));
    const cls = d.full ? 'wlq_field wlq_field-full' : 'wlq_field';
    if (d.type === 'area') {
      return `<label class="${cls}"><span>${d.t}</span><textarea data-field="${f}">${val}</textarea></label>`;
    }
    return `<label class="${cls}"><span>${d.t}</span><input data-field="${f}" value="${val}" ${d.type === 'num' ? 'inputmode="numeric"' : ''}></label>`;
  }).join('');
  wlq_modal_on_save = () => wlq_save_modal(entity, row);
  document.getElementById('wlq_modal').hidden = false;
}

/* 弹窗保存：收集字段（数字字段转数值）→ POST/PUT */
function wlq_save_modal(entity, row) {
  const data = {};
  document.querySelectorAll('#wlq_modal-fields [data-field]').forEach(el => {
    const def = wlq_cfg[entity].fields[el.dataset.field];
    data[el.dataset.field] = def && def.type === 'num' ? (Number(el.value) || 0) : el.value.trim();
  });
  const url = row ? `/api/wlq/admin/${entity}/${row.id}` : `/api/wlq/admin/${entity}`;
  wlq_api(url, {
    method: row ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(r => {
    if (r.code === 401) return wlq_show_login();
    wlq_toast(r.msg);
    if (r.code === 0) { wlq_close_modal(); wlq_load_list(entity); wlq_load_stats(); }
  });
}

function wlq_close_modal() {
  document.getElementById('wlq_modal').hidden = true;
  wlq_modal_on_save = null;
}

/* ==================== 初始化 ==================== */
document.addEventListener('DOMContentLoaded', async () => {
  /* 生成三个实体管理视图骨架并绑定工具栏事件 */
  ['notes', 'goods', 'users'].forEach(wlq_build_entity_view);

  /* 弹窗：保存 / 取消 / 关闭 / 遮罩点击关闭 */
  document.getElementById('wlq_modal-save').onclick = () => { if (wlq_modal_on_save) wlq_modal_on_save(); };
  document.getElementById('wlq_modal-cancel').onclick = wlq_close_modal;
  document.getElementById('wlq_modal-close').onclick = wlq_close_modal;
  document.getElementById('wlq_modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) wlq_close_modal();
  });

  /* 退出登录 + hash 路由监听（刷新保持当前视图） */
  document.getElementById('wlq_logout').onclick = wlq_do_logout;
  window.addEventListener('hashchange', wlq_apply_route);

  /* 登录表单 */
  document.getElementById('wlq_login-form').addEventListener('submit', e => {
    e.preventDefault();
    wlq_do_login(e.target);
  });

  /* 首次探测登录态：401 → 登录视图；成功 → 进入面板并按 hash 渲染对应视图 */
  try {
    const probe = await wlq_api('/api/wlq/admin/stats');
    if (probe.code === 401) return wlq_show_login();
    if (probe.code === 0) wlq_stats_data = probe.data;
    wlq_enter_app();
  } catch (err) {
    wlq_show_login('服务连接失败，请稍后重试');
  }
});
