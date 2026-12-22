# MaguaNovel

小说创作 Agent。本地优先、作者主导，开源。

## 结构

```
product/
├── packages/
│   ├── core/   领域类型 + 错误码 + PluginAdapter 契约（单一真源）
│   └── ui/     Workbench 三栏壳（共享 React 组件）
└── apps/
    └── web/    浏览器演示（Vite + React）
```

## 约定

- 每个插件包读写自己的 `.dsh-novel-*` 目录，不跨包写入。
- 前端只依赖 `@maguanovel/core` 的契约，不直接读插件内部 JSON。
- 桌面端与网站共用 `packages/ui`，差异只在宿主入口与数据源。

## 开发

```bash
pnpm install
pnpm dev        # 启动 web 演示
pnpm typecheck
```

## 官网累计下载量

在更新官网下载链接、替换或下架安装包前，用已登录 GitHub CLI 的维护账号运行 `node scripts/snapshot-downloads.mjs`，把首页的历史统计与本次官网改动一起提交。下架后可在保留草稿的情况下再次运行，补齐下架前最后的下载。用 `node --test scripts/downloads.test.mjs` 核对累计数。

累计下载为 GitHub 安装包、GitHub 上的 magua-desktop 工具压缩包和 npm 包的文件下载次数之和。官网和命令行都直接下载 GitHub 文件，无需另加点击次数。npm 从 2026-12-22（UTC）起按完整统计日累加，未发布首份报告时仅显示已确认的 GitHub 次数。

统计按 GitHub 文件 ID 记录历次最高下载数。公开接口不再返回的文件仍参与累计。仅已收录的文件可从草稿更新次数。彻底删除附件前务必先保存计数，删除后无法从 GitHub 补查。

## 状态

- [x] monorepo 骨架
- [x] 领域类型与契约
- [x] 三栏 Workbench 壳
- [ ] 插件适配器实现（reader 先行）
- [ ] 桌面端（DSH 插件入口）
- [ ] 域名与部署
