# Goldy Apps AI Gateway
候选接入版本：20261217-1807（Australia/Hobart）
状态：接口设计，未部署、未授权、未连接 ChatGPT，不代表任何数据写入成功。
正式归属：Goldy Apps 官网总仓库，不另建仓库。遵守根目录唯一通用规则本。

## 架构
官网 GitHub Pages 保留静态站点及统一账号入口；独立服务端运行目录为 ai-gateway/，部署目标拟为 Render Web Service。正式服务 URL 必须由真实部署返回；不能将 GitHub Pages 或现有英语 launch-service 当作 MCP 服务。官网首页及其他 App 不增加未经批准的按钮或文案。

所有应用共用一个 MCP 网关与 Goldy Account（Firebase 项目 goldy-apps-account）；按应用、操作、账户分别授权，默认拒绝。不能以统一账号登录替代 Google Drive 或其他业务数据授权。

## 首批接入
| 工具 | 目标应用 | 业务权限 |
|---|---|---|
| create_note | memory | 新建便签 |
| create_reminder | memory | 保存带提醒时间的记录 |
| create_note_and_reminder | memory | 同一条记录包含正文与提醒 |
| save_document | memory | 保存原生文档结构 |
| search_memory | memory | 查询授权记忆根目录 |
| update_memory | memory | 按 ID 与版本修改指定字段 |

其余应用（english、ledger、drive、destiny、period、marketing、world、mail）预留逐应用适配能力，不默认开放任何数据权限。官网内其他模块亦需单独核实业务数据源。

## 已核实的现有数据模型
memory/memory.js：本地键 goldy.notepad.v1，记录 id、text、created、updated。浏览器本地记录不能由远程 MCP 直接访问。
drive/album.js：readMemoryRecords / writeMemoryRecord / goldy-memory-editor-request 为同源浏览器内部接口，不是公开 API。云端 JSON 文件仅限已授权的记忆根目录、appProperties.goldyMemoryRecord 与记录 id 一致，记录最大 1000000 字符；读取版本 _driveId、_driveVersion，更新需核对。提醒 at 使用毫秒时间戳；实际推送需独立验证。
来源：https://github.com/goldy-apps/drive/blob/main/album.js
来源：https://github.com/goldy-apps/memory/blob/main/memory.js

## 实施门槛
1. 实现真实 MCP Streamable HTTP、OAuth 授权与资源元数据，服务端验证 Goldy Account 身份、授权范围、账户绑定、撤销及过期；不接受调用方自报 UID。
2. 由用户通过正式授权流程连接现有记忆云端数据；确认服务端可用的最小 Google 授权及根目录身份，验证同账户及授权范围。禁止采集浏览器令牌、使用公开 Firebase API key 代替授权、扩大到整个个人网盘、另建不同步数据库。
3. 复用原生记录格式，幂等请求 ID 防重复，组合创建同一记录，版本冲突返回错误，保留未知字段及历史；不得虚构记录 ID 或提醒推送成功。
4. 在确认 Render workspace、服务配置和可能费用后部署，核实真实 HTTPS MCP URL 和 OAuth 元数据；将真实地址接入现有 Goldy Apps 私有插件。
5. 验证账户授权、真实读写、应用可见性、跨账户隔离、重复提交、版本冲突及撤销；单独验证系统提醒。通过前不标记上线或真实同步。

## 变更边界
本候选仅新增项目级接入说明，未修改 main、官网页面、共享母版、账号配置及其他 APP，未部署任何服务，不包含凭据。
基线 main: b4a9ac9cf72735f5d9ae416a38146dacd7c30d44
