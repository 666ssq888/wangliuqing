# wlq 接口记录（追加写入，禁止覆盖）

接口路径：/api/wlq_health | HTTP 方法：GET | 请求参数：无 |
响应格式：{ "code": 0, "msg": "服务正常", "data": { "author": "wlq", "student_id": "24002120127", "port": 8127, "time": "ISO时间" } } | 修改时间：2026-11-20

接口路径：/api/db-test | HTTP 方法：POST | 请求参数（JSON）：{ "wlq_user": "root", "wlq_password": "******" } |
响应格式（成功）：{ "code": 0, "msg": "数据库连接成功", "data": { "wlq_version": "8.0.30" } } |
响应格式（失败）：{ "code": 1, "msg": "数据库连接失败：Access denied for user 'root'@'localhost' (using password: YES)", "data": {} } |
说明：用户名密码由前端表单提交，主机/端口从 backend/.env 读取（DB_HOST/DB_PORT），凭据不写死 | 修改时间：2026-11-20

接口路径：/api/news | HTTP 方法：GET | 请求参数：无 |
响应格式（成功）：{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "title": "我国成功发射通信技术试验卫星十二号", "summary": "……", "content": "……", "source": "新华社", "publish_time": "2026-11-18T01:30:00.000Z", "cover_img": "https://…" } ] }（data 为全部新闻，按 publish_time 倒序）|
响应格式（失败）：{ "code": 1, "msg": "查询失败：xxx", "data": [] } |
说明：数据来自 MySQL wlq_db.wlq_news 表（8 条科技新闻测试数据） | 修改时间：2026-11-20

接口路径：/api/gallery | HTTP 方法：GET | 请求参数：无 |
响应格式（成功）：{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "title": "海边的日落延时", "description": "……", "img_url": "https://picsum.photos/seed/wlqg1/640/480", "category": "摄影", "create_time": "2026-11-18T10:30:00.000Z" } ] }（data 为全部图文，按 create_time 倒序）|
响应格式（失败）：{ "code": 1, "msg": "查询失败：xxx", "data": [] } |
说明：数据来自 MySQL wlq_db.wlq_gallery 表（8 条图文测试数据） | 修改时间：2026-11-20


接口路径：/api/chat | HTTP 方法：POST | 请求参数（JSON）：{ "messages": [ { "role": "user", "content": "你好，请介绍一下你自己" } ] }（role 取 user / assistant，最多携带最近 30 条，单条不超过 4000 字） |
响应格式（成功）：{ "code": 0, "msg": "对话成功", "data": { "reply": "你好，我是……", "model": "Qwen/Qwen2.5-7B-Instruct", "usage": { "prompt_tokens": 35, "completion_tokens": 20, "total_tokens": 55 } } } |
响应格式（失败）：{ "code": 1, "msg": "AI 聊天请求失败：xxx", "data": {} } |
说明：后端代理调用硅基流动 https://api.siliconflow.cn/v1/chat/completions，API Key 与模型名从 backend/.env 的 SILICONFLOW_API_KEY、SILICONFLOW_MODEL 读取，请求超时 60 秒 | 修改时间：2026-11-25


接口路径：/api/chat | HTTP 方法：POST | 请求参数（JSON）：{ "messages": [ { "role": "user", "content": "你好" } ] } |
响应格式（成功）：{ "code": 0, "msg": "对话成功", "data": { "reply": "……", "model": "deepseek-ai/DeepSeek-V4-Flash", "usage": { "total_tokens": 193 } } } |
说明：接口地址改为读取 backend/.env 的 SILICONFLOW_BASE_URL（https://api.siliconflow.cn/v1）+ /chat/completions，默认模型改为 deepseek-ai/DeepSeek-V4-Flash，max_tokens 提升至 2048（该模型含思维链输出） | 修改时间：2026-11-25


接口路径：/api/service | HTTP 方法：POST | 请求参数（JSON）：{ "messages": [ { "role": "user", "content": "怎么发布闲置商品？" } ] }（role 取 user / assistant，最多携带最近 20 条，单条不超过 4000 字） |
响应格式（成功）：{ "code": 0, "msg": "客服回复成功", "data": { "reply": "您好，发布闲置商品很简单：……", "model": "qiniu/conatus-free", "usage": { "total_tokens": 154 } } } |
响应格式（失败）：{ "code": 1, "msg": "在线客服请求失败：xxx", "data": {} } |
说明：后端代理调用七牛云 AI 兼容接口，地址由 backend/.env 的 QINIU_BASE_URL（https://api.qnaigc.com/v1）拼接 /chat/completions，API Key 与模型名读取 QINIU_API_KEY、QINIU_MODEL；系统提示词限定为校园二手交易平台客服（发布、交易、退款、账号、举报等业务），请求超时 60 秒 | 修改时间：2026-11-25


接口路径：/api/chat（改造为「中华美食街在线客服」）| HTTP 方法：POST | 请求参数（JSON）：{ "messages": [ { "role": "user", "content": "你们几点关门？" } ] } |
响应格式（成功）：{ "code": 0, "msg": "对话成功", "data": { "reply": "您好，我们每天10:00开门，22:00打烊，21:30停止点餐哦～", "model": "deepseek-ai/DeepSeek-V4-Flash", "usage": { "total_tokens": 514 } } } |
说明：system 提示词限定客服「小味」只回答营业时间 / 招牌菜 / 配送范围三类问题，内置固定知识库；其余问题（下单、优惠、发票、投诉、写代码、写诗、闲聊等）只回复固定留言引导话术；temperature 下调至 0.3 减少自由发挥 | 修改时间：2026-11-25


接口路径：/api/ai-providers | HTTP 方法：GET | 请求参数：无 |
响应格式（成功）：{ "code": 0, "msg": "查询成功", "data": { "defaults": { "chat": "siliconflow", "service": "qiniu" }, "providers": [ { "id": "siliconflow", "name": "硅基流动", "model": "deepseek-ai/DeepSeek-V4-Flash", "configured": true }, { "id": "qiniu", "name": "七牛", "model": "qiniu/conatus-free", "configured": true } ] } } |
说明：返回下拉框可选服务商与各页面默认项，不含 API Key；配置集中在 backend/config/wlq_aiProviders.js，仍从 .env 读取 | 修改时间：2026-11-25

接口路径：/api/chat 与 /api/service（新增 provider 参数）| HTTP 方法：POST | 请求参数（JSON）：{ "provider": "siliconflow" 或 "qiniu", "messages": [ { "role": "user", "content": "你们几点关门？" } ] } |
响应格式（成功）：{ "code": 0, "msg": "对话成功", "data": { "reply": "……", "model": "qiniu/conatus-free", "provider": { "id": "qiniu", "name": "七牛" }, "usage": {…} } } |
说明：不传 provider 时使用默认值（chat=siliconflow，service=qiniu）；七牛免费模型 conatus-free 存在全局限流，后端对 429 自动重试 4 次（共 5 次请求，退避 2/4/6/8 秒），仍失败返回“免费模型当前请求过多（429 限流）”提示 | 修改时间：2026-11-25

