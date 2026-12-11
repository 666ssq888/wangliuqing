/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：健康检查控制器，返回统一 JSON 格式。
 */

/**
 * GET /api/wlq_health
 * 响应：{ code: 0, msg: '服务正常', data: {...} }
 */
function wlq_health(wlq_req, wlq_res) {
  wlq_res.json({
    code: 0,
    msg: '服务正常',
    data: {
      author: 'wlq',
      student_id: '24002120127',
      port: 8127,
      time: new Date().toISOString()
    }
  });
}

module.exports = { wlq_health };
