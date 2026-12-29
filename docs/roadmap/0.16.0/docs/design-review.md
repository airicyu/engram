# Design review — 0.16.0 Program finishes the remaining mechanical day steps

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 4 輪複審**（初審、第 2、3 輪同日）
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.15.0/INDEX.md`](../../0.15.0/INDEX.md)（`in progress`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 只指向本版草稿。
- 現行程式抽樣：`server/pipeline/distill-day.ts`、`server/pipeline/distill-clarify.ts`、`server/pipeline/distill.ts`、`server/pipeline/distill-future.ts`、`server/pipeline/distill-nodes.ts`、`server/pipeline/check.ts`、`server/pipeline/gate.ts`、`server/pipeline/reply.ts`、`server/nodes/mentions.ts`、`server/vault/memories.ts`（`extractAttachEmbeds`）、`server/worker/run.ts`、`server/index.ts`、`web/i18n.js`、`.agents/skills/engram-distill/day.md`、`.agents/skills/engram-distill/chain-prose.md`、`.agents/skills/engram-distill/clarify.md`、`.agents/skills/engram-distill/future-sight.md`、`.agents/skills/engram-distill/scripts/open-chain.ts`、`.agents/skills/engram-node/scripts/rewrite-links.ts`、`.agents/skills/engram-reset/scripts/reset-store.ts`、`.agents/skills/engram-reset/SKILL.md`、`package.json`、`server/pipeline/pipeline.test.ts`、`server/test/shell-ui.test.ts`、`server/test/attachments-skill.test.ts`、`server/test/chain-prose-contract.test.ts`、`server/worker/open-weeks.test.ts`、`server/test/node-rewrite.test.ts`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`
- **總評：** 提案可行。上輪 H1 維持關閉。M13、L5、L6 已寫進 INDEX／HOW／HANDOFF：`day.md` 刪改寫句後仍留模型側第一次提及；Attachments 段保留禁寫 HTTP attachment URL；對照表與 HANDOFF Product 寫明 pool、clarify、future-sight 三條 day 寫入都改寫 create token。已關的 H1、M1–M12、L1–L4 仍在契約檔。與現行硬契約（程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard、無 TypeScript 日記文體評分器）可以並存。待拍板為空。非目標寫清。`HANDOFF.md` 存在且含 paste-ready。本輪無未關閉 HIGH，無應修 MEDIUM。審查門檻**通過**。現碼仍由模型改寫 token、仍把 embed 抄寫交給 `day.md`、腳本仍在 skill 資料夾、worker 仍名 `runSkillJob`，屬未實作，不是設計 HIGH。

## Findings（初審，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。

### HIGH

#### H1 — 磁碟檢查掃「本輪寫過的 day」，改寫範圍卻不含 future-sight 寫入 — **關閉**

初審：INDEX 第 1 條只在 pool day write 與 clarify day write 之後改寫合法 create token。INDEX 第 3 條與驗收則寫：Session A 磁碟檢查在**任一**本輪寫過的 day 檔仍含 `node-create:` 時失敗。HOW Disk check 同一句，且只把 embed 檢查排除在 future-sight-only／rollup-only 之外，沒有把 `node-create:` 檢查排除。

0.14.0 第 6 條與現行 `distill.ts`：本輪寫過的 day 包含 clarify absorb、pool day write、以及 future-sight 新建或追加的 day。`rewriteFutureSight` 在 pool day 之後執行，會對既有 day 追加一句，或新建 day 檔；這條路徑不經第 1 條的改寫。

因此 future-sight-only，或同一輪先寫 day 再由 future-sight 追加時，只要該 day 檔仍留有舊的或本句帶入的 `node-create:`，磁碟檢查就會讓 job 失敗。這是 0.14.0 已有的成功路徑，本版非目標也寫不改 0.14.0 stage order。第 1 條與第 3 條對「本輪 day」範圍不一致，主路徑會不可用。

建議寫進已定案的完整句子（擇一須寫死）：

