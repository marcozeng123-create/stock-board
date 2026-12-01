# A股轮动 · 美股 · 行业轮动看板

读取自 TradingView 自选列表的行情看板，部署在 GitHub Pages。

**页面**：https://marcozeng123-create.github.io/stock-board/
**数据快照**：构建时的 TradingView 自选列表（12 个列表 / 248 个分组 / 1160 项）

## 内容

- **A股大盘轮动**：宽基指数、规模梯队、风格配对、中证全指 11 个一级行业、11 个主题轮动强度、核心 ETF 全景与上涨宽度
- **美股与宏观**：美股指数与宽基、11 个 GICS 行业 ETF、风格因子、科技内部轮动、宏观与金融条件
- **行业轮动**：12 个看板逐板计算成分涨跌均值与上涨占比并排序
- **全部自选列表**：分组明细与搜索

## 更新机制

| 区域 | 数据源 | 刷新 |
| --- | --- | --- |
| 顶部 A股指数/ETF | 腾讯行情（约3秒级） | 每 15 秒，访客浏览器直接拉取 |
| 顶部美股热力图、行情条 | TradingView 公共组件 | 组件自动刷新（延时约10分钟） |
| 全量 1160 项快照 | `quotes.json`，由 GitHub Actions 每 15 分钟抓取 | 页面打开/每 5 分钟重新加载 |

- `scripts/refresh-quotes.mjs`：抓取 TradingView 扫描接口，A股指数用腾讯行情补充，写入 `quotes.json`
- `.github/workflows/refresh-quotes.yml`：每 15 分钟运行并提交
- 访客无需 TradingView 账号；页面不含账号信息

## 说明

- 数据为 TradingView/Tencent 公共行情（延时见上），宏观序列为最近公布值
- 涨跌配色沿用 A 股习惯：涨红跌绿
- 少数 TradingView/腾讯都取不到的品种保留快照值

![预览](preview.png)
