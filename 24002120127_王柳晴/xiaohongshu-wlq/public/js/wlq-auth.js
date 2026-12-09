/**
 * ============================================================
 * 文件名：wlq-auth.js（前端）  登录/注册页逻辑
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * JS效果：表单校验（正则逐项校验+错误提示）、图形验证码、登录态保持
 * ============================================================ */

/* ---------- 错误提示辅助 ---------- */
function wlqSetErr(input, msg) {
  const em = input.closest('label').querySelector('.wlq-err');
  em.textContent = msg || '';
  input.classList.toggle('wlq-invalid', !!msg);
  return !msg;
}

/* ---------- 图形验证码加载与刷新 ---------- */
async function wlqLoadCaptcha() {
  const r = await wlqApi('/api/wlq/auth/captcha');
  if (r.code !== 0) return null;
  document.getElementById('wlq-captcha-img').src =
    'data:image/svg+xml;utf8,' + encodeURIComponent(r.data.svg);
  wlqStore.set('captchaId', r.data.id);
  return r.data.id;
}

/* ---------- 页面初始化 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('wlq-login-form');
  const regForm = document.getElementById('wlq-register-form');

  /* ===== 登录 ===== */
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const f = loginForm;
      const okUser = wlqSetErr(f.username, /^[a-zA-Z0-9_]{3,20}$/.test(f.username.value) ? '' : '用户名3-20位字母数字下划线');
      const okPwd = wlqSetErr(f.password, f.password.value.length >= 6 ? '' : '密码至少6位');
      if (!okUser || !okPwd) return;

      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = '登录中…';
      const r = await wlqApi('/api/wlq/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: f.username.value, password: f.password.value })
      });
      btn.disabled = false; btn.textContent = '登录';
      if (r.code !== 0) return wlqToast(r.msg);
      wlqStore.set('user', r.data);
      wlqToast('登录成功，欢迎回来 ' + r.data.nickname);
      setTimeout(() => location.href = localStorage.getItem('wlq_from') || 'index.html', 900);
    });
  }

  /* ===== 注册 ===== */
  if (regForm) {
    wlqLoadCaptcha();
    document.getElementById('wlq-captcha-img').onclick = wlqLoadCaptcha;

    regForm.addEventListener('submit', async e => {
      e.preventDefault();
      const f = regForm;
      const okUser = wlqSetErr(f.username, /^[a-zA-Z0-9_]{3,20}$/.test(f.username.value) ? '' : '用户名3-20位字母数字下划线');
      const okNick = wlqSetErr(f.nickname, f.nickname.value.trim() && f.nickname.value.length <= 12 ? '' : '昵称1-12字');
      const okPwd = wlqSetErr(f.password, f.password.value.length >= 6 ? '' : '密码至少6位');
      const okPwd2 = wlqSetErr(f.password2, f.password2.value === f.password.value ? '' : '两次密码不一致');
      const okCaptcha = wlqSetErr(f.captchaText, f.captchaText.value.trim() ? '' : '请输入验证码');
      if (!(okUser && okNick && okPwd && okPwd2 && okCaptcha)) return;

      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = '注册中…';
      const r = await wlqApi('/api/wlq/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: f.username.value, nickname: f.nickname.value.trim(),
          password: f.password.value,
          captchaId: wlqStore.get('captchaId'), captchaText: f.captchaText.value
        })
      });
      btn.disabled = false; btn.textContent = '注册';
      if (r.code !== 0) { wlqLoadCaptcha(); return wlqToast(r.msg); }
      wlqToast('注册成功！请登录');
      setTimeout(() => location.href = 'login.html', 900);
    });
  }
});
