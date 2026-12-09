/**
 * ============================================================
 * 文件名：wlq-profile.js  我的页逻辑（接口数据驱动 + 登录态）
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * JS效果：本地存储(登录态) / tab选项卡 / 表单跳转
 * ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  const head = document.getElementById('wlq-profile');
  const me = await wlqApi('/api/wlq/auth/me');

  if (me.code !== 0) {
    // 未登录：展示登录引导
    head.innerHTML = `
      <h2 class="wlq-profile-name">未登录</h2>
      <p class="wlq-profile-id">登录后可查看个人主页数据</p>
      <div style="display:flex;gap:10px;margin:14px 0">
        <a class="wlq-edit-btn" style="line-height:34px;text-align:center" href="login.html">登录</a>
        <a class="wlq-edit-btn" style="line-height:34px;text-align:center;background:var(--wlq-red)" href="register.html">注册</a>
      </div>`;
    return;
  }

  const u = me.data;
  head.innerHTML = `
    <div class="wlq-profile-top">
      <img class="wlq-profile-avatar" src="${u.avatar}" alt="${u.nickname}头像">
      <div>
        <h2 class="wlq-profile-name">${u.nickname} <span class="wlq-profile-v">∨</span></h2>
        <p class="wlq-profile-id">小红书号：${u.red_id} ⧉</p>
      </div>
      <span class="wlq-profile-edit" onclick="location.href='publish.html'">✎ 编辑主页</span>
    </div>
    <div class="wlq-profile-stats">
      <div class="wlq-stat-item"><b>${u.follows}</b><span> 关注</span></div>
      <div class="wlq-stat-item"><b>${u.fans}</b><span> 粉丝</span></div>
      <div class="wlq-stat-item"><b>${wlqFmtNum(u.likes)}</b><span> 获赞与收藏</span></div>
    </div>
    <p class="wlq-profile-bio">${u.bio}</p>
    <div class="wlq-profile-cards">
      <div onclick="wlqToast('管理橱窗：暂未开通')"><b>🏪 管理橱窗</b><span>去管理选品</span></div>
      <div onclick="wlqToast('个人售卖：暂未开通')"><b>🛍 个人售卖</b><span>出闲置赚兼职</span></div>
      <div onclick="wlqToast('买手合作：暂未开通')"><b>🤝 买手合作</b><span>选品与直播管理</span></div>
    </div>
    <button class="wlq-logout-btn" id="wlq-logout">退出登录</button>`;

  // 退出登录（清除登录态）
  document.getElementById('wlq-logout').onclick = async () => {
    await wlqApi('/api/wlq/auth/logout', { method: 'POST' });
    wlqToast('已退出登录');
    setTimeout(() => location.reload(), 600);
  };

  // 我的笔记列表（真实接口，双列瀑布流卡片，与首页样式一致）
  const r = await wlqApi('/api/wlq/notes?tab=发现&size=9&kw=' + encodeURIComponent(u.nickname));
  if (r.code === 0) {
    const cols = [...document.querySelectorAll('#wlq-my-notes .wlq-column')];
    const list = r.data.list.slice(0, 9);
    if (!list.length) {
      cols[0].innerHTML = '<p class="wlq-sub-text" style="padding:20px">还没有笔记，快去发布吧～</p>';
    } else {
      list.forEach((n, i) => {
        const card = document.createElement('article');
        card.className = 'wlq-note-card';
        card.innerHTML = `
          <div class="wlq-note-cover" onclick="location.href='detail.html?id=${n.id}'">
            <img src="${n.cover}" alt="${n.title}" loading="lazy">
            ${n.video ? '<span class="wlq-play"></span>' : ''}
          </div>
          <h3 class="wlq-note-title" onclick="location.href='detail.html?id=${n.id}'">${n.title}</h3>
          <div class="wlq-note-foot">
            <span class="wlq-author">
              <img src="${n.author_avatar}" alt="${n.author_name}">${n.author_name}
            </span>
            <span class="wlq-like">
              <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>
              <i>${wlqFmtNum(n.likes)}</i>
            </span>
          </div>`;
        cols[i % cols.length].appendChild(card);
      });
    }
  }

  // 里程碑弹窗（进入页面2秒后弹出，animation 动画）
  setTimeout(() => { document.getElementById('wlq-milestone').hidden = false; }, 2000);
});
