---
created: 2025-09-21T08:37:59Z
last_updated: 2025-09-21T08:37:59Z
version: 1.0
author: Claude Code PM System
---

# 项目代码风格指南

## 代码风格总则

### 核心原则
1. **一致性优于个人偏好**: 统一的代码风格比个人喜好更重要
2. **可读性优于简洁性**: 代码应该清晰易懂，而不是过分追求简洁
3. **显式优于隐式**: 明确的代码逻辑比隐式的技巧更好
4. **类型安全优于灵活性**: TypeScript严格模式，保证类型安全

### 工具链支持
- **ESLint**: 代码质量检查和风格统一
- **TypeScript**: 严格类型检查
- **Prettier**: 代码格式化 (计划集成)
- **VS Code**: 推荐的开发环境配置

## TypeScript 代码规范

### 类型定义规范

#### 接口命名
```typescript
// ✅ 正确: 使用PascalCase，描述性命名
interface OrderData {
  id: string;
  name: string;
  status: OrderStatus;
  createdAt: Date;
}

// ✅ 正确: 泛型接口
interface ApiResponse<T> {
  data: T;
  success: boolean;
  message: string;
}

// ❌ 错误: 使用I前缀
interface IOrder { }

// ❌ 错误: 缩写和不描述性命名
interface OrdData { }
```

#### 类型别名
```typescript
// ✅ 正确: 联合类型使用type
type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';

// ✅ 正确: 复杂类型组合
type OrderWithHistory = Order & {
  history: OrderHistoryEntry[];
};

// ✅ 正确: 函数类型
type EventHandler = (event: OrderEvent) => void;
```

#### 枚举定义
```typescript
// ✅ 正确: 使用const enum提升性能
const enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

// ✅ 正确: 数字枚举使用明确的值
enum Priority {
  LOW = 1,
  MEDIUM = 2,
  HIGH = 3,
  URGENT = 4,
}
```

### 函数和方法规范

#### 函数声明
```typescript
// ✅ 正确: 函数声明，明确的参数和返回类型
function calculateOrderTotal(
  items: OrderItem[],
  discountRate: number = 0
): number {
  return items.reduce((total, item) => total + item.price, 0) * (1 - discountRate);
}

// ✅ 正确: 箭头函数用于简单表达式
const formatCurrency = (amount: number): string => 
  new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
  }).format(amount);

// ✅ 正确: 异步函数
async function fetchOrderData(id: string): Promise<Order> {
  const response = await api.get(`/orders/${id}`);
  return response.data;
}
```

#### 参数和返回值
```typescript
// ✅ 正确: 使用对象参数避免参数过多
interface CreateOrderParams {
  name: string;
  description?: string;
  priority: Priority;
  assignee?: string;
}

function createOrder(params: CreateOrderParams): Promise<Order> {
  // 实现逻辑
}

// ✅ 正确: 明确的可选参数
function formatDate(date: Date, format?: string): string {
  // 实现逻辑
}
```

### 类和组件规范

#### React组件
```typescript
// ✅ 正确: 完整的组件类型定义
interface OrderListProps {
  orders: Order[];
  loading: boolean;
  onOrderSelect: (order: Order) => void;
  onOrderUpdate?: (order: Order) => void;
  className?: string;
}

const OrderList: React.FC<OrderListProps> = ({ 
  orders, 
  loading, 
  onOrderSelect,
  onOrderUpdate,
  className 
}) => {
  if (loading) {
    return <Spin size="large" />;
  }

  return (
    <div className={className}>
      {orders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          onClick={() => onOrderSelect(order)}
          onUpdate={onOrderUpdate}
        />
      ))}
    </div>
  );
};

// ✅ 正确: 组件导出
export default OrderList;
```

#### 自定义Hooks
```typescript
// ✅ 正确: Hook命名和类型定义
interface UseOrdersReturn {
  orders: Order[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  createOrder: (order: CreateOrderParams) => Promise<Order>;
  updateOrder: (id: string, updates: Partial<Order>) => Promise<Order>;
}

const useOrders = (): UseOrdersReturn => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderService.getOrders();
      setOrders(data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 其他方法实现...

  return { orders, loading, error, refetch, createOrder, updateOrder };
};
```

## 命名约定

### 文件和目录命名

#### 文件命名规则
```
// React组件文件
OrderList.tsx          // ✅ PascalCase
OrderDetail.tsx         // ✅ PascalCase

// Hook文件  
useOrders.ts           // ✅ camelCase with 'use' prefix
useOrderStatistics.ts  // ✅ camelCase with 'use' prefix

// 工具函数文件
orderUtils.ts          // ✅ camelCase
dateHelpers.ts         // ✅ camelCase

// 类型定义文件
order.types.ts         // ✅ camelCase with '.types' suffix
api.types.ts           // ✅ camelCase with '.types' suffix

// 常量文件
constants.ts           // ✅ camelCase
config.ts              // ✅ camelCase
```

