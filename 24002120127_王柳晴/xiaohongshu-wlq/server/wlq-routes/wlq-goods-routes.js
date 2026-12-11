/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-goods-routes.js  商品路由层（仅 URL→控制器映射）
 * 说明：挂载于 /api/wlq 前缀下，含商品列表与商品详情
 */
const router = require('express').Router();
const ctrl = require('../wlq-controllers/wlq-goods-controller');

router.get('/goods', ctrl.wlq_list_goods);
router.get('/goods/:id', ctrl.wlq_get_goods_detail);

module.exports = router;
