# Design review — 0.17.0 Program keeps and writes node aliases

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 4 輪複審**（初審、第 2 輪、第 3 輪同日）
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.16.0/INDEX.md`](../../0.16.0/INDEX.md)（`in progress`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 只把本版標為 `planned`。
- 現行程式抽樣：`server/pipeline/files.ts`、`server/pipeline/node.ts`、`server/pipeline/distill-nodes.ts`、`server/pipeline/distill-clarify.ts`、`server/pipeline/reply.ts`、`server/nodes/score.ts`、`server/nodes/rewrite-links.ts`、`.agents/skills/engram-node/merge.md`、`.agents/skills/engram-node/SKILL.md`、`.agents/skills/engram-distill/nodes.md`、`.agents/skills/engram-distill/clarify.md`、`server/pipeline/pipeline.test.ts`、`server/test/node-rewrite.test.ts`、`scripts/cli.test.ts`、`scripts/fake-runner.ts`、`scripts/node-sidecars.ts`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`
- **總評：** 提案可行。無未關閉 HIGH。上輪 M7、L8、L9 已寫進 INDEX／HOW，核對後關閉。已關的 M1–M6、L1–L7 仍在契約檔。本輪新開 LOW（L10）不阻擋開工。審查門檻**通過**。與現行硬契約（程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard、無 TypeScript 日記文體評分器）可以並存。待拍板為空。非目標寫清。`HANDOFF.md` 存在且含 paste-ready。現碼仍把模型回覆原樣寫入、缺 `aliases` 就丟掉舊名，且 `merge.md` 仍要求模型寫 aliases，屬未實作，不是設計 HIGH。

## Findings（初審，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。

### HIGH

本輪、第 2 輪、第 3 輪與初審皆無 HIGH。

別名聯集是磁碟上已有字串、回覆裡已有字串、從檔 id、從檔第一個 H1 的機械合併。程式仍是唯一 vault 寫入者。模型仍回完整主檔 markdown，沒有 vault 工具。沒有把日記文體或「該不該開節點」寫進 TypeScript。沒有 dream staging、approve、report UI、setup wizard。沒有新 HTTP，也沒有空讀 404。INDEX 已定案與驗收沒有互斥到主路徑不可用。

### MEDIUM

| ID | 初審 | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|------|---------|---------|---------|------|
| M1 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | INDEX 第 1 條：寫入 markdown 無 YAML frontmatter 且聯集非空時補上含 `aliases` 的 frontmatter；空聯集不寫 `aliases` 鍵。第 4 條與驗收：假回覆無 YAML frontmatter 且省略 `aliases`。HOW Alias union 同一句。HOW Tests 的 node-write 與無 frontmatter 合併假回覆都無 frontmatter。 |
| M2 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | INDEX 第 2 條聯集含兩檔舊 aliases。第 4 條與 HOW Tests：從檔與主檔各有一個互不相同的虛構舊別名（`fict-from`、`fict-into`），寫出主檔仍含這兩個舊別名，以及從檔 id 與從檔 H1。現行第 4 條該筆合併假回覆另含 `fict-reply`，舊別名斷言仍在。 |
| M3 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | INDEX 第 4 條與驗收、HOW Tests：舊檔同時有整數 `activity_score` 與 aliases，假回覆無 frontmatter 且省略 aliases，寫出檔仍有該分數與那些 aliases。HOW 例：`activity_score` `41`、`fict-alias`。 |
| M4 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | 驗收第三句已點名 `docs/architecture/orchestration.md` 寫明 node 寫入保留 aliases，合併加上從檔 id 與從檔 H1。INDEX 第 3 條同一要求。 |

### LOW

| ID | 初審 | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|------|---------|---------|---------|------|
| L1 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | INDEX 第 1 條與 HOW Alias union：聯集前 trim；trim 後空字串丟棄；重複以 trim 後字面相同為準；只差大小寫則兩筆都留。INDEX 另寫順序：舊 aliases 在前，回覆裡尚未出現的新 aliases 在後。 |
| L2 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | INDEX 第 2 條與 HOW Merge：沒有第一個 H1 則不加 H1 字串，也不把從檔 id 後備 title 當成 H1。 |
| L3 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | HOW Alias union：一般字串可不加引號；若需 YAML 引號，寫成現行 `parseAliases` 能讀回的區塊項。 |
| L4 | 仍開 | **關閉** | **維持關閉** | **維持關閉** | HANDOFF Do not 已補上 TypeScript 日記文體評分器，與 INDEX 非目標對齊。 |

