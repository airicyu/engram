# Roadmap 開發節奏（engram）

← [GUIDELINES.md](./GUIDELINES.md)（寫什麼）· [AGENTS.md](../../AGENTS.md)

執行某一版（審查閘門 → Track 實作）用技能 [`.agents/skills/roadmap-version`](../../.agents/skills/roadmap-version/SKILL.md)，不要靠聊天殘留當契約。

[`GUIDELINES.md`](./GUIDELINES.md) 管文件自足；本檔管 **誰開 session、何時審查、何時出貨**。

---

## 建議生命周期（中改以上）

```text
構想／backlog
    → 排程 INDEX（planned）
    → 寫滿已定案／需要時 docs／reasoning
    → 【預設】`.agents/skills/roadmap-version`：新 agent 設計審查 → 本 session 收斂 → 閘門通過才實作
    → HANDOFF.md（含 paste-ready starter）
    → 本 session 實作（in progress）
    → 【建議】implementation-review
    → 使用者說 ship 之後：INDEX `shipped`；version.md／changelog.md／契約；勾驗收；清 backlog
```

小改可縮成：自足 INDEX（`planned`）→ 本 session 實作（`in progress`）→ 對照驗收。使用者說 ship 之後才標 `shipped`。

不要讓同一個長對話既腦暴、又實作、又自審。實作 agent **只認檔案、不認聊天**。

---

## 角色

| 角色 | 產物 | 不要做 |
|------|------|--------|
| 規劃 | INDEX、docs、reasoning | 大範圍實作（除非使用者明確要求） |
| 設計審查 | `docs/design-review.md` | 直接改程式；擅自改已定案 |
| 實作 | 程式＋測試 | 發明 INDEX 未寫的語意；做非目標 |
| 實作審查 | `docs/implementation-review.md` | 順便加功能 |

出貨門檻：無未關閉 HIGH；驗收全勾；`bun test` 全綠；使用者明確說 ship。然後才把 INDEX 改成 `shipped`，並更新 `version.md` 與 `changelog.md`。在那之前維持 `in progress`。**不要 git commit，除非使用者明確要求。** 不要預先開 `vX.Y.Z` version branch；在 `main` 或 feature branch 開發。版本就緒的 git tag 由使用者手動建立。除非使用者要求，不要 merge、不要打 tag、不要 push、不要開 merge request。

---

## 本專案測試

```bash
cd engram
bun test
```

禁止 `rm` 使用者真實 `ENGRAM_STORE_DIR`。Demo 庫可改；不要把真人 pending 提交進 git。
