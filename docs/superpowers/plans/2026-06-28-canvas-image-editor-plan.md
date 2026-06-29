# Canvas Image Editor — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a web-based e-commerce product image annotation editor with Fabric.js canvas, annotation tools, and AI-powered image editing.

**Architecture:** Single-page React app. Fabric.js manages the canvas (image layer + annotation layer). React manages UI shell (TopBar, ToolBar, BottomBar). State via useReducer. CSS custom properties for theming per UI/UX doc.

**Tech Stack:** React 19, Vite 7, Fabric.js 6, plain CSS (no framework dependency)

---

### Task 1: Project scaffolding

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `src/main.jsx`

- [ ] **Step 1: Create package.json**

```bash
cd /home/myproject/canvas && npm init -y
npm install react@19 react-dom@19 fabric@6
npm install -D vite@7 @vitejs/plugin-react
```

- [ ] **Step 2: Create vite.config.js**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173 }
})
```

- [ ] **Step 3: Create index.html**

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Canvas Image Editor</title>
    <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;500;600;700&family=Rubik:wght@500;600;700&display=swap" rel="stylesheet">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Create src/main.jsx**

```jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 5: Verify dev server starts**

```bash
npm run dev
# Expected: Vite dev server running at http://127.0.0.1:5173
```

---

### Task 2: Global styles (CSS custom properties)

**Files:**
- Create: `src/styles.css`

- [ ] **Step 1: Write CSS custom properties and reset**

```css
*,
*::before,
*::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --canvas-bg: #1E1E2E;
  --canvas-surface: #2A2A3C;
  --canvas-border: #3E3E52;
  --surface: #FFFFFF;
  --background: #F8FAFC;
  --border: #E4E7EB;
  --primary: #1E3A5F;
  --primary-hover: #2A4F7F;
  --annotation: #DC2626;
  --annotation-blue: #2563EB;
  --annotation-green: #059669;
  --annotation-yellow: #F59E0B;
  --success: #059669;
  --error: #DC2626;
  --text-primary: #0F172A;
  --text-secondary: #64748B;
  --text-muted: #94A3B8;
  --muted: #F1F3F5;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.08);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.1);
  --font-sans: 'Nunito Sans', -apple-system, sans-serif;
  --font-heading: 'Rubik', -apple-system, sans-serif;
}

html, body, #root { width: 100%; height: 100%; overflow: hidden; }
body { font-family: var(--font-sans); font-size: 14px; color: var(--text-primary); background: var(--background); -webkit-font-smoothing: antialiased; }

button { font-family: inherit; cursor: pointer; border: none; outline: none; }
button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
input { font-family: inherit; }
```

---

### Task 3: App shell + layout

**Files:**
- Create: `src/App.jsx`

- [ ] **Step 1: Write App.jsx with layout**

```jsx
import { useReducer, useCallback } from 'react'
import TopBar from './components/TopBar.jsx'
import ToolBar from './components/ToolBar.jsx'
import BottomBar from './components/BottomBar.jsx'
import CanvasArea from './components/CanvasArea.jsx'
import { initialState, editorReducer } from './state.js'

export default function App() {
  const [state, dispatch] = useReducer(editorReducer, initialState)

  const handleToolChange = useCallback((tool) => dispatch({ type: 'SET_TOOL', tool }), [])
  const handleColorChange = useCallback((color) => dispatch({ type: 'SET_COLOR', color }), [])
  const handleBrushSizeChange = useCallback((size) => dispatch({ type: 'SET_BRUSH_SIZE', size }), [])
  const handleUpload = useCallback((imageData) => dispatch({ type: 'LOAD_IMAGE', imageData }), [])
  const handleSubmit = useCallback(() => dispatch({ type: 'SUBMIT' }), [])

  return (
    <div className="app-layout">
      <TopBar state={state} onUpload={handleUpload} onSubmit={handleSubmit} />
      <div className="app-main">
        <ToolBar activeTool={state.activeTool} color={state.color} onToolChange={handleToolChange} />
        <CanvasArea state={state} dispatch={dispatch} />
      </div>
      <BottomBar
        state={state}
        onColorChange={handleColorChange}
        onBrushSizeChange={handleBrushSizeChange}
      />
    </div>
  )
}
```