## Findings（第 2 輪）

### HIGH

本輪無 HIGH。上輪關閉項仍寫在現行 INDEX／HOW／HANDOFF，沒有回退。

### MEDIUM

| ID | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|---------|---------|---------|------|
| M5 | 仍開 | **關閉** | **維持關閉** | HOW Alias union：聯集是 `parseAliases(markdown)` 加上傳入清單。`writeNodeFile` 把舊檔 `parseAliases(previous)` 當傳入清單，helper 從寫入 markdown 讀回覆 aliases。HOW Merge：helper 也讀回覆 markdown 裡的 aliases。INDEX 第 4 條與 HOW Tests：舊檔已有別名，假回覆另寫 `fict-new`，寫出檔同時含舊別名與該新別名。合併測試假回覆含 `fict-reply`，寫出主檔須含該別名。驗收第一句、第二句同一要求。 |
| M6 | 仍開 | **關閉** | **維持關閉** | INDEX 第 1 條：保留 aliases 的寫入是每一次 `writeNodeFile`，涵蓋 distill 骨架與改寫、clarify absorb、merge 寫主檔。`rewriteNodeLinks` 與 `scripts/node-sidecars.ts` 維持就地改寫，不重跑聯集。HOW Alias union 同一句。 |

### LOW

| ID | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|---------|---------|---------|------|
| L5 | 仍開 | **關閉** | **維持關閉** | INDEX 第 2 條與 HOW Merge：合併寫出順序不作為驗收條件。 |
| L6 | 仍開 | **關閉** | **維持關閉** | INDEX 第 3 條與 HOW `merge.md`：本版不改 `nodes.md` 與 `clarify.md`。 |
| L7 | 仍開 | **關閉** | **維持關閉** | INDEX 第 3 條：本版不改 `AGENTS.md` 與 `docs/api.md`。 |

## Findings（第 3 輪）

### HIGH

本輪無 HIGH。已關項仍寫在現行 INDEX／HOW／HANDOFF，沒有回退。

### MEDIUM

| ID | 第 3 輪 | 第 4 輪 | 依據 |
|----|---------|---------|------|
| M7 | 仍開 | **關閉** | 現行驗收第二句拆成兩句：有新別名的合併須含兩檔舊 aliases、該回覆別名、從檔 id、從檔 H1；無 YAML frontmatter 的合併須含兩檔舊 aliases、從檔 id、從檔 H1。INDEX 第 4 條同一分法。HOW Tests：有 `fict-reply` 的合併斷言 `fict-from`、`fict-into`、`fict-reply`、`side`、`Side Name`；無 frontmatter 的 `# Merged` 斷言 `fict-from`、`fict-into`、`side`、`Side Name`。驗收、第 4 條、HOW 對無 frontmatter 合併都要求兩檔舊 aliases。無 frontmatter 回覆沒有可解析的 reply alias，現行驗收也不再把「any reply alias」寫進這條路徑。 |

### LOW

| ID | 第 3 輪 | 第 4 輪 | 依據 |
|----|---------|---------|------|
| L8 | 仍開 | **關閉** | INDEX 產品句：本版讓 `writeNodeFile` 保留既有 aliases；就地 rewrite-links 與 sidecar 分數寫入維持原樣。與第 1 條同一範圍。 |
| L9 | 仍開 | **關閉** | INDEX 第 1 條：寫入 markdown 裡的 alias 字串＝該 markdown frontmatter 的 `aliases` 清單。HOW 用 `parseAliases(markdown)`，現行讀路徑也只看 frontmatter。 |

## Findings（第 4 輪）

### HIGH

本輪無 HIGH。已關項仍寫在現行 INDEX／HOW／HANDOFF，沒有回退。

### MEDIUM

本輪無新開 MEDIUM。上輪 M7 已關閉，見上表。

### LOW

