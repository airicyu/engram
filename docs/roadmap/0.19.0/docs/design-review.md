# Design review — 0.19.0 Program drops duplicate clarify questions

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 2 輪複審**（初審同日）
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.18.0/INDEX.md`](../../0.18.0/INDEX.md)（`in progress`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 把本版標為 `planned`。0.18.0 非目標含 Dropping duplicate clarify-generate questions，本版承接該構想，不覆寫 0.18.0 已定案。
- 現行程式抽樣：`server/pipeline/clarify-generate.ts`、`server/worker/run.ts`、`server/pipeline/distill.ts`、`server/pipeline/files.ts`（`listMarkdownIds`）、`server/vault/memories.ts`（`parseFrontmatter`、`submitClarifyAnswer`、`createClarifyAside`）、`server/index.ts`、`server/pipeline/pipeline.test.ts`、`server/worker/clarify-quota.test.ts`、`server/test/clarify-skill.test.ts`、`.agents/skills/engram-clarify-generate/prompt.md`、`.agents/skills/engram-clarify-generate/SKILL.md`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`、`scripts/distill.ts`
- **總評：** 提案可行，與現行硬契約（程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard、無 TypeScript 日記文體評分器）可以並存。本輪獨立核對現 INDEX／HOW／HANDOFF：上輪應修 M1、M2、M3 已寫進第 5 條、驗收、第 4 條與 HOW Tests／Question text。L1、L2 已對上。本輪無 HIGH。無應修 MEDIUM。L3–L5 仍開、非阻擋。待拍板為空。非目標寫清。HANDOFF 存在且含 paste-ready。審查門檻**通過**。現碼仍把模型回覆原樣寫入 asking，屬未實作，不是設計 HIGH。

## Findings（第 2 輪）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。本輪只認現行 INDEX／HOW／HANDOFF，不認規劃口頭收斂，也不把現碼測試當成設計契約。

### 上輪關閉核對

| ID | 第 2 輪 | 核對 |
|----|---------|------|
| M1 | **關閉** | INDEX 第 5 條：測試直接呼叫 `runClarifyGenerate`，或呼叫 `runDistillOrchestrated` 並種 pool 列或 pending 檔讓 Session B 跑。pending `## Answer` fixture 在 Session B 讀檔時仍須位於 `clarify/pending/`。HOW Tests 同一入口，並寫死不得只種 asking 再跑完整 distill（否則 Session B 不啟動）；該 fixture 直接呼叫 `runClarifyGenerate` 即可。HANDOFF 要求先讀 INDEX 與 HOW。初審要求的 Session B 入口與 pending 時點已寫進契約。 |
| M2 | **關閉** | 驗收新增：pending 檔正文為題幹、再 `## Answer`、再答案時，仍算該題；假回覆只回該題幹，不寫新 asking 檔。第 5 條第四則：種子 pending 正文為 `Fictional gap?`、再 `## Answer`、再 `Yes.`，只回 `Fictional gap?`，斷言不寫新 asking 檔。HOW Tests 同一虛構 fixture。出貨勾選必須核對 pending 擷取。 |
| M3 | **關閉** | INDEX 第 4 條：更新 `docs/architecture/orchestration.md` 的 Session B 行，使回覆 1–5 題且去重後為 0 時，用第 3 條程式 skip reason，且不要求模型 `skip_reason`。驗收同一句。第 4 條仍要求 data-spec 與 api 寫得出第 3 條程式 skip reason。orchestration 的 Session B 0 題句已有鎖。 |
| L1 | **關閉** | HANDOFF 開頭改為 Do not ship 0.14.0 through 0.19.0，與 INDEX 第 4 條同一範圍。 |
| L2 | **關閉** | HOW Question text：pending 若正文有恰好 `## Answer` 的一行，只留該行之前；asking 用 frontmatter 之後的整段正文。與 INDEX 第 1 條同一分法。 |
| L3 | 仍開（非阻擋） | INDEX 第 1 條仍寫 `## Answer` heading。HOW 仍寫一行恰好 `## Answer`。現行 submit 寫入恰好 `## Answer`；偵測舊檔用 `/^##\s+Answer\s*$/m`。程式路徑對得上 HOW。不擋驗收 fixture。 |
| L4 | 仍開（非阻擋） | 比對仍是 exact trimmed string equality。第 2 條已排除同義詞。大小寫不同、內部空白不同，不會丟。不擋已定案。 |
| L5 | 仍開（非阻擋） | aside 落在 `clarify/pending/`，正文是人寫的 raw，沒有 `## Answer`。第 1 條把 pending 正文當題幹。aside 全文若恰好等於某則回覆題，會被丟掉。少見。不擋第 5 條 fixture。 |

