const $=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d');let groups=[],layers=[],selected=null,original=null,base=null,variant=0,crop=null,drag=null;const uid=()=>crypto.randomUUID();function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').style.display='none',3500)}function load(file){return new Promise((resolve,reject)=>{let i=new Image(),url=URL.createObjectURL(file);i.onload=()=>{URL.revokeObjectURL(url);resolve(i)};i.onerror=()=>{URL.revokeObjectURL(url);reject(Error('无法读取图片'))};i.src=url})}function groupOf(l){return groups.find(g=>g.id===l.group)}function render(){scheduleSave();let n=Math.max(1,...groups.map(g=>g.images.length));$('variant').replaceChildren(...Array.from({length:n},(_,i)=>new Option('第 '+(i+1)+' 家公司',i)));variant=Math.min(variant,n-1);$('variant').value=variant;$('groups').replaceChildren();for(const g of groups){let box=document.createElement('div');box.className='group';let name=document.createElement('input');name.value=g.name;name.setAttribute('aria-label','水印组名称');name.onchange=()=>{g.name=name.value;render()};box.append(name);let logos=document.createElement('div');logos.className='logos';g.images.forEach((item,i)=>{let el=document.createElement('div');el.className='logo';let img=document.createElement('canvas');img.width=92;img.height=80;img.setAttribute('role','img');img.setAttribute('aria-label',item.name);let scale=Math.min(img.width/item.image.width,img.height/item.image.height);let w=item.image.width*scale,h=item.image.height*scale;img.getContext('2d').drawImage(item.image,(img.width-w)/2,(img.height-h)/2,w,h);el.append(img,document.createTextNode(String(i+1)));el.title='点击删除此 Logo';el.onclick=()=>{g.images.splice(i,1);render()};logos.append(el)});box.append(logos);let input=document.createElement('input');input.type='file';input.multiple=true;input.accept='image/*';input.hidden=true;input.onchange=async()=>{try{const files=Array.from(input.files);const loaded=await Promise.all(files.map(async f=>({name:f.name,file:f,image:await load(f)})));g.images.push(...loaded);render()}catch(e){toast(e.message)}};let add=document.createElement('button');add.textContent='上传 Logo';add.onclick=()=>input.click();let place=document.createElement('button');place.textContent='添加到画布';place.onclick=()=>{if(!base||!g.images.length)return toast('请先上传底图和该组 Logo');let l={id:uid(),group:g.id,x:board.width*.1,y:board.height*.1,w:board.width*.25,rotation:0,opacity:1};layers.push(l);selected=l.id;render()};let del=document.createElement('button');del.textContent='删除组';del.onclick=()=>{groups=groups.filter(x=>x!==g);layers=layers.filter(l=>l.group!==g.id);render()};let actions=document.createElement('div');actions.className='group-actions';place.className='primary';del.className='danger';actions.append(add,place,del);box.append(input,actions);$('groups').append(box)}$('layers').replaceChildren(...layers.slice().reverse().map(l=>{let el=document.createElement('div');el.className='layer'+(l.id===selected?' active':'');el.textContent=groupOf(l).name;el.onclick=()=>{selected=l.id;render()};return el}));const l=layers.find(l=>l.id===selected);$('properties').hidden=!l;$('hint').hidden=!!l;if(l){$('width').value=Math.round(l.w);$('rotation').value=l.rotation;$('opacity').value=l.opacity*100}draw()}
function dimensions(l,i=variant){let img=groupOf(l).images[i]?.image;return img?{img,h:l.w*img.height/img.width}:null}let board;let backgroundTransform=null;let rebuilding=false;
function setupBoard(){
 board=new fabric.Canvas('canvas',{width:750,height:1000,backgroundColor:'#ffffff',preserveObjectStacking:true,selection:false});
 board.on('selection:created',syncSelection);board.on('selection:updated',syncSelection);
 board.on('selection:cleared',()=>{if(!rebuilding){selected=null;updateProperties()}});
 board.on('object:modified',e=>{const o=e.target;if(o.modelId==='background'){backgroundTransform={left:o.left,top:o.top,scaleX:o.scaleX,scaleY:o.scaleY,angle:o.angle}}else{const l=layers.find(l=>l.id===o.modelId);if(l){const center=o.getCenterPoint();l.w=o.getScaledWidth();l.rotation=o.angle;l.opacity=o.opacity;const d=dimensions(l);l.x=center.x-l.w/2;l.y=center.y-d.h/2}}updateProperties()});
 fitBoard();new ResizeObserver(fitBoard).observe($('stage'));
}
function fitBoard(){if(!board)return;const scale=Math.min(($('stage').clientWidth-30)/board.width,($('stage').clientHeight-30)/board.height,1);board.setDimensions({width:board.width*scale+'px',height:board.height*scale+'px'},{cssOnly:true});board.calcOffset()}
function updateProperties(){const o=board.getActiveObject();$('properties').hidden=!o;$('hint').hidden=!!o;if(o){$('width').value=Math.round(o.getScaledWidth());$('rotation').value=o.angle;$('opacity').value=o.opacity*100}renderLayerList()}
function renderLayerList(){$('layers').replaceChildren(...[...layers.slice().reverse().map(l=>({id:l.id,name:groupOf(l).name})),...(base?[{id:'background',name:'底图'}]:[])].map(item=>{const el=document.createElement('div');el.className='layer'+(selected===item.id?' active':'');el.textContent=item.name;el.onclick=()=>{selected=item.id;const o=board.getObjects().find(o=>o.modelId===item.id);if(o)board.setActiveObject(o);board.requestRenderAll();updateProperties()};return el}))}
function syncSelection(e){if(rebuilding)return;selected=e.selected[0].modelId;updateProperties()}
function populate(target,i){
 if(base){const o=new fabric.Image(base,{originX:'center',originY:'center',...backgroundTransform});o.modelId='background';target.add(o)}
 for(const l of layers){const d=dimensions(l,i);if(!d)continue;const o=new fabric.Image(d.img,{left:l.x+l.w/2,top:l.y+d.h/2,originX:'center',originY:'center',scaleX:l.w/d.img.width,scaleY:l.w/d.img.width,angle:l.rotation,opacity:l.opacity,cornerColor:'#6255e7',transparentCorners:false});o.modelId=l.id;target.add(o)}
}
function draw(target=ctx,i=variant,selection=true){
 if(!board)return;
 if(target!==ctx){const el=document.createElement('canvas');const output=new fabric.StaticCanvas(el,{width:board.width,height:board.height,backgroundColor:'#ffffff',enableRetinaScaling:false});populate(output,i);output.renderAll();target.clearRect(0,0,board.width,board.height);target.drawImage(output.lowerCanvasEl,0,0);output.dispose();return}
 rebuilding=true;board.clear();board.backgroundColor='#ffffff';populate(board,i);const active=board.getObjects().find(o=>o.modelId===selected);if(active)board.setActiveObject(active);board.renderAll();rebuilding=false;updateProperties();
}
const cc=$('cropCanvas'),cx=cc.getContext('2d');function cropDraw(){cx.drawImage(original,0,0,cc.width,cc.height);if(crop){cx.strokeStyle='#7662ff';cx.lineWidth=3;cx.strokeRect(crop.x,crop.y,crop.w,crop.h)}}function openCrop(){crop=null;let scale=Math.min(1,1000/original.width,700/original.height);cc.width=Math.round(original.width*scale);cc.height=Math.round(original.height*scale);$('cropDialog').showModal();cropDraw()}async function source(e){if(!e.target.files[0])return;try{original=await load(e.target.files[0]);openCrop()}catch(err){toast(err.message)}e.target.value=''}$('source').onchange=source;$('source2').onchange=source;$('recrop').onclick=openCrop;let start;cc.onpointerdown=e=>{start=point(e,cc);cc.setPointerCapture(e.pointerId)};cc.onpointermove=e=>{if(!start)return;let p=point(e,cc);p.x=Math.max(0,Math.min(cc.width,p.x));p.y=Math.max(0,Math.min(cc.height,p.y));crop={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};cropDraw()};cc.onpointerup=()=>start=null;$('cancelCrop').onclick=()=>$('cropDialog').close();$('confirmCrop').onclick=()=>{let r=crop&&crop.w>2&&crop.h>2?crop:{x:0,y:0,w:cc.width,h:cc.height},sx=original.width/cc.width,sy=original.height/cc.height;base=document.createElement('canvas');base.width=Math.max(1,Math.round(r.w*sx));base.height=Math.max(1,Math.round(r.h*sy));base.getContext('2d').drawImage(original,r.x*sx,r.y*sy,r.w*sx,r.h*sy,0,0,base.width,base.height);const scale=Math.min(board.width/base.width,board.height/base.height);backgroundTransform={left:board.width/2,top:board.height/2,scaleX:scale,scaleY:scale,angle:0};selected='background';$('empty').hidden=true;$('size').textContent=board.width+' × '+board.height+' px';$('recrop').disabled=false;$('cropDialog').close();render()};$('newGroup').onclick=()=>{groups.push({id:uid(),name:'水印组 '+(groups.length+1),images:[]});render()};$('variant').onchange=e=>{variant=+e.target.value;draw()};for(const id of ['width','rotation','opacity'])$(id).oninput=e=>{const o=board.getActiveObject();if(!o)return;const value=Number(e.target.value);if(!Number.isFinite(value))return;if(id==='width'){if(value<=0)return;o.scale(value/o.width)}else o.set(id==='rotation'?'angle':'opacity',id==='opacity'?value/100:value);o.setCoords();board.fire('object:modified',{target:o});board.requestRenderAll()};
$('remove').onclick=()=>{if(selected==='background'){base=null;backgroundTransform=null}else layers=layers.filter(l=>l.id!==selected);selected=null;render()};
$('up').onclick=()=>{const i=layers.findIndex(l=>l.id===selected);if(i>=0&&i<layers.length-1)[layers[i],layers[i+1]]=[layers[i+1],layers[i]];draw()};
window.onkeydown=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||$('cropDialog').open)return;const o=board.getActiveObject();if(!o)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();$('remove').click()}if(e.key.startsWith('Arrow')){e.preventDefault();const n=e.shiftKey?10:1;o.left+=e.key==='ArrowRight'?n:e.key==='ArrowLeft'?-n:0;o.top+=e.key==='ArrowDown'?n:e.key==='ArrowUp'?-n:0;o.setCoords();board.fire('object:modified',{target:o});board.requestRenderAll()}};
// ZIP store format: PNG is already compressed; no external libraries required.
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});function crc(data){let n=0xffffffff;for(let b of data)n=crcTable[(n^b)&255]^(n>>>8);return(n^0xffffffff)>>>0}function header(size){let a=new Uint8Array(size),v=new DataView(a.buffer);return{a,set:(offset,value,bytes=4)=>bytes===2?v.setUint16(offset,value,true):v.setUint32(offset,value,true)}}function zip(files){let parts=[],central=[],offset=0,total=0;for(let f of files){let name=new TextEncoder().encode(f.name),c=crc(f.data),h=header(30);h.set(0,0x04034b50);h.set(4,20,2);h.set(14,c);h.set(18,f.data.length);h.set(22,f.data.length);h.set(26,name.length,2);parts.push(h.a,name,f.data);let z=header(46);z.set(0,0x02014b50);z.set(4,20,2);z.set(6,20,2);z.set(16,c);z.set(20,f.data.length);z.set(24,f.data.length);z.set(28,name.length,2);z.set(42,offset);central.push(z.a,name);offset+=30+name.length+f.data.length;total+=46+name.length}let end=header(22);end.set(0,0x06054b50);end.set(8,files.length,2);end.set(10,files.length,2);end.set(12,total);end.set(16,offset);return new Blob([...parts,...central,end.a],{type:'application/zip'})}
// IndexedDB keeps the original Logo files without localStorage's small size limit.
let storageReady=false,saveTimer,saveQueue=Promise.resolve(),dbPromise;
function openStorage(){return dbPromise??=new Promise((resolve,reject)=>{const request=indexedDB.open('watermark-studio',1);request.onupgradeneeded=()=>request.result.createObjectStore('settings');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
function storageRequest(db,mode,operation){return new Promise((resolve,reject)=>{const tx=db.transaction('settings',mode);let result;const request=operation(tx.objectStore('settings'));request.onsuccess=()=>result=request.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('本地存储事务中止'))})}
function scheduleSave(){if(!storageReady)return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{const snapshot=groups.map(g=>({id:g.id,name:g.name,images:g.images.map(item=>({name:item.name,file:item.file}))}));saveQueue=saveQueue.catch(()=>{}).then(async()=>{try{const db=await openStorage();await storageRequest(db,'readwrite',store=>store.put(snapshot,'groups'))}catch(e){toast('水印组保存失败，请检查浏览器存储空间或权限')}})},150)}
async function restoreGroups(){try{const db=await openStorage();const saved=await storageRequest(db,'readonly',store=>store.get('groups'));if(saved){groups=await Promise.all(saved.map(async g=>({...g,images:await Promise.all(g.images.map(async item=>({...item,image:await load(item.file)})))})))}}catch(e){toast('无法恢复本地水印组：'+e.message)}finally{storageReady=true;render()}}

setupBoard();restoreGroups();

function positionLayer(position){const o=board.getActiveObject();if(!o)return;const bounds=o.getBoundingRect(true,true);const x=position.includes('left')?20:position.includes('right')?board.width-20-bounds.width:(board.width-bounds.width)/2;const y=position.includes('top')?20:position.includes('bottom')?board.height-20-bounds.height:(board.height-bounds.height)/2;o.left+=x-bounds.left;o.top+=y-bounds.top;o.setCoords();board.fire('object:modified',{target:o});board.requestRenderAll()}
document.querySelectorAll('[data-position]').forEach(button=>button.onclick=()=>positionLayer(button.dataset.position));

let completed=[];
function renderCompleted(){
 $('completedCount').textContent=completed.length;$('completedBadge').textContent=completed.length;
 $('completedList').replaceChildren(...completed.map((item,index)=>{
  const card=document.createElement('div');card.className='completed-card';
  const img=document.createElement('img');img.src=item.preview;img.alt='已完成图片 '+(index+1);
  const label=document.createElement('span');label.textContent='图片 '+(index+1)+' · '+item.files.length+' 个公司版本';
  const remove=document.createElement('button');remove.textContent='移除';remove.onclick=()=>{URL.revokeObjectURL(item.preview);completed=completed.filter(x=>x!==item);renderCompleted()};
  card.append(img,label,remove);return card;
 }));
}
$('finish').onclick=async()=>{
 if(!base||!layers.length)return toast('请上传底图并添加水印图层');
 const used=layers.map(groupOf),n=used[0].images.length;
 if(!n||used.some(g=>g.images.length!==n))return toast('各水印组的 Logo 数量必须相同');
 const button=$('finish');button.disabled=true;
 try{
  const out=document.createElement('canvas');out.width=board.width;out.height=board.height;
  const files=[];let preview;
  for(let i=0;i<n;i++){
   button.textContent=`正在完成 ${i+1} / ${n}`;
   draw(out.getContext('2d'),i,false);
   const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
   if(!blob)throw Error('图片生成失败');
   files.push({name:`company_${String(i+1).padStart(3,'0')}.png`,data:new Uint8Array(await blob.arrayBuffer())});
   if(i===0)preview=blob;
  }
  completed.push({files,preview:URL.createObjectURL(preview)});renderCompleted();
  toast('已加入完成列表，可以上传下一张图片');
 }catch(error){toast('完成失败：'+error.message)}finally{button.disabled=false;button.textContent='完成当前图片'}
};
$('export').onclick=()=>{
 if(!completed.length)return toast('请先点击“完成当前图片”加入完成列表');
 const files=completed.flatMap((item,index)=>item.files.map((file,companyIndex)=>({...file,name:`company_${String(companyIndex+1).padStart(3,'0')}/${index+1}.png`})));
 try{const url=URL.createObjectURL(zip(files)),link=document.createElement('a');link.href=url;link.download='watermark-images.zip';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);toast(`已打包 ${completed.length} 张底图，共 ${files.length} 张成品`)}catch(error){toast('打包失败：'+error.message)}
};