- [ ] **Step 2: Add layout styles to styles.css**

```css
.app-layout { display: grid; grid-template-rows: 56px 1fr 40px; width: 100%; height: 100%; }
.app-main { display: flex; flex-direction: row; overflow: hidden; }
```

---

### Task 4: State management (reducer)

**Files:**
- Create: `src/state.js`

- [ ] **Step 1: Write state.js**

```js
export const ANNOTATION_COLORS = ['#DC2626', '#2563EB', '#059669', '#F59E0B']

export const initialState = {
  activeTool: 'brush',
  color: '#DC2626',
  brushSize: 4,
  zoom: 100,
  status: 'idle',         // idle | ready | submitting | done | error
  hasImage: false,
  errorMessage: null,
  fabricReady: false,
}

export function editorReducer(state, action) {
  switch (action.type) {
    case 'SET_TOOL':
      return { ...state, activeTool: action.tool }
    case 'SET_COLOR':
      return { ...state, color: action.color }
    case 'SET_BRUSH_SIZE':
      return { ...state, brushSize: action.size }
    case 'SET_ZOOM':
      return { ...state, zoom: action.zoom }
    case 'LOAD_IMAGE':
      return { ...state, hasImage: true, status: 'ready', errorMessage: null }
    case 'SUBMIT':
      return { ...state, status: 'submitting', errorMessage: null }
    case 'SUBMIT_DONE':
      return { ...state, status: 'done' }
    case 'SUBMIT_ERROR':
      return { ...state, status: 'error', errorMessage: action.error }
    case 'FABRIC_READY':
      return { ...state, fabricReady: true }
    default:
      return state
  }
}
```

---

### Task 5: Tool bar component

**Files:**
- Create: `src/components/ToolBar.jsx`
- Create: `src/components/ToolBar.css`

- [ ] **Step 1: Write ToolBar.jsx**

```jsx
const TOOLS = [
  { id: 'brush', label: '画笔', shortcut: 'B' },
  { id: 'arrow', label: '箭头', shortcut: 'A' },
  { id: 'text', label: '文字', shortcut: 'T' },
  { id: 'rect', label: '矩形', shortcut: 'R' },
  { id: 'ellipse', label: '椭圆', shortcut: 'E' },
  { id: 'eraser', label: '橡皮', shortcut: 'D' },
]

export default function ToolBar({ activeTool, color, onToolChange }) {
  return (
    <div className="toolbar">
      {TOOLS.map((tool, i) => (
        <React.Fragment key={tool.id}>
          {i === 3 && <div className="toolbar-divider" />}
          <button
            className={`toolbar-btn ${activeTool === tool.id ? 'active' : ''}`}
            onClick={() => onToolChange(tool.id)}
            title={`${tool.label} (${tool.shortcut})`}
            aria-label={tool.label}
            aria-pressed={activeTool === tool.id}
          >
            <ToolIcon id={tool.id} color={activeTool === tool.id ? '#fff' : color} />
            <span className="toolbar-label">{tool.label}</span>
          </button>
        </React.Fragment>
      ))}
    </div>
  )
}

function ToolIcon({ id, color }) {
  const size = 20
  switch (id) {
    case 'brush':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
          <path d="m9.06 11.9 3.04 3.04-7.07 4.24a1.5 1.5 0 0 1-2.12-2.12l4.24-7.07Z"/>
          <path d="m13.41 6.48 4.11 4.11c.52.52.53 1.38.02 1.9l-4.25 4.25"/>
        </svg>
      )
    case 'arrow':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
          <path d="M5 19 19 5"/><path d="M5 5h14v14"/>
        </svg>
      )
    case 'text':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/></svg>
    case 'rect':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
    case 'ellipse':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg>
    case 'eraser':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"><polyline points="7 7 17 17"/><line x1="17" x2="7" y1="7" y2="17"/></svg>
    default:
      return null
  }
}
```

- [ ] **Step 2: Add ToolBar CSS**

