---
created: 2025-09-21T08:37:59Z
last_updated: 2025-09-21T08:37:59Z
version: 1.0
author: Claude Code PM System
---

# 技术上下文文档

## 技术栈概览

### 核心框架和库

#### 前端框架
- **React**: 19.1.1 (最新稳定版)
  - 使用函数组件和Hooks模式
  - Concurrent Features和Suspense支持
  - 严格模式开发环境
- **TypeScript**: ~5.8.3
  - 严格类型检查
  - 最新ES特性支持
  - 完整的类型安全

#### 构建工具链
- **Vite**: 7.1.2
  - 极速热重载 (HMR)
  - ES模块原生支持
  - 优化的生产构建
  - 开发服务器: http://localhost:5173
- **@vitejs/plugin-react**: 5.0.0
  - React Fast Refresh集成
  - JSX/TSX支持

#### UI和样式
- **Ant Design**: 5.27.4
  - 企业级UI组件库
  - 完整的设计系统
  - TypeScript原生支持
- **@ant-design/icons**: 6.0.2
  - 官方图标库
  - 按需加载优化

#### 路由和状态
- **React Router DOM**: 7.9.1
  - 现代化路由系统
  - 类型安全的路由配置
  - 嵌套路由支持
- **状态管理**: React内置Hooks
  - useState, useEffect, useContext
  - 自定义Hooks封装业务逻辑

#### 数据处理和可视化
- **Recharts**: 3.2.1
  - React图表库
  - 响应式图表组件
  - 丰富的图表类型
- **Axios**: 1.12.2
  - HTTP客户端
  - 请求/响应拦截器
  - Promise基础API
- **Lodash**: 4.17.21
  - 实用工具函数库
  - 数据处理和操作
- **Day.js**: 1.11.18
  - 轻量级日期处理库
  - Moment.js替代方案

### 开发工具和质量保证

#### 代码质量
- **ESLint**: 9.33.0
  - 现代化配置系统 (Flat Config)
  - TypeScript集成
  - React专用规则
- **@eslint/js**: 9.33.0
- **eslint-plugin-react-hooks**: 5.2.0
- **eslint-plugin-react-refresh**: 0.4.20
- **typescript-eslint**: 8.39.1

#### 类型支持
- **@types/react**: 19.1.10
- **@types/react-dom**: 19.1.7
- **@types/lodash**: 4.17.20
- **@types/react-router-dom**: 5.3.3

#### 全局配置
- **globals**: 16.3.0
  - 全局变量类型定义
  - 运行环境配置

## 开发环境配置

### Node.js和包管理
- **包管理器**: npm (推荐)
- **Node.js版本**: 支持ES模块 (推荐16+)
- **包管理策略**: package-lock.json锁定版本

### TypeScript配置
```json
// tsconfig.json 配置要点
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "react-jsx"
  }
}
```

### Vite配置特性
- **开发服务器**: 快速冷启动
- **热模块替换**: 保持状态的快速更新
- **生产优化**: 自动代码分割和压缩
- **TypeScript支持**: 原生TS/TSX处理

### ESLint配置
- **扁平配置**: 使用现代化的ESLint配置格式
- **TypeScript集成**: 类型感知的代码检查
- **React规则**: React Hooks和组件最佳实践
- **自动修复**: 支持--fix参数自动修复

## 项目特定技术决策

### 架构模式
1. **函数式组件**: 全面采用React函数组件
2. **Hooks模式**: 使用Hooks管理状态和副作用
3. **TypeScript优先**: 严格类型检查，类型安全
4. **模块化设计**: 按功能模块组织代码

### 状态管理策略
- **本地状态**: useState + useEffect
- **共享状态**: useContext (必要时)
- **服务端状态**: 自定义Hooks + Axios
- **避免过度工程**: 不使用Redux等重型状态管理

### 样式解决方案
- **Ant Design主题**: 统一的设计语言
- **CSS-in-JS**: Ant Design内置样式系统
- **响应式设计**: 支持多种屏幕尺寸
- **自定义样式**: 最小化，优先使用Ant Design组件

### API集成模式
- **Axios实例**: 统一的HTTP客户端配置
- **自定义Hooks**: 封装API调用逻辑
- **错误处理**: 统一的错误处理机制
- **类型安全**: 完整的API响应类型定义

## 性能优化策略

### 构建优化
- **代码分割**: Vite自动分割
- **Tree Shaking**: 移除未使用代码
- **资源压缩**: 生产环境自动压缩
- **缓存策略**: 浏览器缓存优化

### 运行时优化
- **React.memo**: 组件记忆化
- **useMemo/useCallback**: Hooks优化
- **懒加载**: React.lazy + Suspense
- **虚拟化**: 大列表性能优化 (计划中)

### 开发体验优化
- **热重载**: 毫秒级更新
- **类型检查**: 实时类型错误提示
- **代码提示**: 完整的IDE支持
- **自动格式化**: ESLint自动修复

## 工具链集成

### Claude Code PM系统
- **PRD管理**: 产品需求文档管理
- **任务跟踪**: 开发任务管理
- **代码规范**: 自动化代码质量检查
- **测试集成**: 测试计划和执行

### 开发脚本
```json
{
  "dev": "vite",              // 开发服务器
  "build": "tsc -b && vite build",  // 生产构建
  "lint": "eslint .",         // 代码检查
  "preview": "vite preview"   // 构建预览
}
```

## 依赖管理策略

### 版本控制
- **主要依赖**: 使用^符号，允许小版本更新
- **开发依赖**: 锁定主版本，保证构建一致性
- **类型依赖**: 与对应库版本保持同步

### 安全考虑
- **依赖审计**: 定期npm audit检查
- **版本更新**: 及时更新安全补丁
- **最小依赖**: 只添加必要的依赖

### 包大小优化
- **按需导入**: Ant Design按需加载
- **Tree Shaking**: 自动移除未使用代码
- **Bundle分析**: 定期分析包大小

## 浏览器兼容性

### 目标浏览器
- **Chrome**: 90+ (主要目标)
- **Firefox**: 88+
- **Safari**: 14+
- **Edge**: 90+

### 技术兼容性
- **ES2020**: 现代JavaScript特性
- **ES模块**: 原生ES模块支持
- **Web标准**: 使用标准Web API
- **Polyfill**: 必要时使用Vite polyfill

## 未来技术规划

### 短期计划
1. **测试框架**: Jest + React Testing Library
2. **API Mock**: MSW (Mock Service Worker)
3. **状态管理**: 考虑Zustand (如需要)
4. **样式增强**: CSS模块或styled-components

### 长期考虑
1. **微前端**: 模块联邦 (如需要)
2. **PWA**: 渐进式Web应用
3. **SSR**: 服务端渲染 (如需要)
4. **移动端**: React Native或PWA

## 开发最佳实践

### 代码质量
1. **类型安全**: 100%TypeScript覆盖
2. **代码格式**: ESLint + Prettier
3. **组件粒度**: 适中的组件大小
4. **测试覆盖**: 关键功能单元测试

### 性能最佳实践
1. **避免过度渲染**: 合理使用memo和useMemo
2. **状态提升**: 合理的状态管理位置
3. **资源优化**: 图片和资源懒加载
4. **网络优化**: API调用去重和缓存

### 维护性
1. **文档完整**: 代码注释和文档
2. **命名规范**: 一致的命名约定
3. **模块化**: 高内聚低耦合
4. **版本管理**: 语义化版本控制