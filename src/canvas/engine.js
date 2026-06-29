import { Canvas, PencilBrush, FabricImage, Line, Rect, Ellipse, Textbox } from 'fabric'

let canvas = null
let versions = []
let activeVersionId = null
let viewMode = 'edit'       // 'edit' | 'compare'
let compareLeft = null
let compareRight = null
let isDrawing = false
let drawStart = null
let currentObject = null
let dragDistance = 0
const MIN_DRAG = 8
const undoStack = []
let currentActionObjects = []
let pendingImageDataUrl = null

// ── Canvas init ──

export function initCanvas(canvasEl) {
  const parent = canvasEl.parentElement
  canvas = new Canvas(canvasEl, {
    backgroundColor: '#FFFFFF', selection: true,
    width: parent.clientWidth, height: parent.clientHeight,
  })
  canvas.on('mouse:down', handleMouseDown)
  canvas.on('mouse:move', handleMouseMove)
  canvas.on('mouse:up', handleMouseUp)
  window.addEventListener('resize', () => {
    canvas.setDimensions({ width: parent.clientWidth, height: parent.clientHeight })
  })
  if (pendingImageDataUrl) {
    const url = pendingImageDataUrl; pendingImageDataUrl = null
    setTimeout(() => loadImage(canvasEl, url), 100)
  }
  return canvas
}

// ── Version management ──

let versionCounter = 0

export function addVersion(dataUrl, label, sourceVersionId) {
  const id = `v${++versionCounter}`
  versions.push({ id, dataUrl, label: label || `v${versionCounter}`, sourceVersionId, timestamp: Date.now() })
  return id
}

export function initFirstVersion(dataUrl) {
  versions = []; versionCounter = 0; undoStack.length = 0
  const id = addVersion(dataUrl, '原图', null)
  activeVersionId = id
  renderEditView()
  return id
}

export function getActiveVersion() {
  return versions.find(v => v.id === activeVersionId)
}

export function setActiveVersion(id) {
  activeVersionId = id
  clearAnnotations()
  if (viewMode === 'edit') renderEditView()
}

export function getAllVersions() { return versions }

export function getViewMode() { return viewMode }

export function getComparePair() { return { left: compareLeft, right: compareRight } }

export function switchToCompareView(leftId, rightId) {
  viewMode = 'compare'
  compareLeft = leftId; compareRight = rightId
  clearAnnotations()
  renderCompareView()
}

export function switchToEditView(versionId) {
  viewMode = 'edit'
  activeVersionId = versionId
  renderEditView()
}

export function getVersionThumbnail(id, maxSize) {
  const v = versions.find(x => x.id === id)
  if (!v) return null
  const img = new Image(); img.src = v.dataUrl
  const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
  return { url: v.dataUrl, width: Math.round(img.width * scale), height: Math.round(img.height * scale), label: v.label }
}

// ── Rendering ──

let editBgImage = null

function renderEditView() {
  if (!canvas) return
  clearCanvas()
  const v = getActiveVersion()
  if (!v) return
  FabricImage.fromURL(v.dataUrl, { crossOrigin: 'anonymous' }).then((img) => {
    const maxW = canvas.width * 0.92; const maxH = canvas.height * 0.92
    const scale = Math.min(maxW / img.width, maxH / img.height, 1)
    img.set({ scaleX: scale, scaleY: scale, selectable: false, evented: false })
    img.set({ left: (canvas.width - img.getScaledWidth()) / 2, top: (canvas.height - img.getScaledHeight()) / 2 })
    img._isVersionImage = true
    editBgImage = img
    canvas.add(img)
    canvas.sendObjectToBack(img)
    canvas.requestRenderAll()
  })
}

function renderCompareView() {
  if (!canvas) return
  clearCanvas()
  const left = versions.find(v => v.id === compareLeft)
  const right = versions.find(v => v.id === compareRight)
  if (!left || !right) return

  const imgW = canvas.width * 0.42
  const imgH = canvas.height * 0.85

  function addImage(dataUrl, targetX, label) {
    FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' }).then((img) => {
      const scale = Math.min(imgW / img.width, imgH / img.height, 1)
      img.set({ scaleX: scale, scaleY: scale, selectable: false, evented: false })
      img.set({ left: targetX, top: (canvas.height - img.getScaledHeight()) / 2 })
      img._isVersionImage = true
      canvas.add(img)
      canvas.requestRenderAll()
    })
  }

  const spacing = canvas.width * 0.04
  const totalW = imgW * 2 + spacing
  const startX = (canvas.width - totalW) / 2
  addImage(left.dataUrl, startX, '左')
  addImage(right.dataUrl, startX + imgW + spacing, '右')
}

function clearCanvas() {
  if (!canvas) return
  const toRemove = canvas.getObjects().filter(o => o._isVersionImage)
  toRemove.forEach(o => canvas.remove(o))
  editBgImage = null
}

