/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：在线客服页脚本。常见问题快捷提问 + 手动输入，POST /api/service 获取客服回复，
 *       渲染带时间的气泡，接口返回与错误信息同时输出到浏览器控制台。
 */

(function () {
  'use strict';

  const wlq_apiUrl = location.origin + '/api/service';
  const wlq_listEl = document.getElementById('wlq_cs_list');
  const wlq_inputEl = document.getElementById('wlq_cs_input');
  const wlq_sendBtn = document.getElementById('wlq_cs_send');
  const wlq_clearBtn = document.getElementById('wlq_cs_clear');
  const wlq_quickEl = document.getElementById('wlq_cs_quick');
  const wlq_modelEl = document.getElementById('wlq_cs_model');
  const wlq_modelBadge = document.getElementById('wlq_service_model_badge');
  const wlq_providerEl = document.getElementById('wlq_cs_provider');
  const wlq_providerModelEl = document.getElementById('wlq_cs_provider_model');
  const wlq_providerBadge = document.getElementById('wlq_cs_provider_badge');

  // 对话历史：只保留 role 与 content，发送给后端拼装成完整上下文
  const wlq_history = [];
  let wlq_sending = false;
  let wlq_providers = []; // 后端返回的服务商清单

  const wlq_greeting = '您好，我是校园二手交易平台客服小七，很高兴为您服务。您可以点击上方的常见问题，也可以直接描述您遇到的问题。';

  // 顶部显示当前调用的接口地址
  document.getElementById('wlq_api_url').textContent = 'POST ' + wlq_apiUrl;

  // 同步下拉框对应的模型名称
  function wlq_syncProviderLabel() {
    const wlq_p = wlq_providers.find(function (wlq_item) { return wlq_item.id === wlq_providerEl.value; });
    wlq_providerModelEl.textContent = '模型：' + (wlq_p ? wlq_p.model : '--');
    if (wlq_p) {
      wlq_providerBadge.textContent = wlq_p.name;
      wlq_modelEl.textContent = '服务时间 9:00-21:00 · 模型：' + wlq_p.model;
      wlq_modelBadge.textContent = wlq_p.model;
    }
  }

  // 读取后端服务商配置，填充下拉框并选中默认项
  fetch(location.origin + '/api/ai-providers')
    .then(function (wlq_res) { return wlq_res.json(); })
    .then(function (wlq_data) {
      console.log('[wlq] /api/ai-providers 返回：', wlq_data);
      if (wlq_data.code !== 0 || !Array.isArray(wlq_data.data.providers)) return;
      wlq_providers = wlq_data.data.providers;
      wlq_providerEl.innerHTML = wlq_providers.map(function (wlq_p) {
        return '<option value="' + wlq_p.id + '"' + (wlq_p.configured ? '' : ' disabled') + '>' +
          wlq_p.name + (wlq_p.configured ? '' : '（未配置）') + '</option>';
      }).join('');
      wlq_providerEl.value = wlq_data.data.defaults.service;
      wlq_syncProviderLabel();
    })
    .catch(function (wlq_err) {
      console.error('[wlq] /api/ai-providers 请求失败：', wlq_err);
    });

  // 切换服务商：更新模型名称，后续对话使用新服务商
  wlq_providerEl.addEventListener('change', function () {
    wlq_syncProviderLabel();
    console.log('[wlq] 已切换 AI 服务商：', wlq_providerEl.value);
  });

  // 当前时间 HH:MM
  function wlq_now() {
    const wlq_d = new Date();
    const wlq_p = function (wlq_n) { return wlq_n < 10 ? '0' + wlq_n : wlq_n; };
    return wlq_p(wlq_d.getHours()) + ':' + wlq_p(wlq_d.getMinutes());
  }

  // 滚动到消息列表底部
  function wlq_scrollBottom() {
    wlq_listEl.scrollTop = wlq_listEl.scrollHeight;
  }

  // 追加一条消息；wlq_role = user | agent | error
  function wlq_appendMessage(wlq_role, wlq_content) {
    const wlq_isUser = wlq_role === 'user';
    const wlq_msg = document.createElement('div');
    wlq_msg.className = 'wlq_cs_msg ' + (wlq_isUser ? 'wlq_cs_msg_user' : 'wlq_cs_msg_agent') +
      (wlq_role === 'error' ? ' wlq_cs_msg_error' : '');

    const wlq_avatar = document.createElement('span');
    wlq_avatar.className = 'wlq_cs_msg_avatar';
    wlq_avatar.textContent = wlq_isUser ? '我' : '七';

    const wlq_main = document.createElement('div');
    wlq_main.className = 'wlq_cs_msg_main';

    const wlq_bubble = document.createElement('div');
    wlq_bubble.className = 'wlq_cs_bubble';
    wlq_bubble.textContent = wlq_content;

    const wlq_time = document.createElement('span');
    wlq_time.className = 'wlq_cs_time';
    wlq_time.textContent = wlq_now();

    wlq_main.appendChild(wlq_bubble);
    wlq_main.appendChild(wlq_time);
    wlq_msg.appendChild(wlq_avatar);
    wlq_msg.appendChild(wlq_main);
    wlq_listEl.appendChild(wlq_msg);
    wlq_scrollBottom();
    return wlq_msg;
  }

  // 展示“客服正在输入”气泡，返回可移除的节点
  function wlq_showTyping() {
    const wlq_msg = document.createElement('div');
    wlq_msg.className = 'wlq_cs_msg wlq_cs_msg_agent';
    wlq_msg.innerHTML = '<span class="wlq_cs_msg_avatar">七</span>' +
      '<div class="wlq_cs_msg_main"><div class="wlq_cs_bubble">' +
      '<span class="wlq_cs_typing"><i></i><i></i><i></i></span></div></div>';
    wlq_listEl.appendChild(wlq_msg);
    wlq_scrollBottom();
    return wlq_msg;
  }

  // 根据内容自动调整输入框高度
  function wlq_autoGrow() {
    wlq_inputEl.style.height = 'auto';
    wlq_inputEl.style.height = Math.min(wlq_inputEl.scrollHeight, 140) + 'px';
  }

  // 发送一条咨询内容
  function wlq_send(wlq_content) {
    if (wlq_sending) return;

    const wlq_text = String(wlq_content || wlq_inputEl.value).trim();
    if (!wlq_text) {
      wlq_inputEl.focus();
      return;
    }

    // 渲染用户消息并写入历史
    wlq_appendMessage('user', wlq_text);
    wlq_history.push({ role: 'user', content: wlq_text });

    // 清空输入框、恢复高度
    wlq_inputEl.value = '';
    wlq_autoGrow();

    // 请求期间禁用发送按钮
    wlq_sending = true;
    wlq_sendBtn.disabled = true;
    wlq_sendBtn.textContent = '发送中';
    const wlq_typingEl = wlq_showTyping();

    fetch(wlq_apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: wlq_history, provider: wlq_providerEl.value })
    })
      .then(function (wlq_res) { return wlq_res.json(); })
      .then(function (wlq_data) {
        console.log('[wlq] /api/service 响应：', wlq_data);
        wlq_typingEl.remove();

        if (wlq_data.code !== 0) {
          wlq_appendMessage('error', '✗ ' + wlq_data.msg);
          return;
        }

        const wlq_reply = wlq_data.data.reply;
        wlq_appendMessage('agent', wlq_reply);
        wlq_history.push({ role: 'assistant', content: wlq_reply });

        // 同步展示后端实际使用的模型与服务商
        if (wlq_data.data.model) {
          wlq_modelEl.textContent = '服务时间 9:00-21:00 · 模型：' + wlq_data.data.model;
          wlq_providerModelEl.textContent = '模型：' + wlq_data.data.model;
          wlq_modelBadge.textContent = wlq_data.data.model;
        }
      })
      .catch(function (wlq_err) {
        console.error('[wlq] /api/service 请求失败：', wlq_err);
        wlq_typingEl.remove();
        wlq_appendMessage('error', '✗ 请求失败：' + wlq_err.message);
      })
      .finally(function () {
        wlq_sending = false;
        wlq_sendBtn.disabled = false;
        wlq_sendBtn.textContent = '发送';
        wlq_inputEl.focus();
      });
  }

  // 点击发送
  wlq_sendBtn.addEventListener('click', function () {
    wlq_send('');
  });

  // Enter 发送，Shift + Enter 换行
  wlq_inputEl.addEventListener('keydown', function (wlq_e) {
    if (wlq_e.key === 'Enter' && !wlq_e.shiftKey) {
      wlq_e.preventDefault();
      wlq_send('');
    }
  });

  // 输入时自动增高
  wlq_inputEl.addEventListener('input', wlq_autoGrow);

  // 常见问题快捷提问：直接发送对应问题
  wlq_quickEl.addEventListener('click', function (wlq_e) {
    if (!wlq_e.target.classList.contains('wlq_cs_chip')) return;
    wlq_send(wlq_e.target.textContent);
  });

  // 清空会话：重置历史与界面
  wlq_clearBtn.addEventListener('click', function () {
    wlq_history.length = 0;
    wlq_listEl.innerHTML = '';
    wlq_appendMessage('agent', wlq_greeting);
    wlq_inputEl.value = '';
    wlq_autoGrow();
    wlq_inputEl.focus();
    console.log('[wlq] 客服会话已清空');
  });

  wlq_inputEl.focus();
})();
