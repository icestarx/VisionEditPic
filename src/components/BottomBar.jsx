import { ANNOTATION_COLORS } from '../state.js'

export default function BottomBar({ brushSize, color, activeTool, onColorChange, onBrushSizeChange }) {
  const showParams = activeTool === 'brush' || activeTool === 'arrow' || activeTool === 'rect' || activeTool === 'ellipse'

  return (
    <div className="bottombar">
      {showParams && (
        <div className="bottombar-group">
          <span className="bottombar-label">粗细</span>
          <input
            type="range"
            min="1"
            max="10"
            step="1"
            value={brushSize}
            onChange={(e) => onBrushSizeChange(Number(e.target.value))}
            className="bottombar-slider"
          />
          <span className="bottombar-value">{brushSize}px</span>
        </div>
      )}
      {showParams && <div className="bottombar-divider" />}
      <div className="bottombar-group">
        <span className="bottombar-label">颜色</span>
        <div className="bottombar-colors">
          {ANNOTATION_COLORS.map((c) => (
            <button
              key={c}
              className={`color-swatch ${color === c ? 'active' : ''}`}
              style={{ '--swatch-color': c }}
              onClick={() => onColorChange(c)}
              aria-label={`标注颜色 ${c}`}
              aria-pressed={color === c}
            />
          ))}
        </div>
      </div>
      {activeTool === 'text' && (
        <>
          <div className="bottombar-divider" />
          <span className="bottombar-label">点击画布放置文字，双击文字编辑内容</span>
        </>
      )}
      {activeTool === 'eraser' && (
        <>
          <div className="bottombar-divider" />
          <span className="bottombar-label">点击标注对象即可删除</span>
        </>
      )}
    </div>
  )
}
