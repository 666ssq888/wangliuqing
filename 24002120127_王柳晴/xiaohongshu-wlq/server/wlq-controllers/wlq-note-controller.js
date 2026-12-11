/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-note-controller.js  笔记控制器层
 * 说明：
 *  解析请求参数 → 调用笔记 service → 用统一响应格式回发；
 *  发布笔记 / AI 文案需登录（wlq_user_guard 注入 req.wlq_user）
 */
const { wlq_ok, wlq_fail } = require('../wlq-response');
const svc = require('../wlq-services/wlq-note-service');

/* [1] 笔记列表（tab/channel/kw/city 搜索 + 分页） */
async function wlq_list_notes(req, res) {
  try {
    const data = svc.wlq_list_notes(req.query);
    wlq_ok(res, data);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [2] 笔记详情 */
async function wlq_get_note_detail(req, res) {
  try {
    const data = svc.wlq_get_note_detail(req.params.id);
    wlq_ok(res, data);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [5] 市集图标入口 */
async function wlq_list_entries(req, res) {
  try {
    wlq_ok(res, svc.wlq_list_entries());
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [6] 消息列表 */
async function wlq_list_messages(req, res) {
  try {
    wlq_ok(res, svc.wlq_list_messages());
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [12] 发布笔记（需登录） */
async function wlq_create_note(req, res) {
  try {
    if (!req.wlq_user) return wlq_fail(res, 401, '请先登录后再发布');
    const data = svc.wlq_create_note(req.wlq_user, req.body);
    wlq_ok(res, data, '发布成功');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [13] LLM 生成文案（需登录，请求体 { topic, type }） */
async function wlq_ai_caption(req, res) {
  try {
    if (!req.wlq_user) return wlq_fail(res, 401, '请先登录');
    const data = await svc.wlq_ai_caption(req.body?.topic, req.body?.type);
    wlq_ok(res, data, 'AI 生成成功');
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

module.exports = { wlq_list_notes, wlq_get_note_detail, wlq_list_entries, wlq_list_messages, wlq_create_note, wlq_ai_caption };
