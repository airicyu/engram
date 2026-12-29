# Design review — 0.20.0 Program finishes remaining mechanical ask and node checks

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 3 輪複審**（初審、第 2 輪同日）
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.19.0/INDEX.md`](../../0.19.0/INDEX.md)（`in progress`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 把本版標為 `planned`。0.19.0 非目標未列本版三項機械檢查；本版承接 ask 開週句、空 node 刪除、node 身分碰撞，不覆寫 0.19.0 已定案。
- 現行程式抽樣：`server/pipeline/ask.ts`、`server/pipeline/distill-nodes.ts`、`server/pipeline/distill.ts`、`server/pipeline/distill-clarify.ts`、`server/pipeline/files.ts`、`server/pipeline/check.ts`、`server/pipeline/reply.ts`（`fileIsOpen`、`parseNodeMarkdown`）、`server/pipeline/chain-links.ts`、`server/nodes/rewrite-links.ts`、`server/chain/time.ts`（`dayToWeekId`）、`server/worker/run.ts`、`scripts/ask.ts`、`server/pipeline/pipeline.test.ts`、`server/test/clarify-skill.test.ts`、`server/test/node-rewrite.test.ts`、`.agents/skills/engram-ask/prompt.md`、`.agents/skills/engram-distill/nodes.md`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`
- **總評：** 提案可行，與現行硬契約（程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard、無 TypeScript 日記文體評分器）可以並存。本輪獨立核對現 INDEX／HOW／HANDOFF：上輪應修 M5 已寫進第 5 條、驗收與 HOW Tests，既有 node 的 H1 鎖成 `Other fictional`，alias 碰撞測不再能被只做 H1 比對假通過。上輪已關閉的 M1–M4、L1、L2、L3、L7 仍對得上現契約。本輪無 HIGH。無應修 MEDIUM。L4–L6、L8、L9 仍開、非阻擋。待拍板為空。非目標寫清。HANDOFF 存在且含 paste-ready。審查門檻**通過**。現碼仍把開週句、空 node 列入 `delete`、勿開第二檔留給模型，屬未實作，不是設計 HIGH。

## Findings（第 3 輪）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。本輪只認現行 INDEX／HOW／HANDOFF，不認規劃口頭收斂，也不把現碼測試當成設計契約。

### 上輪關閉核對

| ID | 第 3 輪 | 核對 |
|----|---------|------|
| M1 | **關閉**（仍成立） | INDEX 第 4 條仍寫：`server/test/clarify-skill.test.ts` 不再要求 ask prompt 含 `open: true` 或 `in progress through today`。HOW Ask 同一句。第 1 條仍要求 `prompt.md` 不再請模型提 open flag。 |
| M2 | **關閉**（仍成立） | 驗收契約句仍鎖：`nodes.md` 不再請模型把空 node 列入 `delete`。第 2 條、第 4 條、HOW Empty-node delete 仍要求改該檔。 |
| M3 | **關閉**（仍成立） | 第 5 條第二則 distill 仍寫 pool `raw` 含 `[@Fictional](node-create:fict-new)`，假 nodes 回覆把 `fict-new` 寫進回覆且兩段為空，斷言該 node 檔仍在。驗收與 HOW Tests 同一 fixture。 |
| M4 | **關閉**（仍成立） | 第 5 條第二則碰撞仍鎖 alias `Fictional` 對新 node H1 `fictional`，job 失敗。驗收仍要求既有 alias 與新 H1 只差大小寫時失敗。HOW Tests 同一對字串。 |
| M5 | **關閉** | 第 5 條第二則碰撞：種子 `fict-a` 帶 H1 `Other fictional` 與 alias `Fictional`，假回覆寫新 id `fict-b` 且 H1 `fictional`，斷言 job 失敗。同條寫明既有 H1 `Other fictional` 即使大小寫不敏感比對也不得等於 `Fictional`。驗收第二句：種子既有 node 的 H1 為 `Other fictional`、alias 為 `Fictional`，假回覆寫新 node 且 H1 `fictional`，job 也失敗。HOW Tests：新 node 的 H1 `fictional` 等於既有 alias `Fictional`，且該既有 node 的 H1 為 `Other fictional`。`Other fictional` 與 `fictional` 大小寫不敏感不相等。只實作 H1 比對、不做 alias 比對時，該則 job 不會失敗，第 5 條與驗收不能過。HANDOFF 要求先讀 INDEX 與 HOW，Done when 對上驗收勾選。第 2 輪要求的既有 H1 隔離已寫進契約。 |
| L1 | **關閉**（仍成立） | 第 5 條第二則 ask 仍寫缺當週檔，或當週檔沒有 `open: true`。 |
| L2 | **關閉**（仍成立） | 第 5 條仍寫 Distill tests seed a pool line so the node stage runs。 |
| L3 | **關閉**（仍成立） | 第 3 條與 HOW Identity collision 仍把碰撞放在空殼刪除之後、本輪 chain 第一次提及 pass 之後、archive 之前。 |
| L7 | **關閉**（仍成立） | HANDOFF Read first 第 4 點仍列 `files.ts` 與 `reply.ts`。 |

