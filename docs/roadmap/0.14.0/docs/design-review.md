# Design review — 0.14.0 Program writes the vault; the model returns text

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 7 輪複審**
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.13.0/INDEX.md`](../../0.13.0/INDEX.md)（`shipped`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 只指向本版。
- 現行程式抽樣：`server/agent/pi.ts`、`server/agent/grok.ts`、`server/agent/runner.ts`、`server/worker/run.ts`、`server/index.ts`、`server/jobs/index.ts`、`server/vault/memories.ts`、`server/future-sight/index.ts`、`server/nodes/mentions.ts`、`server/chain/time.ts`、`.agents/skills/engram-distill/`、`.agents/skills/engram-ask/SKILL.md`、`.agents/skills/engram-clarify-generate/SKILL.md`、`.agents/skills/engram-ingest/SKILL.md`、`.agents/skills/engram-node/`、`docs/architecture/orchestration.md`、`docs/data-spec.md`、`docs/api.md`、`docs/code-design-principles.md`、`AGENTS.md`；並核對 Pi SDK `noTools: "all"`／`noSkills`／`noContextFiles`，以及 Cursor SDK `tools: []`（無內建工具、只回正文）與 `settingSources`。
- **總評：** 提案可行，與本版已定案（程式寫檔、模型回正文、判斷留在模型回覆）以及仍有效的硬契約（無 dream staging／approve／report UI、無 setup wizard、不把文體／開 node／出題寫成 TypeScript 規則引擎）可以並存。第 6 輪 H7 與 M39–M41 已寫進 INDEX／HOW，本輪關閉。無未關閉 HIGH。無應修 MEDIUM。M38 仍非阻擋。`HANDOFF.md` 已存在，且含 paste-ready starter。待拍板為空。非目標寫清。審查門檻通過。現碼仍由 skill session 寫 vault、runner 仍帶工具，屬未實作，不是設計 HIGH。

本版 INDEX 開頭已寫明取代 `AGENTS.md` Architecture rules 1 and 2、`docs/code-design-principles.md` 的 skill-versus-server ban、以及 orchestration 禁區。審查以本版 INDEX 已定案為產品硬契約。GUIDELINES 優先序仍是「一個版本 INDEX 決定 > GUIDELINES architecture bans」。程式寫檔、模型回正文，不等於文體引擎。

## Findings（本輪）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。舊 ID 不重編。

### HIGH

#### H1 — Session 仍可能把 skill 當 agent skill pack 載入 — **關閉**

本輪核對：INDEX 第 2 條、HOW Runner、驗收仍寫死 Pi `noTools: "all"`、`tools: []`、`noSkills: true`、`noContextFiles: true`；Grok `tools: []` 與 `settingSources: []`。Pi SDK 在 `noTools: "all"` 且 `tools: []` 時工具清單為空；`noContextFiles: true` 時 `agentsFiles` 為空。Cursor SDK 文件寫明 `tools: []` 表示無內建工具、模型只能回正文。`settingSources` 不含 `"project"` 時不載入 project `AGENTS.md`。不重開。

#### H2 — 空殼刪除的模型回覆形狀，INDEX 與 HOW 不一致 — **關閉**

本輪核對：INDEX 第 8 條與 HOW Distill stage 第 6 步仍同為 `{ "nodes": [{ "id", "markdown" }], "delete": ["id"] }`。

#### H3 — `POST /ingest` 附件：INDEX 要按 `POST /events` 驗證，HOW 寫附件不在範圍 — **關閉**

本輪核對：INDEX 第 13 條與 HOW Ingest 仍同一規則：ingest 無 `attachments` 欄；回覆 `raw` 含合法 embed 則 job 失敗。

#### H4 — Future-sight 落句與 zone 改寫，程式怎麼寫檔未寫死 — **關閉**

本輪核對：INDEX 第 9 條仍寫死鍵名、缺檔新建、既有日檔 append、刪 zone 條目、`reschedule`／`renew` 改該條。

#### H5 — Future-sight `drop` 未寫死落點日 — **關閉**

本輪核對：INDEX 第 9 條寫「`drop` writes `sentence` into the local-today day file from job start」。HOW Future-sight 寫「`drop` writes to local today」。驗收亦寫 `drop` 把 `sentence` 寫上 job 開始的當地今天 day 檔。不重開。HOW 未重述 job 開始，見 L20。

#### H6 — Future-sight `happened` 的落點日，第 1 條與第 9 條、HOW Reply parse 互相排斥 — **關閉**

本輪核對：INDEX 第 1 條已寫程式也可寫 future-sight `happened` 回覆裡合法的 `YYYY-MM-DD` day。HOW Reply parse 寫「Future-sight `happened` may write the valid `day` in the reply。」INDEX 第 9 條維持模型回 `day`、程式把 `sentence` 寫進該日檔。三處同一落點。不重開。

#### H7 — 空 distill 且 `endedOpenChain` 非空時，nodes 呼叫是否執行沒有同一答案 — **關閉**

本輪核對：INDEX 第 4 條已寫：pool、clarify pending、過期 future-sight 皆空、且 `endedOpenChain` 非空時，程式用第 6 條寫那些已結束週／月／年檔，**跳過 node skeleton 與 node rewrite 呼叫**，跑磁碟檢查，跳過 Session B。HOW Distill stage inputs 寫此路徑只跑第 6 條收成、跳過 node skeletons 與 nodes 呼叫。HOW Nodes 第 6 步寫：future-sight-only 與 empty-batch `endedOpenChain` rollup 都跳過 skeleton 與 nodes 呼叫。三處同一答案。週一空庫 crontab 不會在這條路徑上對舊空殼跑 `delete`。不重開。

### MEDIUM

| ID | 本輪 | 依據 |
|----|------|------|
| M1 | 關閉 | HOW「Prompt files」表與 INDEX 第 3 條仍列出同一組路徑。 |
| M2 | 關閉 | HOW `day.md` 段仍要求同一精確 attach embed、不發明 path、不把 `node-create:` token 抄進 day 檔。 |
| M3 | 關閉 | INDEX 第 7 條與 HOW Reply parse 仍允許 clarify 點名合法 day id 與通過 `sanitizeMentionId` 的 node id。 |
| M4 | 關閉 | INDEX 第 6 條與非目標仍寫不解析「write this month」、不掃舊缺上層檔。 |
| M5 | 關閉 | 驗收仍含無工具呼叫、CLI、ingest 202、契約改口。 |
| M6 | 關閉 | INDEX 第 11、15 條與驗收仍寫 `clarify_skip_reason` 與 `missing_days`。 |
| M7 | 關閉 | INDEX 第 8 條與 HOW Nodes 仍寫不合格 `delete` 則失敗。 |
| M8 | 關閉 | INDEX 第 10 條與 HOW Disk check 仍寫已結束檔不得留 `open: true`。 |
| M9 | 關閉 | INDEX 第 4、6 條與 HOW 仍把 clarify、pool day、future-sight 寫過的 day 算本輪寫過。 |
| M10 | 關閉 | INDEX 第 4、10 條與 HOW Archive 仍寫 future-sight-only 不改 pool。 |
| M11 | 關閉 | HOW Ask selection 仍寫 id 邊界與 alias／H1 長度、大小寫。 |
| M12 | 關閉 | INDEX 第 13 條與 HOW Ingest 仍寫空白 `raw` → 400 `missing_raw`。 |
| M13 | 關閉 | INDEX 第 2 條、HOW Runner、驗收皆寫 Pi `noContextFiles: true`。 |
| M14 | 關閉 | INDEX 第 8 條與 HOW Nodes 仍以兩節 body trim 後皆空為 `delete` 謂詞。HOW 用「or」描述兩節空白，見 L19。 |
| M15 | 關閉 | HOW Clarify-generate 仍寫 asking 檔形狀。 |
| M16 | 關閉 | INDEX 第 9 條與 HOW Future-sight 仍寫結局集合與失敗條件。 |
| M17 | 關閉 | HOW Reply parse：clarify `writes[].markdown` 與 nodes `nodes[].markdown` 是整檔全文；day 套 chain 的 `##` 形狀；node 須有 `#` 標題；不合格則失敗。驗收含 JSON markdown 形狀失敗。 |
| M18 | 關閉 | HOW Clarify：history 複製 pending markdown，恰好一個當地 RFC3339 `absorbed_at` 或 trim 後非空 `dismissed_because`，寫 `history/{id}.md` 後刪 pending。 |
| M19 | 關閉 | INDEX 第 9 條：缺 `kind` 時，`anchor_start` 等於 `anchor_end` 視為 `dated`，否則 `intent`。HOW Future-sight 指向第 9 條。與現行 data-spec 同一預設。 |
| M20 | 關閉 | INDEX 第 4 條與驗收：future-sight-only 跳過 clarify、pool day、node skeleton／rewrite、archive、Session B；仍寫第 6 條要求的週／月／年；仍跑磁碟檢查。HOW Nodes 寫明 future-sight-only 跳過 skeleton 與 nodes 呼叫。 |
| M21 | 關閉 | HOW Nodes prompt 含 batch events、本輪寫過的每一份 day 檔、node 索引，以及本輪已寫或 batch 以 wikilink／alias／H1／`node-create` 點到的 node 全文。 |
| M22 | 關閉 | INDEX 第 8 條：同一 id 不得同時出現在 `nodes` 與 `delete`；先寫 `nodes`；再以磁碟上兩節 trim 後是否皆空決定能否刪。HOW Nodes：寫入後讀磁碟。 |
| M23 | 關閉 | INDEX 第 13 條：`evt_` id；已出現且無法解析的 `ts` 則失敗。HOW Ingest 已與第 13 條同一句。 |
| M24 | 關閉 | 驗收：`drop` 寫入 job 開始的當地今天；clarify／nodes JSON 的 `markdown` 不合格則失敗。 |
| M25 | 關閉 | INDEX 第 6 條：週日早於今天則週已結束；`YYYY-MM` 早於今天的月份則月已結束；年份早於今天的年份則年已結束。HOW `gate.ts` 同一條日曆規則。 |
| M26 | 關閉 | INDEX 第 4 條：future-sight-only 仍寫第 6 條要求的週／月／年。HOW 早退段同一句。 |
| M27 | 關閉 | INDEX 第 8 條與 HOW Nodes：nodes 階段寫檔時保留磁碟上既有整數 `activity_score`，忽略回覆裡的分數。 |
| M28 | 關閉 | INDEX 第 13 條與 HOW Ingest：每筆回覆 `raw` 跑與 `POST /events` 同一套 create-mention 檢查（HOW 點名 `validateCreateMentionsInRaw`）；不合格則 job 失敗、不 append。 |
| M29 | 關閉 | INDEX 第 8 條：`delete` 僅當該 node 檔在 **job start** 已存在。HOW Nodes：「Existed before this batch」＝job start 時檔已在。 |
| M30 | 關閉 | INDEX 第 4 條與 HOW Distill stage inputs：batch 是 job 開始時截取的 pending 列與 `clarify/pending/` 檔；其後新進的留待下次。HOW Archive 已寫重寫 pending 時留住非 snapshot 列。 |
| M31 | 關閉 | INDEX 第 4 條與驗收：pool、clarify、過期 future-sight 皆空時仍計算 `endedOpenChain`；清單空則零次模型呼叫早退；清單非空則用第 6 條寫那些已結束週／月／年、跑磁碟檢查、跳過 Session B。HOW Distill stage inputs 同一條。此路徑跳過 nodes，見本輪 H7 關閉。 |
| M32 | 關閉 | HOW `gate.ts`：必寫 id＝INDEX 第 6 條全文，含本輪 day、當週短稿、已結束週／月／年、以及月／年連鎖。INDEX 第 4 條 future-sight-only 寫「every week, month, and year required by INDEX decision 6」。 |
| M33 | 關閉 | HOW Ingest：缺 `ts` 用程式現在；`ts` 已出現但無法解析為 RFC3339 則 job 失敗、不 append。與 INDEX 第 13 條同一條。 |
| M34 | 關閉 | INDEX 第 7 條：clarify 寫 node 時保留磁碟既有整數 `activity_score`，忽略回覆裡的分數。第 8 條：nodes 階段同樣保留並忽略；磁碟沒有則不新增。第 14 條與 HOW Node merge：寫主檔時保留該檔既有整數分數。HOW Clarify 未重述第 7 條，見 L22。 |
| M35 | 關閉 | HOW Distill stage inputs 已寫：batch 空、無過期 future-sight、且 `endedOpenChain` 空則不呼叫模型；僅 future-sight 的跳過清單；以及 `endedOpenChain` 非空時只跑第 6 條收成並跳過 nodes。 |
| M36 | 關閉 | HOW Archive：append 的是 snapshot batch 列；重寫 `pending.jsonl` 只留不在 snapshot 裡的列。 |
| M37 | 關閉 | INDEX 第 9 條：缺 day 檔新建時，標題之後空白一行，再寫完整 `sentence`。既有日檔則 append 一段 `sentence`。 |
| M38 | 非阻擋 | INDEX 第 4、10 條已定案先 archive 再磁碟檢查。驗收也允許測前刪 day 檔後 job 失敗。失敗時本批列已離開 pending，重跑 distill 不會再處理那些列。成功主路徑與已寫驗收不受影響。建議在 reasoning 或第 10 條記一句：檢查失敗不把已 archive 的列移回 pending。不擋門檻。 |
| M39 | 關閉 | INDEX 第 4 條：`endedOpenChain` 是既有函數，列出已結束且仍有 `open: true` 的週／月／年檔。HOW Distill stage inputs 同一句。與現行 `open-chain.ts` 列表語意一致。 |
| M40 | 關閉 | INDEX 第 4 條：吸收或捨棄每一份 snapshot clarify 檔，不含其後新進檔。HOW Clarify 第 1 步：只對 snapshot pending 檔各呼叫一次，不讀 snapshot 之後才到的 clarify 檔。 |
| M41 | 關閉 | INDEX 第 11 條：`questions` 為空時 `skip_reason` 須非空；1–5 題時 `skip_reason` 可省略。HOW Clarify-generate：`skip_reason` 只在 `questions` 為空時必填。 |

