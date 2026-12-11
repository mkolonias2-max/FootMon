const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../app/src/main/assets/game.js'),C=require('../app/src/main/assets/catalog.js');
test('catalog, roster and shiny settings',()=>{assert.equal(new Set(C.filter(f=>f.rarity===5).map(f=>f.person)).size,60);assert.equal(M.SHINY_DENOMINATOR,300);assert.equal(M.SHINY_FACTORY_WEIGHTS.reduce((a,b)=>a+b,0),1000000);assert.deepEqual(M.SHINY_FACTORY_WEIGHTS,[300000,200000,150000,130000,120000,100000]);assert.equal(new Set(C.map(f=>f.id)).size,C.length);for(let t=0;t<6;t++)assert.ok(C.some(f=>f.rarity===t));for(let i=0;i<50;i++){let s=M.create(i,C);assert.equal(s.collection.length,11);assert.ok(M.validate(s,C)<=550)}});
test('all AI teams are valid and football battles deterministic',()=>{let s=M.create(42,C),ours=M.team(s,C);for(let i=0;i<M.GYMS.length+M.LEAGUE.length;i++)for(let stage=0;stage<(i<M.GYMS.length?4:1);stage++){let opp=M.opponent(s,C,i,i<M.GYMS.length?stage:3),cap=i<M.GYMS.length?M.stageCap(i,stage):M.LEAGUE[i-M.GYMS.length].cap;assert.equal(new Set(Object.values(opp).map(x=>x.person)).size,11);assert.ok(Object.values(opp).reduce((a,p)=>a+p.cost,0)<=cap);for(const k of M.SLOTS)assert.ok(opp[k].pos.includes(k));let a=M.play({rng:10},ours,opp),b=M.play({rng:10},ours,opp);assert.deepEqual(a,b);assert.ok([90,120].includes(a.minutes));assert.ok(!a.draw);let d=M.play({rng:10},ours,opp,undefined,9);assert.equal(d.minutes,90);assert.equal(d.draw,d.home===d.away)}});
test('progression, packs, training, and factory',()=>{let s=M.create(3,C);s.bp=1000000;s=M.battle(s,C,0);assert.ok(s.lastGym.logs.length);assert.equal(s.collection.filter(x=>x.xp>0).length,11);let r=M.openPacks(s,C,0,10);assert.ok(r.state.collection.length>=11);assert.ok(M.validate(r.state,C,false,true));let f=M.create(1,C);f.badges=Array.from({length:8},(_,i)=>i);f.league.titles=1;f.league.rewardedTitles=1;f.estate.level=1;f.estate.shinyBuilt=true;f.estate.shinyProducing=true;f.estate.shinyDue=1;let b=M.produceShiny(f,C);assert.equal(b.shiny,true);assert.equal(f.mergeNotices.length,1);M.validate(f,C)});

test('Crouch signature trait and ball control on every season form',()=>{const forms=C.filter(f=>f.name==='Peter Crouch');assert.ok(forms.length>0);for(const f of forms){assert.equal(f.trait,'Tall, Wiry, And Yet Silky Smooth');assert.ok(f.contact>=82);assert.equal(f.stats[3],90);assert.equal(f.stats[5],40);assert.ok(f.feat.includes('The Robot'));assert.equal(f.rarity,5)}assert.ok(C.filter(f=>f.trait).every(f=>f.name==='Peter Crouch'))});

test('1800 roster ceiling without League title requirement',()=>{const s=M.create(9,C);assert.equal(M.allowance(s),550);assert.equal(M.maxAllowance(s),1800);s.wins=250;assert.equal(s.league.titles,0);assert.equal(M.allowance(s),1800);s.wins=10000;assert.equal(M.allowance(s),1800);s.league.titles=100;assert.equal(M.maxAllowance(s),1800)});

