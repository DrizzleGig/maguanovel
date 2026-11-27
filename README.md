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

## 状态

- [x] monorepo 骨架
- [x] 领域类型与契约
- [x] 三栏 Workbench 壳
- [ ] 插件适配器实现（reader 先行）
- [ ] 桌面端（DSH 插件入口）
- [ ] 域名与部署
