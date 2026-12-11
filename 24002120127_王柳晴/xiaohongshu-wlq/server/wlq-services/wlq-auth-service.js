/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-auth-service.js  认证业务逻辑层（持有 SQL）
 * 说明：
 *  图形验证码 / 注册（scrypt 加密 + 验证码校验）/ 登录（管理员 + 用户双分支）/
 *  当前登录用户 / 退出登录（删除会话）
 *  约定：成功返回数据对象；业务失败抛出 { status, message } 错误对象；
 *        登录成功返回 { token, data, msg }，Set-Cookie 由 controller 负责
 */
const db = require('../wlq-db');
const config = require('../wlq-config');
const auth = require('../wlq-auth');

/* 图形验证码：返回 { id, svg, key } */
function wlq_captcha() {
  const { id, svg, text } = auth.wlq_make_captcha();
  return { id, svg, key: Buffer.from(text).toString('base64') };
}

/* 注册 */
function wlq_register(body) {
  const { wlq_username, wlq_nickname, wlq_password, captchaId, captchaText } = body || {};
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(wlq_username || '')) throw { status: 400, message: '用户名须为3-20位字母数字下划线' };
  if (!wlq_nickname || wlq_nickname.length > 12) throw { status: 400, message: '昵称不能为空且不超过12字' };
  if (!wlq_password || wlq_password.length < 6) throw { status: 400, message: '密码至少6位' };
  if (!auth.wlq_check_captcha(captchaId, captchaText)) throw { status: 400, message: '图形验证码错误' };

  const exists = db.prepare('SELECT id FROM wlq_users WHERE wlq_username=?').get(wlq_username);
  if (exists) throw { status: 400, message: '用户名已被注册' };

  const info = db.prepare(
    `INSERT INTO wlq_users (wlq_username, wlq_nickname, wlq_password, wlq_red_id, wlq_bio, wlq_avatar)
     VALUES (?,?,?,?,?,?)`)
    .run(wlq_username, wlq_nickname, auth.wlq_hash_password(wlq_password),
      String(24002120127 + Math.floor(Math.random() * 10000)),
      '这个人很懒，什么都没有留下～', '/assets/img/a1.jpg');
  return { id: info.lastInsertRowid, wlq_username };
}

/* 登录（role=admin 走后台管理员分支，否则普通用户） */
function wlq_login(body) {
  const { wlq_username, wlq_password, role } = body || {};

  // 后台管理员登录
  if (role === 'admin') {
    if (wlq_username === config.admin.username && wlq_password === config.admin.password) {
      const token = auth.wlq_create_session(0, 'admin');
      return { token, data: { wlq_username, role: 'admin' }, msg: '后台登录成功' };
    }
    throw { status: 401, message: '管理员账号或密码错误' };
  }

  const user = db.prepare('SELECT * FROM wlq_users WHERE wlq_username=?').get(wlq_username || '');
  if (!user || user.wlq_password === 'PENDING' || !auth.wlq_verify_password(wlq_password || '', user.wlq_password)) {
    throw { status: 401, message: '用户名或密码错误' };
  }
  const token = auth.wlq_create_session(user.id, 'user');
  return {
    token,
    data: { id: user.id, wlq_username: user.wlq_username, wlq_nickname: user.wlq_nickname, wlq_avatar: user.wlq_avatar },
    msg: '登录成功'
  };
}

/* 当前登录用户（登录态由 controller 校验后传入） */
function wlq_me(user) {
  return user;
}

/* 退出登录：删除服务端会话（清除 Cookie 由 controller 负责） */
function wlq_logout(req) {
  const s = auth.wlq_get_session(req);
  if (s) db.prepare('DELETE FROM wlq_sessions WHERE wlq_token=?').run(s.wlq_token);
  return null;
}

module.exports = { wlq_captcha, wlq_register, wlq_login, wlq_me, wlq_logout };
