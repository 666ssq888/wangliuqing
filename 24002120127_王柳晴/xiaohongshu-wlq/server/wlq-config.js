/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-config.js  全局配置
 * 说明：项目全局配置（端口 / 数据库路径 / LLM 密钥 / 管理员账号）
 *       七牛云 LLM 使用 OpenAI 兼容接口，Key 在此处填入即可真实调用
 */

module.exports = {
  // 服务端口
  port: 8127,

  // SQLite 数据库文件路径（相对项目根）
  dbFile: 'data/wlq.db',

  // ---- LLM 配置（七牛云，OpenAI 兼容接口）----
  llm: {
    // 七牛云 AI 大模型推理 OpenAI 兼容地址
    baseUrl: 'https://api.qnaigc.com/v1',
    model: 'deepseek/deepseek-v4-flash',   // 七牛云可用模型（原 deepseek-v3 已下线）
    apiKey: 'sk-20f17b51798e809f37e2467e53b34b334a83867456f5eb48be8b01dbec887960', // 王柳晴的七牛云 Key
    timeoutMs: 20000
  },

  // ---- 后台管理员（登录后台管理页使用）----
  admin: {
    username: 'wlq',
    password: '24002120127'
  },

  // 会话有效期（毫秒）：7 天
  sessionTtl: 7 * 24 * 3600 * 1000
};
