# Design review — 0.18.0 Program writes first-mention chain wikilinks

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 5 輪複審**（初審、第 2 輪、第 3 輪、第 4 輪同日）
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.17.0/INDEX.md`](../../0.17.0/INDEX.md)（`in progress`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 把本版標為 `in progress`。
- 現行程式抽樣：`server/pipeline/files.ts`、`server/pipeline/distill.ts`、`server/pipeline/distill-day.ts`、`server/pipeline/distill-clarify.ts`、`server/pipeline/distill-future.ts`、`server/pipeline/distill-rollup.ts`、`server/pipeline/distill-nodes.ts`、`server/pipeline/check.ts`、`server/pipeline/chain-links.ts`、`server/pipeline/chain-links.test.ts`、`server/pipeline/ask.ts`、`server/pipeline/reply.ts`、`server/markdown/embeds.ts`、`server/nodes/mentions.ts`、`server/nodes/rewrite-links.ts`、`server/vault/memories.ts`（`NODE_WIKILINK_RE`）、`.agents/skills/engram-distill/day.md`、`.agents/skills/engram-distill/rollup.md`、`.agents/skills/engram-distill/chain-prose.md`、`.agents/skills/engram-distill/clarify.md`、`.agents/skills/engram-distill/future-sight.md`、`server/test/attachments-skill.test.ts`、`server/test/chain-prose-contract.test.ts`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`
- **總評：** 提案可行，與現行硬契約（程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard、無 TypeScript 日記文體評分器）可以並存。本輪獨立核對現 INDEX／HOW／HANDOFF：上輪應修 M10 已寫進第 5 條、驗收、HOW Period fixture 與 HOW Tests。上輪關閉項仍寫在契約裡。本輪無新開 HIGH。無應修 MEDIUM。L8、L9 仍開、非阻擋。待拍板為空。非目標寫清。審查門檻**通過**。現碼已有第一次提及 pass、句點 fixture 與附件正規化；這是實作進度，不代替本輪設計閘門。

## Findings（第 5 輪）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。本輪只認現行 INDEX／HOW／HANDOFF，不認規劃口頭收斂，也不把現碼測試當成設計契約。

### 上輪關閉核對

| ID | 第 5 輪 | 核對 |
|----|---------|------|
| H1 | **關閉** | INDEX 第 1 條與 HOW Match list 仍寫死 H1／alias 命中規則：trim、長度至少 2、大小寫不敏感；只含 `[A-Za-z0-9._-]` 走邊界；含該集合以外字元走完整字串。`虛構角色甲上午完成就診。`、`ai` 不改 `mail`、`Ann` 不改 `Anna` 仍在第 5 條與驗收。 |
| H2 | **關閉** | 拉丁名緊接漢字仍算命中。INDEX 第 1 條、HOW Match list、第 5 條、驗收、HOW Latin-next-to-Han fixture 仍測 `同日發布Beacon 1.4。` 與 `早上與Alice開會。`。拉丁邊界仍是 `[A-Za-z0-9_-]`，漢字仍不是拉丁邊界字元。 |
| M1 | **關閉** | INDEX 第 1 條與 HOW First-mention rewrite：該區已有指向該 node 的 wikilink，則該 node 在該區算已連結。第 5 條、驗收、HOW existing-link fixture 仍在。 |
| M2 | **關閉** | INDEX 第 1 條與 HOW Match list：H1 用與 `firstNodeHeading` 相同的第一個 `#` 標題；沒有第一個 H1 則不貢獻 H1 字串，也不把 id 後備 title 當 H1。 |
| M3 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：clarify day 或 future-sight day 仍要求寫出第一次提及 wikilink。 |
| M4 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：本批 create token 的口語 label 仍要求寫出第一次提及 wikilink。 |
| M5 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：chain 寫入與 node 寫入各一則 HTTP 正規化。 |
| M6 | **關閉** | 驗收仍有磁碟檢查句。 |
| M7 | **關閉** | HOW Disk check：重跑改寫使用 node 寫入之後的同一份 match list。 |
| M8 | **關閉** | INDEX 第 1 條與 HOW Match list：H1／alias 歧義以 trim 後大小寫不敏感的同一字串為準。 |
| M9 | **關閉** | HANDOFF 產品句仍用字元集分流，並寫拉丁邊界 `[A-Za-z0-9_-]`，與 INDEX 第 1 條、HOW Match list 同一條。 |
| M10 | **關閉** | 見下節。 |
| L1 | **關閉** | HOW Prompts：不改 `chain-prose.md`。 |
| L2 | **關閉** | HOW First-mention rewrite：標題列屬於該節，可以改寫。 |
| L3 | **關閉** | INDEX 文件地圖現寫 `[HANDOFF.md](./HANDOFF.md)` 角色為 Implementation handoff。 |
| L4 | **關閉** | INDEX 第 4 條仍要求 orchestration 寫 HTTP 正規化句。 |
| L5 | **關閉** | 驗收仍要求 orchestration 寫 chain writes rewrite first-mention wikilinks，以及 chain 與 node 寫入正規化合法 HTTP attachment URL。 |
| L6 | **關閉** | HOW Disk check：HTTP 檢查覆蓋本輪 `writeNodeFile` 寫過的 id。 |
| L7 | **關閉** | HOW First-mention rewrite：切節認以 `##` 開頭的標題列，對齊 `parseChainMarkdown`。 |

### HIGH

本輪無新開 HIGH。上輪 H1、H2 核對後仍關閉，見上表。

### MEDIUM