```css
.toolbar { display: flex; flex-direction: column; width: 48px; padding: 8px 6px; gap: 4px; background: var(--surface); border-right: 1px solid var(--border); align-items: center; }
.toolbar-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 36px; height: 36px; gap: 2px; background: transparent; border-radius: var(--radius-md); color: var(--text-secondary); transition: background 0.15s, color 0.15s; }
.toolbar-btn:hover { background: var(--muted); color: var(--text-primary); }
.toolbar-btn.active { background: var(--primary); color: #fff; }
.toolbar-label { font-size: 10px; line-height: 1; }
.toolbar-divider { width: 24px; height: 1px; background: var(--border); margin: 4px 0; }
```

---

### Task 6: Canvas area with Fabric.js

**Files:**
- Create: `src/components/CanvasArea.jsx`
- Create: `src/components/CanvasArea.css`
- Create: `src/canvas/engine.js`

- [ ] **Step 1: Write canvas engine (src/canvas/engine.js)**

This module encapsulates all Fabric.js logic: init, load image, tool switching, annotation drawing.

```js
import { Canvas, PencilBrush, FabricImage, Line, IText, Rect, Ellipse, Group } from 'fabric'

let canvas = null
let originalImage = null
let annotationGroup = null
let isDrawing = false
let drawStart = null
let currentObject = null

export function initCanvas(canvasEl, options = {}) {
  canvas = new Canvas(canvasEl, {
    backgroundColor: '#1E1E2E',
    selection: true,
    width: canvasEl.parentElement.clientWidth,
    height: canvasEl.parentElement.clientHeight,
  })

  annotationGroup = new Group([], {
    selectable: false,
    evented: false,
  })
  canvas.add(annotationGroup)

  canvas.on('mouse:down', handleMouseDown)
  canvas.on('mouse:move', handleMouseMove)
  canvas.on('mouse:up', handleMouseUp)

  return canvas
}

function handleMouseDown(opt) {
  if (!opt.pointer) return
  isDrawing = true
  drawStart = opt.pointer
  const tool = getTool()
  const color = getColor()
  const brushSize = getBrushSize()

  switch (tool) {
    case 'brush': {
      canvas.isDrawingMode = true
      canvas.freeDrawingBrush = new PencilBrush(canvas)
      canvas.freeDrawingBrush.color = color
      canvas.freeDrawingBrush.width = brushSize
      break
    }
    case 'arrow': {
      currentObject = new Line([drawStart.x, drawStart.y, drawStart.x, drawStart.y], {
        stroke: color, strokeWidth: brushSize, selectable: false, evented: false
      })
      canvas.add(currentObject)
      break
    }
    case 'rect': {
      currentObject = new Rect({
        left: drawStart.x, top: drawStart.y, width: 0, height: 0,
        stroke: color, strokeWidth: brushSize, fill: 'transparent',
        selectable: false, evented: false
      })
      canvas.add(currentObject)
      break
    }
    case 'ellipse': {
      currentObject = new Ellipse({
        left: drawStart.x, top: drawStart.y, rx: 0, ry: 0,
        stroke: color, strokeWidth: brushSize, fill: 'transparent',
        selectable: false, evented: false
      })
      canvas.add(currentObject)
      break
    }
    case 'text': {
      canvas.isDrawingMode = true
      canvas.freeDrawingBrush = new PencilBrush(canvas)
      canvas.freeDrawingBrush.color = color
      canvas.freeDrawingBrush.width = brushSize
      break
    }
    case 'eraser': {
      const target = canvas.getActiveObject()
      if (target && target !== originalImage) {
        canvas.remove(target)
        canvas.discardActiveObject()
      }
      break
    }
  }
}

function handleMouseMove(opt) {
  if (!isDrawing || !opt.pointer || !currentObject) return
  const tool = getTool()

  if (tool === 'arrow') {
    currentObject.set({ x2: opt.pointer.x, y2: opt.pointer.y })
  } else if (tool === 'rect') {
    const w = opt.pointer.x - drawStart.x
    const h = opt.pointer.y - drawStart.y
    currentObject.set({ width: Math.abs(w), height: Math.abs(h), left: w > 0 ? drawStart.x : opt.pointer.x, top: h > 0 ? drawStart.y : opt.pointer.y })
  } else if (tool === 'ellipse') {
    const w = opt.pointer.x - drawStart.x
    const h = opt.pointer.y - drawStart.y
    currentObject.set({ rx: Math.abs(w) / 2, ry: Math.abs(h) / 2, left: Math.min(drawStart.x, opt.pointer.x), top: Math.min(drawStart.y, opt.pointer.y) })
  }
  canvas.requestRenderAll()
}

function handleMouseUp() {
  if (currentObject) {
    canvas.remove(currentObject)
    annotationGroup.addWithUpdate(currentObject)
    currentObject = null
  }
  isDrawing = false
  drawStart = null
}

export function loadImage(canvasEl, dataUrl) {
  FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' }).then((img) => {
    const maxW = canvasEl.parentElement.clientWidth * 0.6
    const maxH = canvasEl.parentElement.clientHeight * 0.8
    const scale = Math.min(maxW / img.width, maxH / img.height, 1)
    img.set({ scaleX: scale, scaleY: scale, selectable: false, evented: false })
    img.set({ left: (canvas.width - img.getScaledWidth()) / 2, top: (canvas.height - img.getScaledHeight()) / 2 })
    originalImage = img
    canvas.add(img)
    canvas.requestRenderAll()
  })
}

export function toDataURL() {
  return canvas.toDataURL({ format: 'png', multiplier: 1 })
}

export function setTool(tool) { canvas.__tool = tool; canvas.isDrawingMode = tool === 'brush' }
export function setColor(color) { canvas.__color = color }
export function setBrushSize(size) { canvas.__brushSize = size }
export function getTool() { return canvas?.__tool || 'brush' }
export function getColor() { return canvas?.__color || '#DC2626' }
export function getBrushSize() { return canvas?.__brushSize || 4 }
export function dispose() { canvas?.dispose(); canvas = null }

export function insertGeneratedImage(dataUrl) {
  FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' }).then((img) => {
    if (!originalImage) return
    const scale = originalImage.scaleX
    img.set({ scaleX: scale, scaleY: scale, selectable: false, evented: false })
    const x = originalImage.left + originalImage.getScaledWidth() + 40
    const y = originalImage.top
    img.set({ left: x, top: y })
    canvas.add(img)
    canvas.requestRenderAll()
  })
}
```

