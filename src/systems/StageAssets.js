/** Scene-local downloads; the global Phaser caches retain completed assets. */
export function selectStageAssets(manifest, cast, stage, bg) {
 const isTitle=stage==='title', story=stage.startsWith('story:'), chapter=story?stage.slice(6):null;
 const actors=isTitle?['ainan']:stage==='chase'?['ainan','mini-maliha']:stage==='boss:0'?['ainan','mini-maliha','jennifer']:stage==='boss:1'?['ainan','maliha','jennifer']:chapter==='mini'?['ainan','mini-maliha']:['ainan','jennifer','maliha'];
 const textures=new Set(actors.map(id=>{if(!cast[id]?.texture)throw Error('Missing character registry: '+id);return cast[id].texture;}));
 const bgs=new Set(isTitle?['prologue-bg']:story?[bg]:stage==='chase'?['forest-bg','harbor-bg','prologue-bg']:stage==='boss:0'?['arena-bg']:['prologue-bg']);
 if([...bgs].some(key=>!manifest.images.some(a=>a.key===key)))throw Error('Missing background registry for '+stage);
 const image=a=>bgs.has(a.key)||(!isTitle&&(a.key.startsWith('fx-')||actors.some(id=>a.key===id+'-portrait'||a.key===id+'-cutin')||(stage==='chase'&&a.key.startsWith('terrain-'))));
 const audio=a=>{
  const k=a.key;
  if(isTitle)return ['music-date','sfx-click','sfx-gate'].includes(k);
  if(k.startsWith('sfx-'))return true;
  if(story)return k.startsWith('voice-'+chapter+'-')&&(new RegExp('^voice-'+chapter+'-\\d+$')).test(k)||k===(chapter==='prologue'?'music-date':chapter==='ending'?'music-victory':'music-sanctuary')||k===(chapter==='prologue'||chapter==='ending'?'ambient-woods':'ambient-sanctuary');
  if(stage==='chase')return ['music-woods','music-harbor','music-sanctuary','ambient-woods','ambient-harbor','ambient-sanctuary','voice-clone','voice-hero-ultimate'].includes(k);
  return ['final-battle','music-victory','announcer-fight','announcer-ko','voice-hero-ultimate'].includes(k)||(stage==='boss:0'?/^voice-mini-(?!\d)/.test(k):k.startsWith('voice-boss-'));
 };
 return {images:manifest.images.filter(image),atlases:manifest.atlases.filter(a=>textures.has(a.key)),audio:manifest.audio.filter(audio)};
}
export function queueChapter(scene,manifest,cast,base,stage,bg){
 scene.dndLoadFailed=false;
 const group=selectStageAssets(manifest,cast,stage,bg);scene.dndStageAssets=group;
 const images=group.images.filter(a=>!scene.textures.exists(a.key));
 const atlases=group.atlases.filter(a=>!scene.textures.exists(a.key));
 const audio=group.audio.filter(a=>!scene.cache.audio.exists(a.key));
 if(!images.length&&!atlases.length&&!audio.length)return;
 scene.load.setPath(base);scene.load.maxParallelDownloads=4;
 const w=1280,h=720;
 const fix=o=>o.setScrollFactor(0).setDepth(10000);
 const objects=[fix(scene.add.rectangle(w/2,h/2,w,h,0x10090d,1)),fix(scene.add.text(w/2,280,'Date Night Damnation',{fontFamily:'Georgia, serif',fontSize:'48px',color:'#ce5557'}).setOrigin(.5)),fix(scene.add.rectangle(w/2,390,520,14,0x38242a))];
 const label=fix(scene.add.text(w/2,338,'Preparing next chapter…',{fontFamily:'Georgia, serif',fontSize:'22px',color:'#e6cf9b'}).setOrigin(.5));
 const fill=fix(scene.add.rectangle(w/2-260,390,520,12,0xbd914f).setOrigin(0,.5).setScale(0,1));objects.push(label,fill);
 const progress=v=>{fill.setScale(v,1);label.setText('Preparing next chapter… '+Math.round(v*100)+'%');};
 const error=f=>console.warn('[Chapter asset]',f.key,f.src);
 const cleanup=()=>{scene.load.off('progress',progress);scene.load.off('loaderror',error);scene.load.off('complete',cleanup);scene.events.off('shutdown',cleanup);for(const o of objects)if(o.active)o.destroy();};
 scene.load.on('progress',progress);scene.load.on('loaderror',error);scene.load.once('complete',cleanup);scene.events.once('shutdown',cleanup);
 for(const a of images)scene.load.image(a.key,a.url);
 for(const a of atlases)scene.load.atlas(a.key,a.textureURL,a.atlasURL);
 for(const a of audio)scene.load.audio(a.key,a.url);
}
export function chapterReady(scene){
 const g=scene.dndStageAssets;
 if(!g)return true;
 const missing=[...g.images,...g.atlases].filter(a=>!scene.textures.exists(a.key)).map(a=>a.key);
 if(!missing.length){const unavailable=g.audio.filter(a=>!scene.cache.audio.exists(a.key)).map(a=>a.key);if(unavailable.length)console.warn('[Optional chapter audio unavailable]',unavailable);return true;}
 scene.dndLoadFailed=true;console.error('[Required chapter artwork missing]',missing);
 scene.add.rectangle(640,360,1280,720,0x10090d,1).setScrollFactor(0).setDepth(10000);
 scene.add.text(640,290,'CHAPTER COULD NOT LOAD\n'+missing.slice(0,6).join(', '),{fontFamily:'Georgia, serif',fontSize:'27px',color:'#f3c58b',align:'center',wordWrap:{width:1000}}).setOrigin(.5).setScrollFactor(0).setDepth(10001);
 scene.add.text(640,420,'RETURN TO TITLE',{fontFamily:'Georgia, serif',fontSize:'25px',color:'#fff0c9',backgroundColor:'#43252c',padding:{x:20,y:12}}).setOrigin(.5).setScrollFactor(0).setDepth(10002).setInteractive({useHandCursor:true}).once('pointerdown',()=>scene.scene.start('TitleScene'));
 return false;
}