- 方案 A：第 1 條改寫也套用在 future-sight 寫入的 day 檔（新建或追加之後、寫檔前）。第 3 條維持「本輪寫過的 day」。
- 方案 B：第 3 條與驗收改成：`node-create:` 檢查只掃本輪 pool day write 與 clarify day write 寫過的 day 檔。future-sight 寫入的 day 不因舊檔或追加句裡的 `node-create:` 失敗。embed 檢查仍只掃本輪 pool-day 檔。

HOW Disk check 與 HANDOFF 須跟所選方案同一答案。

第 2 輪核對：已採方案 A。INDEX 第 1 條寫明 future-sight 新建或追加 day 之後改寫該 day 檔裡每一個合法 token。第 3 條寫本輪寫過的 day 在改寫後仍含 `node-create:`（含非法 token）則失敗；future-sight-only／rollup-only 只跳過 embed 檢查。HOW Create-token rewrite 寫讀回該 day、改寫、寫回。HOW Disk check 寫 clarify／pool／future-sight 寫過的 day 都跑 `node-create:` 檢查。reasoning「Future-sight day writes」同一答案。HANDOFF 要求先讀 INDEX 與 HOW，錨點含 `distill-future.ts`。關閉。

第 3 輪核對：INDEX 第 1、3 條、HOW、reasoning 仍是方案 A。維持關閉。

第 4 輪核對：INDEX 第 1、3 條、HOW、reasoning、HANDOFF 仍是方案 A。維持關閉。

### MEDIUM

| ID | 初審 | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|------|---------|---------|---------|------|
| M1 | 仍開 | **關閉** | **關閉** | **關閉** | HOW `day.md`：刪掉要求模型插入同一精確 embed 的句子；保留不發明 path、不聲稱看見像素。INDEX 第 2 條同一句。 |
| M2 | 仍開 | **關閉** | **關閉** | **關閉** | HOW 刪改寫句與禁貼 `node-create:` 句；模型可把事件裡的 create token 留在日記草稿。INDEX 第 1 條同一句。 |
| M3 | 仍開 | **關閉** | **關閉** | **關閉** | HOW Attachment embeds：`extractAttachEmbeds` 回傳 path，先組成 `![[{path}]]` 再比對／追加；不要把裸 path 寫進 day 檔。 |
| M4 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 3 條：改寫後仍留下的 `node-create:`，含非法 token，使磁碟檢查失敗。 |
| M5 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 7 條與 HOW Tests：磁碟檢查失敗測試；非法 token 或 `beforeCheck` 拿掉 embed。 |
| M6 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 7 條與驗收、HOW Tests：clarify day 回覆仍含合法 create token 時，寫出對應 wikilink 且無 `node-create:`。 |
| M7 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 4 條與 HOW Script moves 點名 `open-weeks.test.ts`、`node-rewrite.test.ts`、搬移後 `open-chain.ts` CLI 註解。 |
| M8 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 7 條與 HOW Tests：`shell-ui.test.ts` 改斷言 zh-Hant「沉澱」，不再要求「沉澱入夢」。 |
| M9 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 1、6 條：程式改寫每一個合法 token，同一節可出現多個相同 wikilink；第一次提及規則只約束模型自己寫的 wikilink。 |
| M10 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 5 條與 HOW Names：現行程式檔與本版契約檔若仍寫 `runSkillJob`，改成 `runPipelineJob`；歷史 roadmap 不改。 |

### LOW

| ID | 初審 | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|------|---------|---------|---------|------|
| L1 | 仍開 | **關閉** | **關閉** | **關閉** | HOW：派到該日的事件 embed 都補，即使上傳資料夾日期與日記日不同。INDEX 第 2 條：派到兩個 day id 的事件，兩邊都補。 |
| L2 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 2 條與 HOW：多筆事件重複的 embed 只追加一次。 |
| L3 | 仍開 | **關閉** | **關閉** | **關閉** | HANDOFF Anchors 已列 `distill.ts`、`distill-nodes.ts`、`node.ts`、`gate.ts`、reset `SKILL.md`、`shell-ui.test.ts`，以及兩份搬移測試。 |
| L4 | 仍開 | **關閉** | **關閉** | **關閉** | INDEX 第 6 條：`docs/architecture/orchestration.md` 補一句 day 寫入改寫 create token 並補缺漏 embed。 |

