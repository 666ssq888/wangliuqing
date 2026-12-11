/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：数据库连接测试页脚本。提交表单调用 POST /api/db-test，
 *       结果显示在页面（成功绿/失败红）并输出到浏览器控制台。
 */

(function () {
  'use strict';

  const wlq_form = document.getElementById('wlq_dbForm');
  const wlq_userInput = document.getElementById('wlq_user');
  const wlq_pwdInput = document.getElementById('wlq_password');
  const wlq_testBtn = document.getElementById('wlq_testBtn');
  const wlq_resultBox = document.getElementById('wlq_result');

  // 显示结果：wlq_ok 为 true 绿色，false 红色
  function wlq_showResult(wlq_ok, wlq_text) {
    wlq_resultBox.hidden = false;
    wlq_resultBox.textContent = wlq_text;
    wlq_resultBox.classList.remove('wlq_result_success', 'wlq_result_error');
    wlq_resultBox.classList.add(wlq_ok ? 'wlq_result_success' : 'wlq_result_error');
  }

  wlq_form.addEventListener('submit', function (wlq_e) {
    wlq_e.preventDefault();

    const wlq_user = wlq_userInput.value.trim();
    const wlq_password = wlq_pwdInput.value;

    if (!wlq_user) {
      wlq_showResult(false, '请输入用户名');
      console.error('[wlq] 用户名为空');
      return;
    }

    // 请求期间禁用按钮，防止重复提交
    wlq_testBtn.disabled = true;
    wlq_testBtn.textContent = '测试中...';

    fetch('/api/db-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wlq_user: wlq_user, wlq_password: wlq_password })
    })
      .then(function (wlq_res) { return wlq_res.json(); })
      .then(function (wlq_data) {
        console.log('[wlq] /api/db-test 响应：', wlq_data);
        if (wlq_data.code === 0) {
          wlq_showResult(true, '✓ ' + wlq_data.msg + '　MySQL 版本：' + wlq_data.data.wlq_version);
        } else {
          wlq_showResult(false, '✗ ' + wlq_data.msg);
        }
      })
      .catch(function (wlq_err) {
        console.error('[wlq] /api/db-test 请求失败：', wlq_err);
        wlq_showResult(false, '✗ 请求失败：' + wlq_err.message);
      })
      .finally(function () {
        wlq_testBtn.disabled = false;
        wlq_testBtn.textContent = '测试连接';
      });
  });
})();
