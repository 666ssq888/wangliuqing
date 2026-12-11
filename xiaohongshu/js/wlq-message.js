/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-message.js  消息页逻辑（接口数据驱动）
 */
document.addEventListener('DOMContentLoaded', async () => {
  const r = await wlq_api('/api/wlq/messages');
  if (r.code !== 0) return wlq_toast(r.msg);
  document.getElementById('wlq_msg-list').innerHTML = r.data.map(m => `
    <div class="wlq_msg-item" onclick="wlq_toast('打开会话：${m.wlq_name}')">
      <img class="wlq_msg-avatar" src="${m.wlq_avatar}" alt="${m.wlq_name}头像">
      <div class="wlq_msg-body">
        <p class="wlq_msg-name">${m.wlq_name}</p>
        <p class="wlq_msg-preview">${m.wlq_preview}</p>
      </div>
      <div class="wlq_msg-meta">
        <span class="wlq_msg-time">${m.wlq_time_text}</span>
        ${m.wlq_unread ? '<span class="wlq_msg-red-dot"></span>' : ''}
      </div>
    </div>`).join('');
});
