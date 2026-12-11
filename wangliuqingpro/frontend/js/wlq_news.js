/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：新闻列表页脚本。fetch 获取 /api/news，控制台输出返回数据并渲染列表。
 */

(function () {
  'use strict';

  const wlq_apiUrl = location.origin + '/api/news';
  const wlq_urlEl = document.getElementById('wlq_api_url');
  const wlq_listEl = document.getElementById('wlq_news_list');

  // 顶部显示当前调用的接口地址
  wlq_urlEl.textContent = 'GET ' + wlq_apiUrl;

  // 时间格式化：2026-11-19T01:30:00.000Z -> 2026-11-19 09:30
  function wlq_formatTime(wlq_t) {
    const wlq_d = new Date(wlq_t);
    if (isNaN(wlq_d.getTime())) return wlq_t;
    const wlq_p = function (wlq_n) { return wlq_n < 10 ? '0' + wlq_n : wlq_n; };
    return wlq_d.getFullYear() + '-' + wlq_p(wlq_d.getMonth() + 1) + '-' + wlq_p(wlq_d.getDate()) +
      ' ' + wlq_p(wlq_d.getHours()) + ':' + wlq_p(wlq_d.getMinutes());
  }

  fetch(wlq_apiUrl)
    .then(function (wlq_res) { return wlq_res.json(); })
    .then(function (wlq_data) {
      // 控制台输出返回数据
      console.log('[wlq] /api/news 返回数据：', wlq_data);

      if (wlq_data.code !== 0 || !Array.isArray(wlq_data.data)) {
        wlq_listEl.innerHTML = '<li class="wlq_news_error">✗ ' + wlq_data.msg + '</li>';
        return;
      }

      if (wlq_data.data.length === 0) {
        wlq_listEl.innerHTML = '<li class="wlq_news_loading">暂无新闻数据</li>';
        return;
      }

      wlq_listEl.innerHTML = wlq_data.data.map(function (wlq_n) {
        return '<li class="wlq_news_item">' +
          '<h3 class="wlq_news_title">' + wlq_n.title + '</h3>' +
          '<p class="wlq_news_summary">' + wlq_n.summary + '</p>' +
          '<div class="wlq_news_meta">' +
          '<span class="wlq_news_source">' + wlq_n.source + '</span>' +
          '<span class="wlq_news_time">' + wlq_formatTime(wlq_n.publish_time) + '</span>' +
          '</div>' +
          '</li>';
      }).join('');
    })
    .catch(function (wlq_err) {
      console.error('[wlq] /api/news 请求失败：', wlq_err);
      wlq_listEl.innerHTML = '<li class="wlq_news_error">✗ 请求失败：' + wlq_err.message + '</li>';
    });
})();
