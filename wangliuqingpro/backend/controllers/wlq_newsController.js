/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：新闻控制器。GET /api/news 返回全部新闻，按发布时间倒序。
 */
const wlq_pool = require('../models/wlq_db');

/**
 * GET /api/news
 * 成功响应：{ code: 0, msg: "查询成功", data: [ { id, title, summary, content, source, publish_time, cover_img }, ... ] }
 * 失败响应：{ code: 1, msg: "查询失败：xxx", data: [] }
 */
async function wlq_newsList(wlq_req, wlq_res) {
  try {
    const [wlq_rows] = await wlq_pool.query(
      'SELECT id, title, summary, content, source, publish_time, cover_img FROM wlq_news ORDER BY publish_time DESC'
    );
    wlq_res.json({ code: 0, msg: '查询成功', data: wlq_rows });
  } catch (wlq_err) {
    console.error('[wlq] 新闻查询失败：', wlq_err.message);
    wlq_res.json({ code: 1, msg: '查询失败：' + wlq_err.message, data: [] });
  }
}

module.exports = { wlq_newsList };