#### 目录命名规则
```
src/
├── components/        // ✅ 小写复数
├── pages/            // ✅ 小写复数
├── hooks/            // ✅ 小写复数
├── utils/            // ✅ 小写复数
├── types/            // ✅ 小写复数
├── services/         // ✅ 小写复数
└── assets/           // ✅ 小写复数
```

### 变量和函数命名

#### 变量命名
```typescript
// ✅ 正确: 描述性的camelCase
const orderList = [];
const isOrderLoading = false;
const selectedOrderId = null;
const orderCreationTimestamp = Date.now();

// ✅ 正确: 布尔值使用is/has/can前缀
const isVisible = true;
const hasPermission = false;
const canEdit = true;

// ✅ 正确: 常量使用UPPER_SNAKE_CASE
const API_BASE_URL = 'https://api.example.com';
const MAX_RETRY_COUNT = 3;
const DEFAULT_PAGE_SIZE = 20;

// ❌ 错误: 缩写和不描述性命名
const ord = [];
const temp = {};
const data = null;
```

#### 函数命名
```typescript
// ✅ 正确: 动词开头，描述性命名
function fetchOrderList() { }
function createNewOrder() { }
function updateOrderStatus() { }
function validateOrderData() { }

// ✅ 正确: 事件处理函数
function handleOrderClick() { }
function handleFormSubmit() { }
function handleInputChange() { }

// ✅ 正确: 工具函数
function formatOrderDate() { }
function calculateOrderTotal() { }
function generateOrderId() { }

// ❌ 错误: 不描述性的命名
function doStuff() { }
function process() { }
function handle() { }
```

## 代码组织规范

### 文件内容组织

#### React组件文件结构
```typescript
// 1. 导入语句 (第三方 -> 内部)
import React, { useState, useEffect, useCallback } from 'react';
import { Button, Table, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';

import { Order } from '../types/order.types';
import { useOrders } from '../hooks/useOrders';
import { formatDate } from '../utils/dateHelpers';

// 2. 类型定义
interface OrderListProps {
  filters?: OrderFilters;
  onOrderSelect?: (order: Order) => void;
}

interface OrderFilters {
  status?: OrderStatus;
  dateRange?: [Date, Date];
}

// 3. 常量定义
const COLUMNS = [
  {
    title: '订单号',
    dataIndex: 'id',
    key: 'id',
  },
  // 其他列定义...
];

// 4. 组件实现
const OrderList: React.FC<OrderListProps> = ({ filters, onOrderSelect }) => {
  // Hook调用
  const navigate = useNavigate();
  const { orders, loading, error, refetch } = useOrders();

  // 状态定义
  const [selectedRows, setSelectedRows] = useState<Order[]>([]);

  // 副作用
  useEffect(() => {
    refetch();
  }, [filters, refetch]);

  // 事件处理函数
  const handleRowClick = useCallback((order: Order) => {
    onOrderSelect?.(order);
    navigate(`/orders/${order.id}`);
  }, [onOrderSelect, navigate]);

  // 渲染逻辑
  if (loading) return <Spin size="large" />;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <Table
      dataSource={orders}
      columns={COLUMNS}
      onRow={(record) => ({
        onClick: () => handleRowClick(record),
      })}
      rowKey="id"
    />
  );
};

// 5. 导出
export default OrderList;
```

#### Hook文件结构
```typescript
// 1. 导入语句
import { useState, useEffect, useCallback } from 'react';
import { orderService } from '../services/orderService';
import { Order, CreateOrderParams } from '../types/order.types';

// 2. 类型定义
interface UseOrdersOptions {
  autoFetch?: boolean;
  initialFilters?: OrderFilters;
}

interface UseOrdersReturn {
  orders: Order[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  createOrder: (params: CreateOrderParams) => Promise<Order>;
}

// 3. Hook实现
export const useOrders = (options: UseOrdersOptions = {}): UseOrdersReturn => {
  const { autoFetch = true, initialFilters } = options;

  // 状态定义
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // 方法实现
  const refetch = useCallback(async () => {
    // 实现逻辑
  }, [initialFilters]);

  const createOrder = useCallback(async (params: CreateOrderParams) => {
    // 实现逻辑
  }, []);

  // 副作用
  useEffect(() => {
    if (autoFetch) {
      refetch();
    }
  }, [autoFetch, refetch]);

  return {
    orders,
    loading,
    error,
    refetch,
    createOrder,
  };
};
```

### 导入导出规范

