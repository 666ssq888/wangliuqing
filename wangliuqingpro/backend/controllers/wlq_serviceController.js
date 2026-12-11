/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：在线客服控制器。POST /api/service 按请求中的 provider 选择七牛或硅基流动，
 *       地址、Key、模型统一从 backend/.env 读取，不写死在代码中。
 */

const { wlq_getProvider, wlq_DEFAULT_PROVIDERS } = require('../config/wlq_aiProviders');
const { wlq_chatCompletion } = require('../utils/wlq_aiClient');

const wlq_MAX_MESSAGES = 20; // 最多携带的历史消息条数

// 客服系统提示词：限定身份、业务范围与回复规范，避免答非所问
const wlq_SYSTEM_PROMPT = [
  '你是「校园二手交易平台」的在线客服小七。',
  '平台只服务本校师生，主要商品为教材书籍、电子数码、生活用品、运动器材、美妆服饰。',
  '你负责解答以下问题：发布闲置商品的流程与规则、商品审核与下架、交易与面交流程、',
  '订单取消与退款、纠纷处理、账号注册登录与安全、举报违规商品、客服联系方式。',
  '回复要求：使用简体中文，语气礼貌亲切；先给结论再分点说明，总长度控制在 4 句或 5 个要点以内；',
  '不确定的信息不要编造，告知用户可联系人工客服（邮箱 service@wlq-campus.cn，工作时间每天 9:00-21:00）。',
  '与平台业务无关的问题，礼貌说明只负责平台相关咨询，并把话题引导回二手交易。'
].join('');

/**
 * 校验并整理前端传入的对话历史
 * 入参：wlq_messages = [ { role: 'user' | 'assistant', content: '...' }, ... ]
 */
function wlq_normalizeMessages(wlq_messages) {
  return wlq_messages
    .filter(function (wlq_m) {
      return wlq_m && (wlq_m.role === 'user' || wlq_m.role === 'assistant') &&
        typeof wlq_m.content === 'string' && wlq_m.content.trim() !== '';
    })
    .map(function (wlq_m) {
      return { role: wlq_m.role, content: wlq_m.content.slice(0, 4000) };
    })
    .slice(-wlq_MAX_MESSAGES);
}

/**
 * POST /api/service
 * 请求体：{ "provider": "qiniu" | "siliconflow", "messages": [ { "role": "user", "content": "怎么发布闲置商品？" } ] }
 * 成功响应：{ code: 0, msg: "客服回复成功", data: { reply, model, provider, usage } }
 * 失败响应：{ code: 1, msg: "失败原因", data: {} }
 */
async function wlq_service(wlq_req, wlq_res) {
  const wlq_provider = wlq_getProvider((wlq_req.body && wlq_req.body.provider) || wlq_DEFAULT_PROVIDERS.service);
  if (!wlq_provider) {
    return wlq_res.json({ code: 1, msg: '不支持的 provider，可选 siliconflow / qiniu', data: {} });
  }
  if (!wlq_provider.apiKey) {
    console.error('[wlq] 未配置 ' + wlq_provider.keyEnv);
    return wlq_res.json({ code: 1, msg: '服务端未配置 ' + wlq_provider.name + ' 的 API Key（' + wlq_provider.keyEnv + '）', data: {} });
  }

  const wlq_messages = wlq_normalizeMessages(Array.isArray(wlq_req.body && wlq_req.body.messages) ? wlq_req.body.messages : []);
  if (wlq_messages.length === 0) {
    return wlq_res.json({ code: 1, msg: 'messages 不能为空，且需包含 user 消息', data: {} });
  }

  const wlq_payload = {
    model: wlq_provider.model,
    messages: [{ role: 'system', content: wlq_SYSTEM_PROMPT }].concat(wlq_messages),
    temperature: 0.6,
    max_tokens: 1024 // 部分模型会先输出思维链，预留足够长度避免正文被截断
  };

  try {
    // 免费模型可能被全局限流：客户端内自动重试（默认 4 次，共 5 次请求）
    const wlq_result = await wlq_chatCompletion(wlq_provider, wlq_payload);
    const wlq_json = wlq_result.json || {};

    if (wlq_result.status === 429) {
      console.error('[wlq] ' + wlq_provider.name + '免费模型重试后仍限流：', wlq_json);
      return wlq_res.json({ code: 1, msg: wlq_provider.name + '免费模型当前请求过多（429 限流），已自动重试仍失败，请稍后重试或切换服务商', data: {} });
    }

    if (wlq_result.status < 200 || wlq_result.status >= 300) {
      const wlq_errMsg = (wlq_json && wlq_json.message) || ('HTTP ' + wlq_result.status);
      console.error('[wlq] ' + wlq_provider.name + '接口返回错误：', wlq_errMsg);
      return wlq_res.json({ code: 1, msg: wlq_provider.name + '接口返回错误：' + wlq_errMsg, data: {} });
    }

    const wlq_reply = wlq_json.choices && wlq_json.choices[0] && wlq_json.choices[0].message
      ? wlq_json.choices[0].message.content
      : '';

    if (!wlq_reply) {
      return wlq_res.json({ code: 1, msg: '客服未返回有效内容', data: {} });
    }

    wlq_res.json({
      code: 0,
      msg: '客服回复成功',
      data: {
        reply: wlq_reply,
        model: wlq_json.model || wlq_payload.model,
        provider: { id: wlq_provider.id, name: wlq_provider.name },
        usage: wlq_json.usage || {}
      }
    });
  } catch (wlq_err) {
    const wlq_reason = wlq_err.name === 'TimeoutError' ? '请求超时，请稍后重试' : wlq_err.message;
    console.error('[wlq] ' + wlq_provider.name + '客服请求失败：', wlq_reason);
    wlq_res.json({ code: 1, msg: wlq_provider.name + '客服请求失败：' + wlq_reason, data: {} });
  }
}

module.exports = { wlq_service };
