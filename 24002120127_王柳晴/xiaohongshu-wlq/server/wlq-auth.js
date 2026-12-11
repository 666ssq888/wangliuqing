/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-auth.js  认证模块
 * 说明：
 *  1) 密码加密存储：Node 内置 crypto.scrypt + 随机盐（高阶功能①）
 *  2) 图形验证码：随机字符绘制成 SVG 返回（高阶功能②）
 *  3) 会话保持：token 存 wlq_sessions 表 + HttpOnly Cookie
 *  4) 后台管理接口拦截中间件 wlq_admin_guard
 */
const crypto = require('crypto');
const db = require('./wlq-db');
const config = require('./wlq-config');

/* ---------- 密码加密（scrypt + salt） ---------- */
function wlq_hash_password(pwd) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}
function wlq_verify_password(pwd, stored) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(calc));
}

/* ---------- 图形验证码（SVG，4位随机字符） ---------- */
const wlq_captcha_store = new Map(); // id -> text，5分钟过期
function wlq_make_captcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let text = '';
  for (let i = 0; i < 4; i++) text += chars[crypto.randomInt(chars.length)];
  const id = crypto.randomBytes(8).toString('hex');
  wlq_captcha_store.set(id, text);
  setTimeout(() => wlq_captcha_store.delete(id), 5 * 60 * 1000);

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
function wlq_check_captcha(id, input) {
  const t = wlq_captcha_store.get(id);
  return !!t && t.toLowerCase() === String(input || '').toLowerCase();
}

/* ---------- 会话管理 ---------- */
function wlq_create_session(userId, role) {
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO wlq_sessions (wlq_token, wlq_user_id, wlq_role, wlq_expire_at) VALUES (?,?,?,?)')
    .run(token, userId, role, Date.now() + config.sessionTtl);
  return token;
}
function wlq_get_session(req) {
  const token = (req.headers.cookie || '').match(/wlq_token=([a-f0-9]+)/)?.[1];
  if (!token) return null;
  const s = db.prepare('SELECT * FROM wlq_sessions WHERE wlq_token=?').get(token);
  if (!s || s.wlq_expire_at < Date.now()) return null;
  return s;
}

/* ---------- 后台管理拦截中间件（未登录访问管理接口返回401） ---------- */
function wlq_admin_guard(req, res, next) {
  const s = wlq_get_session(req);
  if (!s || s.wlq_role !== 'admin') {
    return res.status(401).json({ code: 401, msg: '未登录或登录已过期，请先登录后台', data: null });
  }
  req.wlq_session = s;
  next();
}

/* ---------- 前台登录态中间件（可选登录） ---------- */
function wlq_user_guard(req, res, next) {
  const s = wlq_get_session(req);
  if (s && s.wlq_user_id) {
    req.wlq_user = db.prepare('SELECT id, wlq_username, wlq_nickname, wlq_red_id, wlq_bio, wlq_avatar, wlq_follows, wlq_fans, wlq_likes FROM wlq_users WHERE id=?').get(s.wlq_user_id);
  }
  next();
}

module.exports = { wlq_hash_password, wlq_verify_password, wlq_make_captcha, wlq_check_captcha, wlq_create_session, wlq_get_session, wlq_admin_guard, wlq_user_guard };