| ID | 第 5 輪 | 依據 |
|----|---------|------|
| M10 | **關閉** | 第 4 輪要求第 5 條與驗收補：H1 `Fictional` 在 `Met Fictional.` 寫出第一次提及 wikilink；HOW Tests 與虛構 fixture 同一句。現 INDEX 第 5 條寫：A period fixture asserts that H1 `Fictional` in `Met Fictional.` becomes a first-mention wikilink。驗收第一句寫：H1 `Fictional` in `Met Fictional.` becomes a first-mention wikilink。HOW First-mention rewrite 有 Period fixture：H1 `Fictional` in `Met Fictional.` becomes `[[nodes/fict-a/fict-a\|Fictional]]`。HOW Tests 列 the period fixture。HOW 日 fixture 仍用 `Met Fictional at the fictional pier`，句末句點另由 Period fixture 鎖住。實作若仍把 `.` 留在拉丁邊界字元集，第 5 條與驗收現在會失敗。M10 真關閉。 |

本輪無新開 MEDIUM。

### LOW

| ID | 第 5 輪 | 依據 |
|----|---------|------|
| L8 | 仍開（非阻擋） | INDEX 第 1 條：id 命中仍用 ask 的 `[\p{L}\p{N}._-]`，句點仍是 id 邊界字元。日記主路徑寫口語 H1；模型被要求寫 spoken names。kebab id 出現在英文句末時，id 命中可以不改寫。不擋第 1 條的 H1／alias 主路徑。 |
| L9 | 仍開（非阻擋） | 句點不再當拉丁邊界後，H1 `Ann` 在虛構 `Ann.Smith` 這類點號連寫裡可以當第一次提及。已定案已寫明不用 `.` 當邊界。不擋驗收句。 |

## Findings（第 4 輪，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留第 4 輪原文；狀態以第 5 輪核對為準。

### 上輪關閉核對

| ID | 第 4 輪 | 核對 |
|----|---------|------|
| H1 | **關閉** | INDEX 第 1 條與 HOW Match list 仍寫死 H1／alias 命中規則：trim、長度至少 2、大小寫不敏感；只含 `[A-Za-z0-9._-]` 走邊界；含該集合以外字元走完整字串。`虛構角色甲上午完成就診。`、`ai` 不改 `mail`、`Ann` 不改 `Anna` 仍在第 5 條與驗收。 |
| H2 | **關閉** | 拉丁名緊接漢字仍算命中。INDEX 第 1 條、HOW Match list、第 5 條、驗收、HOW Latin-next-to-Han fixture 仍測 `同日發布Beacon 1.4。` 與 `早上與Alice開會。`。本輪邊界字元集從 `[A-Za-z0-9._-]` 改成 `[A-Za-z0-9_-]`，漢字仍不是拉丁邊界字元。H2 所稱主路徑仍成立。 |
| M1 | **關閉** | INDEX 第 1 條與 HOW First-mention rewrite：該區已有指向該 node 的 wikilink，則該 node 在該區算已連結。第 5 條、驗收、HOW existing-link fixture 仍在。 |
| M2 | **關閉** | INDEX 第 1 條與 HOW Match list：H1 用與 `firstNodeHeading` 相同的第一個 `#` 標題；沒有第一個 H1 則不貢獻 H1 字串，也不把 id 後備 title 當 H1。 |
| M3 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：clarify day 或 future-sight day 仍要求寫出第一次提及 wikilink。 |
| M4 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：本批 create token 的口語 label 仍要求寫出第一次提及 wikilink。 |
| M5 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：chain 寫入與 node 寫入各一則 HTTP 正規化。 |
| M6 | **關閉** | 驗收仍有磁碟檢查句。 |
| M7 | **關閉** | HOW Disk check：重跑改寫使用 node 寫入之後的同一份 match list。 |
| M8 | **關閉** | INDEX 第 1 條與 HOW Match list：H1／alias 歧義以 trim 後大小寫不敏感的同一字串為準。 |
| M9 | **關閉** | HANDOFF 產品句仍用字元集分流，並已改成拉丁邊界 `[A-Za-z0-9_-]`，與 INDEX 第 1 條、HOW Match list 同一條。 |
| L1 | **關閉** | HOW Prompts：不改 `chain-prose.md`。 |
| L2 | **關閉** | HOW First-mention rewrite：標題列屬於該節，可以改寫。 |
| L3 | **關閉** | INDEX 文件地圖現寫 `[HANDOFF.md](./HANDOFF.md)` 角色為 Implementation handoff。不再寫 HANDOFF 在設計閘門後才寫。 |
| L4 | **關閉** | INDEX 第 4 條仍要求 orchestration 寫 HTTP 正規化句。 |
| L5 | **關閉** | 驗收仍要求 orchestration 寫 chain writes rewrite first-mention wikilinks，以及 chain 與 node 寫入正規化合法 HTTP attachment URL。 |
| L6 | **關閉** | HOW Disk check：HTTP 檢查覆蓋本輪 `writeNodeFile` 寫過的 id。 |
| L7 | **關閉** | HOW First-mention rewrite：切節認以 `##` 開頭的標題列，對齊 `parseChainMarkdown`。 |

### HIGH

本輪無新開 HIGH。上輪 H1、H2 核對後仍關閉，見上表。

拉丁邊界改動本身可實作，也不與硬契約衝突。INDEX 第 1 條已寫：只含 `[A-Za-z0-9._-]` 的 H1 或 alias 用拉丁邊界 `[A-Za-z0-9_-]`，不用 `\p{L}` 也不用 `.`，並舉 `Fictional` 在 `Met Fictional.` 仍算命中。HOW 與 HANDOFF 同一字元集。這條已定案讓英文句末口語名可以連上，主路徑可依已定案實作。缺口在測試契約，見 M10。

### MEDIUM

| ID | 第 4 輪 | 依據 |
|----|---------|------|
| M10 | 仍開 | INDEX 第 1 條把本輪邊界改動的動機寫進已定案：`Fictional` 在 `Met Fictional.` 仍算命中。HOW Match list 寫句點不是拉丁邊界字元。第 5 條、驗收、HOW Tests 仍只列 `ai`／`mail`、`Ann`／`Anna`、Latin-next-to-Han、漢字 H1、既有 wikilink。HOW 日 fixture 的第一次 `Fictional` 後面接空白（`Met Fictional at the fictional pier`），測不到句末句點。實作若仍把 `.` 留在拉丁邊界字元集，第 5 條與驗收仍可過，英文句末第一次提及會漏連。建議第 5 條與驗收補一句：H1 `Fictional` 在 `Met Fictional.` 寫出第一次提及 wikilink。HOW Tests 與虛構 fixture 同一句。 |

