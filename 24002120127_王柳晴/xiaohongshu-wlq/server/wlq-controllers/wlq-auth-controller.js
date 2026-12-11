/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-auth-controller.js  认证控制器层
 * 说明：
 *  验证码 / 注册 / 登录 / 当前用户 / 退出；
 *  登录成功后由本层 res.setHeader('Set-Cookie', 'wlq_token=...') 写入会话 Cookie
 */
const { wlq_ok, wlq_fail } = require('../wlq-response');
const svc = require('../wlq-services/wlq-auth-service');

/* [7] 图形验证码（响应 data: { id, svg, key }） */
async function wlq_captcha(req, res) {
  try {
    wlq_ok(res, svc.wlq_captcha());
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [8] 注册 */
async function wlq_register(req, res) {
  try {
    const data = svc.wlq_register(req.body);
    wlq_ok(res, data, '注册成功');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [9] 登录（请求体 { wlq_username, wlq_password, role }） */
async function wlq_login(req, res) {
  try {
    const { token, data, msg } = svc.wlq_login(req.body);
    res.setHeader('Set-Cookie', `wlq_token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}`);
    wlq_ok(res, data, msg);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [10] 当前登录用户 */
async function wlq_me(req, res) {
  try {
    if (!req.wlq_user) return wlq_fail(res, 401, '未登录');
    wlq_ok(res, svc.wlq_me(req.wlq_user));
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [11] 退出登录 */
async function wlq_logout(req, res) {
  try {
    svc.wlq_logout(req);
    res.setHeader('Set-Cookie', 'wlq_token=; HttpOnly; Path=/; Max-Age=0');
    wlq_ok(res, null, '已退出');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

module.exports = { wlq_captcha, wlq_register, wlq_login, wlq_me, wlq_logout };