### HIGH

本輪無 HIGH。上輪亦無 HIGH。

去重仍是 trim 後字串相等。程式仍是唯一 vault 寫入者。模型仍回 JSON 題目，沒有 vault 工具。沒有把「這題值不值得問」或日記文體寫進 TypeScript。沒有 dream staging、approve、report UI、setup wizard。沒有新 HTTP，也沒有空讀 404。INDEX 已定案與驗收沒有互斥到 asking 去重這條主路徑不可實作。reasoning 仍否決「重複就讓 job 失敗」與同義詞偵測。

### MEDIUM

本輪無新開 MEDIUM。上輪 M1、M2、M3 核對後關閉，見上表。

第 4 條已要求 `docs/data-spec.md` 與 `docs/api.md` 寫得出第 3 條程式 skip reason。驗收對這兩檔只鎖「程式丟棄 exact duplicate」句；orchestration 驗收已鎖全數丟棄與程式 skip reason。初審已把 api 的 skip reason 視為第 4 條有鎖。本輪不另開 MEDIUM。

第 5 條第四則只斷言不寫新 asking 檔，未再寫 `clarify_skip_reason`。驗收第三句已要求 asking 或 pending 全重複時寫出該 skip reason。第四則鎖的是 pending 擷取。不另開 MEDIUM。

### LOW

| ID | 第 2 輪 | 依據 |
|----|---------|------|
| L3 | 仍開（非阻擋） | 見上表。 |
| L4 | 仍開（非阻擋） | 見上表。 |
| L5 | 仍開（非阻擋） | 見上表。 |

本輪無新開 LOW。第 5 條與驗收寫 `clarify_skip_reason`。直接呼叫 `runClarifyGenerate` 時，回傳欄位是 `skipReason`；`runDistillOrchestrated` 把它複製成 `clarifySkipReason`；HTTP job 才寫 `output.clarify_skip_reason`。HOW Write or skip 已寫這次複製。不擋測試入口。

## Findings（初審，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留初審原文；狀態以第 2 輪核對為準。

### HIGH

初審無 HIGH。

去重是 trim 後字串相等。程式仍是唯一 vault 寫入者。模型仍回 JSON 題目，沒有 vault 工具。沒有把「這題值不值得問」或日記文體寫進 TypeScript。沒有 dream staging、approve、report UI、setup wizard。沒有新 HTTP，也沒有空讀 404。INDEX 已定案與驗收沒有互斥到 asking 去重這條主路徑不可實作。reasoning 已否決「重複就讓 job 失敗」與同義詞偵測。

### MEDIUM

