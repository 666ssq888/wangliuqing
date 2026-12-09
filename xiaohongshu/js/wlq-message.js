/**
 * ============================================================
 * 文件名：wlq-message.js  消息页逻辑（接口数据驱动）
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  const r = await wlqApi('/api/wlq/messages');
  if (r.code !== 0) return wlqToast(r.msg);
  document.getElementById('wlq-msg-list').innerHTML = r.data.map(m => `
    <div class="wlq-msg-item" onclick="wlqToast('打开会话：${m.name}')">
      <img class="wlq-msg-avatar" src="${m.avatar}" alt="${m.name}头像">
      <div class="wlq-msg-body">
        <p class="wlq-msg-name">${m.name}</p>
        <p class="wlq-msg-preview">${m.preview}</p>
      </div>
      <div class="wlq-msg-meta">
        <span class="wlq-msg-time">${m.time_text}</span>
        ${m.unread ? '<span class="wlq-msg-red-dot"></span>' : ''}
      </div>
    </div>`).join('');
});
