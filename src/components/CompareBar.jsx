import { switchToEditView } from '../canvas/engine.js'

export default function CompareBar({ state, dispatch }) {
  return (
    <div className="compare-bar">
      <button className="compare-btn" onClick={() => {
        switchToEditView(state.activeVersionId)
        dispatch({ type: 'EXIT_COMPARE', stayOnVersion: state.activeVersionId })
      }}>
        ← 返回编辑
      </button>
      <div className="compare-spacer" />
      <button className="compare-btn primary" onClick={() => {
        switchToEditView(state.compareRightId)
        dispatch({ type: 'EXIT_COMPARE', stayOnVersion: state.compareRightId })
      }}>
        保留此版本
      </button>
      <button className="compare-btn" onClick={() => {
        dispatch({ type: 'SUBMIT' })
      }}>
        重新生成
      </button>
    </div>
  )
}
