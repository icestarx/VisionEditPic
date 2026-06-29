export default function SettingsModal({ apiKeys, analysisModel, dispatch }) {
  function handleSave(e) {
    e.preventDefault()
    const form = e.target
    dispatch({ type: 'SET_KEYS', keys: { routin: form.routinKey.value.trim() } })
    dispatch({ type: 'SET_ANALYSIS_MODEL', model: form.analysisModel.value.trim() || 'gpt-5.4' })
    dispatch({ type: 'CLOSE_SETTINGS' })
  }

  return (
    <div className="modal-overlay" onClick={() => dispatch({ type: 'CLOSE_SETTINGS' })}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">API 设置</h2>
          <button className="modal-close" onClick={() => dispatch({ type: 'CLOSE_SETTINGS' })} aria-label="关闭">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <form onSubmit={handleSave}>
          <div className="modal-body">
            <p className="modal-hint">Key 仅存储在浏览器本地，不会上传到任何服务器。</p>
            <label className="field">
              <span className="field-label">Routin.ai API Key</span>
              <input name="routinKey" type="password" className="field-input" defaultValue={apiKeys.routin} placeholder="sk-..." autoComplete="off" />
              <span className="field-help">视觉理解 + 图片生成，<a href="https://routin.ai" target="_blank" rel="noopener">获取 Key</a></span>
            </label>
            <label className="field">
              <span className="field-label">分析模型</span>
              <input name="analysisModel" type="text" className="field-input" defaultValue={analysisModel} placeholder="gpt-5.4" autoComplete="off" />
              <span className="field-help">视觉理解模型，支持任意 Routin.ai 模型 ID</span>
            </label>
          </div>
          <div className="modal-footer">
            <button type="button" className="topbar-btn" onClick={() => dispatch({ type: 'CLOSE_SETTINGS' })}>取消</button>
            <button type="submit" className="topbar-btn primary">保存</button>
          </div>
        </form>
      </div>
    </div>
  )
}
