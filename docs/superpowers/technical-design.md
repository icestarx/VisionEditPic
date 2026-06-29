# Canvas Image Editor — 技术设计

## 架构概述

单页 React 应用，纯前端无后端。Fabric.js 管理画布渲染和标注交互。useReducer 管理 UI 状态。模块级单例 engine.js 封装画布/版本/绘制逻辑。

```
用户交互 → React 组件 → dispatch → useReducer → state 更新 → 重渲染
                          ↕
                      engine.js (Fabric Canvas)
                          ↕
                    Routin.ai API
```

## 核心模块

### engine.js — 画布引擎 (361 行)

全局模块单例，管理 Fabric.js Canvas 实例。分为 4 层：

**Canvas 层** — 初始化、tool 切换、光标样式、toDataURL

**Version 层** — 版本数组 `versions[]`，支持 add/get/switch。每个版本 `{ id, dataUrl, label, sourceVersionId, timestamp }`。画布只显示活跃版本。

**Drawing 层** — 鼠标事件处理 (`mouse:down/move/up`)。每个工具的绘制逻辑：
- Brush: Fabric 内建 freeDrawingMode
- Arrow: Line + 2 条 wing Line 组成三角头部
- Rect/Ellipse: Fabric Rect/Ellipse + 拖拽更新
- Eraser: `opt.pointer` + 对象坐标命中检测（不用 getBoundingRect，因为 fill:transparent 时它只返回描边框）
- Text: Fabric Textbox + enterEditing

**Undo 层** — 每次操作（形状 + 文字）作为原子组入栈。Ctrl+Z 弹出栈顶移除。

### state.js — 状态管理

`useReducer` 管理约 20 个 action。关键状态：

```js
{
  activeTool, color, brushSize,  // 工具参数
  status, submitStep,           // 提交流程
  viewMode,                     // 'edit' | 'compare'
  activeVersionId, versions[],  // 版本管理
  previewVersionId,             // 大图预览
  apiKeys, analysisModel,       // API 配置 (localStorage)
  confirmReset,                 // 上传确认
}
```

## 数据流

### 提交流程

```
1. Canvas.toDataURL() → PNG base64 截图（含标注叠加）
2. POST Routin.ai /chat/completions
   → model: analysisModel (默认 gpt-5.4)
   → system prompt: 中文标注理解指令
   → 返回 JSON { generation_prompt, edits[], preserve[], global_style }
3. callImageAPI(原图, generation_prompt)
   → POST Routin.ai /images/edits
   → model: gpt-image-2
   → 返回生成图 URL/base64
4. insertGeneratedImage → addVersion → clearAnnotations → 自动进入分屏对比
```

### 版本切换流程

```
setActiveVersion(id) → clearAnnotations() → renderEditView(id)
  → 清空标注对象 → 加载新版本图片 → 居中显示
```

## 橡皮擦设计

三层 fallback（针对 Fabric.js v6 的 getBoundingRect 在 fill:transparent 时只返回描边框问题）：
1. `opt.target` — Fabric 内部找到的目标
2. `canvas.findTarget(opt.e)` — 显式搜索
3. 手动命中检测：遍历所有非版本图像对象，用 `left/top/width/height` + 6px 容差

## 画笔连续绘制

Fabric.js 在 `_onMouseUpInDrawingMode` 内部设 `isDrawingMode = false`。修复：`handleMouseUp` 中设回 `canvas.isDrawingMode = true` 确保下一笔能进入绘图模式。

## API 端点

| 用途 | 端点 | 模型 |
|---|---|---|
| 视觉理解 | `api.routin.ai/v1/chat/completions` | 可配置 (默认 gpt-5.4) |
| 图片生成 | `api.routin.ai/v1/images/edits` | gpt-image-2 |
