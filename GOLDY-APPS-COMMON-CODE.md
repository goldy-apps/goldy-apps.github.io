# Goldy Apps 通用代码本

## 通用模板——表头、时间、导航栏（GA-HEADER / GA-TIME / GA-NAV）

用户指定视觉母版：2026-12-15 08:42 营销 App 中文截图。来源固定提交： [marketing/31076263ee615f02befe15431ee10c737b29528f](https://github.com/goldy-apps/marketing/tree/31076263ee615f02befe15431ee10c737b29528f)。本次是可复用候选代码归档，非跨应用上线；英文同布局、加粗为本次新增，尚未真机验收。旧通用代码本历史档案保留。

- [通用 CSS](common-code/header-time-navigation/goldy-header-time-navigation.css)：从营销原 CSS 提取首页表头布局及底部导航尺寸、原时间 CSS 全文；仅适配通用选择器、主题变量、取消英文特殊布局与轻字重。
- [通用 JS](common-code/header-time-navigation/goldy-header-time-navigation.js)：原时间 JS 全文 + 品牌名称和长名适配（不重建真实按钮、不修改存储、账号或业务）。
- [通用规则](GOLDY-APPS-COMMON-RULES.md)。

### 接入
1. 先读目标应用最新 main 和规则。保留实际 header、时间组件、导航以及其事件；body 增加 `data-goldy-common-shell`，并设置 `data-title-zh`、`data-title-en` 为应用实际品牌。已有 `#goldy-onboarding.goldy-header-controls` 及子结构沿用；无相同结构的应用需在保留原功能前提下映射类名。语言按钮按原顺序、使用 aria-pressed 真实状态；先确认语言事件能更新该状态。
2. 在原 CSS 后引入通用 CSS；清除目标应用对三模块的冲突旧覆盖，而不是并存两套布局。保留应用主题变量 --ga-* / --gh-*，保留英语透明背景。导航实际容器加 `data-goldy-main-nav`；原栏目、图标及路由不动，非 SVG 图标与标签分别可标 `data-goldy-nav-icon` / `data-goldy-nav-label`。保留应用实际导航宽度及内容安全区。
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
