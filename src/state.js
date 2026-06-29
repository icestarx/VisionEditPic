export const ANNOTATION_COLORS = ['#DC2626', '#2563EB', '#059669', '#F59E0B']

function loadKeys() {
  try { const raw = localStorage.getItem('canvas-editor-keys'); return raw ? JSON.parse(raw) : { routin: '', analysisModel: 'gpt-5.4' } }
  catch { return { routin: '', analysisModel: 'gpt-5.4' } }
}
function saveKeys(keys) { localStorage.setItem('canvas-editor-keys', JSON.stringify(keys)) }
const savedKeys = loadKeys()

export const initialState = {
  activeTool: 'arrow', color: '#DC2626', brushSize: 4,
  status: 'idle', hasImage: false, errorMessage: null, fabricReady: false,
  apiKeys: savedKeys, analysisModel: savedKeys.analysisModel || 'gpt-5.4', settingsOpen: false, submitStep: '',
  viewMode: 'edit',         // 'edit' | 'compare'
  activeVersionId: null,
  versions: [],
  compareLeftId: null,
  compareRightId: null,
  previewVersionId: null,
  confirmReset: false,
}

export function editorReducer(state, action) {
  switch (action.type) {
    case 'SET_TOOL': return { ...state, activeTool: action.tool }
    case 'SET_COLOR': return { ...state, color: action.color }
    case 'SET_BRUSH_SIZE': return { ...state, brushSize: action.size }
    case 'LOAD_IMAGE': return { ...state, hasImage: true, status: 'ready', errorMessage: null, activeVersionId: state.activeVersionId }
    case 'SET_SUBMIT_STEP': return { ...state, submitStep: action.step }
    case 'SUBMIT': return { ...state, status: 'submitting', errorMessage: null, submitStep: 'analyzing' }
    case 'SUBMIT_DONE': return { ...state, status: 'done', submitStep: '' }
    case 'SUBMIT_ERROR': return { ...state, status: 'error', errorMessage: action.error, submitStep: '' }
    case 'FABRIC_READY': return { ...state, fabricReady: true }
    case 'OPEN_SETTINGS': return { ...state, settingsOpen: true }
    case 'CLOSE_SETTINGS': return { ...state, settingsOpen: false }
    case 'SET_KEYS': { const k = { ...state.apiKeys, ...action.keys }; saveKeys(k); return { ...state, apiKeys: k } }
    case 'SET_ANALYSIS_MODEL': { const k = { ...state.apiKeys, analysisModel: action.model }; saveKeys(k); return { ...state, apiKeys: k, analysisModel: action.model } }
    case 'SET_VERSIONS': return { ...state, versions: action.versions, activeVersionId: action.activeVersionId }
    case 'SET_ACTIVE_VERSION': return { ...state, activeVersionId: action.id }
    case 'ENTER_COMPARE': return { ...state, viewMode: 'compare', compareLeftId: action.leftId, compareRightId: action.rightId }
    case 'EXIT_COMPARE': return { ...state, viewMode: 'edit', compareLeftId: null, compareRightId: null, activeVersionId: action.stayOnVersion || state.activeVersionId }
    case 'SET_PREVIEW': return { ...state, previewVersionId: action.id }
    case 'CLOSE_PREVIEW': return { ...state, previewVersionId: null }
    case 'CONFIRM_RESET': return { ...state, confirmReset: true }
    case 'CANCEL_RESET': return { ...state, confirmReset: false }
    default: return state
  }
}