### HIGH

本輪無 HIGH。上輪亦無 HIGH。

開週句仍是程式在模型非空回覆之後讀當週檔、看 `fileIsOpen`、必要時前置固定句。空 node 刪除仍是程式在既有 `delete` 檢查之後，對本輪寫過、job 開始已存在、非本批 `node-create`、兩段 trim 後皆空的主檔走既有 rewrite-links delete。身分碰撞仍是程式比對 live node 的 id／H1／alias 字串，本輪寫過或本批 create 才失敗，不合併。模型仍寫 ask 正文與 node 散文，沒有 vault 工具。沒有把日記文體或「事實值不值得開 node」寫進 TypeScript。沒有 dream staging、approve、report UI、setup wizard。沒有新 HTTP，也沒有空讀 404。INDEX 已定案與驗收沒有互斥到這三條主路徑不可實作。reasoning 仍否決「漏句就讓 ask 失敗」、強制模型列 `delete`、碰撞即合併、同義詞偵測。

`AGENTS.md` 寫 merge／delete 須使用者指名 id。現行 data-spec 已允許 distill 在模型列入 `delete` 且兩段皆空時刪目錄。本版把同一機械條件改由程式執行，第 4 條寫明不改 `AGENTS.md`。不另開 HIGH。

### MEDIUM

本輪無仍開 MEDIUM。上輪應修 M5 核對後關閉，見上表。本輪無新開 MEDIUM。

第 5 條第二則 ask 仍用「missing … or … without `open: true`」。驗收寫 absent or not open。一邊測到即可勾選。不另開 MEDIUM，見 L9。

### LOW

| ID | 第 3 輪 | 依據 |
|----|---------|------|
| L4 | 仍開（非阻擋） | HOW Identity collision 用 `firstNodeHeading`。`listNodeIndex` 在沒有第一個 H1 時把 `title` 後備成 id。第 3 條寫 first H1。HOW 已避開後備 title。不擋若實作跟 HOW。 |
| L5 | 仍開（非阻擋） | 第 1 條寫了 `zh-Hans` 與其他 `memory_language` 的句子。驗收與第 5 條只鎖 `zh-Hant`。不擋已定案主路徑。 |
| L6 | 仍開（非阻擋） | 第 1 條：回覆已含該精確句則不 prepend。驗收只鎖假回覆未提該週時以該句開頭。不擋主路徑。 |
| L8 | 仍開（非阻擋） | reasoning 寫程式 already knows `open: true`。現行 `runAsk` 讀當週檔並貼進 prompt，尚未呼叫 `fileIsOpen`。屬未實作描述，不是契約矛盾。 |
| L9 | 仍開（非阻擋） | 第 5 條第二則 ask 允許缺當週檔或當週檔未開擇一。驗收「absent or not open」也可只核對一邊。HOW Tests 寫 closed or missing。不擋主路徑。 |