| ID | 本輪 | 依據 |
|----|------|------|
| L10 | 仍開（非阻擋） | INDEX 第 1 條已寫回覆 aliases＝該 markdown frontmatter 的 `aliases`。INDEX 第 2 條仍寫「aliases in the reply」；對照表 0.17.0 欄仍寫「aliases in the reply」；第 4 條第二筆 node-write 寫「fake reply that includes a new alias」；HOW Tests 寫假回覆「includes alias `fict-new`」、合併假回覆「with alias `fict-reply`」。HOW Alias union 用 `parseAliases(markdown)`，只讀 frontmatter。建議第 2 條、對照表、第 4 條與 HOW Tests 寫明：回覆裡的 alias＝該回覆 frontmatter `aliases`。實作跟第 1 條與 HOW helper 即可，不擋開工。 |

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| A node write whose fake reply has no YAML frontmatter and omits `aliases` keeps the aliases and integer `activity_score` already on that file. A node write whose fake reply adds a new alias keeps the old alias and the new alias. | 可測（temp store＋假回覆） | 上輪 M1、M3、M5 已補進本句與第 4 條。見 L10：第二句未寫新別名須在回覆 frontmatter。 |
| A merge whose fake reply includes a new alias writes a main file whose aliases include both files' previous aliases, that reply alias, the from-id, and the from-file H1. A merge whose fake reply has no YAML frontmatter still writes both files' previous aliases, the from-id, and the from-file H1. | 可測 | 上輪 M7 已關閉：無 frontmatter 合併也斷言兩檔舊 aliases。HOW Tests 點名 `fict-from`、`fict-into`、`side`、`Side Name`。L5 已關閉：不斷言順序。見 L10：第一句「that reply alias」未寫 frontmatter。 |
| `merge.md` does not ask the model to edit `aliases`. `docs/data-spec.md` says the program keeps aliases on node writes and adds merge aliases. `docs/architecture/orchestration.md` says node writes keep aliases and merge adds the from-id and from H1. | 可測（讀契約檔） | 上輪 M4 已把 orchestration 句補進本句。 |
| `bun test` passes. Tests do not read a live vault. | 可測 | 無。第 4 條已寫 temp stores、不讀 live vault。`node-rewrite.test.ts` 不再要求 `merge.md` 含 `aliases`，漏改則現行測試仍要求該字，`bun test` 會紅。 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。下列是現行行為，與提案要改的方向一致，沒有與提案互斥的現行硬行為。

| 抽樣 | 現行 | 與提案 |
|------|------|--------|
| `writeNodeFile`（`server/pipeline/files.ts`） | 讀舊檔只為保留整數 `activity_score`；回覆 markdown 其餘原樣寫入。舊檔有 aliases、回覆省略時，寫出檔沒有那些 aliases。 | 本版要改的主路徑。INDEX 第 1 條要求同一函式聯集 aliases。上輪 M6 已把範圍收在此函式。 |
| `parseAliases` | 讀 inline `[…]` 與 YAML 區塊 `- item`；trim 並剝一層引號。無 frontmatter 回空清單。 | HOW 寫出區塊列表，讀路徑可沿用。上輪 L1、L3、L9 已寫進契約。見 L10。 |
| `parseNodeMarkdown` | 正文須有 `#` 標題；不要求 frontmatter。 | 無 frontmatter 是合法回覆。上輪 M1 已寫進 INDEX／HOW。 |
| `stripActivityScore`／`mergeActivityScoreIntoMarkdown` | 去掉回覆分數後寫回舊整數；無 frontmatter 時可補只有分數的 frontmatter。補分數時保留其餘 frontmatter 列。 | HOW 允許聯集在分數還原前或後。上輪 M3 測試會同時看到分數與 aliases。 |
| `rewriteNodes`、`absorbClarify`、`writeSkeletons`、`runNodeMerge` | 四處都呼叫 `writeNodeFile`。骨架在檔已存在時不重寫。合併在寫主檔後跑 rewrite-links，再刪從檔目錄。 | INDEX 第 1 條同一寫入路徑、第 2 條合併步驟與現碼錨點相符。 |
| `listNodeIndex` | 第一個 H1：去掉 frontmatter 後 `^#\s+(.+)$`，trim；沒有 H1 則 title 後備為 id。 | HOW Merge：H1 解析跟此函式，但沒有 H1 時不加後備 id。上輪 L2 已寫進契約。 |
| `rewriteNodeLinks` | 合併或刪除後掃 chain、nodes、future-sight 與 pending，就地改 wikilink。 | 不整檔換成模型回覆。上輪 M6 已寫明本版不在這條路徑重做聯集。 |
| `.agents/skills/engram-node/merge.md` | 仍要求 frontmatter `aliases` 含從檔 id，且從檔 H1 若不在 aliases 則補上。 | 本版要刪這句。現碼未改 ≠ 設計衝突。 |
| `.agents/skills/engram-distill/nodes.md`、`clarify.md` | 要求完整 node markdown 與 `#` 標題；`nodes.md` 寫程式保留 `activity_score`；沒有把 aliases 列成模型必寫欄。 | 上輪 L6 已寫死本版不改這兩份 prompt。模型仍可在回覆裡寫新 aliases。 |
| `server/test/node-rewrite.test.ts` | 仍要求 `merge.md` 含 `aliases`；仍要求 `nodes.md` 含 `alias`。 | INDEX 第 4 條已要求前者不再要求 `merge.md` 含 `aliases`；HOW 允許後者繼續要求 `nodes.md` 含 `alias`。 |
| `server/pipeline/pipeline.test.ts`、`scripts/cli.test.ts`、`scripts/fake-runner.ts` | merge 假回覆無 frontmatter、無 aliases。pipeline 測回 `# Merged`；CLI 假 runner 回 `# Main`。只斷言主檔含合併標題、從檔目錄消失。 | HOW Tests 要擴充或另加合併別名斷言。現測未改 ≠ 設計衝突。上輪 M7 已把無 frontmatter 合併的舊 aliases 斷言寫進 HOW。 |
| `docs/data-spec.md` Nodes | 記載 `aliases` 為其他 id 或顯示名；合併由 `bun run node -- merge` 寫入。未寫程式在每次 node 寫入保留 aliases。 | 第 3 條要補這句。 |
| `docs/api.md` | 無 node merge HTTP；`GET /nodes/{id}` 回 markdown。空讀 200。 | 本版不改 HTTP。上輪 L7 已寫死。 |
| `docs/architecture/orchestration.md` | `bun run node`：merge 是一次 markdown 呼叫加 rewrite-links。未寫 aliases 由程式保留。 | 第 3 條要補一句。驗收已點名。 |
| `AGENTS.md` | 節點主檔可選 frontmatter `aliases:`。合併／刪除只在使用者指名 id 時經 `bun run node`。 | 不衝突。上輪 L7 已寫死本版不改。 |
| `scripts/node-sidecars.ts` | 可把 sidecar 分數合併進主檔 frontmatter，保留其餘列。 | 不是本版 `writeNodeFile` 管線。上輪 M6 已寫明不重跑聯集。 |

