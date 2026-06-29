# Canvas Image Editor

基于 Web 画布的电商产品图 AI 标注编辑工具。在画布上对产品图标注修改意见，AI 自动理解标注并生成修改后的新图。

## 快速开始

```bash
npm install
npm run dev
# 打开 http://127.0.0.1:5173
```

## 使用步骤

1. **上传图片** — 拖拽/点击上传/粘贴 (Ctrl+V)
2. **画标注** — 用箭头/画笔/矩形/椭圆/文字在图上标注修改意见
3. **提交** — 点击 [提交标注]，AI 分析标注并生成新图
4. **对比** — 自动进入分屏对比，保留/返回/重新生成
5. **迭代** — 双击版本缩略图预览大图，点击切换继续编辑

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | React 19 + Vite 7 |
| 画布 | Fabric.js 6 |
| 字体 | Rubik + Nunito Sans |
| AI 视觉 | Routin.ai (可配置模型，默认 gpt-5.4) |
| AI 生成 | Routin.ai Images API (gpt-image-2) |

## 配置

点击右上角齿轮图标 → 输入 Routin.ai API Key + 分析模型名称。

Key 仅存储在浏览器 localStorage，不上传服务器。

## 标注工具

| 工具 | 快捷键 | 说明 |
|---|---|---|
| 箭头 | A | 带三角头，自动弹出描述文字 |
| 画笔 | B | 自由涂抹 |
| 矩形 | R | 框选区域 |
| 椭圆 | E | 圈选区域 |
| 文字 | T | 点击放置文字 |
| 橡皮 | D | 点击标注删除 |
| 撤销 | Ctrl+Z | 撤销最近操作 |

## 项目结构

```
src/
├── App.jsx              — 布局 + 路由
├── state.js             — useReducer 状态
├── styles.css           — 全局样式
├── canvas/
│   └── engine.js        — Fabric.js 画布引擎（版本/绘制/交互）
└── components/
    ├── TopBar.jsx       — 上传/提交/导出/设置
    ├── ToolBar.jsx      — 标注工具 + 撤销
    ├── CanvasArea.jsx   — 画布区域
    ├── BottomBar.jsx    — 画笔粗细/颜色
    ├── VersionBar.jsx   — 版本缩略图条
    ├── CompareBar.jsx   — 分屏对比操作
    ├── PreviewModal.jsx — 大图预览
    └── SettingsModal.jsx — API 配置
```
