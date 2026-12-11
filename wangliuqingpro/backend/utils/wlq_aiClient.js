/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 请求客户端。统一封装向 OpenAI 兼容接口发送 chat/completions 请求，
 *       对免费模型常见的 429 全局限流做自动重试（退避等待），供 chat / service 控制器复用。
 */

/**
 * 调用服务商的 chat/completions
 * 入参：wlq_provider = { name, baseUrl, apiKey, model }
 *       wlq_payload  = 请求体
 *       wlq_retryTimes = 429 时的额外重试次数（默认 4 次，共 5 次请求）
 * 返回：{ status, json }
 */
async function wlq_chatCompletion(wlq_provider, wlq_payload, wlq_retryTimes) {
  const wlq_maxAttempts = (wlq_retryTimes === undefined ? 4 : wlq_retryTimes) + 1;
  let wlq_last = { status: 0, json: null };

  for (let wlq_i = 0; wlq_i < wlq_maxAttempts; wlq_i++) {
    const wlq_resp = await fetch(wlq_provider.baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + wlq_provider.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(wlq_payload),
      signal: AbortSignal.timeout(60000) // 单次请求超时 60 秒
    });

    const wlq_json = await wlq_resp.json();
    wlq_last = { status: wlq_resp.status, json: wlq_json };

    if (wlq_resp.status !== 429) return wlq_last;

    // 429：免费模型被全局限流，等待后重试
    if (wlq_i < wlq_maxAttempts - 1) {
      const wlq_wait = 2000 * (wlq_i + 1);
      console.warn('[wlq] ' + wlq_provider.name + ' 429 限流，' + wlq_wait + 'ms 后第 ' + (wlq_i + 1) + ' 次重试');
      await new Promise(function (wlq_resolve) { setTimeout(wlq_resolve, wlq_wait); });
    }
  }

  return wlq_last;
}

module.exports = { wlq_chatCompletion };