本輪無其他新開 LOW。

## Findings（第 2 輪，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留第 2 輪原文；狀態以第 3 輪核對為準。

### 上輪關閉核對

| ID | 第 2 輪 | 核對 |
|----|---------|------|
| M1 | **關閉** | INDEX 第 4 條：`server/test/clarify-skill.test.ts` 不再要求 ask prompt 含 `open: true` 或 `in progress through today`。HOW Ask 同一句。第 1 條仍要求 `prompt.md` 不再請模型提 open flag。改完 prompt 後，該測不會因留下第二句而紅。 |
| M2 | **關閉** | 驗收契約句補上：`nodes.md` 不再請模型把空 node 列入 `delete`。第 2 條與第 4 條、HOW Empty-node delete 仍要求改該檔。出貨勾選必須核對 `nodes.md`。 |
| M3 | **關閉** | 第 5 條第二則 distill：pool `raw` 含 `[@Fictional](node-create:fict-new)`，假 nodes 回覆把 `fict-new` 寫進回覆且 Standing facts 與 Current situation 為空，斷言該 node 檔仍在。驗收同一句。HOW Tests 同一 fixture。省略該 id 的舊測不再能充當本條。 |
| M4 | **關閉**（字句已寫進；alias 隔離見 M5） | 第 5 條第二則碰撞：種子 `fict-a` 帶 alias `Fictional`，假回覆寫新 id `fict-b` 且 H1 `fictional`，斷言 job 失敗。驗收補上：新 node 的 H1 等於既有 node 的 alias、只差大小寫，job 也失敗。HOW Tests 同一對字串。初審要求的 alias 與大小寫句已在契約裡。 |
| L1 | **關閉** | 第 5 條第二則 ask：缺當週檔，或當週檔沒有 `open: true`。與驗收「absent or not open」、HOW Tests「closed or missing week」同一範圍。 |
| L2 | **關閉** | 第 5 條：Distill tests seed a pool line so the node stage runs。 |
| L3 | **關閉** | 第 3 條：碰撞檢查在 node 階段（含第 2 條空殼刪除）之後、本輪 chain 第一次提及 pass 之後、archive 之前。HOW Identity collision：`rewriteNodes` 返回之後、`rewriteThisRunChainFiles` 之後、archive 之前。 |
| L7 | **關閉** | HANDOFF Read first 第 4 點已列 `files.ts` 與 `reply.ts`。 |

### HIGH

第 2 輪無 HIGH。

### MEDIUM

| ID | 第 2 輪 | 依據 |
|----|---------|------|
| M5 | 仍開 | 第 3 條：H1 或 alias 在 trim 後長度至少 2、大小寫不敏感，可與另一 node 的 H1 或 alias 碰撞。第 5 條第二則碰撞只寫種子 `fict-a` 帶 alias `Fictional`，未寫 `fict-a` 的第一個 H1 不得在 trim 後與 `Fictional` 大小寫不敏感相等。驗收第二句只要求新 node 的 H1 等於既有 alias。HOW Tests 同一對字串，也未鎖既有 H1。常見 fixture 會把顯示名寫成 `# Fictional` 再加 alias `Fictional`。此時 `fict-b` 的 H1 `fictional` 已與既有 H1 碰撞，只實作 H1 比對、不做 alias 比對，第 5 條與驗收仍可過。建議第 5 條、驗收、HOW Tests 寫死：該則既有 node 的第一個 H1 在 trim 後不得與 `Fictional` 大小寫不敏感相等（例如 H1 `Other fictional`）。 |

第 3 輪：M5 關閉。

### LOW

