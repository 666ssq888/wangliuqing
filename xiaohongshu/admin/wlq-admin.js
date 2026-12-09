/**
 * ============================================================
 * 文件名：wlq-admin.js  后台管理逻辑
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * 功能：管理员登录（会话拦截401）+ 仪表盘canvas图表（折线/柱状）
 *       + 3实体(笔记/商品/用户) 增删改查 + 搜索 + 分页
 * ============================================================ */

const wlqAdmin = {
  entity: 'notes',
  kw: '',
  page: 1,
  size: 10,
  total: 0,

  /* ---------- 实体字段配置（表头/表单） ---------- */
  cfg: {
    notes: {
      label: '笔记',
      fields: ['id', 'title', 'channel', 'author_name', 'likes', 'created_at'],
      editable: { title: '标题', channel: '频道', city: '城市', author_name: '作者', author_avatar: '作者头像', cover: '封面', content: '正文', likes: '点赞数', video: '视频(0/1)' }
    },
    goods: {
      label: '商品',
      fields: ['id', 'title', 'price', 'final_price', 'sold', 'channel'],
      editable: { title: '标题', cover: '商品图', price: '现价', coupon: '券', final_price: '券后价', sold: '已售', channel: '频道', comment: '买家评论' }
    },
    users: {
      label: '用户',
      fields: ['id', 'nickname', 'username', 'red_id', 'fans', 'likes'],
      editable: { username: '用户名', nickname: '昵称', red_id: '小红书号', bio: '简介', avatar: '头像', follows: '关注', fans: '粉丝', likes: '获赞' }
    }
  },

  /* ---------- 登录 ---------- */
  async login(form) {
    const r = await wlqApi('/api/wlq/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: form.username.value, password: form.password.value, role: 'admin'
      })
    });
    if (r.code !== 0) return wlqToast(r.msg);
    document.getElementById('wlq-admin-login').hidden = true;
    document.getElementById('wlq-admin-main').hidden = false;
    this.loadStats(); this.load();
  },

  /* ---------- 仪表盘 ---------- */
  async loadStats() {
    const r = await wlqApi('/api/wlq/admin/stats');
    if (r.code === 401) return this.onUnauth();
    if (r.code !== 0) return wlqToast(r.msg);
    const s = r.data;
    document.getElementById('wlq-dash-cards').innerHTML = `
      <div><b>${s.users}</b><span>用户数</span></div>
      <div><b>${s.notes}</b><span>笔记数</span></div>
      <div><b>${s.goods}</b><span>商品数</span></div>
      <div><b>${wlqFmtNum(s.totalLikes)}</b><span>总点赞</span></div>`;
    // 补齐7天数据（真实数据驱动）
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(5, 10).replace('-', '-');
      const found = s.trend.find(t => t.d === d.toISOString().slice(0, 10));
      days.push({ d: key, n: found ? found.n : 0 });
    }
    wlqAdminLineChart(document.getElementById('wlq-chart-line'), days);
    wlqAdminBarChart(document.getElementById('wlq-chart-bar'), s.channels);
  },

  /* ---------- 列表（搜索+分页） ---------- */
  async load() {
    const params = new URLSearchParams({ kw: this.kw, page: this.page, size: this.size });
    const r = await wlqApi(`/api/wlq/admin/${this.entity}?` + params);
    if (r.code === 401) return this.onUnauth();
    if (r.code !== 0) return wlqToast(r.msg);
    const { list, total } = r.data;
    this.total = total;
    const cfg = this.cfg[this.entity];

    const tb = document.getElementById('wlq-admin-table');
    tb.innerHTML = `
      <tr><th>ID</th>${cfg.fields.slice(1).map(f => `<th>${cfg.editable[f] || f}</th>`).join('')}<th>操作</th></tr>` +
      list.map(row => `
      <tr>
        <td>${row.id}</td>
        ${cfg.fields.slice(1).map(f => `<td>${String(row[f] ?? '').slice(0, 14)}</td>`).join('')}
        <td>
          <button class="op-edit" data-id="${row.id}">改</button>
          <button class="op-del" data-id="${row.id}">删</button>
        </td>
      </tr>`).join('');

    // 分页条
    const pages = Math.max(1, Math.ceil(total / this.size));
    document.getElementById('wlq-admin-page').innerHTML =
      `共 ${total} 条 <button ${this.page <= 1 ? 'disabled' : ''} id="pg-prev">‹</button>
       第 ${this.page}/${pages} 页
       <button ${this.page >= pages ? 'disabled' : ''} id="pg-next">›</button>`;
    document.getElementById('pg-prev').onclick = () => { this.page--; this.load(); };
    document.getElementById('pg-next').onclick = () => { this.page++; this.load(); };

    // 行操作（改/删）
    tb.querySelectorAll('.op-del').forEach(b => b.onclick = () => this.del(b.dataset.id));
    tb.querySelectorAll('.op-edit').forEach(b => b.onclick = () => this.edit(b.dataset.id, list.find(x => x.id == b.dataset.id)));
  },

  onUnauth() {
    document.getElementById('wlq-admin-login').hidden = false;
    document.getElementById('wlq-admin-main').hidden = true;
    wlqToast('登录已过期，请重新登录');
  },

  /* ---------- 删除 ---------- */
  async del(id) {
    if (!confirm('确认删除该记录？')) return;
    const r = await wlqApi(`/api/wlq/admin/${this.entity}/${id}`, { method: 'DELETE' });
    if (r.code === 401) return this.onUnauth();
    wlqToast(r.msg); this.load(); this.loadStats();
  },

  /* ---------- 新增 ---------- */
  add() {
    const cfg = this.cfg[this.entity];
    this.openModal(`新增${cfg.label}`, {}, async (data) => {
      const r = await wlqApi(`/api/wlq/admin/${this.entity}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (r.code === 401) return this.onUnauth();
      wlqToast(r.msg);
      if (r.code === 0) { document.getElementById('wlq-modal').hidden = true; this.load(); this.loadStats(); }
    });
  },

  /* ---------- 编辑 ---------- */
  edit(id, row) {
    const cfg = this.cfg[this.entity];
    this.openModal(`修改${cfg.label} #${id}`, row, async (data) => {
      const r = await wlqApi(`/api/wlq/admin/${this.entity}/${id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (r.code === 401) return this.onUnauth();
      wlqToast(r.msg);
      if (r.code === 0) { document.getElementById('wlq-modal').hidden = true; this.load(); this.loadStats(); }
    });
  },

  /* ---------- 弹窗表单 ---------- */
  openModal(title, row, onSave) {
    const cfg = this.cfg[this.entity];
    document.getElementById('wlq-modal-title').textContent = title;
    document.getElementById('wlq-modal-fields').innerHTML = Object.entries(cfg.editable).map(([f, label]) =>
      `<label>${label}<input data-field="${f}" value="${String(row[f] ?? '').replace(/"/g, '&quot;')}"></label>`).join('');
    document.getElementById('wlq-modal').hidden = false;
    document.getElementById('wlq-modal-save').onclick = () => {
      const data = {};
      document.querySelectorAll('#wlq-modal-fields input').forEach(i => data[i.dataset.field] = i.value);
      onSave(data);
    };
  }
};

/* ==================== canvas 图表 ==================== */
function wlqAdminLineChart(canvas, list) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, pad = 30;
  const max = Math.max(...list.map(x => x.n), 1);
  const stepX = (W - pad * 2) / Math.max(1, list.length - 1);
  const pts = list.map((x, i) => ({ x: pad + i * stepX, y: H - pad - (x.n / max) * (H - pad * 2), ...x }));
  let t = 0;
  (function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) { const y = pad + (H - pad * 2) * i / 3; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke(); }
    const k = Math.min(1, t * list.length);
    const drawPts = pts.slice(0, Math.floor(k) + 1);
    ctx.strokeStyle = '#ff2442'; ctx.lineWidth = 2.5; ctx.beginPath();
    drawPts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    drawPts.forEach(p => {
      ctx.fillStyle = '#ff2442'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#8c8c8c'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p.d, p.x, H - 10);
      ctx.fillStyle = '#f5f5f5'; ctx.fillText(p.n, p.x, p.y - 8);
    });
    if (t < 1) { t += 0.05; requestAnimationFrame(draw); }
  })();
}

