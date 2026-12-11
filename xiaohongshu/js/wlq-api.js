/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-api.js  统一接口请求封装 + 公共组件（tabbar/抽屉/提示）
 */

/* ---------- 统一请求：所有接口响应格式 {code,msg,data} ---------- */
async function wlq_api(url, options = {}) {
  const resp = await fetch(url, { credentials: 'same-origin', ...options });
  let json;
  try { json = await resp.json(); } catch { json = { code: resp.status, msg: '静态预览模式：数据接口需本地后端支持（npm start 后访问 localhost:8127）', data: null }; }
  if (json.code === 401) {
    // 统一拦截未登录：跳转登录页（记录来源页）
    if (!location.pathname.includes('login.html') && !location.pathname.includes('admin')) {
      localStorage.setItem('wlq_from', location.pathname.split('/').pop());
    }
  }
  return json;
}

/* ---------- 本地存储辅助（JS效果：本地存储） ---------- */
const wlq_store = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem('wlq_' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('wlq_' + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem('wlq_' + k); }
};

/* ---------- 轻提示 ---------- */
function wlq_toast(msg, ms = 1800) {
  document.querySelector('.wlq_toast')?.remove();
  const t = document.createElement('div');
  t.className = 'wlq_toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

/* 数字格式化 12000 → 1.2万（全局通用） */
function wlq_fmt_num(n) {
  return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(n);
}

/* ---------- 底部导航渲染（每页页脚统一组件） ---------- */
function wlq_render_tabbar(active) {
  const items = [
    { key: 'index',   text: '首页', href: 'index.html',   icon: 'M3 11 12 3l9 8v9h-6v-6h-6v6H3z' },
    { key: 'market',  text: '市集', href: 'market.html',  icon: 'M4 9h16v11H4zM4 9 6 4h12l2 5M9 13h6' },
    { key: 'publish', text: '',     href: 'publish.html', icon: '' },
    { key: 'message', text: '消息', href: 'message.html', icon: 'M4 5h16v11H8l-4 4z', dot: true },
    { key: 'profile', text: '我',   href: 'profile.html', icon: 'M12 8a4 4 0 1 0 0-0M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 20c1.5-4 5-5 8-5s6.5 1 8 5' }
  ];
  const bar = document.createElement('nav');
  bar.className = 'wlq_tabbar';
  bar.innerHTML = items.map(it =>
    it.key === 'publish'
      ? `<a class="wlq_publish-btn" href="${it.href}" aria-label="发布"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg></a>`
      : `<a class="wlq_tab-item ${it.key === active ? 'wlq_active' : ''} ${it.dot ? 'wlq_dot' : ''}" href="${it.href}">
           <svg viewBox="0 0 24 24"><path d="${it.icon}"/></svg>${it.text}</a>`
  ).join('');
  document.body.appendChild(bar);
}

/* ---------- 左拉抽屉（创作者中心，参考图3） ---------- */
function wlq_render_drawer() {
  const mask = document.createElement('div');
  mask.className = 'wlq_mask';
  mask.onclick = wlq_close_drawer;
  const drawer = document.createElement('aside');
  drawer.className = 'wlq_drawer';
  drawer.innerHTML = `
    <div class="wlq_drawer-card">
      <div class="wlq_drawer-row" onclick="wlq_toast('添加好友：请扫码')">
        <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M3 19c1.2-3.5 4-4.5 6-4.5s4.8 1 6 4.5M17 8v6M14 11h6"/></svg>
        添加好友
      </div>
    </div>
    <div class="wlq_drawer-card">
      <div class="wlq_drawer-row" onclick="location.href='creator.html'">
        <svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>
        创作者中心 <span class="wlq_red-point"></span><span class="wlq_arrow">›</span>
      </div>
      <div class="wlq_drawer-stats">
        <div><b id="wlq_drawer-views">0</b><span>观看数</span></div>
        <div><b id="wlq_drawer-inter">0</b><span>互动数</span></div>
        <div><b id="wlq_drawer-fans">0</b><span>新增粉丝数</span></div>
      </div>
      <div class="wlq_drawer-tools">
        <div onclick="wlq_toast('买手合作：暂未开通')"><svg viewBox="0 0 24 24"><path d="M4 8h16v12H4zM4 8l2-4h12l2 4"/></svg>买手合作</div>
        <div onclick="wlq_toast('主播中心：暂未开通')"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="11" r="3"/><path d="M12 14v3"/></svg>主播中心</div>
        <div onclick="wlq_toast('成长中心：加油！')"><svg viewBox="0 0 24 24"><path d="M4 18c3-1 5-4 5-8M12 18c6-2 8-8 8-14M14 4h6v6"/></svg>成长中心</div>
      </div>
      <div class="wlq_drawer-row" onclick="wlq_toast('专业号：未开通')">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8 12h8"/></svg>
        专业号
      </div>
    </div>
    <div class="wlq_drawer-card">
      <div class="wlq_drawer-row" onclick="wlq_toast('我的草稿：空的')"><svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM9 9h6M9 13h6"/></svg>我的草稿</div>
      <div class="wlq_drawer-row" onclick="location.href='discover.html'"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>浏览记录</div>
      <div class="wlq_drawer-row" onclick="wlq_toast('我的下载：空的')"><svg viewBox="0 0 24 24"><path d="M12 4v10M8 11l4 4 4-4M5 19h14"/></svg>我的下载</div>
    </div>
    <div class="wlq_drawer-card">
      <div class="wlq_drawer-row" onclick="location.href='market.html'"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 10h8M8 14h5"/></svg>订单</div>
    </div>
    <div class="wlq_drawer-tools" style="margin-top:20px">
      <div onclick="wlq_toast('扫一扫')"><svg viewBox="0 0 24 24"><path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/></svg>扫一扫</div>
      <div onclick="wlq_toast('帮助与客服')"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M9 12a3 3 0 0 1 6 0c0 2-3 2-3 4"/></svg>帮助与客服</div>
      <div onclick="wlq_toast('设置')"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.5 5.5l2 2M16.5 16.5l2 2M18.5 5.5l-2 2M7.5 16.5l-2 2"/></svg>设置</div>
    </div>`;
  document.body.append(mask, drawer);

  // 抽屉数据来自真实接口（登录后展示本人数据）
  wlq_api('/api/wlq/auth/me').then(r => {
    if (r.code !== 0) return;
    document.getElementById('wlq_drawer-fans').textContent = r.data.wlq_fans;
    document.getElementById('wlq_drawer-inter').textContent = r.data.wlq_likes;
  });
}
function wlq_open_drawer() { document.body.classList.add('wlq_drawer-open'); }
function wlq_close_drawer() { document.body.classList.remove('wlq_drawer-open'); }

/* ---------- 返回顶部（滚动监听） ---------- */
function wlq_render_backtop() {
  const btn = document.createElement('div');
  btn.className = 'wlq_backtop';
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  document.body.appendChild(btn);
  window.addEventListener('scroll', () => {
    btn.style.display = window.scrollY > 600 ? 'flex' : 'none';
  }, { passive: true });
}

/* ---------- 搜索历史（本地存储） ---------- */
function wlq_save_history(kw) {
  if (!kw) return;
  const h = wlq_store.get('history', []).filter(x => x !== kw);
  h.unshift(kw);
  wlq_store.set('history', h.slice(0, 8));
}
function wlq_get_history() { return wlq_store.get('history', []); }
