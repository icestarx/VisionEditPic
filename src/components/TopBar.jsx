import { useRef, useState, useCallback } from 'react'
import { loadImage, toDataURL, insertGeneratedImage, getActiveSourceDataUrl, getAllVersions, switchToCompareView, clearAnnotations, resetAll } from '../canvas/engine.js'

const VISION_SYSTEM_PROMPT = `你是一个电商产品图编辑助手。用户在原图上叠加了标注痕迹（箭头、圆圈、矩形框、画笔涂抹、文字）。
这些红色/彩色的标记是"标注"，不是图片原始内容。

你的任务：
1. 仔细分析标注截图，用中文理解用户的修改意图：
   - 箭头指向需要修改的具体物体/区域
   - 标注文字描述修改要求（如"删除这个"、"调亮这里"、"换成白色"）
   - 圆圈/矩形框标记了关注区域
   - 画笔涂抹大致圈出了编辑范围

2. 输出一个 JSON 对象，格式如下（所有描述用中文，generation_prompt 用英文）：
{
  "edits": [
    {
      "target": "需要修改的物体/区域的简要描述（中文）",
      "action": "详细的编辑指令（中文）",
      "priority": "high" 或 "medium"
    }
  ],
  "preserve": ["需要保留不变的内容列表（中文）"],
  "global_style": "照片的整体风格描述（中文）：光影、构图、色调、质感",
  "generation_prompt": "给图片生成 API 的完整 prompt，用英文描述最终想要的图片效果。必须包含所有修改要求，具体描述颜色、材质、光影、构图。"
}

核心规则：
- 所有字段输出中文，除了 generation_prompt 用英文
- 红色/彩色的标记、箭头、文字、圆圈、矩形是"标注"，不要把它们当成图片内容
- 重点关注用户想要"修改什么"，而不是标注本身长什么样
- generation_prompt 必须描述"想要的最终结果"，而不是编辑操作过程
- 用户没有标注的部分，一律保留不动
- 注意：标注中的中文文字是修改指令，认真读取并执行`

async function callVisionAPI(screenshotDataUrl, apiKey, model) {
  const base64 = screenshotDataUrl.replace(/^data:image\/png;base64,/, '')
  const res = await fetch('https://api.routin.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: VISION_SYSTEM_PROMPT },
          { type: 'image_url', image_url: { url: `data:image/png;base64,${base64}` } },
        ],
      }],
    }),
  })
  if (!res.ok) {
    const err = await res.text().catch(() => '')
    throw new Error(`[视觉分析 ${model}] API 错误 (${res.status}): ${err.slice(0, 300)}`)
  }
  const data = await res.json()
  const content = data.choices?.[0]?.message?.content || ''
  const jsonMatch = content.match(/\{[\s\S]*\}/)
  return jsonMatch ? JSON.parse(jsonMatch[0]) : { generation_prompt: content }
}

async function callImageAPI(originalDataUrl, prompt, apiKey) {
  const form = new FormData()
  const blob = await (await fetch(originalDataUrl)).blob()
  form.append('image', blob, 'original.png')
  form.append('prompt', prompt)
  form.append('n', '1')
  form.append('size', '1024x1024')
  form.append('model', 'gpt-image-2')
  form.append('response_format', 'b64_json')

  const res = await fetch('https://api.routin.ai/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  })
  if (!res.ok) {
    const err = await res.text().catch(() => '')
    throw new Error(`[图片生成 gpt-image-2] API 错误 (${res.status}): ${err.slice(0, 300)}`)
  }
  const data = await res.json()
  console.log('[image-gen] full response:', JSON.stringify(data).slice(0, 500))

  // Try b64_json first, then url, then other possible formats
  let b64 = data.data?.[0]?.b64_json
  if (!b64) {
    const url = data.data?.[0]?.url
    if (url) {
      // Fetch the image from URL and convert to data URL
      const imgRes = await fetch(url)
      const imgBlob = await imgRes.blob()
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(imgBlob)
      })
    }
  }
  if (!b64) throw new Error(`图片生成返回格式未知: ${JSON.stringify(data).slice(0, 300)}`)
  return `data:image/png;base64,${b64}`
}