function applySize(){const w=Number($('canvasWidth').value),h=Number($('canvasHeight').value);if(!Number.isInteger(w)||!Number.isInteger(h)||w<50||h<50||w>6000||h>6000)return toast('画布宽高请输入 50–6000 的整数');board.setDimensions({width:w,height:h});fitBoard();$('size').textContent=w+' × '+h+' px';draw()}
$('applySize').onclick=applySize;$('canvasPreset').onchange=e=>{if(!e.target.value)return;const [w,h]=e.target.value.split('x');$('canvasWidth').value=w;$('canvasHeight').value=h;applySize()};
$('size').textContent='750 × 1000 px';

function scaleActiveLayer(factor){
 const object=board.getActiveObject();
 if(!object)return toast('请先选择一个图层');
 const nextWidth=object.getScaledWidth()*factor;
 if(nextWidth<1||nextWidth>60000)return toast('已达到缩放范围');
 const center=object.getCenterPoint();
 object.set({scaleX:object.scaleX*factor,scaleY:object.scaleY*factor});
 object.setPositionByOrigin(center,'center','center');
 object.setCoords();
 board.fire('object:modified',{target:object});
 board.requestRenderAll();
}
$('scaleDown').onclick=()=>scaleActiveLayer(0.9);
$('scaleUp').onclick=()=>scaleActiveLayer(1.1);

