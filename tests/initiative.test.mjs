import {test} from "node:test";
import assert from "node:assert/strict";

class Base {
  constructor(groups = [["a","b"]]) {
    this.groups = groups;
    this.rolls = [];
    this.combatants = new Map(["a","b","t"].map(id => [id, {
      id, actor:{}, isOwner:true, initiative:null, isNPC:id !== "t",
      recovery:[], async recoverCombatUses(what) { this.recovery.push(...what); }
    }]));
    this.combatants.contents = [...this.combatants.values()];
    this.turn = 0;
  }
  getFlag(id,key) {
    assert.equal(id, "shared-token-turns");
    assert.equal(key, "groups");
    return this.groups;
  }
  get combatant() { return this.turns[this.turn]; }
  setupTurns() {
    return this.turns = this.combatants.contents.slice().sort((a,b) => b.initiative-a.initiative);
  }
  _getCurrentState(c) { return {combatantId:c?.id}; }
  async rollInitiative(ids, opts) {
    this.options = opts;
    for (const id of ids) {
      this.rolls.push(id);
      this.combatants.get(id).initiative = {a:18.1,b:1.1,t:17.1}[id];
    }
    this.setupTurns();
    return this;
  }
  async updateEmbeddedDocuments(type, updates, opts) {
    assert.equal(type,"Combatant");
    assert.equal(opts.turnEvents,false);
    for (const {_id,initiative} of updates) this.combatants.get(_id).initiative = initiative;
    this.setupTurns();
  }
  async rollAll(npc = false) {
    return this.rollInitiative(this.combatants.contents.filter(c =>
      (!npc || c.isNPC) && c.isOwner && c.initiative === null).map(c => c.id));
  }
}

globalThis.CONFIG = {Combat:{documentClass:Base}};
globalThis.game = {release:{generation:13},system:{id:"dnd5e",version:"5.3.3"}};
globalThis.Hooks = {once:(name, init) => init(), on(){}};
await import("../scripts/main.mjs");
const Combat = CONFIG.Combat.documentClass;

test("H01: group before Roll All rolls only the representative and the target", async () => {
  const c = new Combat([["b","a"]]);
  await c.rollAll();
  assert.deepEqual(c.rolls,["b","t"]);
  assert.deepEqual(c.turns.map(x=>x.id),["t","b"]);
  assert.deepEqual(c.getSharedTurnMembers(c.turns[1]).map(x=>x.id),["b","a"]);
  assert.equal(c.combatants.get("a").initiative,1.1);
  assert.deepEqual(c.combatants.get("a").recovery,["initiative"]);
  await c.rollAll();
  assert.equal(c.rolls.length,2);
  c.groups = [];
  assert.equal(c.setupTurns().length,3);
});

test("Roll NPC, double click, explicit re-roll and ungrouped operations", async () => {
  const c = new Combat();
  await Promise.all([c.rollAll(true),c.rollAll(true)]);
  assert.deepEqual(c.rolls,["a"]);
  const opts = {formula:"1d20+3",updateTurn:false};
  await c.rollInitiative("b",opts);
  assert.equal(c.options,opts);
  assert.deepEqual(c.rolls,["a","a"]);
  assert.equal(c.combatants.get("t").initiative,null);
  c.groups=[];
  await c.rollInitiative("b");
  assert.equal(c.combatants.get("b").initiative,1.1);
  assert.equal(c.combatants.get("a").initiative,18.1);
});

test("grouping existing scores preserves each score on dissolve, including active turn order", async () => {
  const c = new Combat([]);
  await c.rollAll();
  c.groups=[["a","b"]];
  assert.deepEqual(c.setupTurns().map(x=>x.id),["a","t"]);
  await c.rollAll();
  c.groups=[];
  assert.deepEqual(c.setupTurns().map(x=>x.initiative),[18.1,17.1,1.1]);
});

test("an unrolled companion inherits an existing roll without rerolling the leader", async () => {
  const c = new Combat();
  c.combatants.get("a").initiative = 0;
  await c.rollAll(true);
  assert.equal(c.combatants.get("b").initiative,0);
  assert.deepEqual(c.rolls,[]);
});

test("a defeated or removed leader yields to the surviving member", async () => {
  const c = new Combat([["gone","a","b"]]);
  c.combatants.get("a").isDefeated = true;
  await c.rollAll(true);
  assert.deepEqual(c.rolls,["b"]);
  assert.equal(c.combatant.id,"b");
});

test("non-owner cannot use another member to roll for a representative", async () => {
  const c = new Combat();
  c.combatants.get("a").isOwner=false;
  await c.rollInitiative(["b"]);
  assert.deepEqual(c.rolls,[]);
});