#### 导入顺序
```typescript
// 1. Node.js内置模块
import path from 'path';
import fs from 'fs';

// 2. 第三方库 (React及其生态)
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// 3. 第三方UI库
import { Button, Table, Form } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';

// 4. 第三方工具库
import axios from 'axios';
import dayjs from 'dayjs';
import _ from 'lodash';

// 5. 内部类型定义
import type { Order, OrderStatus } from './types/order.types';
import type { ApiResponse } from './types/api.types';

// 6. 内部组件
import OrderList from './components/OrderList';
import OrderForm from './components/OrderForm';

// 7. 内部Hooks和工具
import { useOrders } from './hooks/useOrders';
import { formatDate } from './utils/dateHelpers';

// 8. 内部服务
import { orderService } from './services/orderService';

// 9. 样式文件
import './styles/OrderPage.css';
```

#### 导出规范
```typescript
// ✅ 正确: 默认导出用于主要组件
export default OrderList;

// ✅ 正确: 命名导出用于工具函数
export { formatDate, calculateTotal };

// ✅ 正确: 类型导出
export type { Order, OrderStatus };

// ✅ 正确: 统一导出文件
// components/index.ts
export { default as OrderList } from './OrderList';
export { default as OrderForm } from './OrderForm';
export { default as OrderDetail } from './OrderDetail';
```

## 注释和文档规范

### 注释原则
1. **代码即文档**: 优先通过清晰的代码自说明
2. **注释说明为什么**: 解释代码的目的和意图，而非实现细节
3. **保持注释更新**: 代码修改时同步更新注释
4. **避免显而易见**: 不为简单明了的代码添加注释

### 注释类型和格式

#### 函数和方法注释
```typescript
/**
 * 计算订单总金额，包含折扣和税费
 * @param items 订单项目列表
 * @param discountRate 折扣率，范围0-1
 * @param taxRate 税率，范围0-1
 * @returns 计算后的总金额
 */
function calculateOrderTotal(
  items: OrderItem[],
  discountRate: number = 0,
  taxRate: number = 0
): number {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountedAmount = subtotal * (1 - discountRate);
  return discountedAmount * (1 + taxRate);
}

/**
 * 自定义Hook：管理订单数据和相关操作
 * 
 * 提供订单列表获取、创建、更新等功能，包含加载状态和错误处理
 * 
 * @param options 配置选项
 * @returns 订单数据和操作方法
 */
export const useOrders = (options: UseOrdersOptions = {}): UseOrdersReturn => {
  // 实现代码...
};
```

#### 复杂逻辑注释
```typescript
function processOrderQueue() {
  // 按优先级排序订单，紧急订单优先处理
  const sortedOrders = orders.sort((a, b) => {
    if (a.priority !== b.priority) {
      return b.priority - a.priority; // 数字越大优先级越高
    }
    // 同优先级按创建时间排序
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  // TODO: 实现并发处理限制，避免系统过载
  // FIXME: 处理失败订单的重试机制需要优化
  
  return sortedOrders;
}
```

#### 组件文档注释
```typescript
/**
 * 订单列表组件
 * 
 * 展示订单列表，支持筛选、搜索、排序等功能
 * 
 * @example
 * ```tsx
 * <OrderList
 *   filters={{ status: 'pending' }}
 *   onOrderSelect={(order) => navigate(`/orders/${order.id}`)}
 * />
 * ```
 */
interface OrderListProps {
  /** 筛选条件 */
  filters?: OrderFilters;
  /** 订单选择回调 */
  onOrderSelect?: (order: Order) => void;
  /** 自定义样式类名 */
  className?: string;
}

const OrderList: React.FC<OrderListProps> = ({ 
  filters, 
  onOrderSelect, 
  className 
}) => {
  // 组件实现...
};
```

## 错误处理规范

### 错误处理原则
1. **早期发现**: 尽早检测和处理错误
2. **明确类型**: 使用具体的错误类型
3. **用户友好**: 提供友好的错误信息
4. **日志记录**: 完整的错误日志记录

### 错误处理实现
```typescript
// ✅ 正确: 自定义错误类型
class OrderValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public value: unknown
  ) {
    super(message);
    this.name = 'OrderValidationError';
  }
}

// ✅ 正确: 错误边界组件
class OrderErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  { hasError: boolean; error?: Error }
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Order component error:', error, errorInfo);
    // 错误上报逻辑
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>订单处理出现错误</h2>
          <p>请刷新页面重试，如问题持续请联系技术支持。</p>
        </div>
      );
    }

    return this.props.children;
  }
}

// ✅ 正确: 异步错误处理
async function createOrder(orderData: CreateOrderParams): Promise<Order> {
  try {
    // 参数验证
    if (!orderData.name) {
      throw new OrderValidationError('订单名称不能为空', 'name', orderData.name);
    }

    const response = await orderService.create(orderData);
    return response.data;
  } catch (error) {
    if (error instanceof OrderValidationError) {
      // 验证错误 - 显示具体字段错误
      throw error;
    } else if (axios.isAxiosError(error)) {
      // 网络错误 - 转换为用户友好的消息
      throw new Error('网络请求失败，请检查网络连接后重试');
    } else {
      // 未知错误 - 记录日志并显示通用错误
      console.error('创建订单时发生未知错误:', error);
      throw new Error('创建订单失败，请稍后重试');
    }
  }
}
```