本輪無新開應修 MEDIUM。

### LOW

| ID | 本輪 | 依據 |
|----|------|------|
| L1 | 關閉 | INDEX 第 11 條與 HOW 仍寫 6 位小寫字母數字與字元集。 |
| L2 | 關閉 | INDEX 錨點仍列 `server/pipeline/` 與 `scripts/`。 |
| L3 | 關閉 | HOW Ask 仍寫多名命中短回覆跟 `memory_language`。 |
| L4 | 關閉 | HOW Reply parse 仍寫 file shape, not a prose grade。 |
| L5 | 關閉 | INDEX 第 14 條仍要求 merge prompt 把從檔 id 與從檔 H1 寫進 `aliases`。 |
| L6 | 關閉 | INDEX 第 11 條仍沿用現行 `docs/api.md` span rule。 |
| L7 | 關閉 | INDEX 第 12 條與 HOW Ask selection 皆為 current ISO week file if it exists。 |
| L8 | 關閉 | INDEX 第 1 條仍寫 clarify／nodes 回覆裡通過第 7、8 條 id 檢查的 path 可寫。`happened` 落點日已寫進第 1 條，見 H6。 |
| L9 | 關閉 | HOW Node merge：缺任一 node 檔則 CLI 非零退出且不寫檔；刪除缺 id 亦非零退出。 |
| L10 | 仍開 | INDEX 第 8 條已寫骨架 label 取自 `node-create` token，空則用 id。同一 id 在本批出現多個不同 label 時取哪一個，仍未寫。不擋主路徑。 |
| L11 | 關閉 | HOW Tests 已要求 Pi 單元測試斷言 `noTools: "all"`、`tools: []`、`noSkills: true`、`noContextFiles: true`。 |
| L12 | 關閉 | INDEX 第 9 條與 HOW Future-sight：`reschedule`／`renew` 寫回結局核對時用的同一個 `kind`。 |
| L13 | 關閉 | INDEX 第 11 條與 HOW Clarify-generate：每題 trim 後須非空。 |
| L14 | 仍開 | INDEX 第 15 條已寫 CLI distill 與 ingest 成功後 commit。`bun run node -- merge`／`delete` 會改 vault，是否 `commitStore` 仍未寫。現行 `engram-node` 直跑不 commit。次要路徑。 |
| L15 | 仍開 | HOW Disk check messages 列了缺 day、clarify 仍 pending、缺 node、缺週、已結束仍 open、進行中週缺旗標、future-sight 仍過期。INDEX 第 10 條還要求 history 恰好一個非空 `absorbed_at` 或 `dismissed_because`，以及必寫的已結束月／年檔存在。訊息表未列 history 鍵失敗，也未列缺 month／year。 |
| L16 | 仍開 | INDEX 文件地圖仍寫 HANDOFF「Written after the design gate」。該檔已存在，且含 paste-ready。 |
| L17 | 仍開 | 現行 worker 在 Session A 前呼叫會改檔的 `clearEndedOpenChain`。HOW `gate.ts` 寫的是 `endedOpenChain` 列表。HOW 週月年步寫「Program adds or strips `open: true`」。仍未寫明本版不在模型呼叫前剝旗標。 |
| L18 | 仍開 | INDEX 第 6 條寫月記跳過 `open: true` 週檔，並指向 data-spec 來源檔。現行 data-spec 還寫：被跳過的那些日子改讀 day。第 6 條括號沒寫這句 fallback。Track 4 改 data-spec 時容易漏。不擋主路徑若實作仍讀現行 data-spec。 |
| L19 | 仍開 | HOW Nodes：「Empty Standing facts or Current situation means the section body after the heading trims to empty。」此句在定義兩節各自何時算空。刪除謂詞仍指向 INDEX 第 8 條「both empty」。用 or 容易讀成刪除條件是或。 |
| L20 | 仍開 | HOW Future-sight：`drop` writes to local today。INDEX 第 9 條與驗收寫 job 開始的當地今天。跨午夜的長 job 會分叉。 |
| L21 | 仍開 | 現行 data-spec ask：週檔有 `open: true` 時，回答須說明那是本週至今的短稿；零命中則說明沒有對上的節點。INDEX 第 12 條與 HOW Ask 未寫這兩句。Track 4 改 data-spec 時容易漏。不擋 ask 主路徑。 |
| L22 | 仍開 | HOW Clarify 第 1 步未重述 INDEX 第 7 條的 `activity_score` 保留。HOW Nodes 未重述 INDEX 第 8 條「磁碟沒有分數則不新增」。INDEX 第 14 條只寫保留既有整數，未寫磁碟沒有則不從回覆新增。INDEX 已有第 7、8 條，不擋主路徑。 |
| L23 | 仍開 | INDEX 第 13 條：空白或缺少 `raw` 為 400 `missing_raw`。HOW Ingest 只寫 trim 後空白。缺欄與空白在 INDEX 已同罰，HOW 補一句即可。 |
| L24 | 仍開 | INDEX 第 7 條仍寫「For each pending clarify file」，未重述第 4 條的 snapshot。第 4 條與 HOW Clarify 第 1 步已寫死只處理 snapshot。不擋主路徑。 |
| L25 | 仍開 | INDEX 第 4 條 Session A 順序寫「archive the batch pool lines when the batch is non-empty」。第 10 條與 HOW Archive 寫的是 batch pool 非空才 archive。僅 clarify、pool 空時，第 4 條字面會多做一次空 archive。HOW 已寫 skip。不擋主路徑。 |
| L26 | 仍開 | HOW Layout：`prompt.ts`「Read one prompt markdown file」。Prompt files 表寫 day 與 week／month／year 各讀兩份（步驟檔加 `chain-prose.md`）。表已寫清，Layout 一句易誤讀。 |

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| 每一次模型呼叫（含 clarify-generate、node-merge）不帶工具；單元測試斷言 Pi `noTools: "all"`、空工具、`noSkills: true`、`noContextFiles: true`，以及 Grok `tools: []` 與 `settingSources: []` | 可測 | H1、M13、L11 已關 |
| 空 distill 且 `endedOpenChain` 空則零次模型呼叫；`endedOpenChain` 非空則寫那些 rollup、跳過 Session B；僅 future-sight 跑 future-sight 呼叫、跳過 nodes、archive 與 clarify-generate，仍寫必寫 rollup；`drop` 把 `sentence` 寫上 job 開始的當地今天；有 pool 或 clarify 則 Session A、磁碟檢查、再一次 clarify-generate | 可測（假 runner 計次） | M20、H5、M24、M26、M31、M32、M35、M37、H6、H7、M39 已關。驗收句未寫空 distill 且 `endedOpenChain` 非空時跳過 nodes；INDEX 第 4 條與 HOW 已寫死。L20：HOW `drop` 落點未寫 job 開始 |
| 假 runner 回合法 markdown／JSON 時寫出必寫 day、archive pool 列並完成；測前刪 day、留下 clarify pending、必寫已結束週仍 `open: true`、或 clarify／nodes JSON 的 `markdown` 不合格，則失敗 | 可測 | M17、M25、M30、M36、M40 已關。M38：先 archive 再檢查，失敗後不重試（非阻擋） |
| Day id 含 `ts` 當地日期，以及第一行恰好為 `YYYY-MM-DD` 時的該日 | 可測 | 無 |
| `node-create` id 即使模型不再回其他 node 也有 node 檔；本批 `node-create` 出現在 `delete` 則失敗 | 可測 | M14、M22、M29、M34 已關。L10：同 id 多 label 未寫。L22：HOW Clarify 未重述分數保留 |
| Clarify-generate 最多 5 檔；0 題有 skip reason 成功並設 `clarify_skip_reason`；0 題空白原因失敗；成功 distill 仍寫 `missing_days` | 可測 | M15、L6、L13、M41 已關 |
| Ask 兩個 node 命中時回那些 id 且不呼叫 runner；一個命中時 prompt 含該 node 檔 | 可測 | M11、L7 已關。L21：open 週短稿說明與零命中句未寫進第 12 條 |
| `POST /ingest` 空白 `raw` 為 400 `missing_raw`；非空 202；程式配 id；合法 embed 失敗；`POST /events` 不變 | 可測 | H3、M12、M23、M28、M33 已關。L23：HOW 未寫缺少 `raw` |
| `bun run distill`、`ask -- --q`、`node -- merge`、`node -- delete` 在暫存庫可跑；delete 改寫連結並刪目錄 | 可測 | L9 已關。L14：node CLI 是否 commit 未寫 |
| data-spec、api、orchestration、code-design-principles、`AGENTS.md`、`README.md`、`package.json` 改口為程式寫 vault、模型回正文 | 可對文件 | 無設計缺口。現檔仍是 0.13.0 口吻，屬 Track 4 |
| `bun test` 通過；測試不讀 live vault | 可測 | 無設計缺口 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。下列是現行行為，供對照提案；未實作本身不升 HIGH。

