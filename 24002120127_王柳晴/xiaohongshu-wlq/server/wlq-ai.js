/**
 * ============================================================
 * 文件名：wlq-ai.js  LLM 大模型调用模块
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * 说明：
 *  调用目的：在「发布笔记」页为用户提供"AI 生成笔记标题和文案"能力，
 *            用户输入主题关键词（如"冬日穿搭"），返回小红书风格文案。
 *  实现方式：服务端调用七牛云 OpenAI 兼容接口（chat/completions），
 *            Key 配置在 server/wlq-config.js，不暴露到前端。
 *  使用效果：见 agents.md「LLM 调用说明」章节及实际运行截图。
 * ============================================================
 */
const config = require('./wlq-config');

async function wlqAIGenerateCaption(topic, type = 'note') {
  const { baseUrl, apiKey, model, timeoutMs } = config.llm;
  if (!apiKey || apiKey.startsWith('在此填入')) {
    throw new Error('尚未配置 LLM API Key，请在 server/wlq-config.js 中填入七牛云 Key');
  }

  const sysMap = {
    note: '你是小红书爆款文案写手。根据用户给的主题，输出一条笔记文案，第一行是不超过20字的标题（可加1-2个emoji），空一行后是正文（60-120字，口语化、带话题标签#），不要任何解释。',
    reply: '你是小红书笔记下的暖心评论机器人，根据笔记内容写一条15-30字的友好评论，口语化，可以带1个emoji，不要解释。'
  };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: sysMap[type] || sysMap.note },
          { role: 'user', content: `请围绕主题「${String(topic || '日常生活').slice(0, 200)}」写一条笔记文案，所有内容必须紧扣该主题。` }
        ],
        temperature: 0.8,
        max_tokens: 400
      }),
      signal: ctrl.signal
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`LLM接口错误 ${resp.status}: ${errText.slice(0, 200)}`);
    }
    const json = await resp.json();
    const text = json?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('LLM 未返回内容');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { wlqAIGenerateCaption };