- [ ] **Step 2: Write CanvasArea.jsx**

```jsx
import { useEffect, useRef, useCallback } from 'react'
import { initCanvas, loadImage, setTool, setColor, setBrushSize, toDataURL, insertGeneratedImage, dispose } from '../canvas/engine.js'

export default function CanvasArea({ state, dispatch }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const engineRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    engineRef.current = initCanvas(canvasRef.current)
    dispatch({ type: 'FABRIC_READY' })

    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase()
      const map = { b: 'brush', a: 'arrow', t: 'text', r: 'rect', e: 'ellipse', d: 'eraser' }
      if (map[key] && !e.ctrlKey && !e.metaKey) {
        dispatch({ type: 'SET_TOOL', tool: map[key] })
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      dispose()
    }
  }, [])

  useEffect(() => { setTool(state.activeTool) }, [state.activeTool])
  useEffect(() => { setColor(state.color) }, [state.color])
  useEffect(() => { setBrushSize(state.brushSize) }, [state.brushSize])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file?.type.startsWith('image/')) loadFromFile(file)
  }, [])

  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile()
        loadFromFile(blob)
      }
    }
  }, [])

  function loadFromFile(file) {
    const reader = new FileReader()
    reader.onload = () => {
      loadImage(canvasRef.current, reader.result)
      dispatch({ type: 'LOAD_IMAGE', imageData: reader.result })
    }
    reader.readAsDataURL(file)
  }

  // Expose for parent
  useEffect(() => {
    window.__canvasToDataURL = () => toDataURL()
    window.__canvasInsertImage = (url) => insertGeneratedImage(url)
    window.__canvasLoadImage = (url) => loadImage(canvasRef.current, url)
  }, [])

  return (
    <div className="canvas-area"
      ref={containerRef}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      onPaste={handlePaste}
    >
      {!state.hasImage && (
        <div className="canvas-empty">
          <div className="canvas-empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>
            </svg>
          </div>
          <p className="canvas-empty-title">拖拽图片到此处</p>
          <p className="canvas-empty-sub">支持 PNG / JPG / WebP · 最大 4096×4096</p>
        </div>
      )}
      <canvas ref={canvasRef} />
    </div>
  )
}
```

