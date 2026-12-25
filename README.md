# ANIMA Compiler

給 ComfyUI（Anima 底模）用的「中文畫面描述 → 英文正向提示詞」編譯規格。

本倉庫存放的是**規格、角色資料與驗收案例**；實際編譯由 GPT 或 Claude 依這份規格執行，倉庫內只有維護用的檢查腳本，沒有執行時程式。圖片由使用者在自己的 ComfyUI 生成。

## 從哪裡開始

| 想做什麼 | 看哪份 |
|---|---|
| 部署到 GPT / Claude 專案 | `使用說明.md` |
| 這版改了什麼 | `本次修訂說明.md` |
| 編譯行為規則 D01–D08 | `directing.md` |
| 角色映射、身份限制、年齡線索 | `characters.json` |
| prefix / rating / 固定負向契約 | `pipeline.json` |
| 工作流快照與待驗證項（不部署；快照仍是 V10 舊紀錄） | `維護資料/workflow_snapshot.json` |
| 實測證據與各條的適用邊界 | `observations.md` |
| 102 個案例與冒煙順序 | `驗收/模型測試案例.json` |

部署時只需要 `00_<平台>_系統提示.md`（貼進專案指示）加上 `directing.md`、`characters.json`、`pipeline.json` 三份必要附件。可另加 `preferences.json` 啟用個人審美偏好。這些檔案都寫同一個版本號。

## 目前預設品質詞

以下摘自 `pipeline.json` 的 `prompt_contract`，以該檔為準；若兩者不一致，請更新本段。

**正向前綴**（`{rating}` 依模式填入 `safe`／`sensitive`／`explicit`，預設 `safe`）：

```text
masterpiece, best quality, score_7, {rating},
```

**固定風格詞**：`high contrast`，放在角色／系列之後、其餘描述之前（不在前綴內）。

**負向**（固定，單行）：

```text
worst quality, low quality, score_1, score_2, score_3, artist name, blurry, jpeg artifacts, chromatic aberration, bad hands, extra fingers, missing fingers, fused fingers, bad feet, extra toes, missing toes, fused toes, shiny skin
```

前半段（到 `chromatic aberration`）依 Anima 官方建議；手腳防護詞為本專案沿用；`shiny skin` 為 v0.2.6 使用者決定加入；單題實測可去除濕亮反光，明示濕潤時會減弱光澤但保留汗珠（`observations.md` SHINY-20260927）。`score_7` 依 MiaoMiao Harem 1.4 作者官方模板視為適用（`維護資料/workflow_snapshot.json` V-004；未做成圖 A/B）。

## 維護

`00_*_系統提示.md` 與 `驗收/模型驗收案例.md` 是**衍生檔，不要手改**。
入口來源是 `維護資料/入口共用規則.md` 加上對應的 `維護資料/<平台>適配.md`；案例來源是 `驗收/模型測試案例.json`。

改完來源後：

```bash
node 維護資料/重建與檢查.cjs          # 重建衍生檔並執行檢查
node 維護資料/重建與檢查.cjs --check  # 只檢查，不重建
```

來源清單（`維護資料/current_source_manifest.json`）不會自動更新，需人工審核變更後更新雜湊——這是刻意的，避免把意外修改自動認可。完整流程見 `使用說明.md` 的「維護」段。

## 試用與驗收

「大黑塔穿白褲襪，服裝不知道怎麼設計」先提穿搭方向。選定後說「第二套，直接出提示詞」。想連場景一起設計，可說「幫我想兩個完整畫面方向」。局部改色不重新設計。

本版模型與成圖未實跑。v0.2.10 冒煙 A 組見 `驗收/v0210_模型測試紀錄.json`，T22 曾誤用圖片工具，須重測。
