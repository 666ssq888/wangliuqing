/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-goods-controller.js  商品控制器层
 * 说明：解析请求参数 → 调用商品 service → 用统一响应格式回发
 */
const { wlq_ok, wlq_fail } = require('../wlq-response');
const svc = require('../wlq-services/wlq-goods-service');

/* [3] 商品列表（channel/kw 搜索 + 分页） */
async function wlq_list_goods(req, res) {
  try {
    const data = svc.wlq_list_goods(req.query);
    wlq_ok(res, data);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

/* [4] 商品详情 */
async function wlq_get_goods_detail(req, res) {
  try {
    const data = svc.wlq_get_goods_detail(req.params.id);
    wlq_ok(res, data);
  } catch (e) {
    wlq_fail(res, e.status || 500, e.message);
  }
}

module.exports = { wlq_list_goods, wlq_get_goods_detail };
