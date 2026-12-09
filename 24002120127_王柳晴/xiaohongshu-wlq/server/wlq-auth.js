/**
 * ============================================================
 * 文件名：wlq-auth.js  认证模块
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * 说明：
 *  1) 密码加密存储：Node 内置 crypto.scrypt + 随机盐（高阶功能①）
 *  2) 图形验证码：随机字符绘制成 SVG 返回（高阶功能②）
 *  3) 会话保持：token 存 sessions 表 + HttpOnly Cookie
 *  4) 后台管理接口拦截中间件 wlqAdminGuard
 * ============================================================
 */
const crypto = require('crypto');
const db = require('./wlq-db');
const config = require('./wlq-config');

/* ---------- 密码加密（scrypt + salt） ---------- */
function wlqHashPassword(pwd) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}
function wlqVerifyPassword(pwd, stored) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(calc));
}

/* ---------- 图形验证码（SVG，4位随机字符） ---------- */
const CAPTCHA_STORE = new Map(); // id -> text，5分钟过期
function wlqMakeCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let text = '';
  for (let i = 0; i < 4; i++) text += chars[crypto.randomInt(chars.length)];
  const id = crypto.randomBytes(8).toString('hex');
  CAPTCHA_STORE.set(id, text);
  setTimeout(() => CAPTCHA_STORE.delete(id), 5 * 60 * 1000);

  // 逐字符绘制 SVG（随机颜色/旋转/干扰线）
  const colors = ['#ff2442', '#4d9bef', '#f5b940', '#34c77b'];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="110" height="40" viewBox="0 0 110 40">`;
  svg += `<rect width="110" height="40" fill="#1c1c1c" rx="6"/>`;
  for (let i = 0; i < 2; i++)
    svg += `<path d="M0 ${8 + i * 20} Q 30 ${Math.random() * 30} 60 ${10 + i * 15} T 110 ${8 + i * 20}" stroke="${colors[i]}" fill="none" stroke-width="1" opacity=".5"/>`;
  [...text].forEach((ch, i) => {
    const x = 16 + i * 24, y = 27 + crypto.randomInt(4), r = (crypto.randomInt(30) - 15);
    svg += `<text x="${x}" y="${y}" font-size="24" font-family="Georgia" fill="${colors[crypto.randomInt(4)]}" transform="rotate(${r} ${x} ${y})">${ch}</text>`;
  });
  svg += `</svg>`;
  return { id, svg, text };
}
function wlqCheckCaptcha(id, input) {
  const t = CAPTCHA_STORE.get(id);
  return !!t && t.toLowerCase() === String(input || '').toLowerCase();
}

/* ---------- 会话管理 ---------- */
function wlqCreateSession(userId, role) {
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO wlq_sessions (token, user_id, role, expire_at) VALUES (?,?,?,?)')
    .run(token, userId, role, Date.now() + config.sessionTtl);
  return token;
}
function wlqGetSession(req) {
  const token = (req.headers.cookie || '').match(/wlq_token=([a-f0-9]+)/)?.[1];
  if (!token) return null;
  const s = db.prepare('SELECT * FROM wlq_sessions WHERE token=?').get(token);
  if (!s || s.expire_at < Date.now()) return null;
  return s;
}

/* ---------- 后台管理拦截中间件（未登录访问管理接口返回401） ---------- */
function wlqAdminGuard(req, res, next) {
  const s = wlqGetSession(req);
  if (!s || s.role !== 'admin') {
    return res.status(401).json({ code: 401, msg: '未登录或登录已过期，请先登录后台', data: null });
  }
  req.wlqSession = s;
  next();
}

/* ---------- 前台登录态中间件（可选登录） ---------- */
function wlqUserGuard(req, res, next) {
  const s = wlqGetSession(req);
  if (s && s.user_id) {
    req.wlqUser = db.prepare('SELECT id, username, nickname, red_id, bio, avatar, follows, fans, likes FROM wlq_users WHERE id=?').get(s.user_id);
  }
  next();
}

module.exports = { wlqHashPassword, wlqVerifyPassword, wlqMakeCaptcha, wlqCheckCaptcha, wlqCreateSession, wlqGetSession, wlqAdminGuard, wlqUserGuard };
