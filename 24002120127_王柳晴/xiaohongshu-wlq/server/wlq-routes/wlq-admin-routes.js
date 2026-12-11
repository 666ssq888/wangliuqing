/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-admin-routes.js  后台管理路由层（仅 URL→控制器映射）
 * 说明：
 *  挂载于 /api/wlq 前缀下；/admin/stats 精确路径必须注册在 /admin/:entity 之前；
 *  全部经 wlq_admin_guard 拦截（未登录 401）
 */
const router = require('express').Router();
const auth = require('../wlq-auth');
const ctrl = require('../wlq-controllers/wlq-admin-controller');

/* 仪表盘统计（须在 :entity 之前注册） */
router.get('/admin/stats', auth.wlq_admin_guard, ctrl.wlq_admin_stats);

/* 实体 CRUD */
router.get('/admin/:entity', auth.wlq_admin_guard, ctrl.wlq_admin_list);
router.get('/admin/:entity/:id', auth.wlq_admin_guard, ctrl.wlq_admin_detail);
router.post('/admin/:entity', auth.wlq_admin_guard, ctrl.wlq_admin_create);
router.put('/admin/:entity/:id', auth.wlq_admin_guard, ctrl.wlq_admin_update);
router.delete('/admin/:entity/:id', auth.wlq_admin_guard, ctrl.wlq_admin_delete);

module.exports = router;
