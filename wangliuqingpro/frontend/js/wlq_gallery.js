/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：图文列表页脚本。fetch /api/gallery，网格渲染上图下文卡片；
 *       图片加载失败时隐藏 img，露出容器的占位渐变色块（不出现破图图标）。
 */

(function () {
  'use strict';

  const wlq_apiUrl = location.origin + '/api/gallery';
  const wlq_urlEl = document.getElementById('wlq_api_url');
  const wlq_gridEl = document.getElementById('wlq_gallery_grid');

  // 顶部显示当前调用的接口地址
  wlq_urlEl.textContent = 'GET ' + wlq_apiUrl;

  // 时间格式化
  function wlq_formatTime(wlq_t) {
    const wlq_d = new Date(wlq_t);
    if (isNaN(wlq_d.getTime())) return wlq_t;
    const wlq_p = function (wlq_n) { return wlq_n < 10 ? '0' + wlq_n : wlq_n; };
    return wlq_d.getFullYear() + '-' + wlq_p(wlq_d.getMonth() + 1) + '-' + wlq_p(wlq_d.getDate());
  }

  fetch(wlq_apiUrl)
    .then(function (wlq_res) { return wlq_res.json(); })
    .then(function (wlq_data) {
      // 控制台输出返回数据
      console.log('[wlq] /api/gallery 返回数据：', wlq_data);

      if (wlq_data.code !== 0 || !Array.isArray(wlq_data.data)) {
        wlq_gridEl.innerHTML = '<p class="wlq_news_error">✗ ' + wlq_data.msg + '</p>';
        return;
      }

      if (wlq_data.data.length === 0) {
        wlq_gridEl.innerHTML = '<p class="wlq_news_loading">暂无图文数据</p>';
        return;
      }

      wlq_gridEl.innerHTML = wlq_data.data.map(function (wlq_g) {
        return '<article class="wlq_card">' +
          // 图片容器自带占位渐变底色；加载失败时隐藏 img 露出色块
          '<div class="wlq_card_img_wrap">' +
          '<span class="wlq_img_placeholder">IMG</span>' +
          '<img src="' + wlq_g.img_url + '" alt="' + wlq_g.title + '" loading="lazy" ' +
          'onerror="this.style.display=\'none\'">' +
          '</div>' +
          '<div class="wlq_card_body">' +
          '<h3 class="wlq_card_title">' + wlq_g.title + '</h3>' +
          '<p class="wlq_card_desc">' + wlq_g.description + '</p>' +
          '<div class="wlq_card_meta">' +
          '<span class="wlq_card_category">' + wlq_g.category + '</span>' +
          '<span class="wlq_card_time">' + wlq_formatTime(wlq_g.create_time) + '</span>' +
          '</div>' +
          '</div>' +
          '</article>';
      }).join('');
    })
    .catch(function (wlq_err) {
      console.error('[wlq] /api/gallery 请求失败：', wlq_err);
      wlq_gridEl.innerHTML = '<p class="wlq_news_error">✗ 请求失败：' + wlq_err.message + '</p>';
    });
})();
