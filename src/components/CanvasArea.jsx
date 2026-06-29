import { useEffect, useRef, useCallback } from 'react'
import {
  initCanvas, loadImage, setTool, setColor, setBrushSize,
  toDataURL, insertGeneratedImage, dispose, undo, getAllVersions
} from '../canvas/engine.js'

export default function CanvasArea({ state, dispatch }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    initCanvas(canvasRef.current)
    dispatch({ type: 'FABRIC_READY' })

    const handleKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return }
      if (e.ctrlKey || e.metaKey) return
      const map = { b: 'brush', a: 'arrow', t: 'text', r: 'rect', e: 'ellipse', d: 'eraser' }
      const tool = map[e.key.toLowerCase()]
      if (tool) dispatch({ type: 'SET_TOOL', tool })
    }
    window.addEventListener('keydown', handleKey)
    return () => { window.removeEventListener('keydown', handleKey); dispose() }
  }, [])

  useEffect(() => { setTool(state.activeTool) }, [state.activeTool])
  useEffect(() => { setColor(state.color) }, [state.color])
  useEffect(() => { setBrushSize(state.brushSize) }, [state.brushSize])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file?.type?.startsWith('image/')) loadFromFile(file)
  }, [])

  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) { loadFromFile(item.getAsFile()); break }
    }
  }, [])

  function loadFromFile(file) {
    const reader = new FileReader()
    reader.onload = () => {
      loadImage(canvasRef.current, reader.result)
      dispatch({ type: 'LOAD_IMAGE' })
      // Stabilize version bar
      setTimeout(() => {
        dispatch({ type: 'SET_VERSIONS', versions: getAllVersions(), activeVersionId: getAllVersions()[0]?.id })
      }, 200)
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    window.__canvasToDataURL = () => toDataURL()
    window.__canvasInsertImage = (url) => insertGeneratedImage(url)
    window.__canvasLoadImage = (dataUrl) => loadImage(canvasRef.current, dataUrl)
  }, [])

  return (
    <div className="canvas-area" ref={containerRef} onDrop={handleDrop} onDragOver={(e) => e.preventDefault()} onPaste={handlePaste}>
      {!state.hasImage && (
        <div className="canvas-empty" onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}>
          <div className="canvas-empty-icon" onClick={() => document.querySelector('.topbar-file-input')?.click()}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.2" strokeLinecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>
            </svg>
          </div>
          <p className="canvas-empty-title" onClick={() => document.querySelector('.topbar-file-input')?.click()}>上传图片</p>
          <p className="canvas-empty-sub">或拖拽图片到此处 · 支持 PNG / JPG / WebP</p>
        </div>
      )}
      <canvas ref={canvasRef} />
    </div>
  )
}
