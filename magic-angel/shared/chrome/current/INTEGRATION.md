# Goldy Apps 统一加载入口（20261215-1811）

> **通用规则唯一依据：** [主站 Goldy Apps 通用规则本](https://github.com/goldy-apps/goldy-apps.github.io/blob/main/GOLDY-APPS-COMMON-RULES.md)。本文件仅为实际加载器技术接入说明；不另维护通用规则或代码本。接入前核对正式母版实际运行资源，若与本说明有差异先报告，不擅改母版。

今后新接入或迁移应用只使用一个固定的公共脚本地址，母版及依赖由 manifest.json 统一管理。此前手工引用清单仅用于维护、诊断及回滚，不得和加载器同时使用。

```html
<script defer src="APP_ADAPTER.js"></script>
<script defer src="/english/shared/chrome/current/goldy-loader.js"
  data-account-mode="local"
  data-app="APP_ID" data-brand="APP_ENGLISH_NAME"
  data-brand-zh="APP_CHINESE_NAME" data-logo="APP_REAL_LOGO"
  data-theme="APP_THEME" data-default-theme="APP_DEFAULT_THEME"
  data-language-key="APP_EXISTING_LANGUAGE_KEY"
  data-content-root="#app" data-modal-targets="header,#app,#nav"
  data-version="APP_RELEASE_VERSION"></script>
```

仅已批准开放账号的应用使用 data-account-mode="enabled"，否则使用 local，不启动 Firebase 或账号界面。保留实际品牌、主题、业务接口、存储键和真实导航。应用本身 CSS 保留；如有必要，在本应用兼容覆盖样式的第一个 link 上加 data-goldy-local-css，加载器会把完整公共 CSS 放在它前面。移除原有公共 CSS/JS 标签（不要删除母版或固定历史文件）。其他依赖此组件的业务脚本需要等待 window.GoldyChromeReady，不能假设异步加载器已完成。

每次公共更新同步提交 manifest 的 dependencyRevision，新打开/刷新页面读取最新清单；同源静态资源使用版本参数、缓存重新验证。PWA 缓存按共享静态资源路径自动处理，禁止缓存登录请求，不维护每个新依赖的独立手工列表。不能保证正在打开的页面立即热替换，也不能在离线时下载新版本。现有应用需迁移一次；未迁移的旧引用不会自动转换。

## 历史手工接入清单（仅维护参考，不与加载器混用）

依赖清单修订：20261215-1716。唯一正式清单：[manifest.json](./manifest.json)。适用于新接入或迁移的 Goldy Apps 消费方。原公共视觉母版版本及固定历史备份不改。

## 完整引用（已开放统一账号的应用）

应用自身业务 CSS 在前，以下公共 CSS 按顺序加载，必要的业务兼容样式不得覆盖公共指引的布局。

```html
<link rel="stylesheet" href="/english/shared/onboarding/20261215-1324/goldy-header.css">
<link rel="stylesheet" href="/english/shared/onboarding/20261215-1324/goldy-first-guide.css">
<link rel="stylesheet" href="/english/shared/onboarding/20261215-1324/goldy-account.css">
<link rel="stylesheet" href="/english/shared/onboarding/20261215-1324/goldy-share-menu.css">
<link rel="stylesheet" href="/common-code/backup/GA-HEADER/20261215-1217/goldy-header-time-navigation.css">
<link rel="stylesheet" href="/english/shared/chrome/current/goldy-header.css">
<link rel="stylesheet" href="/english/shared/chrome/current/goldy-nav.css">
```

以下脚本按顺序使用经典 defer，不用 async，不重复加载旧 header。替换示例参数为应用自身真实值，保留原有身份、语言与主题存储键。

```html
<script defer src="APP_ADAPTER.js"></script>
<script defer src="/english/shared/onboarding/20261215-1332/goldy-account.js"></script>
<script defer src="/english/shared/chrome/current/goldy-header.js"
  data-app="APP_ID" data-brand="APP_ENGLISH_NAME"
  data-brand-zh="APP_CHINESE_NAME" data-logo="APP_REAL_LOGO"
  data-theme="APP_THEME" data-default-theme="APP_DEFAULT_THEME"
  data-language-key="APP_EXISTING_LANGUAGE_KEY"
  data-content-root="#app" data-modal-targets="header,#app,#nav"
  data-version="APP_RELEASE_VERSION"></script>
<script defer src="/english/shared/onboarding/20261215-1324/goldy-language-hint.js"></script>
<script defer src="/common-code/header-time-navigation/goldy-header-time-navigation.js"></script>
<script defer src="/english/shared/chrome/current/goldy-nav-space.js"></script>
```

body 使用 data-goldy-common-shell、data-goldy-chrome-follow、data-title-zh、data-title-en；原表头内放 data-goldy-header-anchor；真实主导航加 data-goldy-main-nav，选中项 aria-current="page"；实际滚动容器消费 --goldy-nav-space，保证最后内容可见。不要生成额外导航。

## 本次遗漏的修复

- GA-FIRST / GA-INSTALL 表头示意图修复 CSS：/common-code/backup/GA-HEADER/20261215-1217/goldy-header-time-navigation.css。必须加载，它负责克隆表头 grid、图标独立列、标题避免重叠。
- 标题自适应 JS：/common-code/header-time-navigation/goldy-header-time-navigation.js。包含 GA-TIME 但即使无时间选择器也不能省略；其表头适配和指引标题自适应仍必要。同一文件不要与 manifest 中已验证等价的固定 CDN 地址一起加载。
- GA-ACCOUNT：共享账号 JS 必须先于 header 执行；它动态导入 Firebase app/auth SDK 和共享 firebase-config.js。账号 CSS 不能替代 JS。
- GA-FIRST-LANGUAGE-HINT：在 header 后执行。
- GA-NAV：保留当前已登记的共享样式及实际导航高度测量 JS。

## 账号、安全与离线

已有账号功能按其实际授权状态保留。尚未开放账号的应用不得擅自启用账号或业务同步，应先使用经确认的本地专用指引入口；不能通过遗漏账号 JS 来假装关闭账号。使用完整账号指引时必须包含该模块。此接入不授权照片上传、网盘绑定或其他业务写入。

若采用 CSP，参考 manifest 的 security.cspReview 与实际 Firebase 请求核对 script-src、connect-src、frame-src；保留现有业务所需限制，禁止无依据放宽全站策略。Service Worker 的离线清单必须覆盖 manifest.integration.cacheSameOriginPaths（包括 CSS @import 的目标）；不缓存身份验证请求或凭证。旧缓存不能代替完整依赖。

## 发布前检查

逐一验证资源路径及 MIME、只加载一次、依赖顺序、控制台错误、320/375/390/430px 中英文、首次语言及主题选择、注册或跳过、示意表头图文互不重叠、安装指引、分享、固定导航和安全区、已有数据及离线更新。账号真实流程与设备实际渲染单独验收，不用源码检查冒充真机通过。

本清单修订不会自动修改现有应用页面，也不宣称各应用已接入成功。未来公共组件发布必须同步维护此清单和真实引用入口，不能仅更新其中一个 CSS 或 JS。

## GA-INSTALL：桌面名称与图标同步（20261216）

- 全系列应用接入/迁移时必须提供已确认的中英文桌面名称及两份 manifest 路径：`data-install-name-zh`、`data-install-name-en`、`data-manifest-zh`、`data-manifest-en`。不允许只配置一种语言或仅修改安装指引的演示文字。未选择语言时保留原有默认语言；已明确选择时，以当前应用既有语言存储键及通用选择状态为准。
- 两份 manifest 的 `name`、`short_name` 和 `lang` 分别对应已确认语言；两份的 id、start_url、scope、display 及图标资源必须保持相同，保留既有安装身份。切换语言后，通用 header 的 syncInstallName 同步 document.title、apple-mobile-web-app-title、application-name、已有 og:title 及当前 manifest 链接；切换后重新触发安装，不使用旧的安装提示对象。刷新后仍按已选择语言恢复。
- `data-install-logo` 使用该应用实际桌面图标（与 apple-touch-icon 同源、同设计版本），manifest 192/512 图标及 favicon 使用同一批准图案的对应尺寸，不用品牌通用图或页面展示图替代。仅改名称和安装资源引用，不更换已批准 Logo。
- 验收分两层：源码/运行态检查两种语言的实际 manifest、meta、图标及指引一致；iOS Safari 和 Android 原生添加主屏幕确认框分别真机验证。系统已经安装的图标、用户自行编辑的名称、浏览器或系统缓存不由网页强制覆盖；不得把演示图或静态检查当作系统安装验证。不得为解释此限制新增未经授权的用户可见文案。
- GA-HEADER / GA-NAV 同步必须检查真实交互：分享使用公共菜单，已启用账号的应用使用公共账号，设置入口应打开经确认的公共设置或已有获批设置页；不得以滚动到无关业务区替代。主导航只保留应用自身真实路由与图标，几何、颜色、选中态及空间由公共模板负责，删除冲突的私有导航样式。

## 强制规则 GA-MASTER-PROTECT：母版优先核验、引用方优先排错（20261216）

适用于 Goldy Apps 全系列、所有公共模板及其调用方。已由用户确认的正常母版属于受保护基准；发现某个应用引用后的显示或功能异常，不得直接推断母版有错，更不得先改母版再验证。

### 排查及执行顺序（不得跳步）

1. **先核验母版实际表现。** 确认用户批准的母版、版本、实际入口及运行效果；优先使用同设备、同视口、同语言和相应主题下的真实截图或运行测试作对照。若尚无真实运行证据，应标记“待核验”，不得把源码推测、潜在风险或单一引用方的异常当作母版缺陷。
2. **再核验引用关系。** 对照正式 manifest，检查引用路径、版本、依赖完整性、加载顺序、重复加载、配置参数、适配器、资源及缓存是否正确；检查业务功能回调是否真正连接到公共组件。
3. **优先排查引用方样式及行为污染。** 检查全局 CSS 选择器（如 section、button、input、h2、p）、继承、优先级、边框、内外边距、字体、容器高度、定位、滚动、层级、安全区，以及引用方脚本对公共 DOM 的修改。业务样式必须限定在自身业务容器或专属类内，不得覆盖公共组件内部布局；不能靠新建私有副本或层叠补丁伪装成同步。
4. **先定位责任层，再决定修改范围。** 母版正常而引用方异常，只修引用方；规则不清或缺失，只补规则；两者皆有问题分别处理。已确认正常的母版、历史固定版本及其他无关应用保持不变。只有在母版自身可独立复现缺陷，或有明确、可验证的证据证明缺陷来自公共实现且已排除引用方干扰时，才可提出最小母版修复；说明证据、影响范围、回归测试和回滚方案，并按现行用户确认及发布流程执行。无法证明母版有错，不得修改母版。
5. **实际效果验收后才认定同步完成。** 对照批准母版逐项检查结构、尺寸、字体、间距、边框、按钮完整可见且可操作、实际功能、语言及主题切换；仅允许已获批准的应用差异（例如品牌名称、Logo、主题、真实业务路由）。首次指引、登录、注册、找回密码、设置、分享和安装等公共流程须检查相关入口；尤其不得裁切“暂不登录，继续使用”等操作。检查窄屏和正常视口、两种语言、已有数据及既有正常功能。源码检查不能替代运行或真机验收，未验证项必须如实标注。
6. **保留基准及变更记录。** 修改前记录母版和引用方版本/提交；修复后核查差异清单，证明无关母版文件及其他应用没有被改动。若确需修改公共实现，固定历史母版保持不可变，按既有公共发布机制生成新版本，先在母版应用回归，再推广；没有通过验收不得宣称修复成功。

案例（20261216，魔法邮箱 GA-FIRST）：魔法英语原母版实机显示正常，邮箱出现额外外围边框、间距及底部按钮裁切，已查见邮箱业务 CSS 使用未隔离的全局元素选择器。正确处理是修邮箱引用方样式隔离并补充本规则，而非修改正常的魔法英语母版。潜在兼容性风险不能直接当作本次母版缺陷的证据。

## GA-INSTALL 双语名称候选（2026-12-16）

仅母版英语候选分支：英语首页及“我的”页均启用两语言 manifest 和实际安装图标。公共脚本统一更新 title、Apple/application-name、og:title 和 manifest；未明确选择保留默认，恢复前台时重新核对。保留原 start_url、scope、display、隐式 manifest ID、图标、账号及存储。原静态入口英文分享完整品牌 Goldy Magic English，桌面简称 Goldy English。2026-12-16 用户明确区分两者：分享使用完整中英文品牌（title/og:title），桌面使用获准简称（Apple/application-name、manifest name/short_name、安装确认示意）；原生界面仍须分别验收。Apple 富链接生成可能不执行 JS（https://developer.apple.com/videos/play/tech-talks/205/）；原生分享预览与桌面安装确认分别实测。若系统仍读取静态 HTML 或旧缓存，需另行验证本地化静态入口方案；不承诺原生窗口名称即时变化，不新增界面文案。用户已明确授权未验测试发布 current；原生分享、安装及真机回归仍未验，不作为正式验收。

## GA-NAV 唯一实际母版（2026-12-16）

英语 v6418-ui.css 移除旧 65px 导航 import，仅加载 current/goldy-nav.css；current 文件直接持有已确认 50px 实际规则，不再跳转历史文件。合并原层叠中重复的 auto-height/旧边距声明，保留实际最终值、选中态、图标、字号、主题和横向安全区。根节点提供共享高度和默认滚动占位，实际测量仍优先。固定历史文件仅保留回滚及潜在固定消费者兼容，不作为当前运行依赖。共享组合表头依赖不变；同一导航最终几何由 current 文件控制。未做真机验收，不宣称线上修复完成。

本次导航源码及局部 Chromium fixture 测试通过：英语与邮箱两种 DOM、320/375/390/430/874 CSS px、中英文共20组，实际高度50px、按钮44px、图标23px、文字12px、图文间距2px、底留白5px。不是完整线上App或iPhone验收。13个现有英语页面更新 CSS 缓存版本；其他业务不改。回滚基准 6b99a1531d44c4e83870c2a4b2dfabad9c381d73。按已授权测试发布，真机和 Pages 部署未核实。


## GA-INSTALL 全系列每日共用计数（20261217-2329）

英语、记账本、云盘、命理、生理期、营销、记忆共用同源浏览器本地日期键 `goldy.apps.install-guide.auto-day.v2`。浏览器访问七款应用当天首次符合条件时自动显示一次，显示即计数；当天旧版任一应用记录也视为已显示并兼容旧缓存键。按浏览器本地自然日重置；支持 Web Locks 的浏览器串行处理并发领取。桌面独立/全屏模式不自动显示，主动打开安装指引不受限制。首次语言及账号指引、视频、账号认证、业务数据、其他应用计数均不改动。独立浏览器存储、不同设备或清理存储后不能保证共用，本次不宣称已完成云端账号级同步。用户授权直接发布，未做真机验收。


## GA-INSTALL 初始网页参数统一规则（20261218）

适用于全系列应用及官网的正式入口；新增应用及后续模板迁移必须遵循 current/manifest.json 的 parameters.initialDocumentMetadata。此规则更新此前 GA-INSTALL 对静态初始 title 和默认语言的约定，不改变运行态双语规则。

| 初始参数 | 固定来源 |
|---|---|
| HTML lang | zh-CN |
| title | 品牌登记表 desktop.en |
| apple-mobile-web-app-title | 品牌登记表 desktop.en |
| application-name | 品牌登记表 desktop.en |
| og:title | 品牌登记表 brand.en |
| link rel=manifest | 品牌登记表 manifest.en |

以上参数在初始 HTML 中各只声明一个有效值，不依赖手机系统语言，不用空值或双重声明替代。保留已登记的中英文全称、桌面简称、两份安装文件及原安装身份、图标、启动地址、作用域；用户明确选择或恢复语言后，现有公共 header 继续同步对应语言的完整网页标题、分享名、桌面简称和 manifest。原生分享和主屏幕安装可能使用静态入口或缓存，需分别实机验证。不得改动其他界面、账号、数据或业务功能。