| ID | 第 2 輪 | 依據 |
|----|---------|------|
| L4 | 仍開（非阻擋） | HOW Identity collision 用 `firstNodeHeading`。`listNodeIndex` 在沒有第一個 H1 時把 `title` 後備成 id。第 3 條寫 first H1。HOW 已避開後備 title。不擋若實作跟 HOW。 |
| L5 | 仍開（非阻擋） | 第 1 條寫了 `zh-Hans` 與其他 `memory_language` 的句子。驗收與第 5 條只鎖 `zh-Hant`。不擋已定案主路徑。 |
| L6 | 仍開（非阻擋） | 第 1 條：回覆已含該精確句則不 prepend。驗收只鎖假回覆未提該週時以該句開頭。不擋主路徑。 |
| L8 | 仍開（非阻擋） | reasoning 寫程式 already knows `open: true`。現行 `runAsk` 讀當週檔並貼進 prompt，尚未呼叫 `fileIsOpen`。屬未實作描述，不是契約矛盾。 |
| L9 | 仍開（非阻擋） | 第 5 條第二則 ask 允許缺當週檔或當週檔未開擇一。驗收「absent or not open」也可只核對一邊。HOW Tests 寫 closed or missing。不擋主路徑。 |

第 3 輪：L4–L6、L8、L9 仍開、非阻擋。

## Findings（初審，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留初審原文；狀態以第 3 輪核對為準。

### HIGH

初審無 HIGH。

開週句是程式在模型非空回覆之後讀當週檔、看 `fileIsOpen`、必要時前置固定句。空 node 刪除是程式在既有 `delete` 檢查之後，對本輪寫過、job 開始已存在、非本批 `node-create`、兩段 trim 後皆空的主檔走既有 rewrite-links delete。身分碰撞是程式比對 live node 的 id／H1／alias 字串，本輪寫過或本批 create 才失敗，不合併。模型仍寫 ask 正文與 node 散文，沒有 vault 工具。沒有把日記文體或「事實值不值得開 node」寫進 TypeScript。沒有 dream staging、approve、report UI、setup wizard。沒有新 HTTP，也沒有空讀 404。沒有臆造未定 API。INDEX 已定案與驗收沒有互斥到這三條主路徑不可實作。reasoning 已否決「漏句就讓 ask 失敗」、強制模型列 `delete`、碰撞即合併、同義詞偵測。

`AGENTS.md` 寫 merge／delete 須使用者指名 id。現行 data-spec 已允許 distill 在模型列入 `delete` 且兩段皆空時刪目錄。本版把同一機械條件改由程式執行，第 4 條寫明不改 `AGENTS.md`。不另開 HIGH。

### MEDIUM

| ID | 初審 | 依據 |
|----|------|------|
| M1 | 仍開 | INDEX 第 4 條與 HOW Ask：`server/test/clarify-skill.test.ts` 不再要求 ask prompt 含 `open: true`。現行該測還斷言 prompt 含 `in progress through today`。第 1 條要求 `prompt.md` 不再請模型提 open flag。只拿掉 `open: true` 斷言、留下第二句，改完 prompt 後 `bun test` 會紅。建議第 4 條、HOW、必要時驗收寫：該測不再要求 `open: true`，也不再要求 `in progress through today`。 |
| M2 | 仍開 | 第 2 條與第 4 條：`.agents/skills/engram-distill/nodes.md` 不再請模型把空 node 列入 `delete`。HOW Empty-node delete 同一句。驗收契約句只鎖 data-spec、orchestration、ask prompt 不再提 `open: true`。出貨勾選可以不核對 `nodes.md`。若該檔仍寫「`delete` is only for a node … empty after trim」，模型仍被要求列空殼，與第 2 條分叉。建議驗收補：`nodes.md` 不再請模型把空 node 列入 `delete`。 |
| M3 | 仍開 | 第 5 條第二則 distill：種子本批 `node-create`，假回覆讓 Standing facts 與 Current situation 為空，斷言骨架仍在。驗收同一句。現行 `writeSkeletons` 不把 create id 加入 `nodesWritten`。假回覆若省略該 id（既有測 `node-create skeleton exists even when the model returns no extra nodes` 就是這條），骨架本來就會留下，測不到第 2 條「本批 `node-create` 即使兩段為空也不自動刪」。建議第 5 條與 HOW Tests 寫死：pool `raw` 含該 id 的 `node-create` token；假 nodes 回覆把該 id 寫進 `nodes`，且兩段為空。 |
| M4 | 仍開 | 第 3 條：身分字串含 trim 後長度至少 2 的 alias，H1 與 alias 大小寫不敏感。第 5 條與驗收只鎖新 node `fict-b` 的 H1 `Fictional` 等於既有 `fict-a` 的 H1。實作若只比 H1、或 H1 改成大小寫敏感，驗收仍可過，alias 碰撞與大小寫主路徑漏擋。建議第 5 條與驗收至少再鎖一則：alias 與既有 H1 或 alias 在 trim 後大小寫不同仍使 job 失敗；或明文寫碰撞測覆蓋第 3 條的 alias 與大小寫規則。 |