function wagerSave(){const s=M.create(123,C);s.badges=[0,1,2,3];const base=C.find(f=>f.id===s.collection[0].form);for(let i=0;i<4;i++)s.collection.push({id:String(s.nextId++),form:base.id,shiny:false,xp:0});return {s,tier:base.rarity}}
test('offline auto wagers persist, settle by deadline and stop',()=>{let {s,tier}=wagerSave();const now=100000000;s=M.beginAutoWager(s,C,tier,now);assert.equal(s.autoWager.due,now+10000);const before=M.tick(s,C,now+9999);assert.equal(before.state,s);const restored=M.migrate(JSON.parse(JSON.stringify(s)));const a=M.tick(restored,C,now+30000,1);assert.equal(a.wagerCompleted,1);assert.equal(a.state.autoWager.battles,1);assert.ok(a.more||!a.state.autoWager.active);const b=M.tick(a.state,C,now+30000,64);assert.ok(b.state.autoWager.battles>=1&&b.state.autoWager.battles<=3);assert.equal(b.state.autoWager.battles,b.state.autoWager.wins+b.state.autoWager.losses+b.state.autoWager.draws);M.validate(b.state,C);const stopped=M.stopAutoWager(b.state);assert.equal(stopped.autoWager.due,0);assert.equal(M.tick(stopped,C,now+90000).wagerCompleted,0);assert.equal(M.migrate({...stopped,autoWager:undefined}).autoWager,null)});
test('auto wager exhaustion and offline cap, previous notices preserved',()=>{let {s,tier}=wagerSave();const now=200000000;s=M.beginAutoWager(s,C,tier,now);const first=s.collection[0];s.mergeNotices.push({seq:++s.noticeSeq,kind:'shiny-factory',form:first.form,shiny:true,received:first.id,slot:null});const a=M.tick(s,C,now+2*M.OFFLINE_MS,1);assert.equal(a.wagerCompleted,1);assert.equal(a.state.mergeNotices[0].seq,1);if(a.state.autoWager.active)assert.equal(a.state.autoWager.due,now+M.OFFLINE_MS+2*M.AUTO_WAGER_MS);const e=M.migrate(s);e.collection=e.collection.filter(b=>Object.values(e.lineup).includes(b.id));const b=M.tick(e,C,now+M.AUTO_WAGER_MS);assert.equal(b.wagerCompleted,0);assert.equal(b.state.autoWager.active,false);assert.equal(b.state.autoWager.due,0)});

test('retroactive title Shinies use a separate ledger; reload never duplicates rewards',()=>{
 let s=M.create(77,C);s.league.titles=245;s.league.rewardedTitles=245;delete s.league.shinyRewardedTitles;
 const original=s.collection.length,now=1000000,first=M.tick(s,C,now);
 assert.equal(first.rewardCount,100);assert.equal(first.more,true);assert.equal(first.state.league.shinyRewardedTitles,100);
 let next=M.migrate(JSON.parse(JSON.stringify(first.state))),second=M.tick(next,C,now);assert.equal(second.rewardCount,100);assert.equal(second.more,true);
 let last=M.tick(second.state,C,now);assert.equal(last.rewardCount,45);assert.equal(last.more,false);
 assert.equal(last.state.collection.length-original,245);assert.ok(last.state.collection.slice(original).every(b=>b.shiny&&!b.brilliant));
 assert.equal(last.state.league.rewardedTitles,245);assert.equal(last.state.league.shinyRewardedTitles,245);
 assert.equal(M.tick(M.migrate(JSON.parse(JSON.stringify(last.state))),C,now).rewardCount,0);
 const sold=last.state.collection.pop();assert.ok(sold.shiny);assert.equal(M.tick(last.state,C,now).rewardCount,0);
 assert.throws(()=>M.validate({...last.state,league:{...last.state.league,shinyRewardedTitles:246}},C),/shiny reward ledger/);
});
test('new League championships grant a bonus Shiny in manual and automatic modes',()=>{
 let s=M.create(99,C);s.badges=Array.from({length:8},(_,i)=>i);s.wins=250;
 const used=new Set();for(const slot of M.SLOTS){const f=C.find(x=>x.rarity===5&&x.pos.includes(slot)&&!used.has(x.person));assert.ok(f);used.add(f.person);const b={id:String(s.nextId++),form:f.id,shiny:true,xp:M.MAX_XP};s.collection.push(b);s.lineup[slot]=b.id}
 s.league.stage=M.LEAGUE.length-1;s.league.wins=20;s.league.titles=3;s.league.rewardedTitles=3;s.league.shinyRewardedTitles=3;M.validate(s,C);
 let winner=null,seed=0;
 for(;seed<100;seed++){const x=M.leagueBattle({...s,rng:seed},C);if(x.lastLeague.title){winner=x;break}}
 assert.ok(winner,'test team should win at least one match');
 function check(x){assert.equal(x.league.titles,4);assert.equal(x.league.shinyRewardedTitles,4);assert.equal(x.league.rewardedTitles,4);const prizes=x.lastLeague.prizes.filter(p=>p.guaranteedShiny);assert.equal(prizes.length,1);assert.equal(prizes[0].title,4);assert.equal(x.collection.find(b=>b.id===prizes[0].id).shiny,true);assert.ok(x.lastLeague.prizes.some(p=>!p.guaranteedShiny));}
 check(winner);
 const now=1000000,auto=M.beginLeagueIdle({...s,rng:seed},C,now),settled=M.tick(auto,C,now+M.LEAGUE_BATTLE_MS);
 assert.equal(settled.leagueCompleted,1);check(settled.state);assert.equal(settled.rewardCount,settled.state.lastLeague.prizes.length);
});