export default function TopBar({ state, onUpload, onSubmit, dispatch }) {
  const fileRef = useRef(null)
  const [toast, setToast] = useState(null)

  function doUpload(file) {
    resetAll()
    dispatch({ type: 'CANCEL_RESET' })
    dispatch({ type: 'SET_VERSIONS', versions: [], activeVersionId: null })
    dispatch({ type: 'EXIT_COMPARE', stayOnVersion: null })
    const reader = new FileReader()
    reader.onload = () => {
      loadImage(document.querySelector('.canvas-area canvas'), reader.result)
      onUpload()
      setTimeout(() => dispatch({ type: 'SET_VERSIONS', versions: getAllVersions(), activeVersionId: getAllVersions()[0]?.id }), 200)
    }
    reader.readAsDataURL(file)
  }

  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file?.type?.startsWith('image/')) return
    if (getAllVersions().length > 0) {
      window.__pendingUpload = file
      dispatch({ type: 'CONFIRM_RESET' })
    } else {
      doUpload(file)
    }
    e.target.value = ''
  }

  // Expose doUpload for confirm button to call
  window.__doUpload = doUpload

  const handleSubmit = useCallback(async () => {
    const routinKey = state.apiKeys.routin

    if (!routinKey) {
      dispatch({ type: 'OPEN_SETTINGS' })
      return
    }

    onSubmit()
    try {
      const screenshotUrl = toDataURL()
      if (!screenshotUrl) throw new Error('画布截图失败')

      const editResult = await callVisionAPI(screenshotUrl, routinKey, state.analysisModel || 'gpt-5.4')

      dispatch({ type: 'SET_SUBMIT_STEP', step: 'generating' })

      const originalUrl = getActiveSourceDataUrl() || state.originalImageData
      const prompt = editResult.generation_prompt || editResult.edits?.map(e => e.action).join('. ') || 'Apply the edits shown in the annotations'
      const newImageUrl = await callImageAPI(originalUrl, prompt, routinKey)

      const { newId, sourceId } = insertGeneratedImage(newImageUrl)
      clearAnnotations()

      dispatch({ type: 'SET_VERSIONS', versions: getAllVersions(), activeVersionId: state.activeVersionId })
      dispatch({ type: 'SUBMIT_DONE' })
      switchToCompareView(sourceId, newId)
      dispatch({ type: 'ENTER_COMPARE', leftId: sourceId, rightId: newId })
    } catch (err) {
      dispatch({ type: 'SUBMIT_ERROR', error: err.message })
      setToast(err.message)
      // Auto-open settings on auth errors so user can fix keys
      if (err.message.includes('401') || err.message.includes('403') || err.message.includes('未授权')) {
        setTimeout(() => dispatch({ type: 'OPEN_SETTINGS' }), 1500)
      }
      setTimeout(() => setToast(null), 8000)
    }
  }, [state.apiKeys, state.originalImageData, onSubmit, dispatch])

  const handleExport = useCallback(() => {
    const dataUrl = toDataURL()
    if (!dataUrl) return
    const link = document.createElement('a')
    link.download = `canvas-export-${Date.now()}.png`
    link.href = dataUrl
    link.click()
  }, [])

  const isSubmitting = state.status === 'submitting'
  const submitLabel = isSubmitting
    ? (state.submitStep === 'generating' ? '生成图片中...' : '分析标注中...')
    : '提交标注'

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <span className="topbar-logo">Canvas Editor</span>
        </div>
        <div className="topbar-actions">
          <input type="file" accept="image/*" ref={fileRef} onChange={handleFileChange} className="topbar-file-input" />
          <button className="topbar-btn" onClick={() => fileRef.current?.click()}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
            上传图片
          </button>
          <button className="topbar-btn primary" disabled={!state.hasImage || isSubmitting} onClick={handleSubmit}>
            {isSubmitting ? <><span className="spinner" /> {submitLabel}</>
              : <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-6-8.7"/></svg>提交标注</>}
          </button>
          <button className="topbar-btn" disabled={!state.hasImage} onClick={handleExport}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            导出
          </button>
          <button className="topbar-btn topbar-settings" onClick={() => dispatch({ type: 'OPEN_SETTINGS' })} title="API 设置">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
          </button>
        </div>
      </header>
      {toast && <div className={`toast ${state.status === 'error' ? 'error' : ''}`}>{toast}</div>}
    </>
  )
}