第 5 條第二則 ask 只寫週檔沒有 `open: true`。驗收與 HOW Tests 已寫缺週檔或未開。出貨勾選仍須核對缺檔。本輪不另開 MEDIUM，見 L1。

第 2 輪：M1、M2、M3 關閉。M4 字句關閉，alias fixture 隔離見 M5。第 3 輪：M5 關閉。

### LOW

| ID | 初審 | 依據 |
|----|------|------|
| L1 | 仍開（非阻擋） | 第 5 條第二則 ask 未寫缺當週檔。驗收：「absent or not open」。HOW Tests：「closed or missing week」。不擋出貨勾選。可讓第 5 條與驗收同一範圍。 |
| L2 | 仍開（非阻擋） | 第 5 條 distill 測寫「a distill test」「the job fails」，未寫須種 pool 列或 pending，讓 node 階段跑。future-sight-only 與 rollup-only 會跳過 node。空跑時目錄仍在、碰撞 job 不失敗，測會紅，不會假通過。HOW 寫加在既有 pipeline 測旁。既有 distill 測會種 pool。不擋主路徑。 |
| L3 | 仍開（非阻擋） | 第 3 條：碰撞檢查在 node 階段之後、archive 之前。HOW：`rewriteNodes` 返回之後、archive 之前。現行 `runDistillSessionA` 在 `rewriteNodes` 與 archive 之間還有 `rewriteThisRunChainFiles`。兩處都符合「before archive」。失敗 job 的 chain 是否已跑第一次提及，契約未寫死。不擋失敗主路徑。 |
| L4 | 仍開（非阻擋） | HOW Identity collision 用 `firstNodeHeading`。`listNodeIndex` 在沒有第一個 H1 時把 `title` 後備成 id。第 3 條寫 first H1。HOW 已避開後備 title。不擋若實作跟 HOW。 |
| L5 | 仍開（非阻擋） | 第 1 條寫了 `zh-Hans` 與其他 `memory_language` 的句子。驗收與第 5 條只鎖 `zh-Hant`。不擋已定案主路徑。 |
| L6 | 仍開（非阻擋） | 第 1 條：回覆已含該精確句則不 prepend。驗收只鎖假回覆未提該週時以該句開頭。不擋主路徑。 |
| L7 | 仍開（非阻擋） | HANDOFF Read first 第 4 點列 `ask.ts`、`distill-nodes.ts`、`distill.ts`。Anchors 另有 `files.ts`。HOW 開週讀檔用 `fileIsOpen`（在 `reply.ts`）。不擋開工。 |
| L8 | 仍開（非阻擋） | reasoning 寫程式 already knows `open: true`。現行 `runAsk` 讀當週檔並貼進 prompt，尚未呼叫 `fileIsOpen`。屬未實作描述，不是契約矛盾。 |

