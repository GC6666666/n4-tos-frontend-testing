---
created: 2025-09-21T08:37:59Z
last_updated: 2025-09-21T08:37:59Z
version: 1.0
author: Claude Code PM System
---

# 项目结构文档

## 根目录结构

```
n4-frontend/
├── .claude/                    # Claude Code PM 配置和文档
│   ├── context/               # 项目上下文文档
│   ├── prds/                  # 产品需求文档
│   └── rules/                 # 开发规则和规范
├── src/                       # 源代码目录
├── public/                    # 静态资源目录
├── node_modules/              # 依赖包目录
├── package.json               # 项目配置和依赖
├── tsconfig.json             # TypeScript 配置
├── vite.config.ts            # Vite 构建工具配置
├── eslint.config.js          # ESLint 代码规范配置
├── index.html                # 应用入口 HTML
├── CLAUDE.md                 # 项目说明和规范
└── README.md                 # 项目文档
```

## 源代码组织结构

### `/src` 目录详细结构

```
src/
├── main.tsx                   # 应用程序入口点
├── App.tsx                    # 主应用组件
├── App-test.tsx              # 应用测试文件
├── vite-env.d.ts             # Vite 环境类型定义
├── pages/                     # 页面组件目录
│   └── orders/               # 订单相关页面
│       ├── index.ts          # 订单模块导出文件
│       ├── OrderDetail.tsx   # 订单详情页面
│       ├── CreateOrder.tsx   # 创建订单页面
│       ├── EditOrder.tsx     # 编辑订单页面
│       └── OrderGeneration.tsx # 订单生成页面
├── components/               # 可复用组件目录
│   └── generation/          # 订单生成相关组件
│       ├── OrderGenerationWizard.tsx # 订单生成向导
│       ├── ScenarioConfig.tsx        # 场景配置组件
│       ├── GenerationAnalytics.tsx   # 生成分析组件
│       ├── GenerationHistory.tsx     # 生成历史组件
│       └── GenerationScenarios.tsx   # 生成场景组件
├── types/                    # TypeScript 类型定义
│   ├── order.types.ts        # 订单相关类型
│   └── generation.types.ts   # 生成相关类型
├── hooks/                    # 自定义 React Hooks
│   ├── useOrderStatistics.ts # 订单统计数据 Hook
│   └── useGenerationHistory.ts # 生成历史数据 Hook
└── utils/                    # 工具函数目录
    ├── orderStatistics.ts    # 订单统计工具函数
    └── generationStatistics.ts # 生成统计工具函数
```

## 模块组织模式

### 1. 功能模块化组织
- **按业务功能分组**: orders(订单), generation(生成)
- **页面组件**: 完整的业务页面放在 `/pages` 目录
- **可复用组件**: 通用组件放在 `/components` 目录

### 2. 类型系统架构
- **集中类型定义**: 所有TypeScript类型在 `/types` 目录统一管理
- **模块化类型**: 按功能模块分类（order.types.ts, generation.types.ts）
- **严格类型检查**: 全项目采用TypeScript严格模式

### 3. 业务逻辑分层
- **Hooks层**: 自定义Hooks封装业务逻辑和状态管理
- **Utils层**: 纯函数工具，处理数据计算和转换
- **Components层**: UI组件，专注于展示和用户交互

## 文件命名约定

### TypeScript/React 文件
- **组件文件**: PascalCase (例: `OrderDetail.tsx`)
- **Hook文件**: camelCase with 'use' prefix (例: `useOrderStatistics.ts`)
- **类型文件**: camelCase with '.types' suffix (例: `order.types.ts`)
- **工具文件**: camelCase (例: `orderStatistics.ts`)

### 配置文件
- **配置文件**: kebab-case (例: `vite.config.ts`)
- **声明文件**: kebab-case (例: `vite-env.d.ts`)

### 目录命名
- **小写+连字符**: 所有目录使用小写字母和连字符 (例: `orders`, `generation`)

## 导入/导出模式

### 模块导出策略
```typescript
// pages/orders/index.ts - 统一导出模式
export { default as OrderDetail } from './OrderDetail';
export { default as CreateOrder } from './CreateOrder';
export { default as EditOrder } from './EditOrder';
export { default as OrderGeneration } from './OrderGeneration';
```

### 导入层次规范
1. **第三方库导入**: React, Ant Design, 其他npm包
2. **类型导入**: 项目内部类型定义
3. **组件导入**: 项目内部组件
4. **工具函数导入**: 项目内部工具和Hooks

## 配置文件组织

### TypeScript 配置
- `tsconfig.json` - 主配置文件
- `tsconfig.app.json` - 应用代码配置
- `tsconfig.node.json` - Node.js环境配置

### 构建和开发工具
- `vite.config.ts` - Vite构建配置
- `eslint.config.js` - 代码质量检查
- `package.json` - 项目元数据和脚本

## 预期扩展结构

### 计划中的目录结构
```
src/
├── services/                 # API服务层 (计划中)
├── store/                    # 状态管理 (计划中)
├── assets/                   # 静态资源 (计划中)
├── styles/                   # 样式文件 (计划中)
└── tests/                    # 测试文件 (计划中)
```

### 功能模块扩展模式
- **设备模块**: `pages/equipment/`, `components/equipment/`
- **工作流模块**: `pages/workflow/`, `components/workflow/`
- **监控模块**: `pages/monitoring/`, `components/monitoring/`

## 代码组织原则

### 1. 单一职责原则
- 每个文件专注于单一功能或职责
- 组件专注于UI展示，业务逻辑抽取到Hooks

### 2. 模块化设计
- 高内聚、低耦合的模块设计
- 清晰的模块边界和接口定义

### 3. 可扩展性
- 预留扩展空间，支持新功能模块添加
- 统一的命名和组织规范

### 4. 可维护性
- 清晰的目录结构和文件命名
- 统一的导入导出模式
- 完整的类型定义和文档

## 特殊目录说明

### `.claude/` 目录
- **context/**: 项目上下文文档，由Claude Code PM维护
- **prds/**: 产品需求文档，包含功能规格和测试计划
- **rules/**: 开发规则和最佳实践文档

### 构建产物
- `dist/` - 生产构建输出 (构建时生成)
- `node_modules/` - NPM依赖包 (npm install生成)

## 文件组织最佳实践

1. **保持目录层次扁平**: 避免过深的嵌套结构
2. **功能聚合**: 相关功能文件放在同一目录
3. **类型集中**: 类型定义统一管理，便于维护
4. **工具函数复用**: 通用工具函数提取到utils目录
5. **组件粒度适中**: 组件不宜过大或过小，保持合理复杂度