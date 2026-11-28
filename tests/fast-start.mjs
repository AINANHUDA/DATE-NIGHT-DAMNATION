import assert from 'node:assert/strict';
import {selectStageAssets,queueChapter,chapterReady} from '../src/systems/StageAssets.js';
import {EventEmitter} from 'node:events';
const ids=['ainan','jennifer','maliha','mini-maliha'];
const cast=Object.fromEntries(ids.map(id=>[id,{texture:id+'-atlas'}]));
const m={images:['prologue-bg','forest-bg','harbor-bg','arena-bg','ending-bg','terrain-woods-ground','fx-solan-crescent',...ids.flatMap(id=>[id+'-portrait',id+'-cutin'])].map(key=>({key,url:key+'.webp'})),atlases:ids.map(id=>({key:id+'-atlas',textureURL:id+'.webp',atlasURL:id+'.json'})),audio:['music-date','music-woods','music-harbor','music-sanctuary','music-victory','ambient-woods','ambient-harbor','ambient-sanctuary','sfx-click','sfx-gate','sfx-slash','voice-prologue-0','voice-mini-0','voice-mini-nova','voice-final-0','voice-ending-0','voice-boss-storm','voice-clone','voice-hero-ultimate','final-battle','announcer-fight','announcer-ko'].map(key=>({key,url:key+'.ogg'}))};
const pick=(s,bg)=>selectStageAssets(m,cast,s,bg),keys=g=>[...g.images,...g.atlases,...g.audio].map(a=>a.key);
assert.deepEqual(keys(pick('title')),['prologue-bg','ainan-atlas','music-date','sfx-click','sfx-gate']);
const pro=keys(pick('story:prologue','prologue-bg'));assert(pro.includes('jennifer-atlas')&&pro.includes('maliha-atlas')&&pro.includes('voice-prologue-0')&&!pro.includes('voice-final-0')&&!pro.includes('mini-maliha-atlas'));
const mini=keys(pick('story:mini','arena-bg'));assert(mini.includes('voice-mini-0')&&!mini.includes('voice-mini-nova'));
const chase=keys(pick('chase'));assert(chase.includes('terrain-woods-ground')&&chase.includes('music-harbor')&&!chase.includes('final-battle')&&!chase.includes('maliha-atlas'));
const boss=keys(pick('boss:0'));assert(boss.includes('voice-mini-nova')&&boss.includes('jennifer-atlas')&&!boss.includes('voice-mini-0')&&!boss.includes('voice-boss-storm'));
assert(keys(pick('boss:1')).includes('voice-boss-storm'));assert(keys(pick('story:ending','ending-bg')).includes('voice-ending-0'));
class Obj extends EventEmitter{active=true;setScrollFactor(){return this}setDepth(){return this}setOrigin(){return this}setScale(){return this}setText(){return this}setInteractive(){return this}destroy(){this.active=false}}
const loaded=new Set(keys(pick('title'))),queued=[];const load=Object.assign(new EventEmitter(),{setPath(){},image(k){queued.push(k)},atlas(k){queued.push(k)},audio(k){queued.push(k)}});const scene={textures:{exists:k=>loaded.has(k)},cache:{audio:{exists:k=>loaded.has(k)}},load,events:new EventEmitter(),add:{rectangle:()=>new Obj(),text:()=>new Obj()},scene:{start(){}}};
queueChapter(scene,m,cast,'/assets/','story:prologue','prologue-bg');assert(queued.includes('jennifer-atlas')&&!queued.includes('ainan-atlas')&&!queued.includes('music-date'));load.emit('progress',.5);for(const k of queued)loaded.add(k);load.emit('complete');assert.equal(load.listenerCount('progress'),0);assert(chapterReady(scene));queued.length=0;queueChapter(scene,m,cast,'/assets/','story:prologue','prologue-bg');assert.equal(queued.length,0);loaded.delete('maliha-atlas');assert(!chapterReady(scene));assert(scene.dndLoadFailed);
console.log('PASS: minimal title assets, chapter isolation, cached-file reuse, loader cleanup, missing-art guard and story voice selection.');
