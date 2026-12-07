---
name: engram-distill
description: 把 Engram 的釐清 pending 與暫存 pool 沉澱成日記／週／月／年記並更新 nodes。**本 skill 不寫 asking**（生題由 program 另行開的 engram-clarify-generate session 負責）。使用者要沉澱、整理記憶、寫日記、distill、consolidate 時使用。
---

# 沉澱記憶

契約：[`docs/data-spec.md`](../../../docs/data-spec.md)。文體：寫 chain 前讀 [`chain-prose.md`](chain-prose.md)。Node 細則：寫 node 前讀 [`nodes.md`](nodes.md)。  
調度：[`docs/architecture/orchestration.md`](../../../docs/architecture/orchestration.md)。Program 開兩次獨立 Pi session。本 skill 只負責 Session A。

記憶庫：`ENGRAM_STORE_DIR`（環境變數或倉庫根 `.env`；預設 `./demo-engram-data`）。

Vault＝`{store}/memories/`。釐清目錄：`memories/clarify/{asking,pending,history}/`。

按下面順序做完。步驟之間不要回覆。缺了任何一項就繼續寫，不要先停。

停筆前磁碟上要有：本批碰到的每個 day 檔；已結束的 week／month／year（見升層表）；進行中的當週短稿且 frontmatter 為 `open: true`；本批 pool 列已在 `archived.jsonl` 且離開 `pending.jsonl`；本批 clarify 檔在 `history/`，不留在 `pending/`。

## 順序

1. 讀 `{store}/workspace.yaml`。今天用 prompt 給的當地日期。沒有該行時，用 workspace timezone 的真實今天。不要用事件 `ts` 或內文裡的日期當作今天。

2. 先消化 `memories/clarify/pending/`，必須在處理 `pool/pending.jsonl` 之前。無檔可跳過。
   - 答案或 aside 能寫成一個事實：寫進相關 chain 或 nodes。只覆蓋題目一部分時，只寫答到的那一事實，其餘不要發明。frontmatter 加 `absorbed_at`（RFC3339，當地時區），不要寫 `dismissed_because`。
   - 無法寫成事實（沒有內容、明確拒絕、或不是事實）：不要發明 chain 或 node 正文。frontmatter 加 `dismissed_because`（短原因，trim 後非空），不要寫 `absorbed_at`。
   - 每一檔都要移到 `memories/clarify/history/`。不准留在 `pending/`。半答也算已吸收。不要為了沒答到的子句補開 asking。`write` 和 `edit` 不能刪檔。history 副本寫好後，用 bash `mv` 或 `rm` 清掉 pending 原檔。
   - 不要把釐清檔內容寫進 `pool/pending.jsonl` 或 `archived.jsonl`。
   - 已吸收：檔在 `history/` 且 `absorbed_at` 非空，沒有 `dismissed_because`。已捨棄：檔在 `history/` 且 `dismissed_because` trim 後非空，沒有 `absorbed_at`。

3. 讀 `memories/pool/pending.jsonl`。若 pool 與 clarify pending 皆空：跳到步驟 7，做完未來視後停止，不要 archive。若剛消化過釐清，回報時仍列出已吸收的 id。

4. 讀 [`chain-prose.md`](chain-prose.md)。碰到的每一天都寫 day，路徑 `memories/chain/days/YYYY-MM/YYYY-MM-DD.md`。一天來自兩處：事件 `ts` 的當地日期，以及使用者寫明要補的 `YYYY-MM-DD`（常在 `raw` 第一行）。`ts` 是送出時間。寫明的日期是要補的那一天，不當成今天。例：今天 12 月 7 日、`ts` 也是 12 月 7 日、正文第一行是 `2026-12-06`，要寫 12 月 6 日。寫完 day 後立刻做步驟 5，不要先寫 nodes，不要先 archive，不要先回覆。
   - 讀事件 `attachments[].relationship`（無則當「本則附圖」）。與 day 相關則插入同一精確 `![[_attachments/uploads/{日}/{檔}]]`。禁止寫 `![](/api/attachments/file?path=…)` 等 HTTP URL。禁止發明 path。不要當自己看得見像素。

5. 寫 week 之前先跑（今天用 prompt 給的當地日期）：

   `bun run .agents/skills/engram-distill/scripts/open-chain.ts --store "{store}" --today YYYY-MM-DD`

   Prompt 若已附上同樣的三段清單，用那份，不要再跑。列出的 id 必須整份收成，即使本批事件日期不在該段。進行中的週、月、年不要因為出現在別段就收成。Server distill 在 session 前會刪掉這些檔的 `open: true`，不改正文。直接跑 skill 時，收成後自己刪掉 `open`。然後寫 week、month、year。不要靠「有沒有月度意義」。