第 5 輪：M10 關閉。第 5 條、驗收、HOW Period fixture、HOW Tests 已鎖 `Met Fictional.`。

### LOW

| ID | 第 4 輪 | 依據 |
|----|---------|------|
| L8 | 仍開（非阻擋） | INDEX 第 1 條：id 命中仍用 ask 的 `[\p{L}\p{N}._-]`，句點仍是 id 邊界字元。日記主路徑寫口語 H1；模型被要求寫 spoken names。kebab id 出現在英文句末時，id 命中可以不改寫。不擋第 1 條的 H1／alias 主路徑。 |
| L9 | 仍開（非阻擋） | 句點不再當拉丁邊界後，H1 `Ann` 在虛構 `Ann.Smith` 這類點號連寫裡可以當第一次提及。已定案已寫明不用 `.` 當邊界。不擋驗收句。 |

第 5 輪：L8、L9 仍開、非阻擋。

## Findings（第 3 輪，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留第 3 輪原文；狀態以第 4 輪核對為準。第 3 輪寫的 ASCII 邊界 `[A-Za-z0-9._-]` 是當時已定案；現 INDEX 已改成 `[A-Za-z0-9_-]`。

### 上輪關閉核對

| ID | 第 3 輪 | 核對 |
|----|---------|------|
| H2 | **關閉** | INDEX 第 1 條：只含 `[A-Za-z0-9._-]` 的 H1 或 alias 用 ASCII 邊界 `[A-Za-z0-9._-]`，不用 `\p{L}`；`Ann` 不切進 `Anna`，`ai` 不切進 `mail`；相鄰漢字仍算命中，並寫出 `同日發布Beacon 1.4。` 與 `早上與Alice開會。`。id 命中仍用 ask 的 `[\p{L}\p{N}._-]`。含該集合以外字元的 H1／alias 仍做完整字串、不加邊界。HOW Match list 同一條，並寫相鄰漢字不是 ASCII 邊界字元。第 5 條、驗收、HOW Latin-next-to-Han fixture 都測這兩句改寫。第 2 輪方案 A 已寫進已定案。 |
| M9 | **關閉** | HANDOFF 產品句改為：trim 後只含 `[A-Za-z0-9._-]` 的 H1 或 alias 用 ASCII 邊界；含該集合以外任一字元則做完整 trim 字串。已不再用 Latin／non-Latin 分流。與 INDEX 第 1 條、HOW Match list 同一字元集。 |
| L3 | 仍開（非阻擋） | INDEX 文件地圖仍寫 HANDOFF 在設計閘門後才寫。檔已存在且含 paste-ready。本輪核對：HANDOFF 產品句已跟收斂後的 INDEX／HOW 一致。文件地圖那一句仍過時。不擋審查。 |
| L5 | **關閉** | 驗收最後契約句已要求 `docs/architecture/orchestration.md` 寫 chain writes rewrite first-mention wikilinks，以及 chain 與 node 寫入正規化合法 HTTP attachment URL。與第 4 條同一句。 |
| L6 | **關閉** | HOW Disk check：HTTP 檢查覆蓋本輪 `writeNodeFile` 寫過的 id；集合含骨架、clarify node 寫入、nodes 回覆寫入。 |
| L7 | **關閉** | HOW First-mention rewrite：切節認以 `##` 開頭的標題列，並寫明對齊 `parseChainMarkdown`，`##Topic` 無空白仍算一節。 |

### HIGH

本輪無新開 HIGH。上輪 H2 核對後關閉，見上表。

### MEDIUM

本輪無新開 MEDIUM。上輪 M9 核對後關閉，見上表。

### LOW

| ID | 第 3 輪 | 依據 |
|----|---------|------|
| L3 | 仍開 | 見上表。不擋審查。 |

第 4 輪：L3 關閉。文件地圖已改為 Implementation handoff。

## Findings（第 2 輪，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留第 2 輪原文；狀態以第 3 輪核對為準。

### 上輪關閉核對