## Findings（第 2 輪，保留題旨）

### HIGH

本輪無新 HIGH。H1 維持關閉。

### MEDIUM

| ID | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|---------|---------|---------|------|
| M11 | 仍開 | **關閉** | **關閉** | INDEX 第 7 條與驗收、HOW Tests：future-sight 寫入或追加的 day，若句子或既有正文仍含合法 create token，寫出對應 wikilink 且無 `node-create:`。HOW 給虛構 fixture `[@Fictional](node-create:fict-new)`。 |
| M12 | 仍開 | **關閉** | **關閉** | INDEX 第 7 條與 HOW Tests：`attachments-skill.test.ts` 仍要求 `day.md` 禁發明 path 與禁聲稱看見像素；不再要求 embed 範例或 `node-create` 改寫句。 |

第 2 輪原文（仍開時）：

| ID | 本輪 | 依據 |
|----|------|------|
| M11 | 仍開 | INDEX 第 1 條與 HOW 已要求 future-sight 新建或追加 day 之後改寫合法 create token。第 7 條、驗收、HOW Tests 只覆蓋 pool day 與 clarify day。現行 `pipeline.test.ts` 的 future-sight-only 測用的句子不含 create token；預設假 runner 的 day 回覆也不含 token。實作若漏掉 future-sight 改寫，`bun test` 仍可綠，直到某次 future-sight 寫入的 day 留下 `node-create:` 才被磁碟檢查擋下。建議第 7 條或驗收補：future-sight 寫入的 day 若仍含合法 create token（追加句或該檔既有正文），寫出的 day 是對應 wikilink、且無 `node-create:`。HOW Tests 給虛構 fixture。 |
| M12 | 仍開 | `server/test/attachments-skill.test.ts` 斷言 `day.md` 含 `![[_attachments/uploads/` 與 `node-create`，並要求 `Never invent a path` 與 `pixels`。HOW 要刪抄 embed 句、改寫句、禁貼 token 句，只留禁發明 path 與禁聲稱看見像素。刪完後前兩個字串可以從 `day.md` 消失，`bun test` 不能綠。第 7 條已點名 `shell-ui.test.ts`，未點名此測。建議第 7 條或 HOW Tests 寫：該測仍要求禁發明 path 與禁聲稱看見像素；不再要求 `day.md` 含抄寫用 embed 範例或 `node-create` 改寫句。 |

### LOW

| ID | 第 2 輪 | 第 3 輪 | 第 4 輪 | 依據 |
|----|---------|---------|---------|------|
| L5 | 仍開 | **仍開** | **關閉** | HOW `day.md`：改寫 Attachments 段時保留禁發明 path、禁聲稱看見像素、以及禁寫 HTTP attachment URL。 |
| L6 | 仍開 | **仍開** | **關閉** | INDEX「Compared with 0.15.0」：程式在 pool、clarify、或 future-sight day write 之後改寫每一個合法 create token。HANDOFF Product：pool、clarify、future-sight day writes 之後改寫。第 1 條已寫死。產品句描述 0.15.0 殘留，不擋。 |

第 2 輪原文（仍開時）：

| ID | 本輪 | 依據 |
|----|------|------|
| L5 | 仍開 | 現行 `day.md` Attachments 段還有 “Do not write HTTP attachment URLs.” HOW 只寫保留禁發明 path 與禁聲稱看見像素。不擋主路徑。可補一句：改寫該段時保留禁寫 HTTP attachment URL。 |
| L6 | 仍開 | INDEX「Compared with 0.15.0」與產品句仍寫 “after the model reply”，未提 future-sight 寫入。第 1 條已寫死。HANDOFF Product 句同樣未提 future-sight。paste-ready 仍要求讀 HOW。不擋。 |

