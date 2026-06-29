import React from 'react'
import { undo } from '../canvas/engine.js'

const TOOLS = [
  { id: 'brush', label: '画笔' },
  { id: 'arrow', label: '箭头' },
  { id: 'text', label: '文字' },
  { id: 'rect', label: '矩形' },
  { id: 'ellipse', label: '椭圆' },
]

function ToolIcon({ id, color }) {
  const size = 18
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
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
          <polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>
        </svg>
      )
    case 'rect':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
        </svg>
      )
    case 'ellipse':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
        </svg>
      )
    case 'eraser':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
          <path d="m18 13-6-6-8.5 8.5a2.12 2.12 0 0 0 0 3l2.12 2.12"/>
          <path d="M13 19h8"/>
        </svg>
      )
    case 'undo':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
          <polyline points="1 4 1 10 7 10"/>
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
        </svg>
      )
    default:
      return null
  }
}

export default function ToolBar({ activeTool, color, onToolChange }) {
  return (
    <div className="toolbar">
      {TOOLS.map((tool, i) => (
        <React.Fragment key={tool.id}>
          {i === 3 && <div className="toolbar-divider" />}
          <button
            className={`toolbar-btn ${activeTool === tool.id ? 'active' : ''}`}
            onClick={() => onToolChange(tool.id)}
            title={tool.label}
            aria-label={tool.label}
            aria-pressed={activeTool === tool.id}
          >
            <ToolIcon
              id={tool.id}
              color={activeTool === tool.id ? '#fff' : 'var(--text-secondary)'}
            />
            <span className="toolbar-label">{tool.label}</span>
          </button>
        </React.Fragment>
      ))}
      <div className="toolbar-divider" />
      <button className="toolbar-btn" onClick={() => undo()} title="撤销 (Ctrl+Z)" aria-label="撤销">
        <ToolIcon id="undo" color="var(--text-secondary)" />
        <span className="toolbar-label">撤销</span>
      </button>
      <button
        className={`toolbar-btn ${activeTool === 'eraser' ? 'active' : ''}`}
        onClick={() => onToolChange('eraser')}
        title="橡皮"
        aria-label="橡皮"
        aria-pressed={activeTool === 'eraser'}
      >
        <ToolIcon id="eraser" color={activeTool === 'eraser' ? '#fff' : 'var(--text-secondary)'} />
        <span className="toolbar-label">橡皮</span>
      </button>
    </div>
  )
}