- `server/agent/pi.ts`：依 kind 給 read／write／bash 工具表；`createAgentSession` 傳工具清單，未傳 `noTools`。`DefaultResourceLoader` 以 repo 根載入，未設 `noSkills`、未設 `noContextFiles`。SDK 已有 `noTools: "all"`、`noSkills`、`noContextFiles`。提案旗標做得到。
- `server/agent/grok.ts`：`Agent.prompt` 未傳 `tools`；`settingSources: ["project"]`。注入測試型別仍是 `settingSources: readonly ["project"]`。SDK：`tools: []` 無內建工具、模型只能回正文；project `AGENTS.md` 只在 `settingSources` 含 `"project"` 時載入。INDEX 第 2 條的 Grok 旗標做得到。
- `server/agent/runner.ts`：kind 為 `ingest` \| `ask` \| `distill` \| `clarify-generate`。HOW 要加 `node-merge`。介面仍是一次 prompt、一次字串，與已定案第 2 條相容。
- `server/worker/run.ts`：prompt 仍是 `Follow the skill …`；Session A 一次 distill 呼叫，停筆即成功；無磁碟檢查。空工作且無過期 future-sight 早退，即使已結束檔仍有 `open: true` 也不收成；僅 future-sight 跑 Session A、跳過 Session B。成功前會 `clearEndedOpenChain`。空 distill 仍先剝已結束檔的 `open: true`，不重寫正文、不跑 nodes。提案改為清單非空則收成、並跳過 nodes，屬本版交付。對照本輪 H7 已關、L17。
- `server/index.ts`：`POST /distill`、`POST /ask` 為 202；無 `POST /ingest`。UI 記入走 `POST /events`。成功 distill 寫 `missing_days`，且僅 distill 成功後 `commitStore`。佇列一次只跑一個 job。`JobKind` 已含 `ingest`，`runSkillJob` 也能組 ingest prompt，但沒有 HTTP 路由 enqueue ingest。空讀契約仍是列表 200＋空集合。
- `server/vault/memories.ts`：`extractAttachEmbeds` 已存在；別名或非法 embed 會 throw。`appendPending` 配 `evt_` id，並避開 pending／archived。HOW ingest 可接上。
- `server/nodes/mentions.ts`：`sanitizeMentionId` 與 `validateCreateMentionsInRaw` 已存在。對照已關的 M28。
- `server/future-sight/index.ts`：缺 `kind` 時欄位留空，不在 parse 層套預設。`isValidDayId` 只核 `YYYY-MM-DD` 字形。本版 INDEX 第 9 條已寫預設（M19 關）。
- `.agents/skills/engram-distill/scripts/open-chain.ts`：`endedOpenChain` 只列表；`clearEndedOpenChain` 會剝旗標。對照 M25、M39 已關、L17 仍開。
- `docs/api.md`：拆筆仍指向 pi-agent `engram-ingest`。`kind` 仍只列 distill｜ask。Track 4 要改口。
- `.agents/skills/engram-distill/SKILL.md`：skill 自己寫檔。HOW 所列 `day.md`、`clarify.md`、`rollup.md`、`future-sight.md` 與各 `prompt.md`／`merge.md` 尚未存在，屬未實作。`nodes.md` 仍寫空殼「佔位句」；本版已定案改為 trim 後空白，出貨前改 prompt 屬 Track 4。`nodes.md` 仍要求 frontmatter 維持原樣，對照已關的 M34。
- `docs/architecture/orchestration.md`、`AGENTS.md`、`docs/code-design-principles.md` 仍寫 skill 判斷。本版 INDEX 已宣告取代 rules 1 and 2；出貨前改口屬 Track 4。AGENTS 第 6 條「distill 不維護 activity_score」未被本版開頭取代；INDEX 第 7、8、14 條已寫保留磁碟分數，對照已關的 M34。
- `package.json` 尚無 `distill`／`ask`／`ingest`／`node` script。未實作，不是設計 HIGH。
- 現行 data-spec 月／年列仍允許「本輪寫了該月已結束的日檔」時改寫進行中的月。本版 INDEX 第 6 條只寫已結束的月／年，並與 AGENTS「進行中的月或年不可有」對齊。Track 4 改 data-spec 時跟 INDEX。data-spec 月記跳過 open 週後改讀 day，對照 L18。data-spec ask 的 open 週短稿說明，對照 L21。
- 硬契約抽樣：非目標含 dream staging、approve／discard、dream report；reasoning 拒絕恢復它們。全文無 setup wizard。非目標禁止 TypeScript 評日記文體、node 重要性、題目品質。HOW 磁碟檢查只看缺檔、id、旗標、clarify history 鍵。回覆 parse 的 `##`／`#` 是檔案形狀。空殼核對是 trim 空白，不是內容評分。
- HANDOFF：讀檔順序、產品摘要、Track、禁區、完成條件、paste-ready 皆在。paste-ready 為一段可開工指令。
- 隱私：本報告未寫入真人記憶庫正文。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| H1 | HIGH | 關閉 | INDEX 第 2 條；HOW Runner；驗收 runner 句 |
| H2 | HIGH | 關閉 | INDEX 第 8 條；HOW Distill stage 第 6 步 |
| H3 | HIGH | 關閉 | INDEX 第 13 條；HOW Ingest |
| H4 | HIGH | 關閉 | INDEX 第 9 條；HOW Future-sight |
| H5 | HIGH | 關閉 | INDEX 第 9 條；HOW Future-sight：`drop` 寫入 job 開始的當地今天 |
| H6 | HIGH | 關閉 | INDEX 第 1 條；HOW Reply parse：允許寫入 `happened` 回覆裡合法的 day id |
| H7 | HIGH | 關閉 | INDEX 第 4 條；HOW Distill stage inputs；HOW Nodes 第 6 步：空 distill 且 `endedOpenChain` 非空時跳過 node skeleton 與 nodes 呼叫 |
| M1 | MEDIUM | 關閉 | HOW Prompt files；INDEX 第 3 條 |
| M2 | MEDIUM | 關閉 | HOW `day.md` 段 |
| M3 | MEDIUM | 關閉 | INDEX 第 7 條；HOW Reply parse |
| M4 | MEDIUM | 關閉 | INDEX 第 6 條；非目標 |
| M5 | MEDIUM | 關閉 | INDEX 驗收 |
| M6 | MEDIUM | 關閉 | INDEX 第 11、15 條；驗收 |
| M7 | MEDIUM | 關閉 | INDEX 第 8 條；HOW Nodes |
| M8 | MEDIUM | 關閉 | INDEX 第 10 條；HOW Disk check |
| M9 | MEDIUM | 關閉 | INDEX 第 4、6 條；HOW Distill stage 第 4 步 |
| M10 | MEDIUM | 關閉 | INDEX 第 4、10 條；HOW Archive |
| M11 | MEDIUM | 關閉 | HOW Ask selection |
| M12 | MEDIUM | 關閉 | INDEX 第 13 條；HOW Ingest |
| M13 | MEDIUM | 關閉 | INDEX 第 2 條；HOW Runner；驗收 `noContextFiles: true` |
| M14 | MEDIUM | 關閉 | INDEX 第 8 條；HOW Nodes：trim 後空白 |
| M15 | MEDIUM | 關閉 | HOW Clarify-generate：asking 檔形狀 |
| M16 | MEDIUM | 關閉 | INDEX 第 9 條；HOW Future-sight |
| M17 | MEDIUM | 關閉 | HOW Reply parse：JSON `markdown` 為整檔且套形狀檢查 |
| M18 | MEDIUM | 關閉 | HOW Clarify：history 檔組成 |
| M19 | MEDIUM | 關閉 | INDEX 第 9 條；HOW Future-sight：缺 `kind` 預設 |
| M20 | MEDIUM | 關閉 | INDEX 第 4 條；驗收；HOW Nodes：future-sight-only 跳過 nodes |
| M21 | MEDIUM | 關閉 | HOW Nodes：prompt 含本輪 day 與相關 node |
| M22 | MEDIUM | 關閉 | INDEX 第 8 條；HOW Nodes：先寫後讀磁碟 |
| M23 | MEDIUM | 關閉 | INDEX 第 13 條；HOW Ingest：`evt_` id 與非法 `ts` |
| M24 | MEDIUM | 關閉 | INDEX 驗收：`drop` 落今天；JSON markdown 不合格失敗 |
| M25 | MEDIUM | 關閉 | INDEX 第 6 條；HOW `gate.ts`：已結束週／月／年的日曆定義 |
| M26 | MEDIUM | 關閉 | INDEX 第 4 條：future-sight-only 仍寫第 6 條 rollup |
| M27 | MEDIUM | 關閉 | INDEX 第 8 條；HOW Nodes：nodes 階段保留 `activity_score` |
| M28 | MEDIUM | 關閉 | INDEX 第 13 條；HOW Ingest：`node-create` id 檢查 |
| M29 | MEDIUM | 關閉 | INDEX 第 8 條；HOW Nodes：空殼以 job start 時檔是否存在為準 |
| M30 | MEDIUM | 關閉 | INDEX 第 4 條；HOW Distill stage inputs：batch 在 job 開始時截取 |
| M31 | MEDIUM | 關閉 | INDEX 第 4 條；HOW Distill stage inputs；驗收：空 distill 遇上 `endedOpenChain` |
| M32 | MEDIUM | 關閉 | HOW `gate.ts`；INDEX 第 4 條：必寫清單跟第 6 條全文 |
| M33 | MEDIUM | 關閉 | HOW Ingest：非法 `ts` 失敗；缺 `ts` 才用現在 |
| M34 | MEDIUM | 關閉 | INDEX 第 7、8、14 條；HOW Nodes；HOW Node merge：寫 node 主檔保留磁碟 `activity_score` |
| M35 | MEDIUM | 關閉 | HOW Distill stage inputs：空 distill 早退與僅 future-sight 跳過清單 |
| M36 | MEDIUM | 關閉 | HOW Archive：重寫 pending 時保留後到列 |
| M37 | MEDIUM | 關閉 | INDEX 第 9 條：缺 day 檔新建時正文仍含完整 `sentence` |
| M38 | MEDIUM | 非阻擋 | INDEX 第 4、10 條已定先 archive 再檢查；失敗後不自動把列移回 pending |
| M39 | MEDIUM | 關閉 | INDEX 第 4 條；HOW Distill stage inputs：`endedOpenChain` 列出已結束且仍有 `open: true` 的週／月／年 |
| M40 | MEDIUM | 關閉 | INDEX 第 4 條；HOW Clarify 第 1 步：只對 snapshot pending 檔呼叫 |
| M41 | MEDIUM | 關閉 | INDEX 第 11 條；HOW Clarify-generate：1–5 題時 `skip_reason` 可省略 |
| L1 | LOW | 關閉 | INDEX 第 11 條；HOW Clarify-generate |
| L2 | LOW | 關閉 | INDEX 錨點 |
| L3 | LOW | 關閉 | HOW Ask selection |
| L4 | LOW | 關閉 | HOW Reply parse |
| L5 | LOW | 關閉 | INDEX 第 14 條 |
| L6 | LOW | 關閉 | INDEX 第 11 條 |
| L7 | LOW | 關閉 | INDEX 第 12 條；HOW Ask selection |
| L8 | LOW | 關閉 | INDEX 第 1 條 |
| L9 | LOW | 關閉 | HOW Node merge |
| L10 | LOW | 仍開 | INDEX 第 8 條：同一 id 多個 `node-create` label 取哪一個 |
| L11 | LOW | 關閉 | HOW Tests：Pi 斷言含 `noContextFiles: true` |
| L12 | LOW | 關閉 | INDEX 第 9 條；HOW Future-sight：改期／續期後寫回同一 `kind` |
| L13 | LOW | 關閉 | INDEX 第 11 條；HOW Clarify-generate：空白題幹失敗 |
| L14 | LOW | 仍開 | INDEX 第 15 條或 HOW CLI：node merge／delete 是否 `commitStore` |
| L15 | LOW | 仍開 | HOW Disk check messages：history 鍵失敗；缺 month／year |
| L16 | LOW | 仍開 | INDEX 文件地圖：HANDOFF 已存在 |
| L17 | LOW | 仍開 | HOW `gate.ts`：只用 `endedOpenChain` 列表，不先 `clearEndedOpenChain` |
| L18 | LOW | 仍開 | INDEX 第 6 條：月記跳過 open 週後改讀 day |
| L19 | LOW | 仍開 | HOW Nodes：兩節空白的 or 勿讀成刪除謂詞 |
| L20 | LOW | 仍開 | HOW Future-sight：`drop` 落點對齊 job 開始的當地今天 |
| L21 | LOW | 仍開 | INDEX 第 12 條或 HOW Ask：open 週短稿說明；零命中說明沒有對上的節點 |
| L22 | LOW | 仍開 | HOW Clarify／Nodes：重述 `activity_score` 保留與不新增 |
| L23 | LOW | 仍開 | HOW Ingest：缺少 `raw` 亦 400 `missing_raw` |
| L24 | LOW | 仍開 | INDEX 第 7 條：重述只處理 snapshot clarify 檔 |
| L25 | LOW | 仍開 | INDEX 第 4 條：archive 條件對齊第 10 條的 batch pool 非空 |
| L26 | LOW | 仍開 | HOW Layout `prompt.ts`：day／rollup 讀兩份 prompt 檔 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行；H1–H4 未關；門檻未過，不可開工 |
| 第 2 輪複審 | 2026-12-22 | 提案可行；H1–H4 與 M1–M12、L1–L5 已關；H5 未關；M13–M16 應修；門檻未過，不可開工 |
| 第 3 輪複審 | 2026-12-22 | 提案可行；H5 與 M13–M16、L6–L9 已關；無未關閉 HIGH；M17–M24 應修；尚無 HANDOFF；不宜開工 |
| 第 4 輪複審 | 2026-12-22 | 提案可行；M17–M24 與 L11–L13 已關；HANDOFF 含 paste-ready；無未關閉 HIGH；M25–M30 應修；門檻未過，不可開工 |
| 第 5 輪複審 | 2026-12-22 | 提案可行；M25–M30 已關；H6 未關；M31–M37 應修；M38 非阻擋；門檻未過，不可開工 |
| 第 6 輪複審 | 2026-12-22 | 提案可行；H6 與 M31–M37 已關；H7 未關；M39–M41 應修；M38 仍非阻擋；門檻未過，不可開工 |
| 第 7 輪複審 | 2026-12-22 | 提案可行；H7 與 M39–M41 已關；無未關閉 HIGH；無應修 MEDIUM；M38 仍非阻擋；L10、L14–L26 不擋門檻；HANDOFF 含 paste-ready；門檻通過，可開工 |