## Findings（第 3 輪，保留題旨）

### HIGH

本輪無新 HIGH。H1 維持關閉。

### MEDIUM

#### M13 — HOW 刪 `day.md` 改寫句後，第一次提及規則失去 day prompt 出處 — **關閉**

INDEX 第 1 條寫：第一次提及規則仍約束模型自己寫的 wikilink。第 6 條寫：第一次提及規則不適用於程式改寫出來的 wikilink。M9 已據此關閉。

現行 day 寫入 prompt 只貼 `day.md` 與 `chain-prose.md`。`chain-prose.md` 不提 wikilink，也不提第一次提及。第一次提及目前只出現在 `day.md` 這一句：「Create mentions: turn `[@label](node-create:{id})` into `[[nodes/{id}/{id}|label]]` on first mention in a section.」HOW `day.md` 要求刪掉這句改寫句，以及禁貼 `node-create:` 句。照 HOW 刪完後，day prompt 不再出現第一次提及。`docs/data-spec.md` 雖有該規則，day 呼叫並不讀 data-spec。

這不擋主路徑：磁碟檢查不評文體，程式改寫每一個合法 token 仍可讓 day 檔不含 `node-create:`。但 INDEX 第 1 條與 HOW 對「刪完 prompt 之後模型還看不看得到第一次提及」不是同一答案。實作若只跟 HOW，第 1 條後半會落空。

建議寫進 HOW `day.md` 的完整句子：刪掉改寫句與禁貼 token 句之後，另留一句：模型自己寫 wikilink 時，該 `##` 節第一次提到該 node 用 `[[nodes/{id}/{id}|顯示名]]`，同節後文口語名即可；程式改寫 create token 不受這條約束。INDEX 第 1 條已有後半，不必改產品句。

第 4 輪核對：INDEX 第 1 條寫 `day.md` 仍告訴模型，自己寫的 wikilink 在 `##` 節第一次提及用 `[[nodes/{id}/{id}|label]]`。HOW `day.md` 寫刪改寫句之後另留第一次提及句，同節後文可用口語名，程式改寫不受這條約束。INDEX 與 HOW 同一答案。關閉。

### LOW

本輪無新 LOW。L5、L6 當時維持仍開。

## Findings（第 4 輪）

### HIGH

本輪無新 HIGH。H1 維持關閉。

### MEDIUM

本輪無新 MEDIUM。M13 關閉。無應修 MEDIUM。

第 7 條與 HOW Tests 未要求 `attachments-skill.test.ts` 斷言 `day.md` 仍含第一次提及句。HOW 已寫留句；磁碟檢查不評文體。不另開 MEDIUM。

### LOW

本輪無新 LOW。L5、L6 關閉。

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| 假模型回覆仍含合法 create token 的 pool day write，寫出對應 wikilink 且無 `node-create:` | 可測 | HOW 已給虛構 fixture。M2 已關。 |
| 假模型回覆仍含合法 create token 的 clarify day write，寫出對應 wikilink 且無 `node-create:` | 可測 | M6 已關。 |
| future-sight 寫入的 day，句子或既有正文仍含合法 create token 時，寫出對應 wikilink 且無 `node-create:` | 可測 | M11 已關。HOW Tests 已給虛構 fixture。 |
| 假模型回覆省略合法 event embed 的 pool day write，仍寫出該 embed | 可測 | M1、M3 已關。 |
| 本輪 day 仍含 `node-create:`，或 pool-day 缺該日事件的合法 embed，磁碟檢查失敗 | 可測 | H1、M4、M5 已關。 |
| 三支腳本在第 4 條路徑；舊 skill 路徑消失；`bun run reset` 仍指向 reset 腳本 | 可測 | M7 已關。 |
| worker 入口為 `runPipelineJob`；`runSkillJob` 消失；zh-Hant 分頁與標題為「沉澱」 | 可測 | M8、M10 已關。 |
| `docs/data-spec.md` 寫程式改寫 create token 並補 day embed；`AGENTS.md` 點名 reset 腳本 | 可測 | M9、M13 已關。第 6 條要求 data-spec 寫明第一次提及不適用於程式改寫。`AGENTS.md` 現行寫 “Runs the skill script”，與第 6 條一致待改。 |
| `bun test` 通過；測試不讀 live vault | 可測 | M8、M12 已關。HOW 測試用虛構 `fict-new` 與 `2026-03-21`，未觸真人庫。`chain-prose-contract.test.ts` 只要求 `day.md` 含 `chain-prose.md`，與 HOW 刪句不衝突。 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。下列是與提案對得上、或會在實作時踩到的現行行為。