| ID | 第 2 輪 | 核對 |
|----|---------|------|
| H1 | **關閉**（邊界已寫死；拉丁名緊接漢字另見 H2） | INDEX 第 1 條、HOW Match list、第 5 條、驗收、HOW 虛構 fixture 已寫同一條：只含 `[A-Za-z0-9._-]` 的 H1／alias 用 id-character 邊界；含該集合以外字元的 H1／alias 做完整字串、不加邊界。`虛構角色甲上午完成就診。`、`ai` 不改 `mail`、`Ann` 不改 `Anna` 都已進測試與驗收。初審要求的「擇一寫死」已完成。 |
| M1 | **關閉** | INDEX 第 1 條：該區已有指向該 node 的 wikilink，則該 node 在該區算已連結，後文口語名留下。HOW First-mention rewrite：掃描前若該區已有 `[[nodes/{id}/{id}]]` 或 `[[nodes/{id}/{id}\|…]]` 則標成已連結。第 5 條、驗收、HOW existing-link fixture 都測假回覆已含該 wikilink。 |
| M2 | **關閉** | INDEX 第 1 條與 HOW Match list：H1 用與 `firstNodeHeading` 相同的第一個 `#` 標題；沒有第一個 H1 則不貢獻 H1 字串，也不把 id 後備 title 當 H1。 |
| M3 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：clarify day 或 future-sight day，假回覆只有已知 node 的口語 H1、沒有 wikilink 時，寫出對應第一次提及 wikilink。 |
| M4 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：pool 事件含合法 create token，假 day 回覆用該 label 的口語名、不留 token、不寫 wikilink，寫出第一次提及 wikilink。骨架 H1 現行是 `# ${label}`，與該測對得上。 |
| M5 | **關閉** | INDEX 第 5 條與驗收、HOW Tests：chain 寫入與 node 寫入各一則，假回覆含合法 HTTP attachment URL，寫出對應 embed。 |
| M6 | **關閉** | 驗收已補磁碟檢查句：本輪 chain 檔在第一次提及 pass 之後若仍會被同一改寫改動，或本輪 chain／node 檔仍含合法 HTTP attachment URL，則失敗。 |
| M7 | **關閉** | HOW Disk check：重跑改寫使用 node 寫入之後建好的同一份 match list。 |
| M8 | **關閉** | INDEX 第 1 條與 HOW Match list：H1／alias 歧義以 trim 後大小寫不敏感的同一字串為準；該字串從所有命中 node 拿掉。 |
| L1 | **關閉** | HOW Prompts：不改 `chain-prose.md`；好例裡的 wikilink 是寫入後的 vault 形狀，不是要模型負責插入。 |
| L2 | **關閉** | HOW First-mention rewrite：標題列屬於該節，可以改寫。 |
| L3 | 仍開（非阻擋） | INDEX 文件地圖仍寫 HANDOFF 在設計閘門後才寫。檔已存在且含 paste-ready。閘門通過後由規劃核對 HANDOFF 是否仍跟收斂後的 INDEX／HOW 一致。 |
| L4 | **關閉** | INDEX 第 4 條已要求 `docs/architecture/orchestration.md` 再寫一句：chain 與 node 寫入正規化合法 HTTP attachment URL。驗收句仍只點第一次提及，見 L5。 |

### HIGH

#### H2 — 拉丁 H1／alias 套用 `\p{L}` 邊界，預設 `zh-Hant` 正文裡拉丁名緊接漢字時第一次提及對不上 — **關閉**（第 3 輪）

INDEX 第 1 條與 HOW Match list 已把 H1 的兩條主讀法寫死：拉丁短別名不得切進較長拉丁詞；含非 `[A-Za-z0-9._-]` 字元的名稱（含 `zh-Hant` H1）緊接其他漢字仍算命中。這兩條本身成立。

同一條又寫：只含 `[A-Za-z0-9._-]` 的 H1 或 alias，「also uses those same id-character boundaries」。id-character 邊界在 INDEX 與 HOW 都指向 ask 的 `[\p{L}\p{N}._-]`。現行 ask 的 `isIdChar` 對 `\p{L}` 為真，漢字算邊界字元。

預設 `memory_language`＝`zh-Hant`。日記常把拉丁顯示名緊接漢字，中間沒有空白。虛構例，對齊 `chain-prose.md` 好例與 `docs/data-spec.md` 的 chain 例句，只把寫入後的 wikilink 還原成模型被要求寫的口語名：

- 節點 H1 `Beacon`，正文 `同日發布Beacon 1.4。`：`Beacon` 前一字 `布` 是 `\p{L}`，邊界不成立，第一次提及不改寫。
- 節點 H1 `Alice`，正文 `早上與Alice開會。`：`Alice` 前一字 `與` 是 `\p{L}`，同樣不改寫。

`Beacon` 與 `Alice` 都只含 `[A-Za-z0-9._-]`，走拉丁分支。id 命中也用同一套 `\p{L}` 邊界；日記主路徑寫的是口語 H1，不是 kebab id。第 5 條與驗收的拉丁 fixture 只測 `ai`／`mail`、`Ann`／`Anna`，`zh-Hant` fixture 只測漢字 H1 `虛構角色甲`。英文空白句 `Met Fictional at the fictional pier` 測不到這條。實作若照已定案做，預設語言裡拉丁口語名的第一次提及可以整段漏連。這是本版主路徑。

產品句要求程式改寫本輪 chain 檔裡已知 node 的第一次獨特提及。已定案把拉丁 H1／alias 綁到 `\p{L}` 邊界後，這條主路徑在預設語言下不可靠。待拍板雖寫 none，這條邊界仍須改寫進已定案，不能留給實作把 `\p{L}` 自行改成 ASCII。

建議寫進已定案的完整句子（擇一須寫死）：

- 方案 A：只含 `[A-Za-z0-9._-]` 的 H1 或 alias 仍大小寫不敏感，但邊界改用 `[A-Za-z0-9._-]`，不用 `\p{L}`。相鄰漢字不算拉丁邊界字元，所以 `同日發布Beacon 1.4。` 與 `早上與Alice開會。` 仍算第一次提及；`Ann` 仍不改 `Anna`，`ai` 仍不改 `mail`。id 命中仍用 ask 的 `[\p{L}\p{N}._-]`。含 `[A-Za-z0-9._-]` 以外字元的 H1／alias 仍做完整字串、不加邊界。
- 方案 B：維持現行 `\p{L}` 邊界，並在已定案寫明：拉丁 H1／alias 在預設 `zh-Hant` 正文若緊接漢字，該次口語名可以保持不連結。驗收與第 5 條須覆蓋 `同日發布Beacon 1.4。` 保持不連結，不得只測英文空白句與漢字 H1。

HOW Match list、HOW 虛構 fixture、第 5 條、驗收、HANDOFF 產品句須跟所選方案同一答案。不得只改 HOW、讓 INDEX 繼續寫「same id-character boundaries」。

第 3 輪：規劃採用方案 A。INDEX 第 1 條、HOW Match list、第 5 條、驗收、HOW Latin-next-to-Han fixture、HANDOFF 產品句已寫同一條 ASCII 邊界。H2 關閉。

第 4 輪：現 INDEX 把該 ASCII 邊界改成 `[A-Za-z0-9_-]`。漢字仍不是邊界字元。H2 仍關閉。句末句點另見 M10。

第 5 輪：H2 仍關閉。句末句點測試契約已由 M10 關閉。

### MEDIUM