export function clearAnnotations() {
  if (!canvas) return
  const toRemove = canvas.getObjects().filter(o => !o._isVersionImage)
  toRemove.forEach(o => canvas.remove(o))
  undoStack.length = 0
  canvas.requestRenderAll()
}

export function resetAll() {
  versions = []; versionCounter = 0; activeVersionId = null
  undoStack.length = 0; currentActionObjects = []
  viewMode = 'edit'; compareLeft = null; compareRight = null
  clearCanvas()
  clearAnnotations()
}

// ── Drawing tools (unchanged logic) ──

function makeArrowHead(x1, y1, x2, y2, s) {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  return [
    { x: x2 - s * Math.cos(angle - Math.PI / 6), y: y2 - s * Math.sin(angle - Math.PI / 6) },
    { x: x2 - s * Math.cos(angle + Math.PI / 6), y: y2 - s * Math.sin(angle + Math.PI / 6) },
  ]
}

function createArrowWings(x1, y1, x2, y2, s, color, sw) {
  const opts = { stroke: color, strokeWidth: sw, selectable: true, evented: true }
  const wings = makeArrowHead(x1, y1, x2, y2, s)
  return [
    new Line([x2, y2, wings[0].x, wings[0].y], opts),
    new Line([x2, y2, wings[1].x, wings[1].y], opts),
  ]
}

function updateArrowWings(wings, x1, y1, x2, y2, s) {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  wings[0].set({ x1: x2, y1: y2, x2: x2 - s * Math.cos(angle - Math.PI / 6), y2: y2 - s * Math.sin(angle - Math.PI / 6) })
  wings[1].set({ x1: x2, y1: y2, x2: x2 - s * Math.cos(angle + Math.PI / 6), y2: y2 - s * Math.sin(angle + Math.PI / 6) })
  wings[0].setCoords(); wings[1].setCoords()
}

function createLabelText(x, y, color) {
  const active = canvas.getActiveObject()
  if (active && active.isEditing) active.exitEditing()
  const text = new Textbox('', {
    left: x, top: y, fontSize: 16, fill: color,
    fontFamily: 'Nunito Sans, sans-serif', editable: true,
    selectable: true, evented: true, width: 180, padding: 4,
    backgroundColor: 'rgba(255,255,255,0.85)',
  })
  text.on('editing:exited', () => { if (!text.text?.trim()) { canvas.remove(text); canvas.requestRenderAll() } })
  canvas.add(text)
  currentActionObjects.push(text)
  canvas.setActiveObject(text)
  canvas.requestRenderAll()
  requestAnimationFrame(() => { requestAnimationFrame(() => { text.enterEditing(); text.selectAll() }) })
  return text
}

function handleMouseDown(opt) {
  const tool = getTool()
  const color = getColor(); const bs = getBrushSize()
  if (tool === 'eraser') {
    if (opt.pointer) {
      for (let i = canvas.getObjects().length - 1; i >= 0; i--) {
        const o = canvas.getObjects()[i]
        if (o._isVersionImage) continue
        // Use object's own bounds, not getBoundingRect (which returns stroke-only box for shapes)
        const left = o.left ?? 0, top = o.top ?? 0
        const w = o.width ?? o.getScaledWidth?.() ?? 0
        const h = o.height ?? o.getScaledHeight?.() ?? 0
        if (opt.pointer.x >= left - 6 && opt.pointer.x <= left + w + 6 &&
            opt.pointer.y >= top - 6 && opt.pointer.y <= top + h + 6) {
          canvas.remove(o)
          canvas.requestRenderAll()
          break
        }
      }
    }
    return
  }
  isDrawing = true; dragDistance = 0; currentActionObjects = []
  drawStart = { x: opt.pointer?.x ?? 0, y: opt.pointer?.y ?? 0 }

  switch (tool) {
    case 'brush':
      canvas.isDrawingMode = true
      canvas.freeDrawingBrush = new PencilBrush(canvas)
      canvas.freeDrawingBrush.color = color; canvas.freeDrawingBrush.width = bs; canvas.freeDrawingBrush.decimate = 4
      break
    case 'arrow': {
      const p = drawStart
      const line = new Line([p.x, p.y, p.x + 1, p.y], { stroke: color, strokeWidth: bs, selectable: true, evented: true })
      const headSize = 6 + bs * 2
      const wings = createArrowWings(p.x, p.y, p.x + 1, p.y, headSize, color, bs)
      currentObject = { type: 'arrow', line, wings }
      canvas.add(line); canvas.add(wings[0]); canvas.add(wings[1])
      currentActionObjects.push(line, wings[0], wings[1])
      break
    }
    case 'rect': {
      const p = drawStart
      currentObject = { type: 'rect', rect: new Rect({ left: p.x, top: p.y, width: 0, height: 0, stroke: color, strokeWidth: bs, fill: 'transparent', selectable: true, evented: true, rx: 4, ry: 4 }) }
      canvas.add(currentObject.rect); currentActionObjects.push(currentObject.rect)
      break
    }
    case 'ellipse': {
      const p = drawStart
      currentObject = { type: 'ellipse', ellipse: new Ellipse({ left: p.x, top: p.y, rx: 1, ry: 1, stroke: color, strokeWidth: bs, fill: 'transparent', selectable: true, evented: true }) }
      canvas.add(currentObject.ellipse); currentActionObjects.push(currentObject.ellipse)
      break
    }
  }
}

