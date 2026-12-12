/* FootMon rules engine v1. Deterministic actions; no network, no paid currency. */
(function(root){
'use strict';
const SLOTS=['GK','RB','RCB','LCB','LB','CDM','CM','CAM','RW','LW','ST'];
const BAT=SLOTS.slice();
const RARITY=['Common','Uncommon','Rare','Hall Rare','Legendary','Mythical'];
const PRICES=[100,350,1500,8000,40000,100000];
const FLOORS=[25,40,60,70,80,100],CHALLENGERS=3,STAGES=4;
const SHINY_COUNTS=[1,2,3,4,5,6],BRILLIANT_COST_BONUS=40,MAX_ABILITY=140;
const MERGE_COUNTS=[5,10,15,20,25,30],SELL_BP=[20,60,250,1000,3000,10000];
const PACK_WEIGHTS=[[985000,13000,1800,180,19,1],[0,980000,18000,1800,190,10],[0,0,970000,28000,1900,100],[0,0,0,970000,29000,1000],[0,0,0,0,990000,10000],[0,0,0,0,0,1000000]];
const GYMS=[
 {name:'Sunday League Gym',theme:'balanced',cap:550,reward:0},
 {name:'Speed Gym',theme:'speed',cap:580,reward:1},
 {name:'Tackling Gym',theme:'defense',cap:620,reward:1},
 {name:'Finishing Gym',theme:'power',cap:660,reward:2},
 {name:'Goalkeeping Gym',theme:'pitch',cap:700,reward:2},
 {name:'Heritage Gym',theme:'history',cap:750,reward:3},
 {name:'Legends Gym',theme:'legend',cap:810,reward:4},
 {name:'Mythical Gym',theme:'myth',cap:900,reward:5},
 {name:'Dribbling Gym',theme:'contact',cap:940,reward:4,firstBP:2000},
 {name:'Counterattack Gym',theme:'speed',cap:990,reward:4,firstBP:2500},
 {name:'Shot Stopper Gym',theme:'pitch',cap:1040,reward:4,firstBP:3000},
 {name:'Clean Sheet Gym',theme:'defense',cap:1090,reward:4,firstBP:3500},
 {name:'Golden Boot Gym',theme:'power',cap:1140,reward:4,firstBP:4000},
 {name:'Player of the Year Gym',theme:'myth',cap:1190,reward:5,firstBP:4500},
 {name:'Treble Gym',theme:'contact',cap:1240,reward:5,firstBP:5000},
 {name:'World XI Gym',theme:'legend',cap:1290,reward:5,firstBP:5500},
 {name:'Dynasty Gym',theme:'history',cap:1340,reward:5,firstBP:6000},
 {name:'Immortals Gym',theme:'myth',cap:1390,reward:5,firstBP:6500},
 {name:'Pantheon Gym',theme:'myth',cap:1440,reward:5,firstBP:7000},
 {name:'Celestial Gym',theme:'myth',cap:1490,reward:5,firstBP:7500}
];
const RUN_SECONDS=[25,27,29,31,34,36,38,40,42,44,46,48,50,52,54,56,58,60,62,64];
const ORIGINAL_GYMS=8,BASE_MAX_ALLOWANCE=1800,MAX_ALLOWANCE=1800,ALLOWANCE_TITLES=0;
const LEAGUE_AUTO_WINS=20, LEAGUE_BATTLE_MS=10000;
const TITLE_INTERVALS=[1,3,7,14,28,84],LEGACY_TITLE_INTERVALS=[1,10,25,50,100,300];
const WAGER_UPGRADE=[.30,.27,.24,.20,.15,0];
const OFFLINE_MS=86400000;
const MAX_LEVEL=1000;
const SHINY_FACTORY_COST=1000000, SHINY_FACTORY_MS=86400000;
const SHINY_FACTORY_WEIGHTS=[300000,200000,150000,130000,120000,100000];
const MAX_GYM_LEVEL=100;
const GYM_UPGRADE_COST=[0,10000,25000,50000,100000,250000,500000,1000000,2000000,5000000,...Array.from({length:MAX_GYM_LEVEL-10},(_,i)=>5500000+i*500000)];
const FACTORY_UPGRADE_COST=[25000,100000,350000,1000000,3000000,10000000];
const FACTORY_MS=[120000,300000,900000,2700000,10800000,43200000];
function xpForLevel(level){const n=level-1;return 20*n+n*(n-1)/2}
const MAX_XP=xpForLevel(MAX_LEVEL);
function levelOf(b){let lo=1,hi=MAX_LEVEL;const xp=b.xp??0;while(lo<hi){const m=Math.ceil((lo+hi)/2);if(xpForLevel(m)<=xp)lo=m;else hi=m-1}return lo}
function trainingBonus(b){return Math.floor(levelOf(b)/100)}
const TRAINING_THRESHOLDS=new Set(Array.from({length:10},(_,i)=>xpForLevel((i+1)*100)));
function awardXP(s,result,batch=null){
 if(!batch){const played=new Set(result.participants||[]);for(const b of s.collection)if(played.has(b.id))b.xp=Math.min(MAX_XP,(b.xp??0)+1);return}
 for(const id of new Set(result.participants||[])){
  const b=batch.owned.get(id);if(!b)continue;
  const before=b.xp??0;b.xp=Math.min(MAX_XP,before+1);
  if(b.xp!==before&&TRAINING_THRESHOLDS.has(b.xp))batch.dirty=true;
 }
}
function emptyEstate(){return {level:0,defending:false,defenseDue:0,defenses:0,wins:0,losses:0,draws:0,earned:0,factoryLevel:0,factoryTier:0,producing:false,factoryDue:0,produced:0,lastProduced:null,shinyBuilt:false,shinyProducing:false,shinyDue:0,shinyProduced:0,lastShiny:null}}
function defenseDuration(e){return (121-clamp(e.level,1,MAX_GYM_LEVEL))*1000}
function factoryDuration(e){return FACTORY_MS[e.factoryTier]}
function leagueUnlocked(s){return Array.from({length:ORIGINAL_GYMS},(_,i)=>i).every(i=>s.badges.includes(i))}
function estateUnlocked(s){return (s.league?.titles??0)>0&&Array.from({length:ORIGINAL_GYMS},(_,i)=>i).every(i=>s.badges.includes(i))}

// Historical club-season XIs adapted to FootMon's fixed formation.
const LEAGUE=[
 {
  "name": "AS Monaco 2003–04",
  "year": 2004,
  "theme": "counterattack",
  "cap": 1540,
  "lineup": [
   "Flavio Roma",
   "Hugo Ibarra",
   "Sébastien Squillaci",
   "Gaël Givet",
   "Patrice Evra",
   "Akis Zikos",
   "Lucas Bernardi",
   "Édouard Cissé",
   "Ludovic Giuly",
   "Jérôme Rothen",
   "Fernando Morientes"
  ]
 },
 {
  "name": "FC Porto 2003–04",
  "year": 2004,
  "theme": "defense",
  "cap": 1560,
  "lineup": [
   "Vítor Baía",
   "Paulo Ferreira",
   "Jorge Costa",
   "Ricardo Carvalho",
   "Nuno Valente",
   "Costinha",
   "Maniche",
   "Deco",
   "Carlos Alberto",
   "Derlei",
   "Benni McCarthy"
  ]
 },
 {
  "name": "Celtic Lisbon Lions 1966–67",
  "year": 1967,
  "theme": "attack",
  "cap": 1580,
  "lineup": [
   "Ronnie Simpson",
   "Jim Craig",
   "Billy McNeill",
   "John Clark",
   "Tommy Gemmell",
   "Bertie Auld",
   "Bobby Murdoch",
   "Willie Wallace",
   "Jimmy Johnstone",
   "Bobby Lennox",
   "Stevie Chalmers"
  ]
 },
 {
  "name": "Borussia Dortmund 1996–97",
  "year": 1997,
  "theme": "defense",
  "cap": 1600,
  "lineup": [
   "Stefan Klos",
   "Stefan Reuter",
   "Jürgen Kohler",
   "Matthias Sammer",
   "Jörg Heinrich",
   "Paul Lambert",
   "Paulo Sousa",
   "Andreas Möller",
   "Lars Ricken",
   "Stéphane Chapuisat",
   "Karl-Heinz Riedle"
  ]
 },
 {
  "name": "Liverpool Istanbul 2004–05",
  "year": 2005,
  "theme": "history",
  "cap": 1620,
  "lineup": [
   "Jerzy Dudek",
   "Steve Finnan",
   "Jamie Carragher",
   "Sami Hyypiä",
   "John Arne Riise",
   "Dietmar Hamann",
   "Xabi Alonso",
   "Steven Gerrard",
   "Luis García",
   "Harry Kewell",
   "Milan Baroš"
  ]
 },
 {
  "name": "Juventus 1995–96",
  "year": 1996,
  "theme": "defense",
  "cap": 1640,
  "lineup": [
   "Angelo Peruzzi",
   "Moreno Torricelli",
   "Ciro Ferrara",
   "Pietro Vierchowod",
   "Gianluca Pessotto",
   "Didier Deschamps",
   "Paulo Sousa",
   "Antonio Conte",
   "Fabrizio Ravanelli",
   "Alessandro Del Piero",
   "Gianluca Vialli"
  ]
 },
 {
  "name": "Arsenal Invincibles 2003–04",
  "year": 2004,
  "theme": "speed",
  "cap": 1660,
  "lineup": [
   "Jens Lehmann",
   "Lauren",
   "Kolo Touré",
   "Sol Campbell",
   "Ashley Cole",
   "Gilberto Silva",
   "Patrick Vieira",
   "Dennis Bergkamp",
   "Freddie Ljungberg",
   "Robert Pirès",
   "Thierry Henry"
  ]
 },
 {
  "name": "Inter Milan Treble 2009–10",
  "year": 2010,
  "theme": "defense",
  "cap": 1680,
  "lineup": [
   "Júlio César",
   "Maicon",
   "Lúcio",
   "Walter Samuel",
   "Cristian Chivu",
   "Esteban Cambiasso",
   "Javier Zanetti",
   "Wesley Sneijder",
   "Samuel Eto'o",
   "Goran Pandev",
   "Diego Milito"
  ]
 },
 {
  "name": "Real Madrid Galácticos 2003–04",
  "year": 2004,
  "theme": "attack",
  "cap": 1700,
  "lineup": [
   "Iker Casillas",
   "Míchel Salgado",
   "Iván Helguera",
   "Francisco Pavón",
   "Roberto Carlos",
   "Guti",
   "David Beckham",
   "Zinedine Zidane",
   "Luís Figo",
   "Raúl",
   "Ronaldo Nazário"
  ]
 },
 {
  "name": "Manchester United Treble 1998–99",
  "year": 1999,
  "theme": "history",
  "cap": 1720,
  "lineup": [
   "Peter Schmeichel",
   "Gary Neville",
   "Jaap Stam",
   "Ronny Johnsen",
   "Denis Irwin",
   "Roy Keane",
   "Paul Scholes",
   "Dwight Yorke",
   "David Beckham",
   "Ryan Giggs",
   "Andy Cole"
  ]
 },
 {
  "name": "AC Milan 1988–89",
  "year": 1989,
  "theme": "defense",
  "cap": 1740,
  "lineup": [
   "Giovanni Galli",
   "Mauro Tassotti",
   "Alessandro Costacurta",
   "Franco Baresi",
   "Paolo Maldini",
   "Frank Rijkaard",
   "Carlo Ancelotti",
   "Ruud Gullit",
   "Roberto Donadoni",
   "Alberigo Evani",
   "Marco van Basten"
  ]
 },
 {
  "name": "Ajax Total Football 1971–72",
  "year": 1972,
  "theme": "history",
  "cap": 1760,
  "lineup": [
   "Heinz Stuy",
   "Wim Suurbier",
   "Barry Hulshoff",
   "Horst Blankenburg",
   "Ruud Krol",
   "Arie Haan",
   "Johan Neeskens",
   "Gerrie Mühren",
   "Sjaak Swart",
   "Piet Keizer",
   "Johan Cruyff"
  ]
 },
 {
  "name": "Bayern Munich Treble 2012–13",
  "year": 2013,
  "theme": "power",
  "cap": 1780,
  "lineup": [
   "Manuel Neuer",
   "Philipp Lahm",
   "Jérôme Boateng",
   "Dante",
   "David Alaba",
   "Javi Martínez",
   "Bastian Schweinsteiger",
   "Thomas Müller",
   "Arjen Robben",
   "Franck Ribéry",
   "Mario Mandžukić"
  ]
 },
 {
  "name": "Barcelona Sextuple 2008–09",
  "year": 2009,
  "theme": "contact",
  "cap": 1800,
  "lineup": [
   "Víctor Valdés",
   "Dani Alves",
   "Gerard Piqué",
   "Carles Puyol",
   "Éric Abidal",
   "Sergio Busquets",
   "Xavi",
   "Andrés Iniesta",
   "Lionel Messi",
   "Thierry Henry",
   "Samuel Eto'o"
  ]
 }
];
function leagueDuration(stage){return stage>=LEAGUE.length-3?0:LEAGUE_BATTLE_MS}
function leagueReward(stage,result){return result.won?750+100*stage:result.draw?75+10*stage:150+20*stage}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function assert(x,msg){if(!x)throw Error(msg)}
function random(s){s.rng=(s.rng+0x6D2B79F5)>>>0;let t=s.rng;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
const pick=(s,a)=>a[Math.min(a.length-1,Math.floor(random(s)*a.length))];
const indexes=new WeakMap();function index(catalog){if(!indexes.has(catalog))indexes.set(catalog,new Map(catalog.map(f=>[f.id,f])));return indexes.get(catalog)}
function maxAllowance(s){return MAX_ALLOWANCE}
function allowance(s){return Math.min(maxAllowance(s),550+Math.floor(s.wins/2)*10+20*s.badges.length)}
const qualities=new WeakMap();
function strength(f){if(qualities.has(f))return qualities.get(f);const q=positionAbility(f);qualities.set(f,q);return q;}
function baseCost(f){const q=strength(f);return f.rarity>=2?FLOORS[f.rarity]+Math.max(0,Math.round((q-45)*.9)):Math.max(FLOORS[f.rarity],Math.round(q*.85+5))}
function cost(f,b){return baseCost(f)+(b.brilliant?BRILLIANT_COST_BONUS:b.shiny?5:0)}
function gymStage(s,gym){return s.gymProgress?.[gym]??0}
function stageName(stage){return stage===CHALLENGERS?'Gym Leader':'Challenger '+(stage+1)}
function stageCap(gym,stage){return GYMS[gym].cap-[90,60,30,0][stage]}
function emptyIdle(){return {mode:'off',gym:0,due:0,battles:0,wins:0,earned:0,elapsed:0}}
function emptyLeagueIdle(){return {active:false,due:0,battles:0,wins:0,earned:0,elapsed:0,instantFinals:true}}
function migrate(s){const {history:obsoleteMatchHistory,...current}=s;const next=clone(current);if(next.autoWager===undefined)next.autoWager=null;const oldCampaign=!Array.isArray(next.gymProgress)||next.gymProgress.length===ORIGINAL_GYMS;if(oldCampaign){next.legacyTitleThrough=next.legacyTitleThrough??(next.league?.titles??0);if(!Array.isArray(next.gymProgress)){next.gymProgress=GYMS.map(()=>0);next.legacyRebalance=true}else next.gymProgress=next.gymProgress.concat(Array(GYMS.length-ORIGINAL_GYMS).fill(0));if(next.leagueIdle?.active&&!leagueUnlocked(next)){next.leagueIdle.active=false;next.leagueIdle.due=0}}if(!next.idle)next.idle=emptyIdle();if(!next.league)next.league={stage:0,titles:0,wins:0,losses:0};if(!next.inventoryHistory)next.inventoryHistory=[];if(!next.mergeNotices)next.mergeNotices=[];if(next.autoMergeCount===undefined)next.autoMergeCount=0;if(next.noticeSeq===undefined)next.noticeSeq=next.autoMergeCount;if(!next.fusionReserve)next.fusionReserve=Array(6).fill(false);next.estate={...emptyEstate(),...next.estate};if(!next.leagueIdle)next.leagueIdle=emptyLeagueIdle();else if(next.leagueIdle.instantFinals!==true){if(next.leagueIdle.active&&leagueDuration(next.league.stage)===0)next.leagueIdle.due=Math.max(0,next.leagueIdle.due-LEAGUE_BATTLE_MS);next.leagueIdle.instantFinals=true;}if(next.league.rewardedTitles===undefined)next.league.rewardedTitles=0;if(next.league.shinyRewardedTitles===undefined)next.league.shinyRewardedTitles=0;if(!next.lastLeague&&next.last?.league)next.lastLeague=clone(next.last);if(!next.lastGym&&next.last&&!next.last.league&&!next.last.wager)next.lastGym=clone(next.last);if(!next.lastWager&&next.last?.wager)next.lastWager=clone(next.last);return next}
function qualityWeight(f,min){return Math.exp(-(5-min)*.012*Math.max(0,strength(f)-35))}
function weightedPick(s,items,weight){let r=random(s)*items.reduce((a,x)=>a+weight(x),0);for(const x of items){r-=weight(x);if(r<0)return x}return items.at(-1)}
function affordablePool(catalog,slots,used,budget,shinyReserve,filter){
 const reserve=new Set(used);let suffix=0;
 const candidates=catalog.filter(filter);
 for(const slot of slots.slice(1).reverse()){
  let best=null;
  for(const f of candidates)if(f.pos.includes(slot)&&!reserve.has(f.person)&&(!best||baseCost(f)<baseCost(best)))best=f;
  assert(best,'Missing affordable roster reserve at '+slot);reserve.add(best.person);suffix+=baseCost(best)+shinyReserve;
 }
 const current=candidates.filter(f=>f.pos.includes(slots[0])&&!reserve.has(f.person)&&baseCost(f)+shinyReserve<=budget-suffix);
 assert(current.length,'Cannot construct a roster under its allowance');return current;
}
function abilityBand(v){return v<30?'red':v<50?'yellow':v<70?'green':v<=100?'blue':'white'}
function trainedRating(v,b){return (b.brilliant?Math.max(120,v+30):clamp(v+(b.shiny?5:0),1,100))+trainingBonus(b)}
function attributes(f,b){return f.stats.map(v=>trainedRating(v,b))}
function pitchStats(f,b){return f.pitch.map(v=>trainedRating(v,b))}
function create(seed,catalog){
 const s={version:1,autoWager:null,estate:emptyEstate(),inventoryHistory:[],mergeNotices:[],autoMergeCount:0,noticeSeq:0,fusionReserve:Array(6).fill(false),idle:emptyIdle(),leagueIdle:emptyLeagueIdle(),league:{stage:0,titles:0,wins:0,losses:0,rewardedTitles:0,shinyRewardedTitles:0},rng:Number(seed)>>>0,bp:0,wins:0,losses:0,badges:[],gymProgress:GYMS.map(()=>0),collection:[],lineup:{},order:BAT.slice(),nextId:1,last:null,starter:true};
 const selected=new Set();let spent=0;
 for(let i=0;i<SLOTS.length;i++){
  const slot=SLOTS[i],pool=affordablePool(catalog,SLOTS.slice(i),selected,550-spent,5,f=>true),f=drawForm(s,pool,0),b=grant(s,f);
  selected.add(f.person);s.lineup[slot]=b.id;spent+=cost(f,b);
 }
 validate(s,catalog);return s;
}
function drawForm(s,pool,min){
 const eligible=pool.filter(f=>f.rarity>=min);assert(eligible.length,'No available bobbleheads in this pack');
 const tiers=[];for(let i=min;i<6;i++)if(eligible.some(f=>f.rarity===i))tiers.push(i);
 const t=weightedPick(s,tiers,i=>PACK_WEIGHTS[min][i]);
 const groups=new Map();for(const f of eligible)if(f.rarity===t){if(!groups.has(f.person))groups.set(f.person,[]);groups.get(f.person).push(f)}
 return weightedPick(s,pick(s,[...groups.values()]),f=>qualityWeight(f,min));
}
const SHINY_DENOMINATOR=300;
function grant(s,f){const b={id:String(s.nextId++),form:f.id,shiny:random(s)<1/SHINY_DENOMINATOR,xp:0};s.collection.push(b);return b}
function validate(s,catalog,allowEmpty=false,allowOverCap=false){
 assert(s&&s.version===1&&Number.isInteger(s.rng)&&s.rng>=0&&s.rng<=4294967295,'Invalid save version or seed');
 assert(Number.isSafeInteger(s.bp)&&s.bp>=0&&Number.isInteger(s.wins)&&s.wins>=0&&Number.isInteger(s.losses)&&s.losses>=0,'Invalid progression');
 assert(Array.isArray(s.collection)&&Array.isArray(s.badges),'Invalid collection');
 assert(new Set(s.badges).size===s.badges.length&&s.badges.every(i=>Number.isInteger(i)&&i>=0&&i<GYMS.length),'Invalid badges');
 assert(!s.gymProgress||(Array.isArray(s.gymProgress)&&s.gymProgress.length===GYMS.length&&s.gymProgress.every(x=>Number.isInteger(x)&&x>=0&&x<STAGES)),'Invalid gym progression');
 if(s.idle){const i=s.idle;assert(['off','highest','farm','single'].includes(i.mode)&&Number.isInteger(i.gym)&&i.gym>=0&&i.gym<GYMS.length&&['due','battles','wins','earned','elapsed'].every(k=>Number.isSafeInteger(i[k])&&i[k]>=0),'Invalid idle state')}
 if(s.league)assert(Number.isInteger(s.league.stage)&&s.league.stage>=0&&s.league.stage<LEAGUE.length&&['titles','wins','losses'].every(k=>Number.isSafeInteger(s.league[k])&&s.league[k]>=0),'Invalid League state');
 if(s.leagueIdle){const i=s.leagueIdle;assert(typeof i.active==='boolean'&&['due','battles','wins','earned','elapsed'].every(k=>Number.isSafeInteger(i[k])&&i[k]>=0),'Invalid League timer');if(i.active)assert(s.league.wins>=LEAGUE_AUTO_WINS&&leagueUnlocked(s)&&(i.due>0||leagueDuration(s.league.stage)===0),'League automation locked')}
 if(s.autoWager!=null){const a=s.autoWager;assert(typeof a.active==='boolean'&&Number.isInteger(a.tier)&&a.tier>=0&&a.tier<6&&['due','battles','wins','losses','draws','shinies'].every(k=>Number.isSafeInteger(a[k])&&a[k]>=0)&&a.wins+a.losses+a.draws===a.battles&&(!a.active?a.due===0:a.due>0&&s.badges.length>=4),'Invalid auto wager state')}
 if(s.league?.rewardedTitles!==undefined)assert(Number.isSafeInteger(s.league.rewardedTitles)&&s.league.rewardedTitles>=0&&s.league.rewardedTitles<=s.league.titles,'Invalid title reward ledger');
 if(s.league?.shinyRewardedTitles!==undefined)assert(Number.isSafeInteger(s.league.shinyRewardedTitles)&&s.league.shinyRewardedTitles>=0&&s.league.shinyRewardedTitles<=s.league.titles,'Invalid League shiny reward ledger');
 if(s.estate){
  const e=s.estate;
  assert(['level','defenseDue','defenses','wins','losses','draws','earned','factoryLevel','factoryTier','factoryDue','produced','shinyDue','shinyProduced'].every(k=>Number.isSafeInteger(e[k])&&e[k]>=0),'Invalid gym estate');
  assert(e.level<=MAX_GYM_LEVEL&&e.factoryLevel<=6&&e.factoryTier<Math.max(1,e.factoryLevel)&&typeof e.defending==='boolean'&&typeof e.producing==='boolean'&&typeof e.shinyBuilt==='boolean'&&typeof e.shinyProducing==='boolean','Invalid facility level');
  assert(e.wins+e.losses+e.draws===e.defenses&&(!e.level||estateUnlocked(s))&&(!e.factoryLevel||e.level>0)&&(!e.shinyBuilt||e.level>0),'Invalid estate record');
  assert((!e.defending||e.level>0&&e.defenseDue>0)&&(!e.producing||e.factoryLevel>0&&e.factoryDue>0)&&(!e.shinyProducing||e.shinyBuilt&&e.shinyDue>0),'Invalid estate timer');
 }
 if(s.fusionReserve)assert(Array.isArray(s.fusionReserve)&&s.fusionReserve.length===6&&s.fusionReserve.every(x=>typeof x==='boolean'),'Invalid fusion reserve');
 if(s.autoMergeCount!==undefined)assert(Number.isSafeInteger(s.autoMergeCount)&&s.autoMergeCount>=0,'Invalid merge count');
 if(s.noticeSeq!==undefined)assert(Number.isSafeInteger(s.noticeSeq)&&s.noticeSeq>=(s.autoMergeCount??0),'Invalid reward notice sequence');
 if(s.mergeNotices)assert(Array.isArray(s.mergeNotices)&&s.mergeNotices.every((n,i)=>Number.isSafeInteger(n.seq)&&n.seq>0&&n.seq<=(s.noticeSeq??s.autoMergeCount)&&(!i||n.seq>s.mergeNotices[i-1].seq)&&typeof n.form==='string'&&index(catalog).has(n.form)&&typeof n.shiny==='boolean'&&typeof n.received==='string'&&((n.kind==='shiny-factory'||n.kind==='wager-shiny')?n.shiny===true&&n.slot===null:(n.kind===undefined||n.kind==='merge'||n.kind==='shiny-fusion')&&Number.isInteger(n.fromTier)&&n.fromTier>=0&&n.fromTier<6&&(n.slot===null||SLOTS.includes(n.slot)))),'Invalid reward notifications');
 const forms=index(catalog),owned=new Map();
 for(const b of s.collection){assert(!owned.has(b.id)&&forms.has(b.form)&&typeof b.shiny==='boolean'&&/^\d+$/.test(b.id),'Invalid owned bobblehead');assert(b.brilliant===undefined||typeof b.brilliant==='boolean'&&(!b.brilliant||b.shiny&&forms.get(b.form).rarity===5),'Invalid Brilliant variant');assert(Number.isSafeInteger(b.xp??0)&&(b.xp??0)>=0&&(b.xp??0)<=MAX_XP,'Invalid bobblehead XP');owned.set(b.id,b)}
 assert(Number.isInteger(s.nextId)&&s.nextId>Math.max(0,...s.collection.map(x=>Number(x.id))),'Invalid inventory ID');
 assert(s.order.length===BAT.length&&new Set(s.order).size===BAT.length&&s.order.every(x=>BAT.includes(x)),'Invalid slot order');
 let sum=0;const identities=new Set(),ids=new Set();
 for(const slot of SLOTS){const id=s.lineup[slot];if(!id&&allowEmpty)continue;const b=owned.get(id);assert(b,'Missing '+slot);const f=forms.get(b.form);assert(f.pos.includes(slot),'Ineligible '+slot);assert(!ids.has(id)&&!identities.has(f.person),'Duplicate player identity');ids.add(id);identities.add(f.person);sum+=cost(f,b)}
 if(!allowOverCap)assert(sum<=allowance(s),'Team exceeds roster allowance; reduce lineup cost before battling');
 return sum;
}
function clone(s){return JSON.parse(JSON.stringify(s))}
function rebalanceLegacy(s,catalog){
 assert(s.legacyRebalance===true,'Legacy roster adjustment is unavailable');
 assert(validate(s,catalog,false,true)>allowance(s),'Lineup is already legal');
 const next=migrate(s),forms=index(catalog);
 // Preserve collection and reuse the cheapest eligible owned figures where possible.
 // Only if that cannot form a legal team, supply inexpensive common replacement figures.
 function build(allowNew){
  const picks={},ids=new Set(),people=new Set();let spent=0;
  for(const slot of SLOTS.slice().reverse()){
   const owned=next.collection.filter(b=>!ids.has(b.id)&&!people.has(forms.get(b.form).person)&&forms.get(b.form).pos.includes(slot)).sort((a,b)=>cost(forms.get(a.form),a)-cost(forms.get(b.form),b)||Number(a.id)-Number(b.id));
   let best=owned[0],f=best?forms.get(best.form):null,price=best?cost(f,best):Infinity;
   if(allowNew){for(const x of catalog)if(x.rarity===0&&true&&x.pos.includes(slot)&&!people.has(x.person)&&baseCost(x)<price){best=null;f=x;price=baseCost(x)}}
   if(!f)return null;people.add(f.person);if(best)ids.add(best.id);spent+=price;picks[slot]={b:best,f};
  }
  return spent<=allowance(next)?picks:null;
 }
 const picks=build(false)||build(true);assert(picks,'Cannot construct replacement roster');
 for(const slot of SLOTS){let {b,f}=picks[slot];if(!b){b={id:String(next.nextId++),form:f.id,shiny:false};next.collection.push(b)}next.lineup[slot]=b.id}
 next.legacyRebalance=false;validate(next,catalog);return next;
}
const PACK_QUANTITIES=[1,10,100,1000];
function openPacks(s,catalog,tier,quantity){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Unknown pack');
 assert(PACK_QUANTITIES.includes(quantity),'Invalid pack quantity');
 const price=PRICES[tier]*quantity;
 assert(s.bp>=price,'Not enough BP');
 const next=migrate(s),groups=Array.from({length:6},()=>new Map());
 // Prepare the same tier/identity/season distribution once for the whole purchase.
 for(const f of catalog)if(f.rarity>=tier){
  const g=groups[f.rarity];if(!g.has(f.person))g.set(f.person,[]);g.get(f.person).push(f);
 }
 const tiers=[],pools=groups.map(g=>[...g.values()]);
 for(let i=tier;i<6;i++)if(pools[i].length)tiers.push(i);
 assert(tiers.length,'No available bobbleheads in this pack');
 const bobbles=[];
 next.bp-=price;
 for(let i=0;i<quantity;i++){
  const t=weightedPick(next,tiers,j=>PACK_WEIGHTS[tier][j]);
  const f=weightedPick(next,pick(next,pools[t]),x=>qualityWeight(x,tier));
  bobbles.push(grant(next,f));
 }
 validate(next,catalog,false,true);
 return {state:next,bobbles,price};
}
function openPack(s,catalog,tier){
 const r=openPacks(s,catalog,tier,1);
 return {state:r.state,bobble:r.bobbles[0]};
}
// Bulk purchases are atomic and retain the same automatic merge rules.
// Consolidate only newly generated merge notices; prior notices stay queued.
function openBulkPacks(s,catalog,tier,quantity){
 assert(quantity!==1,'Use single pack purchase');
 const opened=openPacks(s,catalog,tier,quantity);
 const shinies=opened.bobbles.filter(b=>b.shiny).map(b=>({...b}));
 let next=opened.state,mergeCount=0,more;
 const previousSeq=next.noticeSeq;
 do{
  const r=settleAutoMerges(next,catalog,256);
  next=r.state;mergeCount+=r.count;more=r.more;
 }while(more);
 const notices=next.mergeNotices.filter(n=>n.seq>previousSeq);
 const mergeShinies=notices.filter(n=>n.shiny).map(n=>({id:n.received,form:n.form,shiny:true,brilliant:!!n.brilliant,xp:next.collection.find(b=>b.id===n.received)?.xp??0}));
 const lineupChanges=notices.filter(n=>n.slot).length;
 next.mergeNotices=next.mergeNotices.filter(n=>n.seq<=previousSeq);
 validate(next,catalog,false,true);
 return {state:next,quantity,price:opened.price,shinies,mergeShinies,mergeCount,lineupChanges};
}
function duplicateCandidates(s,catalog,tier,protectedId=null){
 const forms=index(catalog),active=new Set(Object.values(s.lineup)),groups=new Map();
 for(const b of s.collection){const f=forms.get(b.form);if(f.rarity!==tier)continue;if(!groups.has(f.person))groups.set(f.person,[]);groups.get(f.person).push(b)}
 const result=[];
 for(const items of groups.values()){
  const keep=items.filter(b=>active.has(b.id)||b.shiny||b.id===protectedId);
  const eligible=items.filter(b=>!active.has(b.id)&&!b.shiny&&b.id!==protectedId).sort((a,b)=>strength(forms.get(a.form))+trainingBonus(a)-strength(forms.get(b.form))-trainingBonus(b)||Number(a.id)-Number(b.id));
  // When there is no protected copy, retain the strongest normal season.
  if(!keep.length)eligible.pop();
  result.push(...eligible);
 }
 return result.sort((a,b)=>strength(forms.get(a.form))-strength(forms.get(b.form))||Number(a.id)-Number(b.id));
}
function mergePreview(s,catalog,tier,targetId=null){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Unknown merge tier');
 if(tier===5){
  const target=s.collection.find(b=>b.id===targetId);
  assert(target&&!target.shiny&&index(catalog).get(target.form).rarity===5,'Choose a normal Mythical to upgrade');
  assert(!Object.values(s.lineup).includes(targetId),'Remove target from active lineup first');
 }
 return duplicateCandidates(s,catalog,tier,targetId).slice(0,MERGE_COUNTS[tier]);
}
function mergeBobbleheads(s,catalog,tier,ids,targetId=null){
 const preview=mergePreview(s,catalog,tier,targetId),n=MERGE_COUNTS[tier];
 assert(Array.isArray(ids)&&ids.length===n&&new Set(ids).size===n,'Incorrect number of duplicates');
 assert(preview.length===n&&preview.every(b=>ids.includes(b.id)),'Duplicate selection changed; review again');
 const next=migrate(s),consumed=new Set(ids);next.collection=next.collection.filter(b=>!consumed.has(b.id));
 let bobble;
 if(tier===5){bobble=next.collection.find(b=>b.id===targetId);bobble.shiny=true}
 else{const pool=catalog.filter(f=>f.rarity===tier+1);assert(pool.length,'No next-tier figures');bobble=grant(next,drawForm(next,pool,tier+1))}
 next.inventoryHistory.unshift({kind:tier===5?'shiny-upgrade':'merge',tier,consumed:ids.slice(),received:bobble.id,form:bobble.form});
 next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);return {state:next,bobble};
}
// Automatic merges preserve all Shinies, trained reserves, and one identity copy.
function autoCandidates(s,catalog,tier,allowActive=false,targetId=null){
 const forms=index(catalog),active=new Set(Object.values(s.lineup)),groups=new Map();
 const score=b=>strength(forms.get(b.form))+trainingBonus(b);
 const cmp=(a,b)=>score(a)-score(b)||(a.xp??0)-(b.xp??0)||Number(a.id)-Number(b.id);
 for(const b of s.collection){const f=forms.get(b.form);if(f.rarity!==tier)continue;if(!groups.has(f.person))groups.set(f.person,[]);groups.get(f.person).push(b)}
 const result=[];
 for(const items of groups.values()){
  const eligible=items.filter(b=>!b.shiny&&b.id!==targetId&&(active.has(b.id)?allowActive:(b.xp??0)===0)).sort(cmp);
  if(eligible.length===items.length)eligible.pop();
  result.push(...eligible);
 }
 return result.sort(cmp);
}
function planAutoMerge(s,catalog,tier){
 if(s.fusionReserve?.[tier])return null;
 const forms=index(catalog),slots=new Map(Object.entries(s.lineup).map(([slot,id])=>[id,slot])),n=MERGE_COUNTS[tier];
 if(tier===5){
  const pool=autoCandidates(s,catalog,5,false);if(pool.length<n)return null;
  const total=validate(s,catalog,false,true);
  const targets=s.collection.filter(b=>forms.get(b.form).rarity===5&&!b.shiny&&(!slots.has(b.id)||total+5<=allowance(s)))
   .sort((a,b)=>Number(slots.has(b.id))-Number(slots.has(a.id))||strength(forms.get(b.form))+trainingBonus(b)-strength(forms.get(a.form))-trainingBonus(a)||(b.xp??0)-(a.xp??0)||Number(a.id)-Number(b.id));
  for(const target of targets){
   const copies=autoCandidates(s,catalog,5,false,target.id).slice(0,n);
   if(copies.length===n)return {tier,copies,target,slot:slots.get(target.id)||null,pool:null};
  }
  return null;
 }
 const candidates=autoCandidates(s,catalog,tier,true);
 if(candidates.length<n)return null;
 // At most one active slot is replaced by the one upgraded reward.
 const selected=[];let active=null;
 for(const b of candidates){if(slots.has(b.id)){if(active)continue;active=b}selected.push(b);if(selected.length===n)break}
 if(selected.length===n&&active){
  const slot=slots.get(active.id),remaining=new Set();
  for(const b of s.collection)if(slots.has(b.id)&&b.id!==active.id)remaining.add(forms.get(b.form).person);
  const budget=allowance(s)-validate(s,catalog,false,true)+cost(forms.get(active.form),active);
  const pool=catalog.filter(f=>f.rarity===tier+1&&f.pos.includes(slot)&&!remaining.has(f.person)&&baseCost(f)+5<=budget);
  if(pool.length)return {tier,copies:selected,target:null,slot,pool};
 }
 const spare=autoCandidates(s,catalog,tier,false).slice(0,n);
 return spare.length===n?{tier,copies:spare,target:null,slot:null,pool:null}:null;
}
function settleAutoMerges(s,catalog,limit=32){
 assert(Number.isInteger(limit)&&limit>0&&limit<=256,'Invalid merge batch');
 let next=s,count=0;
 // Avoid copying the save when no merge is eligible.
 while(count<limit){
  let plan=null;for(let tier=0;tier<6&&!plan;tier++)plan=planAutoMerge(next,catalog,tier);
  if(!plan)break;
  if(!count)next=migrate(s);
  const {tier,copies,target,slot,pool}=plan,ids=copies.map(b=>b.id),consumed=new Set(ids);
  next.collection=next.collection.filter(b=>!consumed.has(b.id));
  let bobble;
  if(tier===5){bobble=next.collection.find(b=>b.id===target.id);bobble.shiny=true}
  else {bobble=grant(next,pool?drawForm(next,pool,tier+1):exactTierDraw(next,catalog,tier+1));if(slot)next.lineup[slot]=bobble.id}
  next.autoMergeCount++;const notice={seq:++next.noticeSeq,kind:'merge',fromTier:tier,form:bobble.form,shiny:bobble.shiny,received:bobble.id,slot};
  next.mergeNotices.push(notice);
  next.inventoryHistory.unshift({kind:tier===5?'auto-shiny-upgrade':'auto-merge',tier,consumed:ids,received:bobble.id,form:bobble.form,slot});
  next.inventoryHistory=next.inventoryHistory.slice(0,100);
  validate(next,catalog,false,true);count++;
 }
 return {state:count?next:s,count,more:count===limit};
}
function setFusionReserve(s,catalog,tier,enabled){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6&&typeof enabled==='boolean','Invalid fusion reserve');
 const next=migrate(s);next.fusionReserve[tier]=enabled;validate(next,catalog,false,true);return next;
}
function shinyFusionPlan(s,catalog,tier){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Unknown fusion tier');
 const forms=index(catalog),slots=new Map(Object.entries(s.lineup).map(([k,id])=>[id,k])),need=SHINY_COUNTS[tier],normalNeed=MERGE_COUNTS[tier]-need;
 const shiny=s.collection.filter(b=>b.shiny&&!b.brilliant&&forms.get(b.form).rarity===tier).sort((a,b)=>Number(slots.has(a.id))-Number(slots.has(b.id))||(a.xp??0)-(b.xp??0)||strength(forms.get(a.form))-strength(forms.get(b.form))||Number(a.id)-Number(b.id));
 const selected=[];let active=null;
 for(const b of shiny){if(slots.has(b.id)){if(active)continue;active=b}selected.push(b);if(selected.length===need)break}
 // Count remaining copies after selecting Shiny ingredients; retain one normal copy of each identity when needed.
 const chosen=new Set(selected.map(b=>b.id)),remaining=s.collection.filter(b=>!chosen.has(b.id)),view={...s,collection:remaining};
 const normals=autoCandidates(view,catalog,tier,false).slice(0,normalNeed);
 const slot=active?slots.get(active.id):null;
 let pool=null;
 if(slot){
  const used=new Set(s.collection.filter(b=>slots.has(b.id)&&b.id!==active.id).map(b=>forms.get(b.form).person));
  const budget=allowance(s)-validate(s,catalog,false,true)+cost(forms.get(active.form),active);
  const targetTier=Math.min(5,tier+1),bonus=tier===5?BRILLIANT_COST_BONUS:5;
  pool=catalog.filter(f=>f.rarity===targetTier&&f.pos.includes(slot)&&!used.has(f.person)&&baseCost(f)+bonus<=budget);
 }
 return {tier,shiny:selected,normals,slot,pool,ready:selected.length===need&&normals.length===normalNeed&&(!slot||pool.length>0),need,normalNeed};
}
function shinyFusion(s,catalog,tier,ids){
 const plan=shinyFusionPlan(s,catalog,tier);
 assert(plan.ready,'Insufficient ingredients or no legal active replacement');
 const expected=[...plan.shiny,...plan.normals].map(b=>b.id);
 assert(Array.isArray(ids)&&ids.length===expected.length&&new Set(ids).size===ids.length&&expected.every(id=>ids.includes(id)),'Ingredients changed; review fusion again');
 const next=migrate(s),consumed=new Set(ids);
 next.collection=next.collection.filter(b=>!consumed.has(b.id));
 const targetTier=Math.min(5,tier+1),f=plan.pool?drawForm(next,plan.pool,targetTier):exactTierDraw(next,catalog,targetTier),bobble=grant(next,f);
 bobble.shiny=true;if(tier===5)bobble.brilliant=true;
 if(plan.slot)next.lineup[plan.slot]=bobble.id;
 next.mergeNotices.push({seq:++next.noticeSeq,kind:'shiny-fusion',fromTier:tier,form:bobble.form,shiny:true,brilliant:!!bobble.brilliant,received:bobble.id,slot:plan.slot});
 next.inventoryHistory.unshift({kind:tier===5?'brilliant-fusion':'shiny-fusion',tier,consumed:ids.slice(),received:bobble.id,form:bobble.form,slot:plan.slot});next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);return {state:next,bobble};
}
function acknowledgeMerge(s,catalog,seq){
 assert(s.mergeNotices?.[0]?.seq===seq,'Merge notification already acknowledged or out of order');
 const next=migrate(s);next.mergeNotices.shift();validate(next,catalog,false,true);return next;
}
function sellPrice(f,b){return SELL_BP[f.rarity]*(b.brilliant?20:b.shiny?2:1)}
function sellBobblehead(s,catalog,id){
 const b=s.collection.find(x=>x.id===id);assert(b,'Bobblehead no longer owned');
 assert(!Object.values(s.lineup).includes(id),'Cannot sell active lineup member');
 const next=migrate(s),amount=sellPrice(index(catalog).get(b.form),b);
 next.collection=next.collection.filter(x=>x.id!==id);next.bp+=amount;
 next.inventoryHistory.unshift({kind:'sale',id,form:b.form,bp:amount});
 next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);return {state:next,amount};
}
// Page sales are limited to the exact rendered owned-copy IDs.
function pageSalePlan(s,catalog,ids){
 assert(Array.isArray(ids)&&ids.length<=20&&new Set(ids).size===ids.length,'Invalid collection page');
 const owned=new Map(s.collection.map(b=>[b.id,b])),active=new Set(Object.values(s.lineup)),forms=index(catalog);
 const items=[];let amount=0,protectedCount=0,missing=0;
 for(const id of ids){
  const b=owned.get(id);
  if(!b){missing++;continue}
  if(active.has(id)||b.shiny||b.brilliant){protectedCount++;continue}
  const bp=sellPrice(forms.get(b.form),b);
  items.push({id,form:b.form,bp});amount+=bp;
 }
 return {items,amount,protectedCount,missing};
}
function sellPage(s,catalog,ids){
 const plan=pageSalePlan(s,catalog,ids);
 assert(!plan.missing,'Collection page changed; refresh before selling');
 assert(plan.items.length,'No eligible players on this page');
 const next=migrate(s),sold=new Set(plan.items.map(b=>b.id));
 next.collection=next.collection.filter(b=>!sold.has(b.id));
 next.bp+=plan.amount;
 for(const item of plan.items)next.inventoryHistory.unshift({kind:'sale',...item});
 next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);
 return {state:next,amount:plan.amount,count:plan.items.length,protectedCount:plan.protectedCount};
}
// Whole-rarity sales deliberately ignore display filters and pagination.
function raritySalePlan(s,catalog,tier){
 assert(Number.isInteger(tier)&&tier>=0&&tier<RARITY.length,'Invalid sale rarity');
 const active=new Set(Object.values(s.lineup)),forms=index(catalog),items=[];
 let amount=0,protectedCount=0;
 for(const b of s.collection){
  const f=forms.get(b.form);if(f.rarity!==tier)continue;
  if(active.has(b.id)||b.shiny||b.brilliant){protectedCount++;continue}
  const bp=sellPrice(f,b);items.push({id:b.id,form:b.form,bp});amount+=bp;
 }
 return {items,amount,protectedCount};
}
function sellRarity(s,catalog,tier){
 const plan=raritySalePlan(s,catalog,tier);
 assert(plan.items.length,'No eligible players of this rarity');
 const next=migrate(s),sold=new Set(plan.items.map(b=>b.id));
 next.collection=next.collection.filter(b=>!sold.has(b.id));next.bp+=plan.amount;
 // Preserve the same most-recent-first bounded sale history as individual sales.
 next.inventoryHistory=plan.items.slice(-100).reverse().map(item=>({kind:'sale',...item})).concat(next.inventoryHistory).slice(0,100);
 validate(next,catalog,false,true);
 return {state:next,amount:plan.amount,count:plan.items.length,protectedCount:plan.protectedCount};
}
function assign(s,catalog,slot,id){
 assert(SLOTS.includes(slot),'Invalid position');const next=migrate(s);next.lineup[slot]=id;const before=validate(s,catalog,false,true),after=validate(next,catalog,false,true);assert(after<=allowance(next)||after<before,'Team exceeds roster allowance; choose a lower-cost replacement');return next;
}
function setOrder(s,catalog,order){const next=migrate(s);next.order=order.slice();validate(next,catalog,false,true);return next}
const POSITION_SLOTS=SLOTS.filter(x=>x!=='GK');
function ownedPlayer(f,b){return {...f,owned:b.id,shiny:b.shiny,brilliant:!!b.brilliant,stats:attributes(f,b),pitch:pitchStats(f,b),contact:trainedRating(f.contact,b),cost:cost(f,b)}}
function team(s,catalog){
 const forms=index(catalog),owned=new Map(s.collection.map(b=>[b.id,b]));
 return Object.fromEntries(SLOTS.map(slot=>{const b=owned.get(s.lineup[slot]);return [slot,ownedPlayer(forms.get(b.form),b)]}))
}
// Position-player ability uses the hitting/fielding component, not pitching grades or rarity.
function positionAbility(f){
 if(f.pos.includes('GK'))return f.pitch.reduce((x,y)=>x+y,0)/4;
 const a=f.stats,role=f.role||'CM',w=['CB','RB','LB','CDM'].includes(role)?[.14,.08,.36,.06,.18,.12,.06]:['ST','CF','RW','LW'].includes(role)?[.10,.18,.05,.30,.10,.12,.15]:[.12,.13,.12,.12,.25,.08,.18];
 return w.reduce((sum,v,i)=>sum+v*(i===6?f.contact:a[i]),0);
}
function benchCandidates(s,catalog,excludedId=null){
 const forms=index(catalog),active=new Set(Object.values(s.lineup)),people=new Set(s.collection.filter(b=>active.has(b.id)).map(b=>forms.get(b.form).person));
 const result=Object.fromEntries(POSITION_SLOTS.map(slot=>[slot,[]]));
 const ranked=[];
 for(const b of s.collection){
  const f=forms.get(b.form);
  if(active.has(b.id)||b.id===excludedId||people.has(f.person)||!POSITION_SLOTS.some(slot=>f.pos.includes(slot)))continue;
  const player=ownedPlayer(f,b);ranked.push({player,ability:positionAbility(player)});
 }
 ranked.sort((a,b)=>b.ability-a.ability||Number(a.player.owned)-Number(b.player.owned));
 // With nine slots, only the best nine distinct identities per slot can be
 // needed in an optimal assignment. Keep the best eligible form per identity.
 const n=POSITION_SLOTS.length,choices=POSITION_SLOTS.map(()=>new Map()),identities=new Set();
 for(const {player,ability} of ranked)for(let i=0;i<n;i++){
  const row=choices[i];
  if(row.size>=n||!player.pos.includes(POSITION_SLOTS[i])||row.has(player.person))continue;
  row.set(player.person,{player,ability});identities.add(player.person);
 }
 // Rectangular Hungarian assignment: maximize covered slots first, then total
 // effective ability. Dummy columns allow empty slots when reserves are scarce.
 const ids=[...identities],m=ids.length+n;
 const weight=choices.map(row=>Array.from({length:m},(_,j)=>{
  if(j>=ids.length)return 0;
  const entry=row.get(ids[j]);return entry?-(10000+entry.ability):10000;
 }));
 const u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;
  const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{
   used[j0]=true;const i0=p[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){
    const cur=weight[i0-1][j-1]-u[i0]-v[j];
    if(cur<min[j]){min[j]=cur;way[j]=j0}
    if(min[j]<delta){delta=min[j];j1=j}
   }
   for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta}else min[j]-=delta;
   j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0!==0);
 }
 for(let j=1;j<=ids.length;j++)if(p[j]){
  const i=p[j]-1,entry=choices[i].get(ids[j-1]);
  if(entry)result[POSITION_SLOTS[i]].push(entry.player);
 }
 return result;
}
// No lineup edit or merge occurs inside a tick. Rebuild only on grants or rating milestones.
function batchRoster(s,catalog,batch){
 if(!batch)return {ours:team(s,catalog),bench:benchCandidates(s,catalog)};
 if(batch.dirty||batch.size!==s.collection.length){
  batch.owned=new Map(s.collection.map(b=>[b.id,b]));
  batch.ours=team(s,catalog);batch.bench=benchCandidates(s,catalog);
  batch.size=s.collection.length;batch.dirty=false;
 }
 return batch;
}
function positionFatigueLimit(p){return 5+p.stats[0]/20}
function positionFatigue(p,work){return Math.min(22,Math.max(0,work-positionFatigueLimit(p)*.65)*3)}
function fatiguedPositionPlayer(p,work){
 const penalty=positionFatigue(p,work);
 if(!penalty)return p;
 return {...p,contact:Math.max(1,p.contact-penalty),stats:p.stats.map((v,i)=>i===0?v:Math.max(1,v-penalty))};
}
function themeScore(f,theme){return theme==='contact'?f.contact:theme==='speed'?f.stats[5]:theme==='defense'?f.stats[2]:theme==='power'?f.stats[3]:theme==='pitch'?(f.pos.includes('GK')?f.pitch[1]:f.stats[2]):theme==='history'?f.rarity*15:theme==='legend'||theme==='myth'?f.rarity*20:50}
const opponentCache=new WeakMap();
function opponent(s,catalog,gym,stage=CHALLENGERS){
 if(!opponentCache.has(catalog))opponentCache.set(catalog,new Map());const cache=opponentCache.get(catalog),key=gym+':'+stage;if(cache.has(key))return cache.get(key);
 const spec=gym>=GYMS.length?LEAGUE[gym-GYMS.length]:GYMS[gym],chosen=new Set(),out={};let spent=0;const cap=gym>=GYMS.length?spec.cap:stageCap(gym,stage);
 if(gym>=GYMS.length){
  for(let i=0;i<SLOTS.length;i++){
   const slot=SLOTS[i],name=spec.lineup[i],f=catalog.find(x=>x.name===name&&x.year===spec.year);assert(f,'Missing historical League player: '+name+' '+spec.year);
   // Adapt historical formations for this opponent only; collectible eligibility is unchanged.
   out[slot]={...f,pos:f.pos.includes(slot)?f.pos:[...f.pos,slot],cost:baseCost(f),shiny:false};spent+=baseCost(f);
  }
  assert(spent<=cap,'Historical League XI exceeds roster allowance: '+spec.name);
 }else{
 const draw={rng:(0x42b1f37d+Math.imul(gym+1,0x9e3779b9)+Math.imul(stage+1,0x85ebca6b))>>>0};
 for(let i=0;i<SLOTS.length;i++){
  const slot=SLOTS[i],pool=affordablePool(catalog,SLOTS.slice(i),chosen,cap-spent,0,f=>true);
  let f=pick(draw,pool),best=-Infinity;const share=(cap-spent)/(SLOTS.length-i);
  for(let j=0;j<(gym>=GYMS.length?220:gym>=ORIGINAL_GYMS?100:40);j++){const x=pick(draw,pool),v=strength(x)*(gym>=GYMS.length?1.2:gym>=ORIGINAL_GYMS?0.85:.55)+themeScore(x,spec.theme)*.25+random(draw)*12-Math.max(0,baseCost(x)-share)*.5;if(v>best){best=v;f=x}}
  chosen.add(f.person);spent+=baseCost(f);out[slot]={...f,cost:baseCost(f),shiny:false};
 }
 }
 // Later opponents use trained and upgraded variants, paying the same roster costs as players.
 if(gym>=ORIGINAL_GYMS){
  const leagueStage=gym-GYMS.length,advanced=leagueStage>=0,rank=advanced?leagueStage: gym-ORIGINAL_GYMS;
  const training=advanced?Math.min(10,5+Math.floor(rank/2)):Math.floor((rank*4+stage)/9);
  let brilliant=advanced?Math.max(0,Math.floor((rank-3)/2)):0,shiny=advanced?Math.min(11,5+rank):Math.floor((rank*4+stage)/8);
  const ordered=SLOTS.slice().sort((a,b)=>out[b].rarity-out[a].rarity||strength(out[b])-strength(out[a]));
  for(const slot of ordered){
   const f=out[slot],b={shiny:false,brilliant:false,xp:xpForLevel(training?training*100:1)};
   if(brilliant&&f.rarity===5&&spent+BRILLIANT_COST_BONUS<=cap){b.shiny=true;b.brilliant=true;brilliant--;spent+=BRILLIANT_COST_BONUS}
   else if(shiny&&spent+5<=cap){b.shiny=true;shiny--;spent+=5}
   out[slot]={...f,shiny:b.shiny,brilliant:b.brilliant,cost:cost(f,b),stats:attributes(f,b),pitch:pitchStats(f,b),contact:trainedRating(f.contact,b)};
  }
 }
 cache.set(key,out);return out;
}
function play(s,home,away,orders=[BAT,BAT],maxInnings=18,homeBench={}){
 const teams=[{...away},{...home}],score=[0,0],shots=[0,0],logs=[],participants=new Set(),substitutions=[],entered=new Set(SLOTS.map(k=>home[k].person)),replaced=new Set();
 const emit=(minute,msg)=>logs.push(minute+"' · "+msg+" · "+score[0]+"–"+score[1]);
 const participate=p=>{if(p.owned)participants.add(p.owned)};
 for(const t of teams)for(const p of Object.values(t))participate(p);
 const fatigue=(p,minute,fresh)=>Math.max(0,minute-fresh-(35+p.stats[0]*.45))*.22;
 const fresh=[{},{}];for(const k of SLOTS){fresh[0][k]=0;fresh[1][k]=0}
 const mean=(t,keys,fn)=>keys.reduce((sum,k)=>sum+fn(t[k],k),0)/keys.length;
 const midfield=['CDM','CM','CAM'],defense=['RB','RCB','LCB','LB','CDM'],attack=['LW','RW','ST','CAM','CM'];
 let minutes=90,penalties=null;
 function phase(minute){
  if([60,65,70,75,80].includes(minute)&&substitutions.length<5){
   const ranked=POSITION_SLOTS.filter(k=>!replaced.has(k)).sort((a,b)=>fatigue(teams[1][b],minute,fresh[1][b])-fatigue(teams[1][a],minute,fresh[1][a]));
   for(const k of ranked){const p=teams[1][k],incoming=(homeBench[k]||[]).find(x=>!entered.has(x.person));
    if(incoming&&(fatigue(p,minute,fresh[1][k])>=2||positionAbility(incoming)>positionAbility(p))){
     teams[1][k]=incoming;fresh[1][k]=minute;entered.add(incoming.person);replaced.add(k);participate(incoming);
     substitutions.push({minute,slot:k,out:p.owned,in:incoming.owned});emit(minute,incoming.name+' replaces '+p.name);break;
    }
   }
  }
  for(const side of random(s)<.5?[0,1]:[1,0]){
   const own=teams[side],opp=teams[1-side],v=(p,k,i,which)=>p.stats[i]-fatigue(p,minute,fresh[which][k]);
   const build=mean(own,midfield,(p,k)=>.55*v(p,k,4,side)+.45*p.contact);
   const press=mean(opp,midfield,(p,k)=>.6*v(p,k,2,1-side)+.4*v(p,k,4,1-side));
   const forward=mean(own,attack,(p,k)=>.55*v(p,k,1,side)+.45*v(p,k,5,side));
   const block=mean(opp,defense,(p,k)=>.8*v(p,k,2,1-side)+.2*v(p,k,5,1-side));
   if(random(s)>=clamp(.34+(build-press)*.003+(forward-block)*.0025,.08,.75))continue;
   const slot=weightedPick(s,attack,k=>Math.max(8,own[k].stats[3])*(k==='ST'?2.4:k==='LW'||k==='RW'?1.5:1));
   const p=own[slot],keeper=opp.GK,save=keeper.pitch.reduce((a,b)=>a+b,0)/4,finish=.66*v(p,slot,3,side)+.34*p.contact;
   const aerial=p.trait==='Tall, Wiry, And Yet Silky Smooth'&&random(s)<.25, effectiveFinish=finish+(aerial?8:0);
   shots[side]++;
   if(random(s)<clamp( .22+(effectiveFinish-save)*.004+(forward-block)*.0015,.035,.68)){score[side]++;emit(minute,'GOAL! '+p.name+(aerial?' (header)':'')+(p.feat&&p.name==='Peter Crouch'?' does the Robot!':''));}
   else emit(minute,random(s)<.56?keeper.name+' saves from '+p.name:p.name+' shoots wide');
  }
 }
 for(let minute=5;minute<=90;minute+=5){phase(minute);if(minute===45)emit(minute,'Half-time')}
 if(maxInnings>9&&score[0]===score[1]){
  minutes=120;emit(90,'Extra time');for(let minute=95;minute<=120;minute+=5)phase(minute);
  if(score[0]===score[1]){
   const kicks=[0,0];for(let i=0;i<5;i++)for(let side=0;side<2;side++){
    const p=teams[side][['ST','CAM','CM','LW','RW'][i]],keeper=teams[1-side].GK;
    if(random(s)<clamp(.72+(p.stats[3]-keeper.pitch[0])*.002,.4,.92))kicks[side]++;
   }
   for(let i=0;i<20&&kicks[0]===kicks[1];i++)for(let side=0;side<2;side++)if(random(s)<.72)kicks[side]++;
   if(kicks[0]===kicks[1])kicks[random(s)<.5?0:1]++;
   penalties=kicks;emit(120,'Penalty shootout '+kicks[0]+'–'+kicks[1]+' (match score)');
  }
 }
 emit(minutes,'Full time');
 const won=penalties?penalties[1]>penalties[0]:score[1]>score[0],draw=!penalties&&score[0]===score[1];
 return {away:score[0],home:score[1],minutes,penalties,shots,logs,participants:[...participants],substitutions,won,draw};
}
function gymPool(catalog,gym){return catalog}
function recordGymResult(next,catalog,gym,result,stage,teamCost){
 let reward=0,prize=null,cleared=false,firstClear=false;
 if(result.won){
  next.wins++;
  if(stage===CHALLENGERS){
   cleared=true;firstClear=!next.badges.includes(gym);next.gymProgress[gym]=0;
   reward=80+gym*25+Math.min(100,result.home*5)+Math.max(0,stageCap(gym,stage)-teamCost);
   if(gym>=ORIGINAL_GYMS)reward+=100*(gym-ORIGINAL_GYMS+1);
   if(firstClear){next.badges.push(gym);reward+=GYMS[gym].firstBP??0;prize=grant(next,drawForm(next,gymPool(catalog,gym),GYMS[gym].reward))}
  }else{next.gymProgress[gym]=stage+1;reward=40+gym*12+Math.min(60,result.home*3)+40*Math.max(0,gym-ORIGINAL_GYMS+1)}
 }else if(!result.draw){next.losses++;reward=15+Math.min(40,result.home*4)}
 else reward=25;
 next.bp+=reward;return {reward,prize:prize?.id||null,cleared,firstClear};
}
function battle(s,catalog,gym){return resolveGym(s,catalog,gym,null)}
function resolveGym(s,catalog,gym,batch){
 assert(Number.isInteger(gym)&&gym>=0&&gym<GYMS.length,'Unknown gym');
 assert(gym===0||s.badges.includes(gym-1),'Defeat the previous gym first');const teamCost=batch?batch.teamCost:validate(s,catalog);
 const next=batch?s:migrate(s),stage=gymStage(next,gym),{ours,bench}=batchRoster(next,catalog,batch),theirs=opponent(next,catalog,gym,stage);
 const result=play(next,ours,theirs,[BAT,next.order],18,bench),progression=recordGymResult(next,catalog,gym,result,stage,teamCost);awardXP(next,result,batch);
 next.last={...result,gym,stage,...progression,opponent:Object.fromEntries(SLOTS.map(k=>[k,{name:theirs[k].name,year:theirs[k].year}]))};
 next.lastGym=clone(next.last);
 
 if(!batch)validate(next,catalog);return next;
}
function highestGym(s){let g=0;while(g<GYMS.length-1&&s.badges.includes(g))g++;return g}
function stageDuration(gym,stage){
 const total=RUN_SECONDS[gym]*1000;
 // 20%, 20%, 25%, 35%: all four durations sum exactly to the advertised run time.
 return Math.round([total*.2,total*.2,total*.25,total*.35][stage]);
}
function idleGym(s){return s.idle.mode==='highest'?highestGym(s):s.idle.gym}
function beginIdle(s,catalog,mode,gym,now){
 assert(['highest','farm','single'].includes(mode),'Invalid auto mode');assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');validate(s,catalog);
 const next=migrate(s);if(mode==='highest')gym=highestGym(next);
 assert(Number.isInteger(gym)&&gym>=0&&gym<=highestGym(next),'Gym locked');
 if(mode==='farm')assert(next.badges.includes(gym),'Clear this gym before farming');
 next.idle={...emptyIdle(),mode,gym,due:now+stageDuration(gym,gymStage(next,gym))};return next;
}
function stopIdle(s){const next=migrate(s);next.idle.mode='off';next.idle.due=0;return next}
function restartIdle(s,now){const next=migrate(s);if(next.idle.mode!=='off'){const gym=idleGym(next);next.idle.due=now+stageDuration(gym,gymStage(next,gym))}if(next.leagueIdle.active)next.leagueIdle.due=now+leagueDuration(next.league.stage);if(next.estate.defending)next.estate.defenseDue=now+defenseDuration(next.estate);return next}
function beginLeagueIdle(s,catalog,now){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');validate(s,catalog);
 assert(leagueUnlocked(s)&&s.league.wins>=LEAGUE_AUTO_WINS,'Win 20 League matches to unlock automation');
 const next=migrate(s);if(next.leagueIdle.active)return next;
 next.leagueIdle={...emptyLeagueIdle(),active:true,due:now+leagueDuration(next.league.stage)};return next;
}
function stopLeagueIdle(s){const next=migrate(s);next.leagueIdle.active=false;next.leagueIdle.due=0;return next}
function stopAllIdle(s){const next=stopAutoWager(stopLeagueIdle(stopIdle(s)),'Stopped');next.estate.defending=false;next.estate.defenseDue=0;next.estate.producing=false;next.estate.factoryDue=0;next.estate.shinyProducing=false;next.estate.shinyDue=0;return next}
function titleRewardTiers(title,legacy=false){assert(Number.isSafeInteger(title)&&title>0,'Invalid title');return (legacy?LEGACY_TITLE_INTERVALS:TITLE_INTERVALS).map((n,t)=>title%n===0?t:-1).filter(t=>t>=0)}
const tierGroups=new WeakMap();
function exactTierDraw(s,catalog,tier){
 if(!tierGroups.has(catalog)){
  const maps=Array.from({length:6},()=>new Map());
  for(const f of catalog){const m=maps[f.rarity];if(!m.has(f.person))m.set(f.person,[]);m.get(f.person).push(f)}
  tierGroups.set(catalog,maps.map(m=>[...m.values()]));
 }
 const groups=tierGroups.get(catalog)[tier];assert(groups.length,'Missing exact rarity');
 return weightedPick(s,pick(s,groups),f=>qualityWeight(f,tier));
}
function grantLeagueShinies(next,catalog,limit=100){
 const prizes=[];
 next.league.shinyRewardedTitles??=0;
 for(let count=0;next.league.shinyRewardedTitles<next.league.titles&&count<limit;count++){
  const title=next.league.shinyRewardedTitles+1;
  const tier=weightedPick(next,[0,1,2,3,4,5],t=>SHINY_FACTORY_WEIGHTS[t]);
  const b=grant(next,exactTierDraw(next,catalog,tier));b.shiny=true;
  next.league.shinyRewardedTitles=title;
  prizes.push({id:b.id,tier,title,guaranteedShiny:true});
 }
 if(prizes.length){next.inventoryHistory.unshift({kind:'league-title-shinies',from:prizes[0].title,to:prizes.at(-1).title,received:prizes.map(p=>p.id)});next.inventoryHistory=next.inventoryHistory.slice(0,100)}
 return prizes;
}
function grantTitleRewards(next,catalog,limit=100){
 const prizes=[];
 for(let count=0;next.league.rewardedTitles<next.league.titles&&count<limit;count++){
  const title=++next.league.rewardedTitles;
  for(const tier of titleRewardTiers(title,title<=(next.legacyTitleThrough??0))){
   const b=grant(next,exactTierDraw(next,catalog,tier));
   prizes.push({id:b.id,tier,title});
  }
 }
 if(prizes.length){
  next.inventoryHistory.unshift({kind:'league-title-rewards',from:prizes[0].title,to:prizes.at(-1).title,received:prizes.map(p=>p.id)});
  next.inventoryHistory=next.inventoryHistory.slice(0,100);
 }
 return prizes.concat(grantLeagueShinies(next,catalog,limit));
}
function estateCommand(s,catalog,action,now,tier=0){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');assert(estateUnlocked(s),'Win the League before opening your gym');
 const next=migrate(s),e=next.estate;
 function pay(bp){assert(next.bp>=bp,'Not enough BP');next.bp-=bp}
 if(action==='open'){assert(!e.level,'Gym already open');validate(next,catalog);e.level=1;e.defending=true;e.defenseDue=now+defenseDuration(e)}
 else{assert(e.level>0,'Open your gym first');
  if(action==='upgrade-gym'){assert(e.level<MAX_GYM_LEVEL,'Gym fully upgraded');pay(GYM_UPGRADE_COST[e.level]);e.level++;if(e.defending)e.defenseDue=now+defenseDuration(e)}
  else if(action==='defend'){validate(next,catalog);if(!e.defending){e.defending=true;e.defenseDue=now+defenseDuration(e)}}
  else if(action==='pause-defense'){e.defending=false;e.defenseDue=0}
  else if(action==='upgrade-factory'){assert(e.factoryLevel<6,'Factory fully upgraded');pay(FACTORY_UPGRADE_COST[e.factoryLevel]);e.factoryLevel++;if(e.factoryLevel===1){e.factoryTier=0;e.producing=true;e.factoryDue=now+factoryDuration(e)}}
  else if(action==='set-tier'){assert(Number.isInteger(tier)&&tier>=0&&tier<e.factoryLevel,'Factory tier locked');if(e.factoryTier!==tier){e.factoryTier=tier;if(e.producing)e.factoryDue=now+factoryDuration(e)}}
  else if(action==='produce'){assert(e.factoryLevel>0,'Build factory first');if(!e.producing){e.producing=true;e.factoryDue=now+factoryDuration(e)}}
  else if(action==='pause-factory'){e.producing=false;e.factoryDue=0}
  else if(action==='build-shiny'){assert(!e.shinyBuilt,'Shiny factory already built');pay(SHINY_FACTORY_COST);e.shinyBuilt=true;e.shinyProducing=true;e.shinyDue=now+SHINY_FACTORY_MS}
  else if(action==='resume-shiny'){assert(e.shinyBuilt,'Build Shiny factory first');if(!e.shinyProducing){e.shinyProducing=true;e.shinyDue=now+SHINY_FACTORY_MS}}
  else if(action==='pause-shiny'){e.shinyProducing=false;e.shinyDue=0}
  else throw Error('Unknown facility action');
 }
 validate(next,catalog,false,true);return next;
}
function defenseBattle(s,catalog){return resolveDefense(s,catalog,null)}
function resolveDefense(s,catalog,batch){
 const next=batch?s:migrate(s),e=next.estate;assert(e.level&&e.defending,'Gym defense inactive');if(!batch)validate(next,catalog);
 // A rotating set of actual AI rosters from advanced gyms and League champions.
 const ceiling=Math.min(GYMS.length+LEAGUE.length-1,5+Math.floor(e.level*0.6)),floor=Math.max(0,ceiling-3),g=floor+Math.floor(random(next)*(ceiling-floor+1)),stage=g>=GYMS.length?CHALLENGERS:Math.floor(random(next)*STAGES);
 const theirs=opponent(next,catalog,g,stage),{ours,bench}=batchRoster(next,catalog,batch),result=play(next,ours,theirs,[BAT,next.order],9,bench);
 awardXP(next,result,batch);e.defenses++;if(result.won)e.wins++;else if(result.draw)e.draws++;else e.losses++;
 const reward=(result.won?100:result.draw?50:25)*e.level;e.earned+=reward;next.bp+=reward;
 next.lastDefense={...result,estate:true,gym:g<GYMS.length?g:GYMS.length-1,challenger:g<GYMS.length?GYMS[g].name:LEAGUE[g-GYMS.length].name,reward,prize:null};
 if(!batch)validate(next,catalog);return next;
}
function produceBobblehead(next,catalog){
 const e=next.estate;assert(e.producing&&e.factoryLevel>e.factoryTier,'Factory inactive');
 const b=grant(next,exactTierDraw(next,catalog,e.factoryTier));e.produced++;e.lastProduced=b.id;
 next.inventoryHistory.unshift({kind:'factory',tier:e.factoryTier,received:b.id,form:b.form});next.inventoryHistory=next.inventoryHistory.slice(0,100);return b;
}
function produceShiny(next,catalog){
 const e=next.estate;assert(e.shinyBuilt&&e.shinyProducing,'Shiny factory inactive');
 const tier=weightedPick(next,[0,1,2,3,4,5],t=>SHINY_FACTORY_WEIGHTS[t]);
 const b=grant(next,exactTierDraw(next,catalog,tier));b.shiny=true;e.shinyProduced++;e.lastShiny=b.id;
 next.mergeNotices.push({seq:++next.noticeSeq,kind:'shiny-factory',form:b.form,shiny:true,received:b.id,slot:null});
 next.inventoryHistory.unshift({kind:'shiny-factory',tier,received:b.id,form:b.form});next.inventoryHistory=next.inventoryHistory.slice(0,100);return b;
}
// A future deadline beyond a day belongs to the old weekly cycle.
// Preserve progress, but never invent retroactive rewards for an unfinished cycle.
function repairShinyDeadline(s,now){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');
 const e=s.estate;
 if(!e?.shinyBuilt||!e.shinyProducing||!Number.isSafeInteger(e.shinyDue)||e.shinyDue<=now+SHINY_FACTORY_MS)return s;
 const next=clone(s);
 next.estate.shinyDue=Math.max(now,Math.min(now+SHINY_FACTORY_MS,e.shinyDue-6*86400000));
 return next;
}
function tick(s,catalog,now,maxBattles=64){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');
 s=repairShinyDeadline(s,now);
 if(s.leagueIdle?.active&&s.leagueIdle.instantFinals!==true)s=migrate(s);
 const pending=(s.league?.rewardedTitles??0)<(s.league?.titles??0)||(s.league?.shinyRewardedTitles??0)<(s.league?.titles??0),gymDue=s.idle?.mode!=='off'&&s.idle?.due<=now,leagueDue=s.leagueIdle?.active&&s.leagueIdle.due<=now,defenseDue=s.estate?.defending&&s.estate.defenseDue<=now,factoryDue=s.estate?.producing&&s.estate.factoryDue<=now,shinyDue=s.estate?.shinyProducing&&s.estate.shinyDue<=now,wagerDue=s.autoWager?.active&&s.autoWager.due<=now;
 if(!pending&&!gymDue&&!leagueDue&&!defenseDue&&!factoryDue&&!shinyDue&&!wagerDue)return {state:s,completed:0,gymCompleted:0,leagueCompleted:0,defenseCompleted:0,factoryCompleted:0,shinyCompleted:0,wagerCompleted:0,rewardCount:0,more:false};
 let next=migrate(s),completed=0,gymCompleted=0,leagueCompleted=0,defenseCompleted=0,factoryCompleted=0,shinyCompleted=0,wagerCompleted=0;
 const rewards=grantTitleRewards(next,catalog);let rewardCount=rewards.length;
 function result(more){return {state:next,completed,gymCompleted,leagueCompleted,defenseCompleted,factoryCompleted,shinyCompleted,wagerCompleted,rewardCount,more}}
 if(next.league.rewardedTitles<next.league.titles||next.league.shinyRewardedTitles<next.league.titles)return result(true);
 const teamCost=validate(next,catalog,false,true),batch={teamCost,dirty:true,size:-1};
 if(teamCost>allowance(next)){
  next=stopAutoWager(stopLeagueIdle(stopIdle(next)),'Lineup exceeds allowance');next.estate.defending=false;next.estate.defenseDue=0;
 }
 const cutoff=now-OFFLINE_MS;
 if(next.autoWager?.active&&next.autoWager.due<cutoff)next.autoWager.due=cutoff+AUTO_WAGER_MS;
 if(next.idle.mode!=='off'&&next.idle.due<cutoff)next.idle.due=cutoff+stageDuration(idleGym(next),gymStage(next,idleGym(next)));
 if(next.leagueIdle.active&&next.leagueIdle.due<cutoff)next.leagueIdle.due=cutoff+leagueDuration(next.league.stage);
 if(next.estate.defending&&next.estate.defenseDue<cutoff)next.estate.defenseDue=cutoff+defenseDuration(next.estate);
 if(next.estate.producing&&next.estate.factoryDue<cutoff)next.estate.factoryDue=cutoff+factoryDuration(next.estate);
 // Shiny production preserves the full saved deadline; overdue items settle in bounded batches.
 function deadlines(){return [next.idle.mode==='off'?Infinity:next.idle.due,next.leagueIdle.active?next.leagueIdle.due:Infinity,next.estate.defending?next.estate.defenseDue:Infinity,next.estate.producing?next.estate.factoryDue:Infinity,next.estate.shinyProducing?next.estate.shinyDue:Infinity,next.autoWager?.active?next.autoWager.due:Infinity]}
 while(completed<maxBattles){
  const ds=deadlines(),due=Math.min(...ds);if(due>now)break;
  // Stable priority at simultaneous deadlines: gym, League, defense, factory.
  switch(ds.indexOf(due)){
   case 0:{
    const i=next.idle,gym=idleGym(next),duration=stageDuration(gym,gymStage(next,gym));
    next=resolveGym(next,catalog,gym,batch);
    next.idle={...i,battles:i.battles+1,wins:i.wins+Number(next.last.won),earned:i.earned+next.last.reward,elapsed:i.elapsed+duration};gymCompleted++;
    if(i.mode==='single'){next.idle.mode='off';next.idle.due=0}
    else{const g=idleGym(next);next.idle.due=due+stageDuration(g,gymStage(next,g))}
    break;
   }
   case 1:{
    const i=next.leagueIdle,duration=leagueDuration(next.league.stage);next=resolveLeague(next,catalog,true,batch);rewardCount+=next.lastLeague.prizes?.length??0;
    next.leagueIdle={...i,due:due+leagueDuration(next.league.stage),battles:i.battles+1,wins:i.wins+Number(next.lastLeague.won),earned:i.earned+next.lastLeague.reward,elapsed:i.elapsed+duration};leagueCompleted++;break;
   }
   case 2:next=resolveDefense(next,catalog,batch);next.estate.defenseDue=due+defenseDuration(next.estate);defenseCompleted++;break;
   case 3:produceBobblehead(next,catalog);next.estate.factoryDue=due+factoryDuration(next.estate);factoryCompleted++;break;
   case 4:produceShiny(next,catalog);next.estate.shinyDue=due+SHINY_FACTORY_MS;shinyCompleted++;break;
   case 5:{
    const a=next.autoWager,r=autoWagerBatch(next,catalog,a.tier,1);next=r.state;
    const active=!r.exhausted&&r.battles>0;
    next.autoWager={...a,active,due:active?due+AUTO_WAGER_MS:0,battles:a.battles+r.battles,wins:a.wins+r.wins,losses:a.losses+r.losses,draws:a.draws+r.draws,shinies:a.shinies+r.shinies,reason:active?'':'No eligible duplicates remain'};
    wagerCompleted+=r.battles;batch.teamCost=validate(next,catalog,false,true);batch.dirty=true;break;
   }
  }
  completed++;
 }
 validate(next,catalog,false,true);return result(Math.min(...deadlines())<=now);
}
function leagueBattle(s,catalog,automatic=false){return resolveLeague(s,catalog,automatic,null)}
function resolveLeague(s,catalog,automatic,batch){
 assert(leagueUnlocked(s),'Earn the first '+ORIGINAL_GYMS+' gym badges to enter the FootMon League');
 if(!batch)validate(s,catalog);const next=batch?s:migrate(s);
 assert(automatic?next.leagueIdle.active&&next.league.wins>=LEAGUE_AUTO_WINS:!next.leagueIdle.active,'Stop League auto-challenge before a manual match');
 assert(next.league.rewardedTitles===next.league.titles&&next.league.shinyRewardedTitles===next.league.titles,'Claim pending title rewards first');
 const stage=next.league.stage,spec=LEAGUE[stage],theirs=opponent(next,catalog,GYMS.length+stage,CHALLENGERS),{ours,bench}=batchRoster(next,catalog,batch);
 const result=play(next,ours,theirs,[BAT,next.order],18,bench);awardXP(next,result,batch);let reward=leagueReward(stage,result),title=false,prizes=[];
 if(result.won){
  next.wins++;next.league.wins++;
  if(stage===LEAGUE.length-1){title=true;next.league.titles++;next.league.stage=0;if(next.league.titles===1)reward+=15000;prizes=grantTitleRewards(next,catalog)}else next.league.stage++;
 }else if(!result.draw){next.losses++;next.league.losses++}
 next.bp+=reward;next.last={...result,gym:GYMS.length-1,league:true,leagueStage:stage,champion:spec.name,reward,title,prize:null,prizes,opponent:Object.fromEntries(SLOTS.map(k=>[k,{name:theirs[k].name,year:theirs[k].year}]))};
 next.lastLeague=clone(next.last);
 if(!batch)validate(next,catalog);return next;
}
function wagerPrize(s,catalog,f){
 const compatible=x=>x.person!==f.person&&x.pos.some(p=>f.pos.includes(p));
 const upgrade=f.rarity<5&&random(s)<WAGER_UPGRADE[f.rarity];
 let tier=f.rarity+Number(upgrade),pool=catalog.filter(x=>x.rarity===tier&&compatible(x));
 if(!pool.length){tier=f.rarity;pool=catalog.filter(x=>x.rarity===tier&&compatible(x))}
 assert(pool.length,'No eligible wager reward');
 return grant(s,drawForm(s,pool,tier));
}
function wagerCandidates(s,catalog){
 const forms=index(catalog),used=new Set(Object.values(s.lineup)),counts=Array.from({length:6},()=>new Map());
 for(const b of s.collection){const f=forms.get(b.form),row=counts[f.rarity];for(const p of new Set(f.pos))row.set(p,(row.get(p)||0)+1)}
 return s.collection.filter(b=>{const f=forms.get(b.form);return !b.brilliant&&!used.has(b.id)&&f.pos.some(p=>(counts[f.rarity].get(p)||0)>1)});
}
// Random stakes must be spare copies of an identity still represented in the collection.
function randomWagerPools(s,catalog,eligible=wagerCandidates(s,catalog)){
 const pools=Array.from({length:6},()=>[]);
 if(s.badges.length<4)return pools;
 const forms=index(catalog),counts=new Map();
 for(const b of s.collection){const p=forms.get(b.form).person;counts.set(p,(counts.get(p)||0)+1)}
 for(const b of eligible){const f=forms.get(b.form);if(!b.shiny&&!b.brilliant&&counts.get(f.person)>1)pools[f.rarity].push(b)}
 return pools;
}
function randomWagerPlan(s,catalog,tier){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Invalid wager tier');
 const pool=randomWagerPools(s,catalog)[tier];
 if(!pool.length)return null;
 const rng={rng:s.rng},b=pick(rng,pool);
 return {id:b.id,tier,rng:rng.rng};
}
function repeatWagerPlan(s,catalog,previous=s.lastWager){
 if(!previous?.wager||s.badges.length<4||!Number.isInteger(previous.stakeTier)||previous.stakeTier<0||previous.stakeTier>=6)return null;
 const tier=previous.stakeTier,forms=index(catalog);
 if(!previous.lost){
  const retained=wagerCandidates(s,catalog).find(b=>b.id===previous.wager&&forms.get(b.form).rarity===tier);
  if(retained)return {id:retained.id,tier,rng:s.rng};
 }
 return randomWagerPlan(s,catalog,tier);
}
function randomWager(s,catalog,tier,expectedId){
 const plan=randomWagerPlan(s,catalog,tier);
 assert(plan,'No eligible duplicate of this rarity remains');
 assert(plan.id===expectedId,'Random stake changed; review it again');
 return wager({...s,rng:plan.rng},catalog,plan.id);
}
function repeatWager(s,catalog,expectedId){
 const plan=repeatWagerPlan(s,catalog);
 assert(plan,'No eligible duplicate of the original rarity remains');
 assert(plan.id===expectedId,'Repeat stake changed; review it again');
 return wager({...s,rng:plan.rng},catalog,plan.id);
}
// Saved scheduler: one wager per 10-second deadline, online or on return.
const AUTO_WAGER_MS=10000;
function beginAutoWager(s,catalog,tier,now){assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');validate(s,catalog);assert(!s.autoWager?.active,'Stop the current auto wager first');assert(randomWagerPlan(s,catalog,tier),'No eligible duplicate of this rarity remains');const next=migrate(s);next.autoWager={active:true,tier,due:now+AUTO_WAGER_MS,battles:0,wins:0,losses:0,draws:0,shinies:0,reason:''};return next}
function stopAutoWager(s,reason='Stopped'){const next=migrate(s);if(next.autoWager?.active)next.autoWager={...next.autoWager,active:false,due:0,reason};return next}
function autoWagerBatch(s,catalog,tier,limit=1){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Invalid wager tier');
 assert(Number.isInteger(limit)&&limit>=1&&limit<=8,'Invalid wager batch');
 assert(s.badges.length>=4,'Wager battles unlock after four gyms');
 let next=s,battles=0,wins=0,losses=0,draws=0,shinies=0,exhausted=false;
 while(battles<limit){
  const plan=randomWagerPlan(next,catalog,tier);
  if(!plan){exhausted=true;break}
  const priorSeq=next.noticeSeq??next.autoMergeCount??0;
  next=wager({...next,rng:plan.rng},catalog,plan.id);
  const result=next.lastWager;
  battles++;wins+=Number(result.won);draws+=Number(result.draw);losses+=Number(result.lost);
  const prize=next.collection.find(b=>b.id===result.prize);
  if(prize?.shiny)shinies++;
  let more;
  do{const merged=settleAutoMerges(next,catalog,256);next=merged.state;more=merged.more}while(more);
  // All rewards generated by automatic wagers are silent, including Shiny exchanges.
  const generated=next.mergeNotices.filter(n=>n.seq>priorSeq);
  shinies+=generated.filter(n=>n.shiny).length;
  next.mergeNotices=next.mergeNotices.filter(n=>n.seq<=priorSeq);
 }
 if(!exhausted)exhausted=!randomWagerPools(next,catalog)[tier].length;
 validate(next,catalog,false,true);
 return {state:next,battles,wins,losses,draws,shinies,exhausted};
}
function wager(s,catalog,id){
 assert(s.badges.length>=4,'Wager battles unlock after four gyms');
 const b=wagerCandidates(s,catalog).find(x=>x.id===id);assert(b,'Wager requires a spare and comparable replacement; active roster protected');
 validate(s,catalog);const next=migrate(s),f=index(catalog).get(b.form),gym=Math.min(next.badges.length-1,GYMS.length-1),ours=team(next,catalog),theirs=opponent(next,catalog,gym);
 const result=play(next,ours,theirs,[BAT,next.order],18,benchCandidates(next,catalog,id));awardXP(next,result);let prize=null;
 if(result.won){next.wins++;prize=wagerPrize(next,catalog,f)}
 else if(!result.draw){next.losses++;next.collection=next.collection.filter(x=>x.id!==id)}
 next.last={...result,gym,reward:0,prize:prize?.id||null,wager:id,stakeTier:f.rarity,upgraded:!!prize&&index(catalog).get(prize.form).rarity>f.rarity,lost:!result.won&&!result.draw,opponent:Object.fromEntries(SLOTS.map(k=>[k,{name:theirs[k].name,year:theirs[k].year}]))};
 next.lastWager=clone(next.last);
 validate(next,catalog);return next;
}
const api={leagueUnlocked,SHINY_DENOMINATOR,ORIGINAL_GYMS,BASE_MAX_ALLOWANCE,MAX_ALLOWANCE,ALLOWANCE_TITLES,leagueReward,SLOTS,BAT,RARITY,PRICES,GYMS,SHINY_COUNTS,BRILLIANT_COST_BONUS,MAX_ABILITY,setFusionReserve,shinyFusionPlan,shinyFusion,autoCandidates,planAutoMerge,settleAutoMerges,acknowledgeMerge,MAX_LEVEL,MAX_XP,abilityBand,trainedRating,SHINY_FACTORY_COST,SHINY_FACTORY_MS,SHINY_FACTORY_WEIGHTS,produceShiny,repairShinyDeadline,xpForLevel,levelOf,trainingBonus,awardXP,MAX_GYM_LEVEL,GYM_UPGRADE_COST,FACTORY_UPGRADE_COST,FACTORY_MS,estateUnlocked,maxAllowance,estateCommand,defenseDuration,factoryDuration,defenseBattle,produceBobblehead,TITLE_INTERVALS,WAGER_UPGRADE,LEAGUE_AUTO_WINS,LEAGUE_BATTLE_MS,leagueDuration,titleRewardTiers,grantTitleRewards,grantLeagueShinies,beginLeagueIdle,stopLeagueIdle,stopAllIdle,wagerPrize,MERGE_COUNTS,SELL_BP,duplicateCandidates,mergePreview,mergeBobbleheads,sellPrice,sellBobblehead,pageSalePlan,sellPage,raritySalePlan,sellRarity,RUN_SECONDS,LEAGUE,OFFLINE_MS,highestGym,stageDuration,idleGym,beginIdle,stopIdle,restartIdle,tick,leagueBattle,FLOORS,PACK_WEIGHTS,CHALLENGERS,STAGES,strength,baseCost,qualityWeight,gymStage,stageName,stageCap,migrate,rebalanceLegacy,recordGymResult,opponent,allowance,cost,attributes,pitchStats,index,create,validate,PACK_QUANTITIES,openPack,openPacks,openBulkPacks,assign,setOrder,team,positionAbility,benchCandidates,positionFatigueLimit,positionFatigue,play,battle,wagerCandidates,randomWagerPools,randomWagerPlan,repeatWagerPlan,randomWager,repeatWager,AUTO_WAGER_MS,beginAutoWager,stopAutoWager,autoWagerBatch,wager};
if(typeof module!=='undefined')module.exports=api;root.FootMon=api;
})(globalThis);