| ID | 第 2 輪 | 依據 |
|----|---------|------|
| M9 | 仍開 | INDEX 第 1 條與 HOW Match list 用字元集分流：trim 後只含 `[A-Za-z0-9._-]` 走邊界；含該集合以外任一字元（空白、標點、`é`、漢字）走完整字串。HANDOFF 產品句寫成「Latin H1 and alias matches use id-character boundaries. A name that contains a non-Latin character matches as the full string.」`Ann Lee`、`O'Brien`、`café` 在 INDEX 走完整字串，在 HANDOFF 的 non-Latin 讀法下可能被誤套邊界。實作 Read first 雖是 INDEX，HANDOFF 仍是開工摘要。建議 HANDOFF 改跟 INDEX 同一條字元集句子。H2 若改拉丁邊界字元集，HANDOFF 一併改。 |

第 3 輪：M9 關閉。HANDOFF 已改跟 INDEX 同一條字元集句子，並寫 ASCII 邊界。

第 4 輪：M9 仍關閉。HANDOFF 已跟現 INDEX 寫拉丁邊界 `[A-Za-z0-9_-]`。

### LOW

| ID | 第 2 輪 | 依據 |
|----|---------|------|
| L3 | 仍開 | 見上表。不擋審查。 |
| L5 | 仍開 | INDEX 第 4 條已要求 orchestration 寫 HTTP 正規化句。驗收最後一句仍只要求該檔寫 chain writes rewrite first-mention wikilinks。出貨勾選可以不核對第 4 條的附件句。可把驗收補上同一句。不擋第 4 條。 |
| L6 | 仍開 | HOW Disk check 寫「each chain or node file written this run」，未寫 node 檔集合怎麼追蹤。現行 `nodesWritten` 含 clarify node 與 nodes 回覆寫入，不含只寫骨架、未被 nodes 回覆改寫的 id。骨架是程式產生的 `# ${label}`，不含模型 HTTP URL。不擋主路徑。可寫：HTTP 檢查覆蓋本輪 `writeNodeFile` 寫過的 id，或至少覆蓋 `nodesWritten`。 |
| L7 | 仍開 | HOW 以「starts with `## `」切節。現行 `parseChainMarkdown` 只要求第一個非空行 `startsWith("##")`，`##Topic` 無空白仍可過關。INDEX 第 1 條同時改寫第一個 `##` 之前的文字，整檔仍會跑第一次提及。不擋驗收 fixture。可寫切節規則跟 `parseChainMarkdown` 同一套 `##` 前綴，或寫明只認 `## `。 |

第 3 輪：L5、L6、L7 關閉。L3 仍開、非阻擋。

第 4 輪：L3 關閉。

## Findings（初審，保留題旨）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。下列題旨保留初審原文；狀態以第 2 輪核對為準。

### HIGH

#### H1 — H1／alias 在 chain 正文的命中邊界未寫死 — **關閉**（第 2 輪；拉丁名緊接漢字另見 H2）

INDEX 第 1 條：id 用 id-character 邊界命中；H1 與 alias 在 trim、長度至少 2、大小寫不敏感之後「equals」該名稱。HOW Match list 只寫 id 沿用 ask 的 `[\p{L}\p{N}._-]` 邊界；H1 與 alias 只寫 trim、長度、大小寫不敏感。HOW First-mention rewrite 再寫：在每個剩餘索引取最長命中字串。

現行 ask 的 `nodeMatches` 對 H1／alias 用無邊界 `includes`。那是短問題點名，不是改寫日記正文。若實作把同一套無邊界子字串套進 chain 改寫，長度至少 2 的別名會切進較長詞。虛構例：別名 `ai` 會改寫 `mail`；H1 `Ann` 會改寫 `Anna`。寫出的 day 檔正文被機械改壞。這是主路徑。

若實作把 id-character 邊界套到 H1／alias，預設 `memory_language`＝`zh-Hant` 的日記常把名稱緊接其後漢字。虛構例：H1 `虛構角色甲` 出現在「虛構角色甲上午…」時，後一字 `上` 是 `\p{L}`，邊界不成立，第一次提及不會被改寫。驗收 fixture 用英文 H1 `Fictional` 加空白，這條 `zh-Hant` 主路徑仍可漏測。

reasoning 已否決「從較短口語片段發明 link」。無邊界子字串會把較長詞裡的片段當成命中；只套 id-character 邊界則讓預設語言的主路徑對不上。兩種讀法都不能直接開工。INDEX 待拍板雖寫 none，這條命中規則仍須寫進已定案，不能留給實作猜。

建議寫進已定案的完整句子（擇一須寫死）：

- 方案 A：H1 與 alias 的命中，在該索引的字面（大小寫不敏感）等於該 trim 字串，且該命中不是某個更長 Unicode 字母或數字連寫的真子字串；id 仍用現行 id-character 邊界。中日韓名稱在其後緊接其他漢字時仍算命中；拉丁字母別名不得切進較長拉丁詞。
- 方案 B：H1 與 alias 也使用與 id 相同的 id-character 邊界。並在已定案寫明：預設 `zh-Hant` 正文若名稱緊接其後漢字，該次口語名可以保持不連結；驗收須覆蓋這個邊界，不得只測英文空白分隔的 H1。
- 方案 C：另寫一條同時保住「不切進較長拉丁詞」與「`zh-Hant` 名稱緊接漢字仍算第一次提及」的邊界規則，並把該規則寫進 INDEX 第 1 條、HOW Match list、驗收或第 5 條測試。

HOW Match list、HOW 虛構 fixture、第 5 條與驗收須跟所選方案同一答案。不得只改 HOW、讓 INDEX 繼續沉默。

第 2 輪：規劃採用方案 C 的字元集分流，漢字 H1 與拉丁切詞兩條已寫進 INDEX／HOW／驗收。H1 所稱「未寫死」已關。方案 C 落地時把拉丁分支綁到 `\p{L}` 邊界，拉丁口語名緊接漢字另開 H2。