- [ ] **Step 3: Add CanvasArea CSS**

```css
.canvas-area { flex: 1; position: relative; background: var(--canvas-bg); overflow: hidden; }
.canvas-area canvas { display: block; }
.canvas-empty { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; pointer-events: none; z-index: 1; }
.canvas-empty-icon { opacity: 0.4; }
.canvas-empty-title { font-family: var(--font-heading); font-size: 18px; color: var(--text-muted); }
.canvas-empty-sub { font-size: 13px; color: var(--text-muted); opacity: 0.7; }
```

---

### Task 7: Top bar component

**Files:**
- Create: `src/components/TopBar.jsx`
- Create: `src/components/TopBar.css`

- [ ] **Step 1: Write TopBar.jsx**

```jsx
import { useRef } from 'react'
import { loadImage } from '../canvas/engine.js'

export default function TopBar({ state, onUpload, onSubmit }) {
  const fileRef = useRef(null)

  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file?.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      loadImage(document.querySelector('.canvas-area canvas'), reader.result)
      onUpload(reader.result)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const isSubmitting = state.status === 'submitting'

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-logo">Canvas Editor</span>
      </div>
      <div className="topbar-actions">
        <input type="file" accept="image/*" ref={fileRef} onChange={handleFileChange} className="topbar-file-input" />
        <button className="topbar-btn" onClick={() => fileRef.current?.click()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
          上传图片
        </button>
        <div className="topbar-spacer" />
        <button className="topbar-btn primary" disabled={!state.hasImage || isSubmitting} onClick={onSubmit}>
          {isSubmitting ? (
            <><span className="spinner" /> 处理中...</>
          ) : (
            <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-6-8.7"/></svg>
            提交标注</>
          )}
        </button>
        <button className="topbar-btn" disabled={!state.hasImage}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
          导出
        </button>
      </div>
    </header>
  )
}
```

- [ ] **Step 2: Add TopBar CSS**

```css
.topbar { display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 16px; background: var(--surface); border-bottom: 1px solid var(--border); }
.topbar-left { display: flex; align-items: center; gap: 12px; }
.topbar-logo { font-family: var(--font-heading); font-size: 16px; font-weight: 600; color: var(--primary); }
.topbar-actions { display: flex; align-items: center; gap: 8px; }
.topbar-spacer { flex: 1; }
.topbar-file-input { display: none; }
.topbar-btn { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: 13px; font-weight: 500; transition: background 0.15s, border-color 0.15s; }
.topbar-btn:hover:not(:disabled) { background: var(--muted); border-color: #d1d5db; }
.topbar-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.topbar-btn.primary { background: var(--primary); border-color: var(--primary); color: #fff; }
.topbar-btn.primary:hover:not(:disabled) { background: var(--primary-hover); }
.spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
```

---

### Task 8: Bottom bar component

**Files:**
- Create: `src/components/BottomBar.jsx`
- Create: `src/components/BottomBar.css`

- [ ] **Step 1: Write BottomBar.jsx**

