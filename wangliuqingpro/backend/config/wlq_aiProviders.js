/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 服务商配置中心。统一从 backend/.env 读取硅基流动与七牛的地址、Key、模型，
 *       供 /api/chat 与 /api/service 按前端下拉框选择的服务商切换调用。
 */

// 服务商元数据：id 为前端传的 provider 值，其余字段指向 .env 中的变量名
const wlq_PROVIDER_META = [
  {
    id: 'siliconflow',
    name: '硅基流动',
    baseUrlEnv: 'SILICONFLOW_BASE_URL',
    baseUrlDefault: 'https://api.siliconflow.cn/v1',
    keyEnv: 'SILICONFLOW_API_KEY',
    modelEnv: 'SILICONFLOW_MODEL',
    modelDefault: 'deepseek-ai/DeepSeek-V4-Flash'
  },
  {
    id: 'qiniu',
    name: '七牛',
    baseUrlEnv: 'QINIU_BASE_URL',
    baseUrlDefault: 'https://api.qnaigc.com/v1',
    keyEnv: 'QINIU_API_KEY',
    modelEnv: 'QINIU_MODEL',
    modelDefault: 'qiniu/conatus-free'
  }
];

// 各页面默认服务商（未传 provider 时使用）
const wlq_DEFAULT_PROVIDERS = { chat: 'siliconflow', service: 'qiniu' };

/**
 * 按 id 读取服务商运行配置（含 Key，仅后端使用，不返回给前端）
 * 返回 null 表示 id 不存在
 */
function wlq_getProvider(wlq_id) {
  const wlq_meta = wlq_PROVIDER_META.find(function (wlq_p) { return wlq_p.id === wlq_id; });
  if (!wlq_meta) return null;
  return {
    id: wlq_meta.id,
    name: wlq_meta.name,
    apiKey: process.env[wlq_meta.keyEnv] || '',
    keyEnv: wlq_meta.keyEnv,
    baseUrl: (process.env[wlq_meta.baseUrlEnv] || wlq_meta.baseUrlDefault).replace(/\/+$/, ''),
    model: process.env[wlq_meta.modelEnv] || wlq_meta.modelDefault
  };
}

/**
 * 供前端下拉框使用的服务商清单（不含 Key）
 * 返回：{ defaults: { chat, service }, providers: [ { id, name, model, configured } ] }
 */
function wlq_listProviders() {
  return {
    defaults: wlq_DEFAULT_PROVIDERS,
    providers: wlq_PROVIDER_META.map(function (wlq_meta) {
      const wlq_p = wlq_getProvider(wlq_meta.id);
      return {
        id: wlq_p.id,
        name: wlq_p.name,
        model: wlq_p.model,
        configured: Boolean(wlq_p.apiKey)
      };
    })
  };
}

module.exports = { wlq_getProvider, wlq_listProviders, wlq_DEFAULT_PROVIDERS };
