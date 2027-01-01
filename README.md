# shared-token-turns

## 純AI打造

Foundry VTT 13 / dnd5e 5.x 統一先攻與共用回合


## v0.1.3 相容性修正

補上已實測的 Foundry VTT 13.351 與 dnd5e 5.3.3 版本標記，修正「管理模組」顯示「相容性未知」的問題。沿用 v0.1.2 的戰鬥程式，原有編組與先攻資料可繼續使用。

## 操作方式

適用於 Foundry 13 與 dnd5e 5.x。安裝時使用下列 Manifest URL，進入世界後在「管理模組」啟用「統一先攻・共用回合」。

```text
https://github.com/pk991233/shared-token-turns/releases/latest/download/module.json
```

1. GM 先將 Token 加入同一筆遭遇。選取兩個以上的參戰 Token，在戰鬥追蹤器按「共用回合」。
2. 先編組再按「全體擲骰」或「為 NPC 擲骰」，每組只由代表擲一次。組員沿用同一個結果，組外角色照常擲骰。重擲整組先攻會以新結果更新組員。
3. 若已各自擲好先攻才編組，預設由先攻排序最前的可見、未敗成員代表。單純編組和解組會保留原有的個別先攻。選取任一組員按「解除編組」即可恢復各自的回合。
4. 要讓每隻小怪自動行動，請將[小怪自動戰鬥](https://github.com/pk991233/minion-auto-combat)更新至 v0.1.5 或以上，再分別設定每個 Token。組內有手動成員時由 GM 結束回合。

## 開發與測試

`combat.getSharedTurnMembers(leader)` 回傳代表及其仍在遭遇中的組員。沒有編組時只回傳該參戰者。使用 `node --test tests/*.test.mjs` 執行先攻回歸測試。
