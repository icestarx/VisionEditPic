import { useState, useEffect, useCallback } from 'react'
import { getAllVersions } from '../canvas/engine.js'

export default function PreviewModal({ state, dispatch }) {
  const versions = getAllVersions()
  const startIdx = versions.findIndex(x => x.id === state.previewVersionId)
  const [idx, setIdx] = useState(startIdx >= 0 ? startIdx : 0)

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft') setIdx(i => Math.max(0, i - 1))
      if (e.key === 'ArrowRight') setIdx(i => Math.min(versions.length - 1, i + 1))
      if (e.key === 'Escape') dispatch({ type: 'CLOSE_PREVIEW' })
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [versions.length])

  const v = versions[idx]
  if (!v) return null

  const hasPrev = idx > 0
  const hasNext = idx < versions.length - 1

  return (
    <div className="preview-overlay" onClick={() => dispatch({ type: 'CLOSE_PREVIEW' })}>
      <button className="preview-close" onClick={() => dispatch({ type: 'CLOSE_PREVIEW' })} aria-label="关闭预览">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>

      {hasPrev && (
        <button className="preview-nav preview-prev" onClick={e => { e.stopPropagation(); setIdx(idx - 1) }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
      )}
      {hasNext && (
        <button className="preview-nav preview-next" onClick={e => { e.stopPropagation(); setIdx(idx + 1) }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      )}

      <div className="preview-container" onClick={e => e.stopPropagation()}>
        <img src={v.dataUrl} alt={v.label} className="preview-image" />
        <p className="preview-label">{v.label} · {idx + 1} / {versions.length}</p>
      </div>
    </div>
  )
}
