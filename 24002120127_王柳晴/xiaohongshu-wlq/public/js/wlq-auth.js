/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-auth.js（前端）  登录/注册页逻辑
 * 说明：JS效果：表单校验（正则逐项校验+错误提示）、图形验证码、登录态保持
 */

/* ---------- 错误提示辅助 ---------- */
function wlq_set_err(input, msg) {
  const em = input.closest('label').querySelector('.wlq_err');
  em.textContent = msg || '';
  input.classList.toggle('wlq_invalid', !!msg);
  return !msg;
}

/* ---------- 图形验证码加载与刷新 ---------- */
async function wlq_load_captcha() {
  const r = await wlq_api('/api/wlq/auth/captcha');
  if (r.code !== 0) return null;
  document.getElementById('wlq_captcha-img').src =
    'data:image/svg+xml;utf8,' + encodeURIComponent(r.data.svg);
  wlq_store.set('captchaId', r.data.id);
  return r.data.id;
}

/* ---------- 页面初始化 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('wlq_login-form');
  const regForm = document.getElementById('wlq_register-form');

  /* ===== 登录 ===== */
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const f = loginForm;
      const okUser = wlq_set_err(f.username, /^[a-zA-Z0-9_]{3,20}$/.test(f.username.value) ? '' : '用户名3-20位字母数字下划线');
      const okPwd = wlq_set_err(f.password, f.password.value.length >= 6 ? '' : '密码至少6位');
      if (!okUser || !okPwd) return;

      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = '登录中…';
      const r = await wlq_api('/api/wlq/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wlq_username: f.username.value, wlq_password: f.password.value })
      });
      btn.disabled = false; btn.textContent = '登录';
      if (r.code !== 0) return wlq_toast(r.msg);
      wlq_store.set('user', r.data);
      wlq_toast('登录成功，欢迎回来 ' + r.data.wlq_nickname);
      setTimeout(() => location.href = localStorage.getItem('wlq_from') || 'index.html', 900);
    });
  }

  /* ===== 注册 ===== */
  if (regForm) {
    wlq_load_captcha();
    document.getElementById('wlq_captcha-img').onclick = wlq_load_captcha;

    regForm.addEventListener('submit', async e => {
      e.preventDefault();
      const f = regForm;
      const okUser = wlq_set_err(f.username, /^[a-zA-Z0-9_]{3,20}$/.test(f.username.value) ? '' : '用户名3-20位字母数字下划线');
      const okNick = wlq_set_err(f.nickname, f.nickname.value.trim() && f.nickname.value.length <= 12 ? '' : '昵称1-12字');
      const okPwd = wlq_set_err(f.password, f.password.value.length >= 6 ? '' : '密码至少6位');
      const okPwd2 = wlq_set_err(f.password2, f.password2.value === f.password.value ? '' : '两次密码不一致');
      const okCaptcha = wlq_set_err(f.captchaText, f.captchaText.value.trim() ? '' : '请输入验证码');
      if (!(okUser && okNick && okPwd && okPwd2 && okCaptcha)) return;

      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = '注册中…';
      const r = await wlq_api('/api/wlq/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wlq_username: f.username.value, wlq_nickname: f.nickname.value.trim(),
          wlq_password: f.password.value,
          captchaId: wlq_store.get('captchaId'), captchaText: f.captchaText.value
        })
      });
      btn.disabled = false; btn.textContent = '注册';
      if (r.code !== 0) { wlq_load_captcha(); return wlq_toast(r.msg); }
      wlq_toast('注册成功！请登录');
      setTimeout(() => location.href = 'login.html', 900);
    });
  }
});
