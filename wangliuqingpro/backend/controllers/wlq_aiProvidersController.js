/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 服务商清单控制器。GET /api/ai-providers 返回可选服务商与各页面默认项，供前端下拉框渲染。
 */
const { wlq_listProviders } = require('../config/wlq_aiProviders');

/**
 * GET /api/ai-providers
 * 成功响应：{ code: 0, msg: "查询成功", data: { defaults: { chat: "siliconflow", service: "qiniu" },
 *   providers: [ { id, name, model, configured } ] } }
 */
function wlq_aiProviders(wlq_req, wlq_res) {
  try {
    wlq_res.json({ code: 0, msg: '查询成功', data: wlq_listProviders() });
  } catch (wlq_err) {
    console.error('[wlq] 服务商清单查询失败：', wlq_err.message);
    wlq_res.json({ code: 1, msg: '服务商清单查询失败：' + wlq_err.message, data: {} });
  }
}

module.exports = { wlq_aiProviders };