| ID | 初審 | 依據 |
|----|------|------|
| M1 | 仍開 | INDEX 第 5 條：種子一份 asking 檔，假回覆重複該題並另回新題；另一則只回該題，斷言 `clarify_skip_reason`。HOW Tests 寫加在既有 clarify-generate 測試旁，用 `mkdtemp`。現行 `runDistillOrchestrated` 只在 Session A 開始時有 pool 列或 `clarify/pending/` 檔才跑 Session B。只種 asking、不種 pool 或 pending 時，整段 distill 會 early-exit，Session B 不跑，第 5 條三則行為測都會失敗。另一條路：種子 pending 且 `## Answer` 後跑完整 distill。Session A 先吸收 snapshot pending 並移到 `history/`。第 1 條寫 history 不比對。Session B 讀到的 `pending/` 已無該檔，pending 去重測不到。HOW Question text 寫在 `runClarifyGenerate` 讀 asking 與 pending，這對 Session B 當下磁碟是對的；測試入口沒寫死。建議 HOW Tests（必要時第 5 條）寫死擇一：直接呼叫 `runClarifyGenerate`，pending fixture 留在 `clarify/pending/`；或跑 `runDistillOrchestrated` 時另種 pool 或 pending 讓 Session B 啟動，且 pending `## Answer` fixture 須在 Session B 讀檔時仍位於 `clarify/pending/`（例如 Session A 之後才寫入，或 `beforeCheck` 寫入）。不得只種 asking 就跑完整 distill。 |
| M2 | 仍開 | 第 1 條：pending 題幹是 frontmatter 之後的正文；有 `## Answer` 時取該標題之前，trim。第 5 條末句：pending 有 `## Answer` 仍算該標題前的題幹。HOW Tests 給虛構 fixture `Fictional gap?\n\n## Answer\n\nYes.\n`。驗收三句行為只寫 asking 重複加新題、同一新題兩次、asking 或 pending 全重複。出貨勾選可以不核對 pending 擷取。若實作把整份 pending 正文（含 `## Answer` 與答案）當題幹，模型回 `Fictional gap?` 對不上，pending 去重主路徑漏丟，驗收仍可過。建議驗收補一句：pending 檔正文為題幹加 `## Answer` 時，假回覆只回該題幹，不寫新 asking 檔。 |
| M3 | 仍開 | 第 3 條：回覆有 1–5 題且全被丟棄時，job 成功、零份新 asking，`output.clarify_skip_reason` 為 `duplicate questions already asking or pending`。此時模型 `questions` 非空，現行規則不要求模型 `skip_reason`。第 4 條與驗收只要求 `docs/architecture/orchestration.md` 加一句 clarify-generate drops exact duplicate questions。該檔 Session B 流程現寫 `0 questions need a non-empty skip_reason`。實作若只加去重句、不改這行，契約會讀成「0 題必須有模型 skip_reason」，與第 3 條全數丟棄路徑分叉。`docs/api.md` 現寫「Session B 新建 0 題且 `skip_reason` trim 後非空」；第 4 條已要求 api 寫得出第 3 條的程式 skip reason，這條有鎖。orchestration 沒有同等鎖。建議第 4 條與驗收補：orchestration 的 Session B 段寫明，回覆 1–5 題且去重後為 0 時，用第 3 條程式 skip reason，不要求模型 `skip_reason`。 |

第 2 輪：M1、M2、M3 皆關閉，見上表。

### LOW

| ID | 初審 | 依據 |
|----|------|------|
| L1 | 仍開（非阻擋） | HANDOFF 開頭寫 Do not ship 0.14.0 through 0.18.0。INDEX 第 4 條寫 Do not ship 0.14.0 through 0.19.0。不擋開工。可改 HANDOFF 與 INDEX 同一範圍。 |
| L2 | 仍開（非阻擋） | INDEX 第 1 條：asking 題幹是 frontmatter 之後的正文；`## Answer` 截斷只寫在 pending。HOW Question text 對 asking 與 pending 都做：正文若有恰好 `## Answer` 的一行，只留該行之前。程式寫入的 asking 沒有該標題。不擋主路徑。可讓 HOW 與第 1 條同一分法。 |
| L3 | 仍開（非阻擋） | INDEX 第 1 條寫 `## Answer` heading。HOW 寫一行恰好 `## Answer`。現行 submit 寫入的是恰好 `## Answer`；偵測舊檔用 `/^##\s+Answer\s*$/m`。程式路徑對得上 HOW。不擋驗收 fixture。可寫與 submit 同一標題形。 |
| L4 | 仍開（非阻擋） | 比對是 exact trimmed string equality。第 2 條已排除同義詞。大小寫不同、內部空白不同，不會丟。不擋已定案。 |
| L5 | 仍開（非阻擋） | aside 落在 `clarify/pending/`，正文是人寫的 raw，沒有 `## Answer`。第 1 條把 pending 正文當題幹。aside 全文若恰好等於某則回覆題，會被丟掉。少見。不擋第 5 條 fixture。 |

