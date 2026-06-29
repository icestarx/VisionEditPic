# Canvas Image Editor — 需求规格说明书

## 1. 概述

一个基于 Web 画布的电商产品图标注编辑工具。用户在画布上加载产品图，用画笔/箭头/文字/形状直接在图上进行标注，标注截图发送给视觉理解模型识别编辑意图，再调用图片生成 API 输出修改后的新图，新图放在原图旁边供对比和迭代。

## 2. 用户场景

- **角色：** 电商运营人员 / 产品图片设计师
- **场景：** 产品图需要局部修改（去水印、清除杂物、调整某个元素、替换背景局部）
- **流程：** 上传图片 → 画标注表达修改意图 → 提交 → AI 生成新图放旁边 → 对比 → 不满意可继续标注迭代

## 3. 功能需求

### 3.1 图片加载

| ID | 需求 | 优先级 |
|---|---|---|
| F1 | 支持拖拽图片到画布或点击上传按钮加载 | P0 |
| F2 | 支持粘贴剪贴板图片（Ctrl+V） | P1 |
| F3 | 加载后图片自适应画布视口，保留原图比例 | P0 |

### 3.2 标注工具

| ID | 需求 | 优先级 |
|---|---|---|
| F4 | 自由画笔：可调节颜色（默认红）和粗细（1-10px） | P0 |
| F5 | 箭头：起点按鼠标位置，终点带箭头三角，可配置颜色粗细 | P0 |
| F6 | 文字：点击输入位置弹出输入框，可配置颜色和字号 | P0 |
| F7 | 矩形框选：拖拽画矩形，描边颜色和粗细可调，填充为透明 | P1 |
| F8 | 椭圆框选：拖拽画椭圆，描边颜色和粗细可调，填充为透明 | P1 |
| F9 | 橡皮擦：擦除标注痕迹（仅擦标注，不影响原图） | P1 |
| F10 | 撤销/重做标注操作（仅标注历史，不含原图） | P1 |
| F11 | 清除全部标注 | P2 |

### 3.3 提交标注

| ID | 需求 | 优先级 |
|---|---|---|
| F12 | 点击"提交标注"将画布当前可见内容导出为 PNG 截图 | P0 |
| F13 | 截图包含原图 + 所有标注痕迹的叠加效果 | P0 |
| F14 | 截图以 base64 格式发送给 Routin.ai Chat Completions API | P0 |
| F15 | 调用视觉理解模型（Claude Sonnet 4.6），附带 system prompt 要求区分标注和内容、输出结构化编辑指令 | P0 |

### 3.4 图片生成

| ID | 需求 | 优先级 |
|---|---|---|
| F16 | 将原图 + 视觉理解输出的编辑指令发送给 OpenAI GPT-image-1 | P0 |
| F17 | 生成的新图插入画布，放在原图右侧（间距 40px）| P0 |
| F18 | 新图不与原图重叠，如果已有历史版本则依次向右排列 | P1 |
| F19 | 原图不移动、不修改、不删除 | P0 |

### 3.5 迭代编辑

| ID | 需求 | 优先级 |
|---|---|---|
| F20 | 用户可在新图上继续标注，发起新一轮修改 | P1 |
| F21 | 标注只能画在最上层，不能修改任意 AI 生成的图片 | P0 |
| F22 | 版本管理：记录每次生成的图片，支持查看历史版本 | P2 |

### 3.6 导出

| ID | 需求 | 优先级 |
|---|---|---|
| F23 | 导出最终图片（选中的版本）为 PNG 下载 | P1 |
| F24 | 导出不含标注痕迹的纯净版本 | P1 |

## 4. 非功能需求

| ID | 需求 |
|---|---|
| NF1 | 前端纯静态，无后端依赖。API Key 由用户在界面输入，存 localStorage |
| NF2 | 画布操作流畅，标注绘制延迟 < 50ms |
| NF3 | 支持主流浏览器：Chrome、Edge、Firefox、Safari |
| NF4 | 响应式布局，最小可用宽度 1024px |
| NF5 | 原图最大支持 4096×4096，生成图最大 2048×2048 |

## 5. 技术选型

| 层 | 技术 | 版本 |
|---|---|---|
| 框架 | React | 19.x |
| 画布 | Fabric.js | 6.x |
| 构建 | Vite | 6.x+ |
| 视觉理解 | Routin.ai (Claude Sonnet 4.6) | — |
| 图片生成 | OpenAI GPT-image-1 | — |
| 样式 | CSS Modules 或 Tailwind CSS | — |

## 6. API 接口

### 6.1 视觉理解 — Routin.ai

```
POST https://api.routin.ai/v1/chat/completions
Authorization: Bearer <api_key>

{
  "model": "claude-sonnet-4-6",
  "messages": [{
    "role": "user",
    "content": [
      { "type": "text", "text": "<system prompt>" },
      { "type": "image_url", "image_url": { "url": "data:image/png;base64,<screenshot>" } }
    ]
  }]
}

→ { "choices": [{ "message": { "content": "<编辑指令JSON>" } }] }
```

### 6.2 图片生成 — OpenAI

```
POST https://api.openai.com/v1/images/edits
Authorization: Bearer <api_key>
Content-Type: multipart/form-data

image: <原图文件>
prompt: <来自视觉理解的编辑指令>
n: 1
size: 1024x1024

→ { "data": [{ "url": "<生成图片URL>" }] }
```

## 7. 数据模型

```typescript
interface EditorState {
  originalImage: {
    dataUrl: string;        // 原图 base64
    width: number;
    height: number;
  };
  versions: Version[];       // 生成历史
  annotations: Annotation[]; // 当前标注（内存中，由 Fabric.js 管理）
  activeTool: ToolType;      // 当前选中的工具
  apiKeys: {
    routin: string;          // Routin.ai key (localStorage)
    openai: string;          // OpenAI key (localStorage)
  };
}

interface Version {
  id: string;
  imageDataUrl: string;      // 生成图 base64
  timestamp: number;
  parentVersionId: string | null; // 基于哪个版本生成的
  fabricObjectId: string;    // Fabric.js 中对应对象的 id
}
```

## 8. 风险与边界

| 风险 | 应对 |
|---|---|
| API Key 前端暴露 | Demo 阶段可接受，生产环境需后端代理 |
| 视觉理解误判标注 | System prompt 精细调优，区分标注痕迹和图片内容 |
| 图片生成结果不稳定 | 多轮迭代兜底，用户可重新提交 |
| 大图超 API 限制 | 前端压缩到 2048px 以内再发送 |
| CORS 限制 | Routin.ai 和 OpenAI 都支持 CORS，前端直调无问题 |

## 9. 范围外（不做）

- 用户登录/注册/权限
- 后端服务
- 多用户协作
- 图片素材库/历史管理
- 移动端适配
- 视频标注
