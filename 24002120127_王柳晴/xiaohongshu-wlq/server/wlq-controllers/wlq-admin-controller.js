/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-admin-controller.js  后台管理控制器层
 * 说明：
 *  仪表盘统计 / notes|goods|users 三实体通用 CRUD；
 *  登录态由路由层 wlq_admin_guard 拦截（未登录 401）
 */
const { wlq_ok, wlq_fail } = require('../wlq-response');
const svc = require('../wlq-services/wlq-admin-service');

/* [15] 仪表盘统计 */
async function wlq_admin_stats(req, res) {
  try {
    wlq_ok(res, svc.wlq_admin_stats());
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [14] 实体列表（kw 搜索 + 分页） */
async function wlq_admin_list(req, res) {
  try {
    const data = svc.wlq_admin_list(req.params.entity, req.query);
    wlq_ok(res, data);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [14] 实体详情 */
async function wlq_admin_detail(req, res) {
  try {
    const data = svc.wlq_admin_detail(req.params.entity, req.params.id);
    wlq_ok(res, data);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [14] 实体新增 */
async function wlq_admin_create(req, res) {
  try {
    const data = svc.wlq_admin_create(req.params.entity, req.body);
    wlq_ok(res, data, '新增成功');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [14] 实体修改 */
async function wlq_admin_update(req, res) {
  try {
    const data = svc.wlq_admin_update(req.params.entity, req.params.id, req.body);
    wlq_ok(res, data, '修改成功');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [14] 实体删除 */
async function wlq_admin_delete(req, res) {
  try {
    svc.wlq_admin_delete(req.params.entity, req.params.id);
    wlq_ok(res, null, '删除成功');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

module.exports = { wlq_admin_stats, wlq_admin_list, wlq_admin_detail, wlq_admin_create, wlq_admin_update, wlq_admin_delete };