### MEDIUM

| ID | 初審 | 依據 |
|----|------|------|
| M1 | 仍開 | INDEX 第 1 條：找該節每個 node 的第一次 unprotected occurrence；若已是 wikilink 則留下；模型仍可寫 wikilink，程式留下既有 wikilink；同節後文保持原樣。HOW 掃描卻先跳過 `[[...]]` 整段，再寫「該 node 在該區第一次出現已是 wikilink 則算已連結」。掃描段沒有寫如何從被跳過的 wikilink 認定目標 id。現行圖與 rewrite-links 認的是 `[[nodes/{id}/{id}]]` 或 `[[nodes/{id}/{id}\|label]]`。若只跳過、不把該目標標成已連結，模型已寫第一次 wikilink 時，同節後文口語名會再被連一次，違反第一次提及與第 1 條。建議 INDEX 或 HOW 寫死：該區若已有指向該 id 的 node wikilink，該 node 在該區算已連結；後文口語名不改。第 5 條或 HOW Tests 補一則：假回覆已含該 wikilink，同節後文仍是口語名。 |
| M2 | 仍開 | HOW Match list 寫從 `listNodeIndex` 建表，並列「its first H1」。現行 `listNodeIndex` 在沒有 H1 時把 `title` 後備成 id。INDEX 第 1 條的 H1 命中是第一個 H1，id 命中另有大小寫與邊界規則。若實作把 `title` 當 H1，無 H1 的 node 會多一條大小寫不敏感的 id 命中。建議 HOW 寫：H1 用與 `firstNodeHeading` 相同的第一個 `#` 標題；沒有 H1 則不貢獻 H1 字串，也不把 id 後備 title 當 H1。 |
| M3 | 仍開 | INDEX 第 1 條：本輪寫過的 chain 檔＝`daysWritten` 裡每個 day，加上 rollup 寫過的 week／month／year。`daysWritten` 含 clarify absorb、pool day write、future-sight 新建或追加的 day。第 5 條與驗收只測 pool day 與一則 rollup。clarify 或 future-sight 寫入的 day 若漏跑該 pass，現有驗收仍可過。建議第 5 條或驗收補：clarify day 或 future-sight 寫入的 day，假回覆只有已知 node 的口語 H1、沒有 wikilink 時，寫出檔在該 `##` 節第一次提及是對應 wikilink。HOW Tests 給虛構 fixture。 |
| M4 | 仍開 | INDEX 第 1 條與 reasoning：該 pass 在 node 寫入之後跑，本批 `node-create` 骨架已是已知 node，口語名可以連上。第 5 條與驗收只測「已存在」的虛構 node。骨架 H1 是 create token 的 label。若實作在 day write 當下取索引，本批新建名稱會漏連，驗收仍可過。建議第 5 條或驗收補：pool 事件含合法 create token，假 day 回覆用該 label 的口語名、不留 token、不寫 wikilink，寫出 day 在第一次提及是 `[[nodes/{id}/{id}\|{that label}]]`。 |
| M5 | 仍開 | INDEX 第 2 條：`writeChainFile` 與 `writeNodeFile` 都在落檔前跑 `normalizeAttachmentEmbedsInMarkdown`。第 5 條與驗收寫「A chain or node write」，可只測其中一種。建議改成 chain 寫入與 node 寫入各一則，假回覆含合法 HTTP attachment URL，寫出檔是對應 `![[_attachments/uploads/…]]`。 |
| M6 | 仍開 | INDEX 第 3 條與第 5 條已有磁碟檢查失敗條件與測試。驗收五句沒有磁碟檢查。出貨勾選可以不核對第 3 條。建議驗收補一句：本輪 chain 檔在第一次提及 pass 之後若仍會被同一改寫改動，或本輪 chain／node 檔仍含第 2 條形式的合法 HTTP attachment URL，磁碟檢查失敗。 |
| M7 | 仍開 | HOW Disk check：對本輪每個 chain 檔再跑同一改寫，結果與磁碟不同則失敗。未寫重跑時用哪一份 node index。第 1 條的 pass 用 node 寫入之後的索引。若檢查改用別份索引，可能誤殺或漏殺。建議 HOW 寫：重跑改寫使用與該 pass 相同、node 寫入之後的 match list。 |
| M8 | 仍開 | INDEX 第 1 條：同一命中字串對上兩個或以上 node 則歧義、不用。0.17.0 允許只差大小寫的兩筆 alias 並存。HOW 寫「the same match string」屬於兩個或以上 node 則從各 node 拿掉該字串。未寫大小寫不同的同一 alias 是否同一命中字串。建議 INDEX 或 HOW 寫：H1／alias 的歧義以 trim 後大小寫不敏感的同一字串為準；該字串從所有命中 node 拿掉。 |

第 2 輪：M1–M8 皆關閉，見上表。

### LOW

| ID | 初審 | 依據 |
|----|------|------|
| L1 | 仍開 | `day.md` 與 `rollup.md` 都會貼上 `chain-prose.md`。該檔好例仍示範 `[[nodes/fict-a/fict-a\|虛構角色甲]]`。HOW 只改 `day.md` 與 `rollup.md`。模型仍可寫 wikilink，第 1 條允許。不擋主路徑。可在 HOW 補一句：本版不改 `chain-prose.md`；好例裡的 wikilink 是寫入後的 vault 形狀，不是要模型負責插入。 |
| L2 | 仍開 | HOW 把每個 `##` 節切到下一 `## ` 之前，通常含標題列。若標題列出現已知口語名，可能被當成該節第一次提及。不擋驗收 fixture。可寫：標題列不改寫，或標題列算該節正文。 |
| L3 | 仍開 | INDEX 文件地圖寫 HANDOFF 在設計閘門後才寫，檔已存在且含 paste-ready。不擋審查。閘門通過後由規劃收斂核對 HANDOFF 是否仍跟收斂後的 INDEX／HOW 一致。 |
| L4 | 仍開 | INDEX 第 4 條：`docs/architecture/orchestration.md` 補一句 chain writes rewrite first-mention wikilinks。第 2 條的 HTTP 正規化發生在 `writeChainFile`／`writeNodeFile`，含 Session A 以外的 node 寫入。orchestration 句未要求寫附件。不擋第 4 條。可補：同一檔可再寫一句 chain 與 node 寫入正規化合法 HTTP attachment URL。 |

