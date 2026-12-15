# Goldy Apps 通用代码本

## GA-COMMON-LIVE｜同步引用总原则（2026-12-15 用户最终确认）

- 代码本是正式母版、共享运行入口、参数及依赖的查找索引；源码备份只用于恢复、回滚、追溯，禁止作为新 APP 的常规运行源或复制到各仓库独立维护。
- 所有适用通用模块最终均通过唯一稳定跟随入口同步引用；母版正式通用更新一次，已接入 APP 重新获取资源后共同更新。固定归档保留作备份，不作为默认运行锁定。优先读取中央模块清单及最新正式 manifest；禁止使用历史源码索引冒充最新入口。
- 当前 GA-HEADER / GA-NAV 已有英语 current/ 入口。其他模块实际存在的固定地址、备份路径及缺失入口必须标记待迁移，不假称实时同步。新增或迁移模块先实现共享发布入口、依赖兼容和缓存更新，再登记实际接入与验证。未接入的 APP 不会因规则文档变化自动更新；本次仅更新管理规则和索引。

## 引用优先与源码备份索引（2026-12-15 用户确认）

通用代码本兼具正式同步运行入口索引、固定版本追溯索引与源码备份目录入口；通用规则本登记每次确认内容并链接对应实际备份。每项运行组件只在唯一正式母版维护一份，目标应用直接同步引用，不逐仓库复制。每次用户明确将已确认组件归入通用时，登记：模块编号、确认日期、母版仓库及完整 Commit SHA、实际运行版本地址、依赖与加载顺序、允许的应用配置、实际源码备份路径 `common-code/backup/<模块>/<版本>/`、原始文件 Git blob 或内容校验、验收状态。备份保存真实代码及必要依赖素材，不以代码片段、链接或重写示例替代；旧版本永久保留供恢复。共享资源未固定版本、未参数化或未经实测，应明确标为候选或阻塞。现有历史代码本条目保留，之后以此规则为准；历史逐仓库复制接入方式由直接引用取代。通用规则本与本索引均维护于主站，专属业务代码及数据仍独立。

## GA-COMMON｜完整引用执行机制（20261215-1245 用户确认，优先于旧的选择性接入说明）

- 正式规则见通用规则本第1节 GA-COMMON。默认完整接入所有适用模块；每次先读取 [中央模块清单](common-code/integration/module-registry.json)，确认实际运行地址、依赖、固定版本、参数与验收状态。模块清单新增时必须与规则、代码和实际运行资源同步。
- [同步检查脚本](common-code/integration/check-integration.mjs)：`node common-code/integration/check-integration.mjs <integration-record.json>`。记录包含 app、scope（full/limited）、baseCommit（完整目标应用 SHA）、registryRevision、modules、deploymentEvidence；每模块记录 id、status（integrated/blocked/not-applicable/out-of-scope）、references、referenceEvidence、conflictCheck、staticEvidence、runtimeEvidence、checks（每项 check/status/evidence），阻塞写 reason，例外写 exception/evidence，明确限定范围写 scopeEvidence。不适用只接受明确的无真实业务时间/导航或用户明确账号暂缓，不能把缺失代码算不适用。目标应用可按真实专项规则注明不适用。
- 脚本缺模块、无依据例外、未完成依赖、缺引用、缺证据、中央候选/缺失运行资源、未确认部署时不允许标完整同步；退出码0仅表示接入记录符合完整同步门槛，1表示尚不符合，2表示输入错误。它不能替代实际浏览器、真机、真实服务、源码差异及安全核验；直接发布仍可依用户授权标候选/未验，不可把候选说成通过。
- 当前清单真实反映已存在的中央源码及运行组件；GA-FIRST、GA-INSTALL、GA-SETTINGS 的完整中央可参数化运行入口尚未齐全，GA-ACCOUNT 的原生理期运行依赖尚未固定不可变版本。后续先集中补齐缺口再接入，保留原母版，禁止逐应用重复实现。
- 本次仅调整中央管理规则、代码索引和执行检查工具，不改已上线应用业务或现有通用运行组件；旧源码及历史记录全部保留。检查函数已执行漏项、无依据例外与阻塞场景的测试，未运行浏览器或真实账号。