function wlqAdminBarChart(canvas, list) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, pad = 30;
  const max = Math.max(...list.map(x => x.n), 1);
  const bw = (W - pad * 2) / list.length;
  let t = 0;
  (function draw() {
    ctx.clearRect(0, 0, W, H);
    list.forEach((x, i) => {
      const h = (x.n / max) * (H - pad * 2) * Math.min(1, t);
      const gx = pad + i * bw + bw * 0.2, gy = H - pad - h;
      const grad = ctx.createLinearGradient(0, gy, 0, H - pad);
      grad.addColorStop(0, '#ff2442'); grad.addColorStop(1, '#7b5cff');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, bw * 0.6, h);
      ctx.fillStyle = '#8c8c8c'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(x.channel, pad + i * bw + bw / 2, H - 10);
      ctx.fillStyle = '#f5f5f5';
      ctx.fillText(x.n, pad + i * bw + bw / 2, gy - 6);
    });
    if (t < 1) { t += 0.06; requestAnimationFrame(draw); }
  })();
}

/* ==================== 初始化 ==================== */
document.addEventListener('DOMContentLoaded', () => {
  // 登录表单
  document.getElementById('wlq-admin-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    if (!f.username.value || !f.password.value) return wlqToast('请输入账号和密码');
    wlqAdmin.login(f);
  });

  // 退出
  document.getElementById('wlq-admin-logout').onclick = async () => {
    await wlqApi('/api/wlq/auth/logout', { method: 'POST' });
    wlqAdmin.onUnauth();
  };

  // 实体 tab 切换
  document.querySelectorAll('.wlq-admin-tabs span').forEach(sp => {
    sp.onclick = () => {
      document.querySelectorAll('.wlq-admin-tabs span').forEach(x => x.classList.remove('wlq-on'));
      sp.classList.add('wlq-on');
      wlqAdmin.entity = sp.dataset.entity;
      wlqAdmin.page = 1; wlqAdmin.load();
    };
  });

  // 搜索 + 新增
  document.getElementById('wlq-admin-search').onclick = () => {
    wlqAdmin.kw = document.getElementById('wlq-admin-kw').value.trim();
    wlqAdmin.page = 1; wlqAdmin.load();
  };
  document.getElementById('wlq-admin-add').onclick = () => wlqAdmin.add();

  // 首次尝试拉取仪表盘（未登录会被401拦截，显示登录框）
  wlqAdmin.loadStats();
});