0.16.0 仍 `in progress`。INDEX 已寫軟規則例外。不構成本版設計 HIGH。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| M1 | MEDIUM | 關閉 | INDEX 第 1、4 條與驗收；HOW Alias union、Tests |
| M2 | MEDIUM | 關閉 | INDEX 第 2、4 條與驗收；HOW Tests |
| M3 | MEDIUM | 關閉 | INDEX 第 4 條與驗收；HOW Tests |
| M4 | MEDIUM | 關閉 | INDEX 驗收第三句；第 3 條 |
| M5 | MEDIUM | 關閉 | HOW Alias union、Merge、Tests；INDEX 第 4 條與驗收 |
| M6 | MEDIUM | 關閉 | INDEX 第 1 條；HOW Alias union |
| M7 | MEDIUM | 關閉 | INDEX 第 4 條與驗收第二句；HOW Tests |
| L1 | LOW | 關閉 | INDEX 第 1 條；HOW Alias union |
| L2 | LOW | 關閉 | INDEX 第 2 條；HOW Merge |
| L3 | LOW | 關閉 | HOW Alias union |
| L4 | LOW | 關閉 | HANDOFF Do not |
| L5 | LOW | 關閉 | INDEX 第 2 條；HOW Merge |
| L6 | LOW | 關閉 | INDEX 第 3 條；HOW `merge.md` |
| L7 | LOW | 關閉 | INDEX 第 3 條 |
| L8 | LOW | 關閉 | INDEX 產品句 |
| L9 | LOW | 關閉 | INDEX 第 1 條 |
| L10 | LOW | 仍開（非阻擋） | — |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行。無 HIGH。M1–M4、L1–L4 仍開。審查門檻未通過。 |
| 第 2 輪 | 2026-12-22 | 提案可行。無 HIGH。上輪 M1–M4、L1–L4 關閉。新開 M5、M6、L5–L7。審查門檻未通過。 |
| 第 3 輪 | 2026-12-22 | 提案可行。無 HIGH。上輪 M5、M6、L5–L7 關閉。新開 M7、L8、L9。審查門檻未通過。 |
| 第 4 輪 | 2026-12-22 | 提案可行。無 HIGH。上輪 M7、L8、L9 關閉。新開 L10（非阻擋）。審查門檻通過。 |