第 2 輪：L1、L2、L3、L7 關閉。L4–L6、L8 仍開、非阻擋。L9 新開、非阻擋。第 3 輪：上述關閉項仍成立。

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| An ask whose current week file has `open: true`, and whose fake reply does not mention that week, returns text that starts with `本週週記是本週至今的短稿，不是已收成的週記。` when `memory_language` is `zh-Hant`. | 可測 | 第 5 條有此則。HOW 寫在 `runAsk` 非空回覆之後讀當週檔。既有 ask 測直接呼叫 `runAsk`。週檔 id 須對上當地今日的 `dayToWeekId`。既有 `tempStore` 寫 `memory_language: zh-Hant`。 |
| An ask whose current week file is absent or not open returns the fake reply unchanged. | 可測 | 第 5 條第二則已含缺檔或未開。見第 2 輪 L1 關閉。擇一見 L9。 |
| A distill whose fake nodes reply empties an existing node's Standing facts and Current situation, and whose `delete` array is empty, removes that node directory. | 可測 | 第 5 條有此則。第 5 條已要求 distill 測種 pool 列。見第 2 輪 L2 關閉。 |
| A pool event with `node-create:fict-new`, whose fake nodes reply writes `fict-new` with empty Standing facts and Current situation, still has that node file after distill. | 可測 | 第 5 條與驗收已寫假回覆須寫入該 id 且兩段為空。見第 2 輪 M3 關閉。 |
| A distill whose fake nodes reply writes a new node whose H1 equals an existing node's H1 fails the job. A distill that seeds an existing node whose H1 is `Other fictional` and whose alias is `Fictional`, and whose fake nodes reply writes a new node with H1 `fictional`, also fails the job. | 可測 | 第 5 條有 H1 同字與 alias／大小寫兩則。第二則已鎖既有 H1 為 `Other fictional`。見第 3 輪 M5 關閉。碰撞檢查在 Session A，不在單獨的 `rewriteNodes`。 |
| `docs/data-spec.md` says the program prepends the open-week ask sentence, deletes an eligible empty node, and fails a this-run node identity collision. `docs/architecture/orchestration.md` names those three program checks. The ask prompt no longer asks the model to mention `open: true`. `nodes.md` no longer asks the model to list an empty node in `delete`. | 可測 | 第 4 條與驗收已鎖 `nodes.md`。見第 2 輪 M2 關閉。skill 測不再要求兩句開週字。見第 2 輪 M1 關閉。 |
| `bun test` passes. Tests do not read a live vault. | 可測 | 第 5 條要求 temp store。HOW Tests 寫 `mkdtemp`。M1 已寫進第 4 條與 HOW，改 prompt 後此句不再因舊斷言而紅。 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。下列是與提案對得上、或實作時必須看見的現行行為。

