/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-auth-routes.js  认证路由层（仅 URL→控制器映射）
 * 说明：挂载于 /api/wlq 前缀下，含验证码/注册/登录/当前用户/退出
 */
const router = require('express').Router();
const auth = require('../wlq-auth');
const ctrl = require('../wlq-controllers/wlq-auth-controller');

router.get('/auth/captcha', ctrl.wlq_captcha);
router.post('/auth/register', ctrl.wlq_register);
router.post('/auth/login', ctrl.wlq_login);
router.get('/auth/me', auth.wlq_user_guard, ctrl.wlq_me);
router.post('/auth/logout', ctrl.wlq_logout);

module.exports = router;
