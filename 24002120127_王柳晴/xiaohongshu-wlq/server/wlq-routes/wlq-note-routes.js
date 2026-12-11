/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-note-routes.js  笔记路由层（仅 URL→控制器映射）
 * 说明：挂载于 /api/wlq 前缀下，含笔记列表/详情、市集入口、消息、发布笔记、AI 文案
 */
const router = require('express').Router();
const auth = require('../wlq-auth');
const ctrl = require('../wlq-controllers/wlq-note-controller');

router.get('/notes', auth.wlq_user_guard, ctrl.wlq_list_notes);
router.get('/notes/:id', ctrl.wlq_get_note_detail);
router.get('/entries', ctrl.wlq_list_entries);
router.get('/messages', ctrl.wlq_list_messages);
router.post('/notes', auth.wlq_user_guard, ctrl.wlq_create_note);
router.post('/ai/caption', auth.wlq_user_guard, ctrl.wlq_ai_caption);

module.exports = router;