- `runAsk` 用 workspace timezone 取當地今日，多名 node 命中時依 `memory_language` 回 id 列表、不呼叫模型。否則讀 pending、兩份 future-sight、近 30 日 day、當週 week（若存在）、最新 month／year、至多一份 node，貼上 `.agents/skills/engram-ask/prompt.md`。模型回覆 trim 後空則丟 `empty ask reply`，否則原樣回傳。當週 id 用 `dayToWeekId(today)`。尚未呼叫 `fileIsOpen`，也尚未 prepend。`POST /ask` 經 `server/worker/run.ts`、CLI 經 `scripts/ask.ts`，都走 `runAsk`。多名命中路徑在讀週檔之前就返回。第 1 條與非目標寫這條不 prepend，與現碼同向。
- `fileIsOpen` 認開頭 `---\n` fence 內一行 `open: true`。第 1 條與 HOW 用這個函數，與 distill 磁碟檢查同一判定。
- `prompt.md` 仍寫 If a week file has frontmatter `open: true`, say that week is in progress through today。`clarify-skill.test.ts` 仍鎖 `open: true` 與 `in progress through today`。第 4 條與 HOW 已要求拿掉這兩句斷言。現碼未改，屬未實作。
- `docs/data-spec.md` ask 段仍寫週檔有 `open: true` 時回答須說明那是本週至今的短稿。第 4 條要求改成程式 prepend。`docs/api.md` 寫 ask 完成時 `output.text` 即回答正文。第 4 條不改 api。prepend 後仍是回答正文，HTTP 形狀不變。
- `rewriteNodes` 先依回覆寫 node 並把 id 加入 `nodesWritten`，再套用顯式 `delete`：須在 `nodeIdsAtStart`、不得為本批 `nodeCreateIds`、檔須在、Standing facts 與 Current situation 的 `sectionBody` 皆空，否則丟 `cannot delete node`。通過則 `rewriteNodeLinks` delete，目錄 `rm`。尚未在 `delete` 迴圈之後自動刪空殼。`nodes.md` 仍寫何時把 id 放進 `delete`，並寫 Do not open a second file for a known id, alias, or H1。第 2 條只要求拿掉列空殼那句。第 3 條沒要求刪「勿開第二檔」。`node-rewrite.test.ts` 不鎖列空殼那句。
- `sectionBody` 取 `## Standing facts`／`## Current situation` 到下一個 `##`，再 trim。缺標題當空。HOW 空殼條件與現行顯式 delete 同一量法。
- `writeSkeletons` 對尚無主檔的 create id 寫 `# ${label}` 加四段空標題。不把該 id 加入 `nodesWritten`。第 2 條排除本批 `node-create`，即使 nodes 回覆把骨架寫成兩段空，也不自動刪。第 5 條已要求假回覆寫入 `fict-new`。
- `absorbClarify` 在 `kind === "node"` 時 `writeNodeFile` 並把 id 加入 `nodesWritten`。第 3 條與 HOW 寫 absorb 寫入算本輪寫過，與現碼同向。absorb 可寫入 job 開始尚不存在的 id；第 2 條自動刪要求 existed at job start，這類新檔不會被自動刪。
- `runDistillSessionA` 在 job 開始用 `listNodeIndex` 建 `nodeIdsAtStart`。`startedWithPoolOrClarify` 為假且僅 future-sight 或僅 ended open chain 時，跳過 skeleton 與 `rewriteNodes`。第 3 條跳過這兩類 run 的碰撞檢查，與現碼同向。node 階段之後先 `rewriteThisRunChainFiles`，再 archive，再 disk check。第 3 條與 HOW 已把碰撞放在 chain pass 之後、archive 之前。
- `rewriteThisRunChainFiles` 用 `firstNodeHeading` 與 alias，名稱長度至少 2；同名不唯一則不拿來改第一次提及。碰撞失敗前 chain 可能已跑完。失敗 job 本就可能留下部分寫入。不擋第 3 條失敗主路徑。
- disk check 要求每個 `nodeCreateIds` 主檔仍在。自動刪排除 create id，這條仍成立。`nodeFiles` 缺檔則 `continue`，本輪寫過再被自動刪的舊 node 不會讓 HTTP URL 檢查失敗。
- `listNodeIndex` 的 `title` 在無 H1 時後備為 id。`firstNodeHeading` 無 H1 則回空字串。HOW 碰撞用後者。見 L4。`parseNodeMarkdown` 要求正文有 `#` 標題。`writeNodeFile` 保留舊 aliases 並聯集回覆 aliases。碰撞若在 node 階段之後讀碟，會看到寫入後的 H1 與 aliases。
- `docs/data-spec.md` 刪除／空殼仍寫 distill 回覆 `delete` 且兩段皆空才刪。尚未寫程式在 `delete` 省略時仍刪合格空殼，也尚未寫本輪身分碰撞失敗。`docs/architecture/orchestration.md` 尚未點名這三項程式檢查。第 4 條與驗收要求改這兩份。現碼與現行契約尚未改，屬未實作。
- 既有測試：ask 多名命中不呼叫 runner；單命中把 node 正文貼進 prompt。假 ask 回覆預設 `fictional answer`。distill 刪本批 `node-create` 會失敗。尚無開週 prepend、空殼自動刪、H1 碰撞測。尚無「顯式 delete 空殼成功」的 pipeline 測；本版第一則 distill 測改鎖 `delete: []` 仍刪目錄。
- 隱私：本報告只用虛構 `fict-a`、`fict-b`、`Fictional`、`fict-new`、`Other fictional`。未讀 `/Users/eric/workspace/engram-data`。未把 demo 或真人記憶正文寫進本檔。