第 2 輪：L1、L2 關閉。L3–L5 仍開、非阻擋。

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| A fake reply that repeats an existing asking question and also returns a new question writes only the new asking file. | 可測 | 第 5 條有虛構 `Fictional gap?` 與 `New fictional gap?`。入口已寫死：直接呼叫 `runClarifyGenerate`，或跑 `runDistillOrchestrated` 並種 pool 或 pending。見第 2 輪 M1 關閉。 |
| A fake reply that returns the same new question twice writes one asking file. | 可測 | 第 5 條有此則。同一入口鎖。見第 2 輪 M1 關閉。 |
| A fake reply whose questions are all exact duplicates of asking or pending writes no new asking file and sets `clarify_skip_reason` to `duplicate questions already asking or pending`. | 可測 | 第 5 條第三則鎖 asking 全重複與 skip reason。pending 全重複的 skip reason 由本句覆蓋。直接呼叫時對應 `skipReason`，HOW 已寫 orchestrator 複製。 |
| A pending file whose body is the question, then `## Answer`, then an answer, still counts as that question: a fake reply that returns only that question writes no new asking file. | 可測 | 第 5 條第四則與 HOW fixture 同一條。fixture 在 Session B 讀檔時須仍在 `clarify/pending/`。見第 2 輪 M2 關閉。 |
| `docs/data-spec.md` and `docs/api.md` say the program drops exact duplicate clarify questions. `docs/architecture/orchestration.md` says clarify-generate drops exact duplicate questions, and that a reply of 1–5 questions reduced to zero by that drop uses the program skip reason and does not require a model `skip_reason`. | 可測 | 第 4 條還要求 data-spec 與 api 寫得出第 3 條程式 skip reason。orchestration 驗收已鎖 Session B 全數丟棄句。見第 2 輪 M3 關閉。 |
| `bun test` passes. Tests do not read a live vault. | 可測 | 第 5 條要求 temp store。HOW Tests 寫 `mkdtemp`。 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。下列是與提案對得上、或實作時必須看見的現行行為。