## 性能优化规范

### React性能优化
```typescript
// ✅ 正确: 使用React.memo优化组件
const OrderCard = React.memo<OrderCardProps>(({ order, onUpdate }) => {
  return (
    <Card title={order.name}>
      {/* 组件内容 */}
    </Card>
  );
});

// ✅ 正确: 使用useMemo优化计算
const OrderSummary: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const statistics = useMemo(() => {
    return {
      total: orders.length,
      completed: orders.filter(o => o.status === 'completed').length,
      pending: orders.filter(o => o.status === 'pending').length,
    };
  }, [orders]);

  return <div>{/* 渲染统计信息 */}</div>;
};

// ✅ 正确: 使用useCallback优化回调函数
const OrderList: React.FC<OrderListProps> = ({ onOrderSelect }) => {
  const handleRowClick = useCallback((order: Order) => {
    onOrderSelect?.(order);
  }, [onOrderSelect]);

  return (
    <Table 
      onRow={(record) => ({
        onClick: () => handleRowClick(record),
      })}
    />
  );
};
```

### 代码分割和懒加载
```typescript
// ✅ 正确: 路由级代码分割
const OrderListPage = React.lazy(() => import('./pages/OrderListPage'));
const OrderDetailPage = React.lazy(() => import('./pages/OrderDetailPage'));

// ✅ 正确: 组件级代码分割
const HeavyComponent = React.lazy(() => import('./components/HeavyComponent'));

// ✅ 正确: 使用Suspense包装
<Suspense fallback={<Spin size="large" />}>
  <OrderListPage />
</Suspense>
```

## 测试规范

### 测试文件命名和组织
```
src/
├── components/
│   ├── OrderList.tsx
│   └── __tests__/
│       └── OrderList.test.tsx
├── hooks/
│   ├── useOrders.ts
│   └── __tests__/
│       └── useOrders.test.ts
└── utils/
    ├── orderHelpers.ts
    └── __tests__/
        └── orderHelpers.test.ts
```

### 测试代码规范
```typescript
// ✅ 正确: 测试文件结构
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrderList } from '../OrderList';
import { mockOrders } from '../../__mocks__/orderData';

describe('OrderList', () => {
  describe('渲染测试', () => {
    it('应该正确渲染订单列表', () => {
      render(<OrderList orders={mockOrders} />);
      
      expect(screen.getByText('订单列表')).toBeInTheDocument();
      expect(screen.getAllByTestId('order-item')).toHaveLength(mockOrders.length);
    });

    it('加载状态下应该显示加载指示器', () => {
      render(<OrderList orders={[]} loading={true} />);
      
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });
  });

  describe('交互测试', () => {
    it('点击订单项应该触发选择回调', async () => {
      const onOrderSelect = jest.fn();
      render(
        <OrderList orders={mockOrders} onOrderSelect={onOrderSelect} />
      );

      await userEvent.click(screen.getAllByTestId('order-item')[0]);
      
      expect(onOrderSelect).toHaveBeenCalledWith(mockOrders[0]);
    });
  });
});
```

## 安全规范

### 数据验证
```typescript
// ✅ 正确: 输入验证
function validateOrderData(data: unknown): data is CreateOrderParams {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  const order = data as CreateOrderParams;
  
  return (
    typeof order.name === 'string' &&
    order.name.length > 0 &&
    order.name.length <= 100 &&
    ['low', 'medium', 'high'].includes(order.priority)
  );
}

// ✅ 正确: 安全的数据处理
function sanitizeOrderInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // 移除潜在的HTML标签
    .substring(0, 100); // 限制长度
}
```

### 敏感信息处理
```typescript
// ✅ 正确: 避免在客户端存储敏感信息
interface PublicOrderData {
  id: string;
  name: string;
  status: OrderStatus;
  // 不包含敏感信息如密码、令牌等
}

// ✅ 正确: 安全的API调用
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器添加认证信息
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken(); // 从安全存储获取
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

这份代码风格指南确保了项目代码的一致性、可读性和可维护性，为团队协作提供了清晰的规范基础。