硬契約抽樣：本版仍是程式在模型回覆之後做讀檔、trim 空段、字串比對、刪目錄或讓 job 失敗。模型無 vault 工具。沒有 dream staging、approve、report UI、setup wizard。空段與身分字串不是日記文體評分，也不判斷事實值不值得開 node。沒有新 HTTP，也沒有空讀 404。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| M1 | MEDIUM | **關閉**（第 2 輪） | 第 4 條／HOW Ask：`clarify-skill.test.ts` 不再要求 `open: true` 與 `in progress through today` |
| M2 | MEDIUM | **關閉**（第 2 輪） | 驗收：`nodes.md` 不再請模型列空 node 進 `delete` |
| M3 | MEDIUM | **關閉**（第 2 輪） | 第 5 條／驗收／HOW Tests：`node-create` 假回覆須寫入該 id 且兩段空 |
| M4 | MEDIUM | **關閉**（第 2 輪） | 第 5 條／驗收／HOW Tests：alias `Fictional` 對 H1 `fictional` |
| M5 | MEDIUM | **關閉**（第 3 輪） | 第 5 條／驗收／HOW Tests：alias 碰撞測的既有 H1 為 `Other fictional` |
| L1 | LOW | **關閉**（第 2 輪） | 第 5 條 ask 缺週檔或未開 |
| L2 | LOW | **關閉**（第 2 輪） | 第 5 條 distill 測須種 pool 列 |
| L3 | LOW | **關閉**（第 2 輪） | 第 3 條／HOW：碰撞在 chain first-mention 之後、archive 之前 |
| L4 | LOW | 仍開（非阻擋） | `firstNodeHeading` 對上 `listNodeIndex.title` 後備 |
| L5 | LOW | 仍開（非阻擋） | `zh-Hans` 與其他語言句 |
| L6 | LOW | 仍開（非阻擋） | 回覆已含該句則不 prepend |
| L7 | LOW | **關閉**（第 2 輪） | HANDOFF Read first 已列 `files.ts`、`reply.ts` |
| L8 | LOW | 仍開（非阻擋） | reasoning「already knows `open: true`」 |
| L9 | LOW | 仍開（非阻擋） | 第 5 條第二則 ask 缺檔與未開可擇一 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行。無 HIGH。應修 MEDIUM：M1（skill 測仍鎖 `in progress through today`）、M2（驗收未鎖 `nodes.md`）、M3（`node-create` 測可假通過）、M4（碰撞未鎖 alias 與大小寫）。L1–L8 非阻擋。審查門檻未通過。 |
| 第 2 輪 | 2026-12-22 | 提案可行。無 HIGH。M1、M2、M3、M4 字句、L1、L2、L3、L7 核對後關閉。應修 MEDIUM：M5（alias 碰撞測未鎖既有 H1，可被 H1 比對假通過）。L4–L6、L8、L9 仍開、非阻擋。審查門檻未通過。 |
| 第 3 輪 | 2026-12-22 | 提案可行。無 HIGH。M5 核對後關閉：第 5 條、驗收、HOW Tests 已鎖既有 H1 `Other fictional`。無應修 MEDIUM。L4–L6、L8、L9 仍開、非阻擋。審查門檻通過。 |