第 2 輪：L1、L2、L4 關閉。L3 仍開、非阻擋。

第 4 輪：L3 關閉。

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| A pool day write whose fake reply uses a known node's spoken H1 and no wikilink writes `[[nodes/{id}/{id}\|{that H1}]]` on the first mention in that `##` section, and leaves a later spoken mention in the same section unchanged. A second `##` section gets its own first-mention link. An ambiguous alias shared by two nodes stays spoken text. H1 `虛構角色甲` in `虛構角色甲上午完成就診。` becomes a first-mention wikilink. Alias `ai` does not rewrite `mail`. H1 `Ann` does not rewrite `Anna`. H1 `Fictional` in `Met Fictional.` becomes a first-mention wikilink. H1 `Beacon` in `同日發布Beacon 1.4。` and H1 `Alice` in `早上與Alice開會。` each become a first-mention wikilink. A reply that already contains the node wikilink leaves a later spoken name in the same section unchanged. | 可測 | HOW 已給虛構 `fict-a`／`Fictional`、歧義別名 `Twin`、`zh-Hant`、拉丁切詞、Period fixture、Latin-next-to-Han、既有 wikilink fixture。第 5 條、驗收、HOW Tests 已鎖 `Met Fictional.`。 |
| A clarify day write or a future-sight day write whose fake reply uses a known node's spoken H1 and no wikilink writes the matching first-mention wikilink. A pool event with a legal create token, whose fake day reply uses that token's label as a spoken name, writes the matching first-mention wikilink. | 可測 | 第 5 條與 HOW Tests 已列。 |
| A week, month, or year file written this run also gets the first-mention link. | 可測 | 第 5 條允許 week、month、year 擇一。HOW Tests 同一句。 |
| A chain write and a node write whose fake replies contain a valid HTTP attachment URL each store the matching `![[_attachments/uploads/…]]` embed. | 可測 | `normalizeAttachmentEmbedsInMarkdown` 能把 `/api/attachments/file?path=` 與 `/attachments/file?path=` 轉成 embed。 |
| After the first-mention pass, the disk check fails if a this-run chain file would still change under the same rewrite, or if a this-run chain or node file still contains a valid HTTP attachment URL. | 可測 | HOW Disk check 已寫重跑同一 match list，並寫 HTTP 檢查覆蓋本輪 `writeNodeFile` 寫過的 id。 |
| `day.md` and `rollup.md` do not ask the model to write first-mention wikilinks. `docs/data-spec.md` says the program writes those links and normalizes valid HTTP attachment URLs. `docs/architecture/orchestration.md` says chain writes rewrite first-mention wikilinks, and that chain and node writes normalize a valid HTTP attachment URL. | 可測 | HOW 已寫刪 Wikilinks 段、補口語名句。驗收已含 orchestration 的 HTTP 句。 |
| `bun test` passes. Tests do not read a live vault. | 可測 | 第 5 條要求 temp store。HOW Tests 寫 `mkdtemp`。 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。現碼已做本版也不代替設計閘門。下列是與提案對得上、或實作時必須看見的現行行為。

- `runDistillSessionA` 順序已是 clarify、pool day、future-sight、rollup、node skeleton 與 rewrite、第一次提及 pass、archive、disk check。early-exit 零模型呼叫直接返回。future-sight-only 與 rollup-only 仍寫 chain 檔；這兩條路徑跳過 node 階段。`daysWritten` 在 clarify day、pool day、future-sight day 寫入時加入。rollup 寫過的 id 用 `required.weeks`／`months`／`years`，與 `writeRollups` 寫入的集合相同。
- 各條 chain 寫入都走 `writeChainFile`。node 寫入走 `writeNodeFile`。`rewriteNodeLinks` 就地 `writeFile`，不經這兩個函式；本版不要求它跑第一次提及。
- `writeChainFile` 與 `writeNodeFile` 落檔前呼叫 `normalizeAttachmentEmbedsInMarkdown`。`writeNodeFile` 仍先聯集 aliases、保留整數 `activity_score`。
- `normalizeAttachmentEmbedsInMarkdown` 只改 markdown image，href 為可選 `/api` 前綴的 `/attachments/file?path=`，且 decode 後是合法 `_attachments/uploads/{day}/{file}`。非法 path 保持原樣。
- `day.md` 與 `rollup.md` 已改為寫 spoken names，並寫程式插入第一次提及 wikilink。仍保留 create token 可留在草稿、禁寫 HTTP attachment URL。`clarify.md` 與 `future-sight.md` 沒有第一次提及句。create-token 改寫仍在 day write 當下由 `rewriteCreateMentions` 做完。
- `chain-links.ts`：分類用 `/^[A-Za-z0-9._-]+$/`；拉丁邊界用 `/[A-Za-z0-9_-]/`；id 邊界用 `/[\p{L}\p{N}._-]/u`。與現 INDEX 第 1 條同向。`chain-links.test.ts` 有一則單元斷言 `Met Fictional.` 會改寫。該測與現 INDEX 第 5 條、驗收同向；設計關閉仍以契約檔為準。
- ask 的 id 命中用 `[\p{L}\p{N}._-]` 邊界，且 `indexOf` 大小寫敏感；H1／alias 用無邊界、大小寫不敏感 `includes`，長度至少 2。`isIdChar` 對漢字為真。已定案：id 命中仍用這套 ask 邊界；只含 `[A-Za-z0-9._-]` 的 H1／alias 用拉丁邊界 `[A-Za-z0-9_-]`。
- `listNodeIndex` 的 `title` 在無 H1 時後備為 id。`firstNodeHeading` 無 H1 時回空字串。HOW 已禁止把後備 title 當 H1。
- `parseChainMarkdown` 要求 frontmatter 之後第一個非空行以 `##` 開頭，不要求 `## ` 後有空白。進行中週檔可有 YAML `open: true`。HOW 要求該 pass 不改開頭 YAML，切節認 `##` 前綴。
- `NODE_WIKILINK_RE` 與 rewrite-links 認 `[[nodes/{id}/{id}]]` 或 `[[nodes/{id}/{id}|label]]`。HOW 已用這兩形判斷該區是否已連結。
- 磁碟檢查查缺檔、`node-create:`、pool embed、clarify history、skeleton、open 旗標、過期 future-sight，並重跑第一次提及改寫與 HTTP 正規化。不評正文。`beforeCheck` 仍在 archive 之後、disk check 之前。
- `docs/data-spec.md` 已寫本輪 chain 檔由程式改寫第一次提及，以及 `writeChainFile`／`writeNodeFile` 正規化合法 HTTP attachment URL。`docs/api.md` 無本版新路由；空讀仍是 200。`docs/architecture/orchestration.md` 已有 chain writes rewrite first-mention wikilinks，以及 chain and node writes normalize a valid HTTP attachment URL。
- `server/test/attachments-skill.test.ts` 只要求 `day.md` 含 `Never invent a path` 與 `pixels`。HOW Tests 已寫要更新仍要求第一次提及句的契約測試。
- 隱私：本報告只用虛構 `fict-a`、`Fictional`、`Twin`、`ai`、`Ann`、`Anna`、`虛構角色甲`、`Beacon`、`Alice`。未讀 `/Users/eric/workspace/engram-data`。