- `runClarifyGenerate` 讀 `.agents/skills/engram-clarify-generate/prompt.md`，貼上本輪 day／node 摘錄，以及當時磁碟上的 asking 與 pending 全文。解析 JSON 後，非字串或 trim 空則失敗；超過 5 題失敗；0 題且 `skip_reason` trim 空則失敗。1–5 題則逐題寫 `clarify/asking/{id}.md`：frontmatter `id`、`ts`，空白行，題目，結尾換行。尚未讀既有題幹，也尚未丟棄重複。
- `runDistillOrchestrated`：Session A 若 `startedWithPoolOrClarify` 為假，不跑 Session B，也不設 `clarifySkipReason`。為真才呼叫 `runClarifyGenerate`，並在有 `skipReason` 時放進回傳值。`server/index.ts` 成功時把該值寫進 `output.clarify_skip_reason`。HOW 寫 `runDistillOrchestrated` 已複製 `skipReason`，與現碼同向。`scripts/distill.ts` 走同一條 `runDistillOrchestrated`。
- Session A 開始時 snapshot `clarify/pending/`，逐檔 absorb 或 dismiss 後移到 `history/`。Session B 讀 pending 時，snapshot 內的 pending 已不在 `pending/`。仍留在 `pending/` 的是 snapshot 之後才到的檔。asking 不在這次 snapshot 移動範圍。只種 asking、不種 pool 或 pending 時，`startedWithPoolOrClarify` 為假，Session B 不跑。第 5 條與 HOW Tests 已把這條入口寫死。
- `parseFrontmatter` 認開頭 `---` YAML fence。submit 在正文後寫 `\n\n## Answer\n\n` 再移到 pending。aside 用 `formatFrontmatter` 寫 pending，正文為 raw，可無 `## Answer`。demo 虛構庫的 asking 是 fence 加題幹；pending 是 fence、題幹、`## Answer`、答案。本報告不抄那些題幹正文。
- `prompt.md` 仍寫 Do not repeat a question already in asking or pending。第 4 條允許保留這句。
- `docs/data-spec.md` asking 列仍寫有缺口 1–5 題、沒有缺口 0 題並在 job 寫原因。尚未寫程式丟棄重複。`docs/api.md` 仍把 `clarify_skip_reason` 綁在 Session B 新建 0 題且 `skip_reason` trim 非空。`docs/architecture/orchestration.md` Session B 仍寫 0 questions need a non-empty skip_reason。第 4 條與驗收要求改這三份契約。現碼與現行契約尚未改，屬未實作。
- 既有測試：`pipeline.test.ts` 鎖空白 skip 失敗、6 題失敗，並種 pool 列讓 Session B 跑。`clarify-quota.test.ts` 鎖上限 5 與 prompt 不含最少三題。尚無去重測。`runClarifyGenerate` 目前只在 pipeline 內被呼叫，測試尚未直接呼叫它；第 5 條允許直接呼叫。
- `clarify-generate.ts` 寫檔前用 asking、pending、history 的 id 集合避撞。去重比的是題幹，不是 id。第 1 條不比對 history 題幹，與 id 避撞不是同一件事。
- `listMarkdownIds` 略過 `.gitkeep`，只收 `.md`。HOW 讀 `clarify/asking/*.md` 與 `clarify/pending/*.md`，與現行列目錄同向。
- 隱私：本報告只用虛構 `Fictional gap?`、`New fictional gap?`。未讀 `/Users/eric/workspace/engram-data`。demo 只核對 clarify 檔骨架，不把題幹寫進本檔。

硬契約抽樣：本版仍是程式在模型回覆之後做字串比對並寫檔或跳過。模型無 vault 工具。沒有 dream staging、approve、report UI、setup wizard。去重不評日記文體，也不判斷事實值不值得問。沒有新 HTTP，也沒有空讀 404。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| M1 | MEDIUM | **關閉**（第 2 輪） | INDEX 第 5 條；HOW Tests。Session B 入口與 pending fixture 仍在 `pending/` |
| M2 | MEDIUM | **關閉**（第 2 輪） | 驗收 pending `## Answer` 句；第 5 條第四則；HOW Tests fixture |
| M3 | MEDIUM | **關閉**（第 2 輪） | INDEX 第 4 條與驗收：orchestration Session B 全數丟棄句 |
| L1 | LOW | **關閉**（第 2 輪） | HANDOFF 出貨範圍改為 0.14.0 through 0.19.0 |
| L2 | LOW | **關閉**（第 2 輪） | HOW Question text 與第 1 條 asking／pending 分法 |
| L3 | LOW | 仍開（非阻擋） | `## Answer` 標題形 |
| L4 | LOW | 仍開（非阻擋） | 大小寫與內部空白 |
| L5 | LOW | 仍開（非阻擋） | aside 正文當 pending 題幹 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行。無 HIGH。應修 MEDIUM：M1（測試入口與 pending 時點）、M2（驗收未鎖 pending `## Answer`）、M3（orchestration Session B 0 題句）。L1–L5 非阻擋。審查門檻未通過。 |
| 第 2 輪 | 2026-12-22 | 提案可行。無 HIGH。M1、M2、M3、L1、L2 核對後關閉。無應修 MEDIUM。L3–L5 仍開、非阻擋。審查門檻通過。 |