```jsx
import { ANNOTATION_COLORS } from '../state.js'

export default function BottomBar({ state, onColorChange, onBrushSizeChange }) {
  return (
    <div className="bottombar">
      <div className="bottombar-group">
        <span className="bottombar-label">粗细</span>
        <input
          type="range" min="1" max="10" step="1"
          value={state.brushSize}
          onChange={(e) => onBrushSizeChange(Number(e.target.value))}
          className="bottombar-slider"
        />
        <span className="bottombar-value">{state.brushSize}px</span>
      </div>
      <div className="bottombar-divider" />
      <div className="bottombar-group">
        <span className="bottombar-label">颜色</span>
        <div className="bottombar-colors">
          {ANNOTATION_COLORS.map((c) => (
            <button key={c}
              className={`color-swatch ${state.color === c ? 'active' : ''}`}
              style={{ '--swatch-color': c }}
              onClick={() => onColorChange(c)}
              aria-label={`标注颜色 ${c}`}
              aria-pressed={state.color === c}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Add BottomBar CSS**

```css
.bottombar { display: flex; align-items: center; height: 40px; padding: 0 16px; gap: 16px; background: var(--surface); border-top: 1px solid var(--border); }
.bottombar-group { display: flex; align-items: center; gap: 8px; }
.bottombar-label { font-size: 12px; font-weight: 500; color: var(--text-secondary); white-space: nowrap; }
.bottombar-value { font-size: 12px; color: var(--text-secondary); font-variant-numeric: tabular-nums; min-width: 28px; }
.bottombar-slider { width: 100px; height: 4px; accent-color: var(--primary); }
.bottombar-divider { width: 1px; height: 20px; background: var(--border); }
.bottombar-colors { display: flex; gap: 6px; }
.color-swatch { width: 20px; height: 20px; border-radius: 50%; background: var(--swatch-color); border: 2px solid transparent; transition: border-color 0.15s, transform 0.15s; }
.color-swatch:hover { transform: scale(1.15); }
.color-swatch.active { border-color: var(--primary); box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary); }
```

---

### Task 9: Submit flow (mock)

**Files:**
- Modify: `src/components/TopBar.jsx`

- [ ] **Step 1: Add submit handler with mock flow**

Add import and handler to TopBar. The real API calls will be added in a future iteration. For now, simulate the flow:

```js
async function handleSubmit() {
  onSubmit() // sets status to submitting
  try {
    // Step 1: Screenshot
    const dataUrl = window.__canvasToDataURL?.()
    if (!dataUrl) throw new Error('画布截图失败')

    // Step 2: Simulate vision understanding (replace with Routin.ai call)
    await new Promise(r => setTimeout(r, 1500))
    // const editPrompt = await callVisionAPI(dataUrl)

    // Step 3: Simulate image generation (replace with OpenAI call)
    await new Promise(r => setTimeout(r, 2000))
    // const newImageUrl = await callImageAPI(originalImage, editPrompt)

    // Step 4: Insert generated image
    // window.__canvasInsertImage?.(newImageUrl)
    dispatch({ type: 'SUBMIT_DONE' })
  } catch (err) {
    dispatch({ type: 'SUBMIT_ERROR', error: err.message })
  }
}
```

---

### Task 10: Integrate and verify

- [ ] **Step 1: Install deps and start dev**

```bash
cd /home/myproject/canvas && npm install && npm run dev
```

- [ ] **Step 2: Manual verification checklist**

| Check | Expected |
|---|---|
| Page loads | Layout visible: TopBar, ToolBar, Canvas, BottomBar |
| Click tool buttons | Active state toggles, only one active at a time |
| Drag image onto canvas | Image loads, centers, empty state disappears |
| Click upload button | File picker opens, image loads |
| Draw with brush | Red strokes appear on canvas |
| Switch to arrow | Draw arrow with red color |
| Switch color in bottom bar | Next stroke uses new color |
| Adjust brush size | Next stroke uses new size |
| Click eraser on annotation | Annotation object deleted |
| Press B key | Switches to brush tool |
| Submit with no image | Button disabled |
| Submit with image | Button enters loading state, then recovers |

---

### File Tree (final)

```
canvas/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── state.js
    ├── styles.css
    ├── components/
    │   ├── TopBar.jsx
    │   ├── TopBar.css
    │   ├── ToolBar.jsx
    │   ├── ToolBar.css
    │   ├── CanvasArea.jsx
    │   ├── CanvasArea.css
    │   ├── BottomBar.jsx
    │   └── BottomBar.css
    └── canvas/
        └── engine.js
```