function handleMouseMove(opt) {
  if (!isDrawing || !opt.pointer || !currentObject || !drawStart) return
  const p = opt.pointer; const tool = getTool(); const dx = p.x - drawStart.x; const dy = p.y - drawStart.y
  dragDistance = Math.hypot(dx, dy)
  switch (tool) {
    case 'arrow': { const { line, wings } = currentObject; line.set({ x2: p.x, y2: p.y }); updateArrowWings(wings, line.x1, line.y1, p.x, p.y, 6 + getBrushSize() * 2); break }
    case 'rect': { currentObject.rect.set({ width: Math.abs(dx), height: Math.abs(dy), left: dx > 0 ? drawStart.x : p.x, top: dy > 0 ? drawStart.y : p.y }); break }
    case 'ellipse': { currentObject.ellipse.set({ rx: Math.abs(dx) / 2, ry: Math.abs(dy) / 2, left: Math.min(drawStart.x, p.x), top: Math.min(drawStart.y, p.y) }); break }
  }
  canvas.requestRenderAll()
}

function handleMouseUp(opt) {
  const tool = getTool()
  if (tool === 'text' && isDrawing && opt.pointer) { createLabelText(opt.pointer.x, opt.pointer.y, getColor()); commitAction() }
  if (currentObject && (tool === 'arrow' || tool === 'rect' || tool === 'ellipse')) {
    if (dragDistance < MIN_DRAG) { removeCurrentObject(); currentActionObjects = [] }
    else {
      const color = getColor(); let lx, ly
      if (tool === 'arrow') { const { line } = currentObject; lx = (line.x1 + line.x2) / 2 + 8; ly = (line.y1 + line.y2) / 2 - 20 }
      else if (tool === 'rect') { const r = currentObject.rect; lx = r.left + r.width + 8; ly = r.top - 8 }
      else if (tool === 'ellipse') { const e = currentObject.ellipse; lx = e.left + e.rx * 2 + 8; ly = e.top - 8 }
      createLabelText(lx, ly, color); commitAction()
    }
    currentObject = null
  }
  if (tool === 'brush') {
    canvas.isDrawingMode = true
    const objs = canvas.getObjects(); const newPaths = []
    const seen = new Set(undoStack.flat())
    for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o._isVersionImage) break; if (o.type === 'path' && !seen.has(o)) newPaths.push(o) }
    if (newPaths.length > 0) { currentActionObjects.push(...newPaths); commitAction() }
  }
  isDrawing = false; drawStart = null
}

function commitAction() { if (currentActionObjects.length > 0) { undoStack.push([...currentActionObjects]); currentActionObjects = [] } }

function removeCurrentObject() {
  if (!currentObject) return
  const obj = currentObject
  if (obj.type === 'arrow') { canvas.remove(obj.line); canvas.remove(obj.wings[0]); canvas.remove(obj.wings[1]) }
  else if (obj.rect) canvas.remove(obj.rect)
  else if (obj.ellipse) canvas.remove(obj.ellipse)
}

export function undo() { const a = undoStack.pop(); if (a) { a.forEach(o => canvas.remove(o)); canvas.requestRenderAll() } }

// ── Image load ──

export function loadImage(canvasEl, dataUrl) {
  if (!canvas) { pendingImageDataUrl = dataUrl; return }
  pendingImageDataUrl = null
  initFirstVersion(dataUrl)
}

// ── Canvas utils ──

export function toDataURL() { return canvas?.toDataURL({ format: 'png', multiplier: 1 }) }

export function setTool(tool) {
  canvas.__tool = tool
  canvas.isDrawingMode = tool === 'brush'
  canvas.selection = tool === 'eraser'
  canvas.defaultCursor = tool === 'eraser' ? 'pointer' : (tool === 'brush' ? 'crosshair' : (tool === 'text' ? 'text' : 'crosshair'))
  canvas.hoverCursor = 'move'
}

export function setColor(color) { canvas.__color = color }
export function setBrushSize(size) { canvas.__brushSize = size }
export function getTool() { return canvas?.__tool || 'arrow' }
export function getColor() { return canvas?.__color || '#DC2626' }
export function getBrushSize() { return canvas?.__brushSize || 4 }

export function dispose() { canvas?.dispose(); canvas = null; versions = []; undoStack.length = 0 }

export function insertGeneratedImage(dataUrl) {
  const sourceId = activeVersionId
  const label = `v${versions.length}`
  const newId = addVersion(dataUrl, label, sourceId)
  return { newId, sourceId }
}

export function getActiveSourceDataUrl() {
  const v = getActiveVersion()
  return v?.dataUrl || null
}
