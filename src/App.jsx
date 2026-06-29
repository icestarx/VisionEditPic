import React, { useReducer, useCallback } from 'react'
import TopBar from './components/TopBar.jsx'
import ToolBar from './components/ToolBar.jsx'
import BottomBar from './components/BottomBar.jsx'
import CanvasArea from './components/CanvasArea.jsx'
import VersionBar from './components/VersionBar.jsx'
import CompareBar from './components/CompareBar.jsx'
import PreviewModal from './components/PreviewModal.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import { initialState, editorReducer } from './state.js'
import { getAllVersions } from './canvas/engine.js'

export default function App() {
  const [state, dispatch] = useReducer(editorReducer, initialState)

  const handleToolChange = useCallback((t) => dispatch({ type: 'SET_TOOL', tool: t }), [])
  const handleColorChange = useCallback((c) => dispatch({ type: 'SET_COLOR', color: c }), [])
  const handleBrushSizeChange = useCallback((s) => dispatch({ type: 'SET_BRUSH_SIZE', size: s }), [])
  const handleUpload = useCallback(() => dispatch({ type: 'LOAD_IMAGE' }), [])
  const handleSubmit = useCallback(() => dispatch({ type: 'SUBMIT' }), [])

  return (
    <div className="app-layout">
      <TopBar state={state} onUpload={handleUpload} onSubmit={handleSubmit} dispatch={dispatch} />
      <div className="app-main">
        <ToolBar activeTool={state.activeTool} color={state.color} onToolChange={handleToolChange} />
        <div className="app-canvas-wrapper">
          <CanvasArea state={state} dispatch={dispatch} />
          {state.status === 'submitting' && (
            <div className="canvas-loading-overlay">
              <div className="canvas-loading-card">
                <span className="spinner-lg" />
                <p className="canvas-loading-title">{state.submitStep === 'generating' ? '正在生成图片...' : '正在分析标注...'}</p>
              </div>
            </div>
          )}
          {state.viewMode === 'compare' && (
            <CompareBar state={state} dispatch={dispatch} />
          )}
        </div>
      </div>
      <VersionBar state={state} dispatch={dispatch} />
      <BottomBar brushSize={state.brushSize} color={state.color} activeTool={state.activeTool} onColorChange={handleColorChange} onBrushSizeChange={handleBrushSizeChange} />
      {state.previewVersionId && <PreviewModal state={state} dispatch={dispatch} />}
      {state.settingsOpen && <SettingsModal apiKeys={state.apiKeys} analysisModel={state.analysisModel} dispatch={dispatch} />}
      {state.confirmReset && (
        <div className="modal-overlay" onClick={() => dispatch({ type: 'CANCEL_RESET' })}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">确认重新上传</h2>
            </div>
            <div className="modal-body">
              <p>上传新图片将清除当前所有标注和生成结果，确定继续吗？</p>
            </div>
            <div className="modal-footer">
              <button className="topbar-btn" onClick={() => dispatch({ type: 'CANCEL_RESET' })}>取消</button>
              <button className="topbar-btn primary" onClick={() => {
                if (window.__pendingUpload) {
                  window.__doUpload?.(window.__pendingUpload)
                  window.__pendingUpload = null
                }
              }}>确定</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