$('showCompleted').onclick=()=>$('completedDialog').showModal();
$('closeCompleted').onclick=()=>$('completedDialog').close();
$('completedDialog').onclick=event=>{if(event.target===$('completedDialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close()}};

// Scale the selected object around the pointer in logical canvas coordinates.
board.upperCanvasEl.addEventListener('wheel',event=>{
 if(!event.altKey)return;
 event.preventDefault();
 event.stopPropagation();
 const object=board.getActiveObject();
 if(!object||board._currentTransform)return;
 const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?board.height:1);
 if(!Number.isFinite(delta)||delta===0)return;
 const factor=Math.exp(-Math.max(-500,Math.min(500,delta))*0.0015);
 const width=object.getScaledWidth()*factor,height=object.getScaledHeight()*factor;
 if(Math.min(width,height)<1||Math.max(width,height)>60000)return;
 const pointer=board.getPointer(event),center=object.getCenterPoint();
 const nextCenter=new fabric.Point(pointer.x+(center.x-pointer.x)*factor,pointer.y+(center.y-pointer.y)*factor);
 object.set({scaleX:object.scaleX*factor,scaleY:object.scaleY*factor});
 object.setPositionByOrigin(nextCenter,'center','center');
 object.setCoords();
 board.fire('object:modified',{target:object});
 board.requestRenderAll();
},{passive:false});

$('showCanvasSettings').onclick=()=>$('canvasSettingsDialog').showModal();
$('closeCanvasSettings').onclick=()=>$('canvasSettingsDialog').close();
$('applySize').onclick=()=>{applySize();const w=Number($('canvasWidth').value),h=Number($('canvasHeight').value);if(board.width===w&&board.height===h)$('canvasSettingsDialog').close()};
