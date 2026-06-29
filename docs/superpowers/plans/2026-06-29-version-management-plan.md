# Version Management — Implementation Plan

**Goal:** Replace flat image layout with single-image editing + version strip + split-view comparison + fullscreen preview.

**Architecture:** Three views (edit / compare / preview) managed by app-level state. All images stored in engine.js `versions[]` array. Version bar rendered in new `VersionBar` component. Canvas shows only the active version.

---

## Task 1: Version data model (engine.js + state.js)

### Change `src/canvas/engine.js`

Remove `originalImage`/`activeSourceImage`/`generatedImages` globals. Replace with:

```js
let versions = []  // { id, dataUrl, sourceVersionId, timestamp, label }
let activeVersionId = null
```

New exports:
- `addVersion(dataUrl, label, sourceVersionId)` → returns version id
- `getActiveVersion()` → returns current version or null
- `getAllVersions()` → returns versions array
- `setActiveVersion(id)` → switches active version, redraws canvas
- `switchToCompareView(leftId, rightId)` → redraws canvas in split mode
- `switchToEditView(versionId)` → redraws canvas with single image
- `getViewMode()` → `'edit' | 'compare'`
- `getVersionThumbnail(id, size)` → returns small data URL for version bar

### Change `src/state.js`

Add to initial state:
```js
versions: [],
activeVersionId: null,
viewMode: 'edit',  // 'edit' | 'compare'
compareLeftId: null,
compareRightId: null,
previewVersionId: null,  // null = not previewing
```

Add actions: `ADD_VERSION`, `SET_ACTIVE_VERSION`, `SET_VIEW_MODE`, `SET_COMPARE`, `SET_PREVIEW`, `CLOSE_PREVIEW`

---

## Task 2: Version bar component

### New file: `src/components/VersionBar.jsx` + CSS

```
┌──────────────────────────────────────────────────────┐
│ [原图] [v1] [v2] [v3]* [v4🆕]          [+ 新建版本] │
└──────────────────────────────────────────────────────┘
```

- Horizontal scrollable strip at bottom (above BottomBar, or integrated into it)
- Each thumbnail: 48×48, 4px radius
- Active version: blue border 2px
- New version: pulse animation on arrival
- Double-click thumbnail → fullscreen preview
- Right-click → context menu ("与当前版本对比")
- `[+]` button creates empty version (copies current)

---

## Task 3: Split-view comparison

In `compare` mode, canvas renders two images side by side:

```
┌─────────────────────────────────────────┐
│  标注提交图              AI 生成结果     │
│  (原图+标注)             (新图)         │
│                                         │
└─────────────────────────────────────────┘
│ [← 返回编辑]    [保留] [重新生成]        │
```

Engine.js exports:
- `renderCompareView(leftVersionId, rightVersionId)` — creates two Fabric images side by side, annotations rendered on the left one

Auto-triggered after `insertGeneratedImage`:
1. Set compareLeftId = source version (with annotations)
2. Set compareRightId = new version
3. Set viewMode = 'compare'

---

## Task 4: Fullscreen preview

Modal overlay showing single version image at full resolution.

- Trigger: double-click version thumbnail
- Close: click overlay background or close button
- Image scaled to fit viewport, max 95vw × 95vh
- Dark semi-transparent background

### Modify `src/App.jsx`

```jsx
{state.previewVersionId && (
  <div className="preview-overlay" onClick={() => dispatch({ type: 'CLOSE_PREVIEW' })}>
    <img src={getVersionById(state.previewVersionId)?.dataUrl} />
  </div>
)}
```

---

## Task 5: Update submit flow

After image generation succeeds, instead of just inserting beside original:
1. Add new version to `versions[]`
2. Auto-enter compare view (left=source with annotations, right=new)
3. Show "保留" / "重新生成" buttons in compare bar

### Modify `src/components/TopBar.jsx` handleSubmit:

```js
// After API returns:
const newVersionId = addVersion(newImageUrl, `v${versions.length}`, sourceVersionId)
dispatch({ type: 'ADD_VERSION', ... })
dispatch({ type: 'SET_COMPARE', leftId: sourceVersionId, rightId: newVersionId })
dispatch({ type: 'SET_VIEW_MODE', mode: 'compare' })
```

---

## Task 6: Compare bar component

### New file: `src/components/CompareBar.jsx`

Appears only in compare mode, at bottom of canvas:

```
[← 返回编辑]          [保留此版本] [重新生成]
```

- "返回编辑" → switch to edit mode, new version stays in version bar
- "保留此版本" → same as above, plus set new version as active
- "重新生成" → re-submit with same source + annotations

---

## Task 7: Annotations layer independence

Annotations must render ON TOP of whatever version is active. When switching versions, annotations stay visible (they're on a separate layer). This is already partially implemented — annotations are added directly to the Fabric canvas, not attached to any image.

Key change in engine.js: when `setActiveVersion` is called, only swap the background image, keep all annotation shapes on canvas.

---

## Task 8: CSS

Add styles for:
- `.version-bar` and `.version-thumb`
- `.preview-overlay`
- `.compare-bar`
- Compare view layout adjustments

---

## Task 9: Test cases

Test file: `tests/version-management.test.js` (run manually or via Playwright)

| Test ID | Description | Expected |
|---|---|---|
| T1 | Load image → version bar shows 1 version | versions.length = 1 |
| T2 | Submit annotation → new version added | versions.length = 2 |
| T3 | Auto-enter compare view after generation | viewMode = 'compare' |
| T4 | Click "返回编辑" → back to edit view | viewMode = 'edit' |
| T5 | Click version thumbnail → switches active | activeVersionId changes |
| T6 | Double-click thumbnail → preview opens | previewVersionId set |
| T7 | Click preview overlay → preview closes | previewVersionId = null |
| T8 | Annotations persist across version switch | Annotation count unchanged |
| T9 | Right-click thumbnail → context menu | Context menu appears |
| T10 | Compare view shows two images | Two Fabric images on canvas |

---

## Verification

After all tasks:
1. `npm run build` — no errors
2. `npm run dev` — page loads
3. Manual: upload image, draw annotation, submit, verify compare view shows, click "保留", verify new version in bar
4. Run Playwright test suite via `browser_run_code_unsafe` for all T1-T10
