# 候选测试记录
Node.js 22.16.0，7 个单元测试通过：单条便签与提醒记录、请求身份隔离、时间校验、更新冲突、文档 HTML 转义、授权目录读写边界（仅读取）、跨账户/根目录拒绝、移动记录、版本冲突、重复记录、分页循环。
本地测试使用模拟 Drive API 响应；不连接个人云盘，不涉及真实用户数据。不表示 MCP 已部署或 OAuth 已配置。
本地 Git blob: records.mjs e1ab718d9b1c2eeb2e4184f2123242af529026f1; records.test.mjs 0e38932e1969456368f373e970bb522ef7d92b54; drive-read.mjs bb69f720dcda913954b7977e446777218ed3195f; drive-read.test.mjs 1b35ba2a558dea649cf436cf8b2aaafb7b141878.
限制：沙箱无法访问 npm registry，未安装第三方 SDK，MCP HTTP 集成测试与真实 OAuth/Drive/Render/插件测试未执行。搜索超过 25 秒会明确失败；结果数量及响应字节数有限制。不开放写操作。
