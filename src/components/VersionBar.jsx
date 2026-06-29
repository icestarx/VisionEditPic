import { setActiveVersion, getAllVersions, getActiveVersion, addVersion } from '../canvas/engine.js'

export default function VersionBar({ state, dispatch }) {
  const versions = getAllVersions()
  const activeId = state.activeVersionId
  const active = getActiveVersion()

  function handleClick(id) {
    setActiveVersion(id)
    dispatch({ type: 'SET_ACTIVE_VERSION', id })
  }

  function handleDoubleClick(id) {
    dispatch({ type: 'SET_PREVIEW', id })
  }

  function handleContextMenu(e, id) {
    e.preventDefault()
    if (id !== activeId && activeId) {
      dispatch({ type: 'ENTER_COMPARE', leftId: activeId, rightId: id })
    }
  }

  if (!state.hasImage) return null

  return (
    <div className="version-bar">
      <div className="version-bar-scroll">
        <span className="version-hint">点击编辑 · 双击预览大图 →</span>
        {versions.map((v) => (
          <button
            key={v.id}
            className={`version-thumb ${v.id === activeId ? 'active' : ''}`}
            onClick={() => handleClick(v.id)}
            onDoubleClick={() => handleDoubleClick(v.id)}
            onContextMenu={(e) => handleContextMenu(e, v.id)}
            title={`${v.label}\n单击切换 · 双击预览 · 右键对比`}
          >
            <img src={v.dataUrl} alt={v.label} />
            <span className="version-label">{v.label}</span>
          </button>
        ))}
      </div>
      <button className="version-thumb version-add" onClick={() => {
        if (active) {
          const id = addVersion(active.dataUrl, `v${getAllVersions().length}`, activeId)
          setActiveVersion(id)
          dispatch({ type: 'SET_VERSIONS', versions: getAllVersions(), activeVersionId: id })
        }
      }} title="复制当前版本">+</button>
    </div>
  )
}
