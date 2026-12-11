/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：图文列表控制器。GET /api/gallery 返回全部图文数据，按创建时间倒序。
 */
const wlq_pool = require('../models/wlq_db');

/**
 * GET /api/gallery
 * 成功响应：{ code: 0, msg: "查询成功", data: [ { id, title, description, img_url, category, create_time }, ... ] }
 * 失败响应：{ code: 1, msg: "查询失败：xxx", data: [] }
 */
async function wlq_galleryList(wlq_req, wlq_res) {
  try {
    const [wlq_rows] = await wlq_pool.query(
      'SELECT id, title, description, img_url, category, create_time FROM wlq_gallery ORDER BY create_time DESC'
    );
    wlq_res.json({ code: 0, msg: '查询成功', data: wlq_rows });
  } catch (wlq_err) {
    console.error('[wlq] 图文查询失败：', wlq_err.message);
    wlq_res.json({ code: 1, msg: '查询失败：' + wlq_err.message, data: [] });
  }
}

module.exports = { wlq_galleryList };