| 層 | 寫的條件（滿足任一即可） | 不要寫 |
|----|--------------------------|--------|
| day | `ts` 的當地日期，以及使用者寫明要補的 `YYYY-MM-DD` | 把正文日期當成今天；只寫 `ts` 而漏掉寫明的日期 |
| week | 未結束的當週：本批日期落在該週就寫同路徑短稿，frontmatter `open: true`，第一個標題仍是 `##` 題材。本輪寫了已結束週裡的日檔，或 `open-chain.ts` 的 week 段列出該 id：整份收成並刪掉 `open`。使用者這次明說要週記：整份取代；週尚未結束則保留 `open: true` | 另開第二個檔名；把短稿 append 在檔尾；略過腳本 week 段列出的 id；寫了已結束週的日檔卻不重寫該週 |
| month | 本輪寫了已結束月份裡的日檔，或重寫了與該月重疊的已結束週記；或明說要月記；或 `open-chain.ts` 的 month 段列出該 id。讀檔時跳過 `open: true` 的週稿，那些日子改讀 day。列出的月檔收成後刪掉 `open` | 當月尚未過完，且沒人點名，且腳本 month 段沒有該 id，且本輪沒寫到該月已結束的日子；把進行中週稿當月記來源 |
| year | 本輪寫了已結束年份裡的日檔，或重寫了該年已結束的月記；或明說要年記；或 `open-chain.ts` 的 year 段列出該 id。優先月記，不讀進行中週稿。列出的年檔收成後刪掉 `open` | 今年尚未過完，且沒人點名，且腳本 year 段沒有該 id，且本輪沒寫到該年已結束的日子 |

   - 週記 id＝`YYYY-Www-MMDD`（`MMDD`＝該週週一）。檔在 `memories/chain/weeks/YYYY-MM/{id}.md`。資料夾是週一所在的 `YYYY-MM`。ISO 週是週一至週日。例：`2026-W30-0720` 表示週一 7/20。
   - 寫 week：讀該週週一到週日全部日檔，再整份取代。不是只看本批 pending。
   - 寫 month：優先讀與該月重疊的週記。沒有再退回日檔。月記晚於週記。本輪若寫了已結束月份裡的日檔，或重寫了與該月重疊的已結束週記，必須接著寫該月月記。
   - 寫 year：優先月記。年記晚於月記。本輪若碰到已結束的年份，必須接著寫該年年記。
   - 進行中的月、年若已存在，不要為這次未結束的時段改寫，除非使用者點名。進行中的週要寫。
   - 收成時刪掉「本週至今」這類未完成口吻與過程旁白。短稿可以寫「本週至今」，機器標記只有 `open: true`。
   - 讀檔時若看到已結束時段有下層、缺上層檔，可補寫。不必為找洞掃全庫。

6. Chain 檔落地之後才寫 nodes。寫之前讀 [`nodes.md`](nodes.md)。
   - 強制新建（create mentions，0.6.1）：掃本批 `pool/pending.jsonl` 每則 `raw` 內的 `[@label](node-create:{id})`。對每個去重後的 `id` 必須建立（若尚無）`memories/nodes/{id}/{id}.md`（Identity／Relation／Standing facts／Current situation；資訊不足可寫短骨架）。不得以「瑣事不開 node」略過 create 意圖。Chain 裡該人物或主題的第一次提及用 `[[nodes/{id}/{id}|顯示名]]`。不要把 `node-create:` token 原樣抄進 chain。
   - 沒有 create token、但反覆或重要的人／專案／概念，仍可新建或更新。純路過的瑣事不開 node。事件細節留在 chain。
   - 本輪有建立或更新的 node，Standing facts 與 Current situation 整段換掉。Current situation 收成一幅現在。Standing facts 只留仍成立的事實。Identity／Relation 只在改變「是誰或是什麼」或關係時改。本輪沒有建立或更新的 node 不要另開或存檔。
   - 讀已存在主檔的 `aliases` 與第一個 H1。已知 id、別名或 H1 指向該主檔，不開第二份。
   - 本批開始前就存在的空殼，仍寫不出可引用事實，才刪。本批 `node-create` 骨架同一輪不得刪。

7. 讀 `upcoming.md` 與 `longTerm.md`。`anchor_end` 早於今天的每一條都要改寫，pool 與 clarify 都空時也要做。沒有 `kind` 時，`anchor_start` 等於 `anchor_end` 視為 `dated`，否則視為 `intent`。改寫時把 `kind` 寫回去。
   - `dated` 且有證據已發生：在落點那一天的 day 寫一句（沒有檔就新建），然後從 zone 刪掉該條。沒有證據就不要選已發生。
   - 改期，或 `intent` 要續期：條目留在 zone，`anchor_end` 不得早於今天，正文留一句。`intent` 只問要不要繼續，不要寫成已完成或失敗。
   - 放棄：在今天的 day 寫一句（沒有檔就新建），然後從 zone 刪掉該條。
   - 不要在 zone 檔加 `## Closed`。條目裡的電話、診間、地址只留在條目內。刪條目時不要抄進 node 的 Standing facts，除非使用者事件裡本來就寫了同樣的字。

8. 最後才動 pool。將本批已處理的列 append 到 `memories/pool/archived.jsonl`，並重寫 `pending.jsonl` 只留未處理列。在回覆裡宣稱已清空不算完成。步驟 3 因雙空而跳來的，不要 archive。

9. 對照本檔開頭的停筆條件。缺檔就回到該步寫完。不要寫 `clarify/asking/`。生題是另一次 Pi session 的 `engram-clarify-generate`（0–5 題，5 是上限）。

## 回覆

簡短列出：吸收的 clarify id、寫或改的 chain 與 node 路徑、archive 的 pending 筆數。不要宣稱已出題。