## 通用模板——表头、时间、导航栏（GA-HEADER / GA-TIME / GA-NAV）

历史参考（仅 GA-TIME 仍适用；表头及导航请使用下方 nav45 现行入口）：2026-12-15 08:42 营销 App 中文截图。来源固定提交： [marketing/31076263ee615f02befe15431ee10c737b29528f](https://github.com/goldy-apps/marketing/tree/31076263ee615f02befe15431ee10c737b29528f)。本次是可复用候选代码归档，非跨应用上线；英文同布局、加粗为本次新增，尚未真机验收。旧通用代码本历史档案保留。

- [通用 CSS](common-code/header-time-navigation/goldy-header-time-navigation.css)：从营销原 CSS 提取首页表头布局及底部导航尺寸、原时间 CSS 全文；仅适配通用选择器、主题变量、取消英文特殊布局与轻字重。
- [通用 JS](common-code/header-time-navigation/goldy-header-time-navigation.js)：原时间 JS 全文 + 品牌名称和长名适配（不重建真实按钮、不修改存储、账号或业务）。
- [通用规则](GOLDY-APPS-COMMON-RULES.md)。

### GA-PAGE-BG｜通用主题与1号浅度

- [规则本第3节](GOLDY-APPS-COMMON-RULES.md) 与同一通用 CSS 的 GA-PAGE-BG 段一一对应。默认跟随应用真实当前主题；通过 `--goldy-theme-base` 映射实际主题实色（默认 `--ga-deep`、其次 `--gh-selected`），保持其他主题变量及组件配色不变。
- `--goldy-page-bg` 为主体独立变量。代码实现候选：白96% + 当前主题色4%，金色参考 `#FFFDF8`（真实当前金色主题标记 `data-goldy-active-theme="gold"`）；非金色不锁定色号。现有主题切换函数须同步更新主色与该标记；不能把应用默认色标记当成当前选择。旧浏览器混色不支持时以白色兜底。
- 通用 CSS 接入后，普通 body 自动应用1号底色；真正覆盖页面底层的包装容器单独标 `data-goldy-page-surface`，已确认特殊场景可在 body 标 `data-goldy-page-bg="preserve"`。不要把标记加到 header、导航、统计卡片、弹窗或按钮上。不要全局覆盖 `--ga-soft`、`--gh-soft` 等组件变量。
- 本次新增代码只归档，尚未进行各应用集成、实际主题切换及真机视觉验收。验收须检查金、粉、绿、蓝、紫及实际其他可选主题，所有页面主体、表头/卡片/导航保留原色。 

### 接入
1. 先读目标应用最新 main 和规则。保留实际 header、时间组件、导航以及其事件；body 增加 `data-goldy-common-shell`，并设置 `data-title-zh`、`data-title-en` 为应用实际品牌。已有 `#goldy-onboarding.goldy-header-controls` 及子结构沿用；无相同结构的应用需在保留原功能前提下映射类名。语言按钮按原顺序、使用 aria-pressed 真实状态；先确认语言事件能更新该状态。
2. 在原 CSS 后引入通用 CSS；清除目标应用对三模块的冲突旧覆盖，而不是并存两套布局。保留应用主题变量 --ga-* / --gh-*，表头与导航以最新英语 nav45 定稿为准。导航实际容器加 `data-goldy-main-nav`；原栏目、图标及路由不动，非 SVG 图标与标签分别可标 `data-goldy-nav-icon` / `data-goldy-nav-label`。保留应用实际导航宽度及内容安全区。
3. 通用 JS 替换原 goldy-time.js（不能重复加载两个时间监听器）；应按原业务使用 GoldyTime.markup / range 等接口，绑定原日期事件。已有 header.js 继续负责真实分享、语言、登录、设置；新适配器只补名称及字号。不直接复制营销 header.js 的营销专属账号和业务逻辑。旧标题缩放逻辑如有冲突须先删除/适配。
4. 对照用户截图验收；不同语言只换文字，不改变固定区域；窄屏长名自适应；真实按钮、滚轮、日期统计、导航选中状态、原路由和安全区均需验证。没有业务日期栏或主导航的页面不新增假功能。没有验证不得宣称像素级一致。

### 固定源码索引
- [goldy-header.css](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/goldy-header.css) · blob `d9e5d8f82174e99f468245ffba76e00c2235308f`
- [marketing-approved.css](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/marketing-approved.css) · blob `03961f501f1d2bcbef35d3b66b334976fd5b59db`
- [goldy-time.css](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/goldy-time.css) · blob `ec04b2b64d53e6a08f80c8e640af03591616d184`
- [goldy-time.js](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/goldy-time.js) · blob `70ba28267c790bdbbb9e8aa54fa7c0fb738de2e9`
- [goldy-compact-nav.css](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/goldy-compact-nav.css) · blob `6e68d611a9f1772350dd8a73bc76d543e0bc4947`
- [marketing-v1.css](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/marketing-v1.css) · blob `d170affead3d21dea7de5e72d6fa8f8f8e1a3d68`
- [goldy-header.js](https://github.com/goldy-apps/marketing/blob/31076263ee615f02befe15431ee10c737b29528f/goldy-header.js) · blob `f3c3568c18b98182e522874a16405f3655833dbe`


## 通用模板——使用指引、分享、账号与注册（生理期母版）

GA-FIRST / GA-SHARE / GA-INSTALL / GA-ACCOUNT / GA-REGISTER / GA-SETTINGS 对应 [通用规则本](GOLDY-APPS-COMMON-RULES.md) 同名章节。固定真实源码参考，按最新规则完整复用并适配各应用；统一账号默认接入已获用户授权。1016 已验收安装指引和当前首次使用/账号实现应区分；当前所有跨应用适配尚未验收。

固定来源：[period dc230dd6e1ca0817e10b94828fa77fb0920cf2b5](https://github.com/goldy-apps/period/tree/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5)。

- [index.html](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/index.html) · blob `3c47024fa5a18978c37df8800b2e79fdfa9c14f3` — 真实依赖加载顺序、主题与入口。
- [goldy-header.js](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/goldy-header.js) · blob `8314390c10aea1d3fee88ac434c1b461549f842c` — 首次指引、分享、设备路径、语言、主题、账号页面切换和设置适配。
- [goldy-header.css](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/goldy-header.css) · blob `94f3102784bdaffe1dfa4671a2a56653d8c0d666` — 窗口与安装指引基础样式。
- [goldy-marketing-ui.css](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/goldy-marketing-ui.css) · blob `e7d927418ae0c0f7ec66cb477c1287babd4ef359` — 生理期实际首次页与注册页面样式（历史文件名不代表营销母版）。
- [goldy-marketing-account-ui.css](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/goldy-marketing-account-ui.css) · blob `bed2a3a164f1a82e013066108671adc276ce06f0` — 生理期实际账号样式及独立入口高度例外。
- [goldy-period-account.js](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/goldy-period-account.js) · blob `0490470d5246c8783b074820acbab4720e9d1d9b` — 实际账号表单、Firebase 身份校验与邮箱验证；不得直接照搬业务数据声明。
- [goldy-language-hint.js](https://github.com/goldy-apps/period/blob/dc230dd6e1ca0817e10b94828fa77fb0920cf2b5/goldy-language-hint.js) · blob `5e1e9b88266c4cfd82d92c76fbacb40bc8ab346f` — 未选语言点击锁定控件时的提示及选择后消失。

接入时抽取实际指引模块与组件级 CSS，替换应用专属品牌、链接、主题和真实账号/设置适配器；保留业务数据、既有存储、正式安装身份与授权边界。不要整体覆盖现有 header.js，不要引入营销专属选择器/历史覆盖导致表头回退。默认接入真实统一账号，不得伪造注册；注册、验证、登录与隐私声明按应用真实能力配置。保留已定稿通用表头与 GA-PAGE-BG，不用1号主体背景替代指引纯白底。

### GA-SHARE / GA-INSTALL 用户验收定稿（2026-12-15）

- [通用分享菜单 CSS](common-code/onboarding/goldy-share-menu.css)：直接提取用户确认的营销 20261215-0909 代码（[固定发布源码](https://github.com/goldy-apps/marketing/tree/817eafe04a16abf4e2e898f6a65186414dbb02f9)），仅将主题与语言选择器通用化。170px左对齐白框、1号浅底描边按钮、真实选中加深、11px灰字小勾反馈。
- [定点迁移脚本](common-code/onboarding/apply-share-guide.mjs)：按已确认营销实际代码修正分享菜单与主动安装指引；运行 `node apply-share-guide.mjs path/to/goldy-header.js`，旧源码不匹配停止，已经集成的应用不得重复执行。保留原有品牌、账号、设置和安装流程。用 `data-goldy-active-theme` 映射当前主题（不锁定其他应用色相）；必要时用 `--goldy-page-bg` 和 `--goldy-share-active` 提供当前主题颜色。CSS 后加载以替换旧样式。
- 已用原营销源码逐字重建已确认的 JS；营销 0909 分享菜单由用户确认。其他 App 未授权同步发布，不宣称已验收。桌面独立模式仅阻止自动弹出，主动入口保留，Android 不调用不可用原生安装提示。

### 强制接入清单（2026-12-15，取代旧待确认接入口径）

- GA-FIRST、GA-ACCOUNT、GA-REGISTER 是默认必接模块。使用上列生理期真实源码及账号依赖，按目标 App 适配真实统一 Firebase 项目、账号适配器和隐私文案；不得只复制安装/分享部分。检查 canOpenAccount/openAccount 等实际接口及首次页账号渲染条件，移除历史禁用状态，确保语言确认后登录、注册、忘记密码可操作，且保留跳过。无需逐 App 再征求接入同意。技术阻塞明确报告，不伪造功能。
- 指引表头示意与真实首页必须同步完整结构及样式依赖；检查 #goldy-language-header-sample、#goldy-guide-header-sample 等实际节点及其 .goldy-header-row 包装层是否破坏网格。必要时对示意中的包装层使用 display:contents，使头像、名称、操作及语言各自占位；不得全局修改真实首页结构。登录/注册示意同样核验。按规则本检查中英文与四种手机宽度，不能仅验证首页。


### 指引示意表头接入修正（2026-12-15）
GA-HEADER 通用 CSS/JS 同时适配首次指引、注册及安装末步示意表头。网格内部 `.goldy-header-row` 须使用 `display:contents`，品牌、Logo、图标分别占列；长名称按实际列宽适配。通用 CSS 必须在应用指引 CSS 后加载，保留大语言按钮及既有账号真实能力。命理截图暴露旧通用代码只覆盖首页的缺口；其他应用逐一适配验证。

### GA-HEADER 透明背景及网页/桌面图标分离（20261215-1217）
- 用户确认：通用顶部表头默认透明，只复用结构、布局与交互，不引用模板整体背景。时间区域、按钮与应用主体主题保留。
- 固定版本源码：[GA-HEADER 20261215-1217](common-code/backup/GA-HEADER/20261215-1217/goldy-header-time-navigation.css)；基准中央提交 `603e87aa438003842e7c3876091560e07b061590`，源文件 `common-code/header-time-navigation/goldy-header-time-navigation.css`。此版本仅调整背景规则；其他布局、时间、导航和业务不变。
- 已分别确认图标的应用，网页表头与安装确认示意使用各自素材；安装 manifest / apple-touch-icon 保持原确认安装图标。接入时检查本地旧背景覆盖及安装示意图标来源。
- 本轮仅命理应用实施；中央归档不代表其他应用已上线。真机视觉及系统安装尚未验收。

### GA-VERSION / GA-HEADER 连续场景（20261215-1232）
- [GA-VERSION 透明底 CSS](common-code/releases/20261215-1232/goldy-version.css) 以固定发布路径直接引用，保留现有真实版本渲染、字号与底部导航安全区；不加独立背景、分隔装饰线或阴影。
- 可切换大场景首页采用实际选择的场景为唯一连续背景层，表头历史透明样式已由英语 nav45 半透明主题底框取代；场景内容与透明版本号仍叠加其上，其他业务页保留主题背景，底部导航与指引白色窗口原样。场景资源、状态与切换回调由应用传入，禁止重复铺图。
- 本次接入命理，其他应用不自动覆盖；真机视觉验收待完成。

### GA-ACCOUNT 运行入口（20261215-1239，接入候选；首屏缺陷未修复）
- 原始功能母版不重写：生理期 `dc230dd6e1ca0817e10b94828fa77fb0920cf2b5`，`goldy-period-account.js`，blob `0490470d5246c8783b074820acbab4720e9d1d9b`。既有 Firebase 身份服务不改、不新建账号项目、不另复制配置。
- 中央入口 [依赖清单](common-code/releases/20261215-1239/manifest.json)、[共享适配器](common-code/releases/20261215-1239/goldy-account.js)、[账号样式](common-code/releases/20261215-1239/goldy-account.css)。先加载实际已有的同域 `/period/goldy-period-account.js`，再加载固定中央适配器，最后加载应用指引；应用只调用 `GoldyAccount.mount(context)`、`clear()`、`state()`、`available`，传入自身品牌、语言、真实业务数据说明及既有指引的 field/node/link/go/finish 回调。未选择语言时禁用真实表单控件，但表单必须从首次渲染即完整可见，不得等待语言选择或 SDK 就绪。使用中央使用条款与隐私政策。
- 现有同域身份组件运行 URL 尚非不可变版本（源码母版已固定 SHA）；中央适配器固定路径发布，后续应将身份组件以正式参数化版本归档，不能把候选写成正式验收。须验证真实登录、注册、邮件、重置、语言锁定和各端样式。其他应用不自动覆盖。

### GA-FIRST / GA-ACCOUNT 首屏纠正与专项引用（2026-12-15）
- 已核对 Memory 20261215-1306 `index.html`（blob `96cf27b6fbcfa4cbee775b79a64d923749265998`）内联账号代码及生理期固定源码：`mount(c){if(c.lang)ensureAuth();...}` 延迟启动认证，`if(!ready){...;return}` 隐藏表单；1239 适配器没有消除此缺陷。不能将其当作已合格的首屏组件。
- 语言锁定提示的正确专项参考：[Marketing marketing-language-hint.js 20261213-2118](https://github.com/goldy-apps/marketing/blob/884d711b102c6fa7d00dc0d6b7cf72ec9a752ef0/marketing-language-hint.js)，blob `90e0af18440f8e4cdb64cccc83f326cee1cadf94`；父层捕获禁用控件点击，成功选择语言才消失。保留实际 DOM 适配及主题变量。
- 独立初始化专项参考：[Marketing goldy-marketing-account.js 20261214-2147](https://github.com/goldy-apps/marketing/blob/884d711b102c6fa7d00dc0d6b7cf72ec9a752ef0/goldy-marketing-account.js)，blob `ce5c16084b2d97b00f19ebf45dc7c147de481c7b`；模块加载立即启动身份服务，不等待语言。该文件仍有 `if(!ready){...;return}`，不可直接整份引用为最终母版。不得复制营销专属 Firebase App 标识。
- 中央下一固定运行版本必须同时实现：先渲染真实完整表单、语言原生锁定与父层提示、认证并行初始化及独立安全锁、连接/错误状态不替换表单、语言选择后立即解除语言锁。保持生理期已定稿视觉和注册流程，接入原统一账号服务。旧 1239 入口仅为候选，首屏缺陷未修复，禁止称完整验收。实际修复、源码归档、固定版本及真机/真实服务测试仍待完成；本条为引用纠正，不是运行发布。

### GA-ACCOUNT / GA-REGISTER 首屏修复 20261215-1311（已发布源码、待真机验收）
- 新固定版本 [manifest](common-code/releases/20261215-1311/manifest.json)、[账号运行组件](common-code/releases/20261215-1311/goldy-account.js)、[账号样式](common-code/releases/20261215-1311/goldy-account.css)、[语言锁定提示](common-code/releases/20261215-1311/goldy-language-hint.js)。运行组件由生理期真实母版定点修复，保留已有 Firebase 项目及真实注册/登录/验证/重置，提前初始化；未选语言时完整表单可见且禁用；语言已选但服务未就绪时独立安全锁，失败保留表单并显示真实反馈。传入实际语言和应用数据说明，账号未授权业务数据不上传。中央 JS 不依赖可变 `/period/` 路径。
- 固定源码备份 [清单](common-code/backup/GA-ACCOUNT/20261215-1311/manifest.json)，运行 JS blob `688a0d2e5142905c6cd3ac7a7a4153da9b3c9014`、CSS blob `d39e9ec0aa120b87626e325b6e85c17a73ef7f4f`、提示 JS blob `c660c569effb321788629049e32df1ab566eff1a`。先加载账号 CSS 与账号 JS（defer），再加载应用指引 JS，最后加载提示 JS（defer）；通过 `GoldyAccount.mount(context)`、`clear()`、`state()`、`available`；删除旧内联账号实现及旧提示引用。提示适配既有首次引导 DOM，不另做弹窗。
- 源码语法及模拟 DOM/延迟认证测试通过：首屏两输入框、未选语言锁定、连接中表单保留并安全锁定、就绪后解锁。模拟测试不代表真实账号或 iOS 真机验收。Memory 20261215-1311 已提交接入（`9d61876d392322112002411bf473322d764e724f`），其他应用未自动覆盖；GA-FIRST 整体中央运行入口仍未齐全，不能称全部通用模块已验收。

## 第一引用库 / 新人指引归属迁移（20261215-1324）

- [英语引用模板归属库](https://github.com/goldy-apps/english/blob/532b11fb93c7a6fc2b941171201dc68d0e485fa7/shared/TEMPLATE-REGISTRY.md)；[候选运行 manifest](https://goldy-apps.github.io/english/shared/onboarding/20261215-1324/manifest.json)。所有者提交 532b11fb93c7a6fc2b941171201dc68d0e485fa7。
- 命理实际运行源 goldy-apps/destiny@5b040913be13d51ce6818fd6efec57b1c1874430：goldy-header.js、goldy-header.css、goldy-first-guide.css、goldy-share-menu.css。迁入英语一次，JS 改专属参数为应用传参、CSS 去无关营销业务选择器及适配归属；账号、注册、提示沿用中央 1311 原文件。manifest 逐文件记录原始提交及 blob，并列完整运行路径与加载顺序。
- 此记录替代此前“找不到 GA-FIRST / GA-INSTALL 运行入口”的库存状态；新归属为 candidate，未完成浏览器、真机与真实账号验收。旧中央路径仍服务已上线旧引用。完整业务设置的应用回调仍须各应用接入。英语现行旧 Firebase 学习同步项目与新 Goldy Account 项目不同，不能无验证切换。未修改英语正式首页入口。

### 第一引用库 20261215-1332（英语已接入候选）
- [运行 manifest](https://goldy-apps.github.io/english/shared/onboarding/20261215-1332/manifest.json)，英语提交 13dcbabad5a04d3ffd8a97cdb62a7f34f8fbedc7。本轮只更新共享账号、表头/新人指引运行 JS、公开 Firebase 配置；其余 1324 已归属样式和语言提示原路径直接引用，不重复复制。按 manifest 混合固定版本引用，勿自行猜测目录。
- 已按用户授权切换英语测试账号与学习同步到统一项目，使用共享实例并隔离旧测试命名空间。JavaScript 语法及静态引用检查通过；真实服务及手机未验。中央旧版本保留作历史和既有引用，不覆盖。

### GA-NAV 唯一尺寸归属 20261215-1401
- [共享样式](https://goldy-apps.github.io/english/shared/navigation/20261215-1401/goldy-nav.css)，英语提交 f008e9d3849b907ed2aa84b69c9e0ebd4ebbb928；来源营销 0925 的实际 `goldy-header-time-navigation.css` 中 GA-NAV 规则，适配通用选择器，保留尺寸及实际业务菜单。英语 `v6418-ui.css` 直接 import 固定共享入口，清除旧 38.4px/540px 几何覆盖；[manifest](https://goldy-apps.github.io/english/shared/navigation/20261215-1401/manifest.json) 登记。规则以横向100%最大1000px、自然高度与实际安全区为准，非单独写死按钮总高度。其余应用仍需实际接入核验。当前候选，未完成真机及 Pages 验证。

### GA-NAV 云盘尺寸归属 20261215-1410
- 唯一现行候选路径 /english/shared/navigation/20261215-1410/goldy-nav.css；英语提交 e17169525c7ccdeb35592626c9fafdfd5384677a；直接源 drive@0485d0bc150943753d508bb6ebd0c1e78597f909。实际云盘 `album.css` 的 max-width 780px 加 `goldy-compact-nav.css` 的实际几何及 `goldy-drive-singleline.css` 的单行约束，适配共享选择器。取代1401营销入口，旧文件仅追溯，不再由英语 `v6418-ui.css` 引用。

## GA-HEADER / GA-NAV 现行唯一引用（英语 nav45）

- 正式视觉源 [英语固定提交](https://github.com/goldy-apps/english/tree/be5da6a6f504dc4f276ab7c66698c86ec7b6d3bd)；共享运行实现 [提交](https://github.com/goldy-apps/english/tree/cc55e260dd0e08e68861b09e56cbda2475316df3)。真实源文件、依赖、加载顺序及参数见 [current manifest](https://goldy-apps.github.io/english/shared/chrome/current/manifest.json)，固定版本 [manifest](https://goldy-apps.github.io/english/shared/chrome/20261215-nav45/manifest.json)，[源码备份](common-code/backup/GA-CHROME/20261215-nav45/manifest.json)（包括原文件 blob）。历史1401/1410/透明表头记录不再作为新接入入口。
- **实际加载**：目标应用先加载 manifest 中的原共享表头、指引、账号及分享 CSS；再加载 `/english/shared/chrome/current/goldy-header.css` 和 `/english/shared/chrome/current/goldy-nav.css`，在旧本地布局 CSS 之后；移除冲突的旧表头/导航覆盖。body 标 `data-goldy-common-shell data-goldy-chrome-follow`；保留 `[data-goldy-header-anchor]` 与真实 `[data-goldy-main-nav]`，后者直接子项保留实际 a/button、图标及标签、选中态。使用目标 APP 浅主题实色变量 `--goldy-shell-theme-light`、原主题墨色及边线，原业务栏目/路由不变。
- 真实应用适配器先加载，再按 manifest 加载账号 JS、`/english/shared/chrome/current/goldy-header.js`（只加载一次，传入该应用品牌、Logo、语言键、网址、版本、content-root、modal-targets 及真实回调）、语言提示 JS；非英语导航可加载 `/english/shared/chrome/current/goldy-nav-space.js` 并在实际滚动内容使用 `--goldy-nav-space`。英语既有 ResizeObserver 不重复加载。保留适用的 GA-TIME、GA-PAGE-BG 和其他模块，勿将英语业务脚本或四个英语路由作为通用代码。
- **自动跟随**：以后只更新正式 current 运行入口所指向的共享发布版本，不逐仓库拷贝。固定版本路径及源码归档不可覆写；正式新版本归档后一次切换 current，已接入 APP 随新资源重新加载更新；缓存或固定旧引用可能延迟/不更新。当前仅英语接入，其他 APP 尚未迁移或真机验证。

## GA-HOME-CARDS｜小天使首页实际共享卡片
- 唯一运行入口 `/english/shared/home/current/goldy-home-cards.js`（英语 main 稳定跟随路径），[实际源码](https://github.com/goldy-apps/english/blob/main/shared/home/current/goldy-home-cards.js)。英语 `goldy-home-orbit.js` 直接使用同一 GoldyHomeCards.create/set，其他应用通过 GoldyHomeCards.renderGrid(grid, rows, en) 接入，宿主标记 `.goldy-home-card-host`，提供 inline-size 容器及本应用主题变量 --goldy-edge/deep/light；rows 只提供 id、label、可信 SVG 图标和 open 回调。不写本地卡片外观。英语固定源码提交 d9f285ce6fcca58c21b7f344b9a79f20092a1ad8（历史恢复），记忆本接入 fa4073e17b51125efeff5ad24a5b8fd704e9a598。正式更新修改共享入口，不逐应用复制。跨应用、真机及部署尚待验证。


## GA-HEADER / GA-NAV / GA-INSTALL｜20261215-2231 共享实现候选
- 源基准英语 `e39e102179709536811a0c3dc88ddf423423ef4c`；候选提交 [682ffc3567212cebb27e09a9b557a27543d9aedc](https://github.com/goldy-apps/english/commit/682ffc3567212cebb27e09a9b557a27543d9aedc)。固定源码目录 `shared/chrome/20261215-2231/`（nav CSS blob `0e9b64b4ecbc613f3d54d6659a06c4da5f77f898`，header CSS blob `71fd4ba256279ba4cc52881beee7568792fc09d5`，header JS blob `13bc1bcca5f6de05eb2b648ba7a54b8cab94b7ee`）。
- 运行入口仍为英语 `shared/chrome/current/goldy-loader.js` 及 manifest（候选 blob `66a6b49dcf79577e736227a21b34a6785f2e40e3`）；CSS 定义 `--goldy-nav-height:50px`、`--goldy-shell-surface`（同主题70%不透明），导航位置按共享规则、专属邻接工具栏消费相同表面变量及实测 `--goldy-nav-space`。原45px固定源码留档，不再作为最新运行高度。表头仅背景下边缘12px试作羽化，无文字遮罩；12px不是用户锁定值。
- GA-INSTALL 共享参数：`data-install-name-zh/en` 和 `data-manifest-zh/en` 四项齐备才启用名称联动；既有未迁移应用不猜测名称或 manifest。云盘采用「金耀魔法云盘」/「Goldy Drive」，两 manifest 的原 id、scope、start_url、图标不变。GA-ANGEL-SPEECH 暂无本次运行改动，云盘不适用。
- 云盘候选 [27f781f7c63b4b2ef60536cdc06d75db85cf1dc5](https://github.com/goldy-apps/drive/commit/27f781f7c63b4b2ef60536cdc06d75db85cf1dc5)：继续使用单一加载器、真实账号及主题，不新增 GA-TIME UI；清除本地导航45px覆盖与安全区伪元素填色，移除/回收站行背景使用共享表面，实际高度与业务不变。候选已复核关键源码 blob、规则和 manifest；未执行浏览器/iPhone 真机、账号、离线升级验收，不声称已通过。正式 main 和 Pages 状态以实际发布结果为准。