硬契約抽樣：本版仍是程式在模型回覆之後改字串並寫檔。模型無 vault 工具。沒有 dream staging、approve、report UI、setup wizard。磁碟檢查重跑同一字串改寫與 URL 正規化，不評日記文體。沒有新 HTTP，也沒有空讀 404。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| H1 | HIGH | 關閉 | INDEX 第 1 條；HOW Match list；第 5 條與驗收；HOW 虛構 fixture |
| H2 | HIGH | 關閉 | INDEX 第 1 條；HOW Match list；第 5 條與驗收；HOW Latin-next-to-Han fixture；HANDOFF 產品句。第 4 輪邊界字元集改為 `[A-Za-z0-9_-]` 後，漢字相鄰仍命中 |
| M1 | MEDIUM | 關閉 | INDEX 第 1 條；HOW First-mention rewrite；第 5 條與驗收 |
| M2 | MEDIUM | 關閉 | INDEX 第 1 條；HOW Match list |
| M3 | MEDIUM | 關閉 | INDEX 第 5 條與驗收；HOW Tests |
| M4 | MEDIUM | 關閉 | INDEX 第 5 條與驗收；HOW Tests |
| M5 | MEDIUM | 關閉 | INDEX 第 5 條與驗收；HOW Tests |
| M6 | MEDIUM | 關閉 | INDEX 驗收 |
| M7 | MEDIUM | 關閉 | HOW Disk check |
| M8 | MEDIUM | 關閉 | INDEX 第 1 條；HOW Match list |
| M9 | MEDIUM | 關閉 | HANDOFF 產品句，與 INDEX 第 1 條同一字元集與拉丁邊界 `[A-Za-z0-9_-]` |
| M10 | MEDIUM | 關閉 | INDEX 第 5 條與驗收；HOW Period fixture；HOW Tests。句：H1 `Fictional` in `Met Fictional.` |
| L1 | LOW | 關閉 | HOW Prompts |
| L2 | LOW | 關閉 | HOW First-mention rewrite |
| L3 | LOW | 關閉 | INDEX 文件地圖：HANDOFF 角色為 Implementation handoff |
| L4 | LOW | 關閉 | INDEX 第 4 條 |
| L5 | LOW | 關閉 | INDEX 驗收 |
| L6 | LOW | 關閉 | HOW Disk check |
| L7 | LOW | 關閉 | HOW First-mention rewrite |
| L8 | LOW | 仍開 | id 命中仍把句點當邊界；非阻擋 |
| L9 | LOW | 仍開 | 句點不再當拉丁邊界後，點號連寫前綴可命中；非阻擋 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行。未關閉 HIGH：H1（H1／alias 命中邊界未寫死）。應修 MEDIUM：M1–M8。審查門檻未通過。 |
| 第 2 輪 | 2026-12-22 | 提案可行。H1、M1–M8、L1、L2、L4 核對後關閉。未關閉 HIGH：H2（拉丁 H1／alias 套用 `\p{L}` 邊界，預設 `zh-Hant` 正文裡拉丁名緊接漢字時第一次提及對不上）。應修 MEDIUM：M9。審查門檻未通過。 |
| 第 3 輪 | 2026-12-22 | 提案可行。H2、M9、L5、L6、L7 核對後關閉。無未關閉 HIGH。無應修 MEDIUM。L3 仍開、非阻擋。審查門檻通過。 |
| 第 4 輪 | 2026-12-22 | 提案可行。對照現 INDEX 的拉丁邊界 `[A-Za-z0-9_-]`。上輪關閉項仍成立。L3 關閉。無未關閉 HIGH。應修 MEDIUM：M10（第 5 條、驗收、HOW Tests 未鎖 `Met Fictional.`）。L8、L9 非阻擋。審查門檻未通過。 |
| 第 5 輪 | 2026-12-22 | 提案可行。獨立核對：M10 已寫進第 5 條、驗收、HOW Period fixture、HOW Tests，真關閉。上輪關閉項仍成立。無未關閉 HIGH。無應修 MEDIUM。L8、L9 非阻擋。審查門檻通過。 |