- `server/pipeline/distill-day.ts`：模型回 day markdown 後直接 `writeChainFile`。沒有改寫 create token，也沒有補 embed。`writePoolDay` 已收到該日過濾後的 `opts.events`。
- `.agents/skills/engram-distill/day.md`：仍要求模型插入同一精確 embed，並把 `[@label](node-create:{id})` 改成 wikilink、且不要把 `node-create:` 貼進 day 檔。第一次提及只寫在這句改寫句裡。Attachments 段已有禁寫 HTTP attachment URL。HOW 已寫刪哪些句、留哪些句，含第一次提及與 HTTP URL。對照已關的 M1、M2、M12、M13、L5。
- `.agents/skills/engram-distill/chain-prose.md`：文體規則，無 wikilink、無第一次提及。
- `server/test/attachments-skill.test.ts`：讀 `day.md`，要求含 embed 路徑字樣與 `node-create`。對照已關的 M12；現碼未改測試 ≠ 設計缺口。
- `server/test/chain-prose-contract.test.ts`：要求 `day.md` 含 `chain-prose.md`。HOW 刪句後此測仍可過。
- `.agents/skills/engram-distill/clarify.md`：不要求模型改寫 create token。程式在 clarify day write 後改寫，與現行 prompt 不衝突。
- `.agents/skills/engram-distill/future-sight.md`：只要求非空 `sentence`。HOW 在寫入 day 之後讀回整檔改寫，可處理追加句或舊檔裡的合法 token。
- `server/nodes/mentions.ts`：已有 `CREATE_RE`、`sanitizeMentionId`、`parseCreateMentions`。尚無 `rewriteCreateMentions`。空 label 在 parse 時已回退成 id。
- `server/vault/memories.ts` 的 `extractAttachEmbeds`：回傳 path 陣列；alias 或非法 embed throw。HOW 已寫先組成 `![[{path}]]`。
- `server/pipeline/check.ts`：檢查缺 day、clarify 終態、`node-create` 骨架、週月年 `open`、過期 future-sight。不掃 `node-create:` 字串，也不掃 embed。`runDiskCheck` 目前不收本批 events。
- `server/pipeline/distill.ts`：`daysWritten` 含 clarify、pool day、future-sight。磁碟檢查用 `required.days`，來源就是這組 id。與已關的 H1、現行第 3 條一致。
- `server/pipeline/distill-future.ts`：`happened`／`drop` 會新建或追加 day 檔，不改寫 create token。HOW 要求寫入後讀回、改寫、寫回。
- `server/pipeline/distill-clarify.ts`：clarify day write 在 `parseChainMarkdown` 後直接寫檔。HOW 要把改寫插在這兩步之間，與現行 `parseChainMarkdown` 不衝突（它不看 token）。
- `server/pipeline/reply.ts`：`parseChainMarkdown` 只做 fence、非空、正文首行 `##`。
- `server/pipeline/pipeline.test.ts`：預設假 runner 的 day 回覆與 future-sight-only 句子都不含 create token。對照已關的 M11；現碼尚未加該測。
- 腳本仍在 `.agents/skills/engram-distill/scripts/open-chain.ts`、`.agents/skills/engram-node/scripts/rewrite-links.ts`、`.agents/skills/engram-reset/scripts/reset-store.ts`。`package.json` `reset` 與 reset skill 仍指向舊路徑。`open-chain.ts` 以相對路徑匯入 `server/chain/time.ts`；`reset-store.ts` 匯入 `server/config/paths.ts` 與 `server/git/store-git.ts`。HOW 已要求修正搬移後的相對 import。
- `server/worker/run.ts` 與 `server/index.ts` 仍匯出／呼叫 `runSkillJob`。
- `web/i18n.js`：zh-Hant `events.tab_consolidate` 與 `distill.title` 仍為「沉澱入夢」；en 已是 Consolidate。`shell-ui.test.ts` 仍要求「沉澱入夢」。
- `docs/api.md`：本版不改 HTTP。`POST /events` 仍拒非法 create id。空讀契約仍是 200＋空集合，不是 404。
- `docs/data-spec.md`：仍把 embed 插入與 create mention 改寫寫成 distill 對事件／chain 的要求，尚未寫成程式步驟。第一次提及仍寫在 chain 節。對照第 6 條。
- 硬契約抽樣：提案仍是程式寫 vault、模型回 markdown／JSON、磁碟檢查只看 token 字串與 embed 是否在檔內，不評日記文體。無 dream staging、approve、report UI、setup wizard。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| H1 | HIGH | 關閉 | INDEX 第 1、3 條與驗收；HOW Create-token rewrite、Disk check；reasoning Future-sight day writes |
| M1 | MEDIUM | 關閉 | HOW `day.md`；INDEX 第 2 條 |
| M2 | MEDIUM | 關閉 | INDEX 第 1 條；HOW `day.md` |
| M3 | MEDIUM | 關閉 | HOW Attachment embeds |
| M4 | MEDIUM | 關閉 | INDEX 第 3 條 |
| M5 | MEDIUM | 關閉 | INDEX 第 7 條；HOW Tests |
| M6 | MEDIUM | 關閉 | INDEX 第 7 條與驗收；HOW Tests |
| M7 | MEDIUM | 關閉 | INDEX 第 4 條；HOW Script moves |
| M8 | MEDIUM | 關閉 | INDEX 第 7 條；HOW Tests |
| M9 | MEDIUM | 關閉 | INDEX 第 1、6 條 |
| M10 | MEDIUM | 關閉 | INDEX 第 5 條；HOW Names |
| M11 | MEDIUM | 關閉 | INDEX 第 7 條與驗收；HOW Tests |
| M12 | MEDIUM | 關閉 | INDEX 第 7 條；HOW Tests |
| M13 | MEDIUM | 關閉 | INDEX 第 1 條；HOW `day.md` |
| L1 | LOW | 關閉 | HOW Attachment embeds；INDEX 第 2 條 |
| L2 | LOW | 關閉 | INDEX 第 2 條；HOW Attachment embeds |
| L3 | LOW | 關閉 | HANDOFF Anchors |
| L4 | LOW | 關閉 | INDEX 第 6 條 |
| L5 | LOW | 關閉 | HOW `day.md` |
| L6 | LOW | 關閉 | INDEX Compared with 0.15.0；HANDOFF Product |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行。未關閉 HIGH：H1。應修 MEDIUM：M1–M10。審查門檻未通過。 |
| 第 2 輪複審 | 2026-12-22 | 提案可行。H1、M1–M10、L1–L4 關閉。無未關閉 HIGH。應修 MEDIUM：M11、M12。審查門檻未通過。 |
| 第 3 輪複審 | 2026-12-22 | 提案可行。H1、M1–M12、L1–L4 關閉。無未關閉 HIGH。應修 MEDIUM：M13。審查門檻未通過。 |
| 第 4 輪複審 | 2026-12-22 | 提案可行。H1、M1–M13、L1–L6 關閉。無未關閉 HIGH。無應修 MEDIUM。審查門檻通過。 |
