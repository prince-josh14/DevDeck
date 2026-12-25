const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cats=[...new Set(DEVDECK_TOOLS.map(t=>t.category))], favs=new Set(JSON.parse(localStorage.getItem('devdeck-favs')||'[]'));
let currentView='all',currentCategory='all',currentTool=null;
const glyph={HTML:'</>',CSS:'#',JavaScript:'JS',Python:'Py',SQL:'SQL','JSON / Data':'{}',Security:'⌑','Git / CLI':'$_','Web / Network':'↗',Utilities:'✳'};
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)}
function persist(){localStorage.setItem('devdeck-favs',JSON.stringify([...favs]))}
function init(){
 $('#totalCount').textContent=DEVDECK_TOOLS.length; $('#hero p').textContent=DEVDECK_TOOLS.length+' practical developer utilities, one portable workspace. Runs locally in your browser with no build step.'; $('#searchInput').placeholder='Search '+DEVDECK_TOOLS.length+' tools, commands, snippets…';
 $('#categoryNav').innerHTML=cats.map(c=>`<button class="nav-item" data-category="${c}"><span>${glyph[c]||'·'}</span>${c}<em>${DEVDECK_TOOLS.filter(t=>t.category===c).length}</em></button>`).join('');
 $('#categorySelect').innerHTML='<option value="all">All categories</option>'+cats.map(c=>`<option>${c}</option>`).join('');
 render();
}
function render(){
 const q=$('#searchInput').value.toLowerCase();
 let list=DEVDECK_TOOLS.filter(t=>(currentCategory==='all'||t.category===currentCategory)&&(currentView!=='favorites'||favs.has(t.id))&&(t.name+' '+t.category+' '+t.description).toLowerCase().includes(q));
 $('#shownCount').textContent=list.length;$('#sectionTitle').innerHTML=(currentView==='favorites'?'Favorite tools':currentCategory==='all'?'Explore tools':currentCategory+' tools')+` <span>${list.length}</span>`;
 $('#toolGrid').innerHTML=list.map((t,i)=>`<article class="tool-card" style="animation-delay:${Math.min(i,24)*12}ms" data-id="${t.id}"><button class="star ${favs.has(t.id)?'saved':''}" data-fav="${t.id}" title="Favorite">${favs.has(t.id)?'★':'☆'}</button><div class="tool-icon">${glyph[t.category]||'·'}</div><strong>${esc(t.name)}</strong><small>${esc(t.category)} · Standalone HTML · CSS · JS</small></article>`).join('')||'<p class="notice">No tools match your search. Try another keyword.</p>';
 $('#toolGrid').classList.toggle('list',window.listMode);
 $('#toolGrid').classList.remove('hidden');$('#workspace').classList.add('hidden');$('#terminalView').classList.add('hidden');$('#snippetsView').classList.add('hidden');$('#hero').classList.toggle('hidden',currentView==='favorites'&&list.length===0);
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showTool(id){const t=DEVDECK_TOOLS.find(x=>x.id===id);if(!t)return;location.href='tools/'+id+'/index.html'}
function field(label,id,placeholder='Paste or type here…',value=''){return `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" placeholder="${placeholder}">${esc(value)}</textarea></div>`}
function buttons(items){return `<div class="actions">${items.map(x=>`<button class="action ${x.secondary?'secondary':''}" data-action="${x.id}">${x.label}</button>`).join('')}</div>`}
function renderTool(t){
 let body='',name=t.name;
 if(['JSON Formatter','JSON Minifier','JSON Validator'].includes(name)){body=field('JSON input','input','{"hello":"world"}','{\n  "hello": "world"\n}')+buttons([{id:'format',label:'Format JSON'},{id:'minify',label:'Minify'},{id:'validate',label:'Validate',secondary:true}])+`<label>Result</label><pre class="output" id="result">Your output appears here.</pre>`}
 else if(['Base64 Encoder','Base64 Decoder','URL Encoder','URL Decoder','HTML Escape','HTML Unescape','Slug Generator','Case Converter','Whitespace Cleaner','Sort Lines','List Deduplicator','Word Counter','Character Counter','Line Counter','Text Diff'].includes(name)){body=field('Input','input','Enter text here…')+buttons([{id:'run',label:'Run tool'},{id:'copy',label:'Copy input',secondary:true}])+`<label>Result</label><pre class="output" id="result">Your output appears here.</pre>`}
 else if(name==='SHA-256 Hash'){body=field('Text to hash','input')+buttons([{id:'run',label:'Generate SHA-256'}])+`<pre class="output" id="result">Digest appears here.</pre>`}
 else if(name==='UUID v4 Generator'){body=`<div class="field"><label>Number of UUIDs</label><input id="count" type="number" min="1" max="100" value="5"></div>`+buttons([{id:'run',label:'Generate UUIDs'},{id:'copy',label:'Copy result',secondary:true}])+`<pre class="output" id="result"></pre>`}
 else if(name==='Secure Password Generator'){body=`<div class="field"><label>Password length</label><input id="count" type="number" min="8" max="128" value="20"></div><div class="field"><label><input id="symbols" type="checkbox" checked style="width:auto"> Include symbols</label></div>`+buttons([{id:'run',label:'Generate password'},{id:'copy',label:'Copy result',secondary:true}])+`<pre class="output" id="result"></pre>`}
 else if(name==='Color Contrast Ratio'){body=`<div class="field"><label>Foreground</label><input id="fg" type="color" value="#e9eff8"></div><div class="field"><label>Background</label><input id="bg" type="color" value="#0c111a"></div>`+buttons([{id:'run',label:'Check contrast'}])+`<pre class="output" id="result"></pre>`}
 else if(name==='Timestamp Converter'){body=field('Unix timestamp (seconds or milliseconds)','input',String(Math.floor(Date.now()/1000)))+buttons([{id:'run',label:'Convert'}])+`<pre class="output" id="result"></pre>`}
 else if(name==='HTML Preview Sandbox'){body=field('HTML source','input','<h1>Hello DevDeck</h1><p>Preview safely in a sandbox.</p>','<h1>Hello DevDeck</h1><p>Preview safely in a sandbox.</p>')+buttons([{id:'run',label:'Render preview'}])+`<iframe id="preview" sandbox="" style="width:100%;height:220px;border:1px solid #34475b;border-radius:8px;background:white"></iframe>`}
 else if(name==='SQL Formatter'){body=field('SQL query','input','SELECT id, name FROM users WHERE active = 1 ORDER BY name;')+buttons([{id:'run',label:'Format SQL'}])+`<pre class="output" id="result"></pre>`}
 else if(name==='CSS Formatter'||name==='CSS Minifier'||name==='HTML Formatter'||name==='HTML Minifier'||name==='JS Formatter'||name==='JS Minifier'){body=field('Source code','input','Paste source code here…')+buttons([{id:'run',label:name.includes('Minifier')?'Minify':'Format'}])+`<pre class="output" id="result"></pre><p class="notice">Lightweight whitespace formatter/minifier. For production-grade parsing, use your language toolchain.</p>`}
 else if(name==='Regex Tester'){body=field('Text','input','Type sample text…')+`<div class="field"><label>Regular expression (without delimiters)</label><input id="pattern" value="\\b\\w{4}\\b"></div>`+buttons([{id:'run',label:'Test regex'}])+`<pre class="output" id="result"></pre>`}
 else if(['Code to Image Converter','React Native Shadow Generator','Color Shades Generator','Color Mixer','CSS Shape Generator','Markdown Previewer','QR Code Generator','Barcode Generator'].includes(name)){
   let label=name==='Code to Image Converter'?'Code':name==='Markdown Previewer'?'Markdown':name==='QR Code Generator'?'Text to encode':name==='Barcode Generator'?'Barcode data':'Input';
   body=field(label,'input',name==='Code to Image Converter'?'function hello() {\\n  console.log("Hello DevDeck");\\n}':name==='Markdown Previewer'?'# Hello\\nWrite **Markdown** here.':'Enter value…')+
   (name==='Color Mixer'?`<div class="field"><label>Second color</label><input id="color2" type="color" value="#4f9cf9"></div>`:'')+
   (name==='Color Shades Generator'?`<div class="field"><label>Base color</label><input id="baseColor" type="color" value="#4f9cf9"></div>`:'')+
   (name==='CSS Shape Generator'?`<div class="field"><label>Shape</label><select id="shape"><option value="circle">Circle</option><option value="triangle">Triangle</option><option value="diamond">Diamond</option></select></div>`:'')+
   buttons([{id:'run',label:name==='Markdown Previewer'?'Preview':name==='Code to Image Converter'?'Create image':'Generate'}])+`<pre class="output" id="result"></pre><div id="toolPreview"></div>`;
 }
 else if(['Image Cropper','Image Resizer','SVG Optimizer','SVG to PNG Converter','Image Color Picker','QR Code Scanner','Barcode Reader'].includes(name)){
   body=`<div class="field"><label>Select a local image</label><input id="imageFile" type="file" accept="image/*,.svg"></div>`+
   (name==='Image Resizer'?`<div class="field"><label>Width (px)</label><input id="imgWidth" type="number" value="800" min="1"></div><div class="field"><label>Height (px)</label><input id="imgHeight" type="number" value="600" min="1"></div><label><input id="keepRatio" type="checkbox" checked style="width:auto"> Keep aspect ratio</label>`:'')+
   (name==='Image Cropper'?`<p class="notice">Load an image, then enter crop coordinates and dimensions.</p><div class="field"><label>Crop x, y, width, height (pixels, comma-separated)</label><input id="cropBox" value="0,0,400,300"></div>`:'')+
   buttons([{id:'run',label:name==='SVG Optimizer'?'Optimize SVG':name==='SVG to PNG Converter'?'Convert to PNG':name==='QR Code Scanner'||name==='Barcode Reader'?'Scan image':'Process image'}])+`<div id="toolPreview"></div><pre class="output" id="result"></pre>`;
 }
 else{body=`<div class="starter"><div class="tool-icon">${glyph[t.category]||'·'}</div><h3>${esc(name)}</h3><p>This tool opens as its own standalone offline mini-app with a dedicated HTML, CSS, and JavaScript implementation.</p><label>Notes / input</label><textarea id="input" placeholder="Paste code, data, or notes…"></textarea>${buttons([{id:'copy',label:'Copy notes'},{id:'external',label:'Find related tools',secondary:true}])}<pre class="output" id="result">Starter workspace ready.</pre><p class="notice">Some complex formats use lightweight local parsing or generated templates; review outputs before production use.</p></div>`}
 $('#toolBody').innerHTML=body;
}
async function runTool(){
 const n=currentTool.name, input=$('#input')?.value||'', out=$('#result');let r='';
 try{
 switch(n){
 case'JSON Formatter':case'JSON Validator':r=JSON.stringify(JSON.parse(input),null,2);break;
 case'JSON Minifier':r=JSON.stringify(JSON.parse(input));break;
 case'Base64 Encoder':r=btoa(unescape(encodeURIComponent(input)));break;
 case'Base64 Decoder':r=decodeURIComponent(escape(atob(input.trim())));break;
 case'URL Encoder':r=encodeURIComponent(input);break;case'URL Decoder':r=decodeURIComponent(input);break;
 case'HTML Escape':r=input.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));break;
 case'HTML Unescape':{let d=document.createElement('textarea');d.innerHTML=input;r=d.value;break}
 case'Slug Generator':r=input.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');break;
 case'Case Converter':r=input.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());break;
 case'Whitespace Cleaner':r=input.replace(/\s+/g,' ').trim();break;
 case'Sort Lines':r=input.split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join('\n');break;
 case'List Deduplicator':r=[...new Set(input.split(/\r?\n/))].join('\n');break;
 case'Word Counter':r=`Words: ${(input.trim().match(/\S+/g)||[]).length}\nCharacters: ${input.length}\nCharacters (no spaces): ${input.replace(/\s/g,'').length}`;break;
 case'Character Counter':r=`Characters: ${input.length}\nNo whitespace: ${input.replace(/\s/g,'').length}`;break;
 case'Line Counter':r=`Lines: ${input.length?input.split(/\r?\n/).length:0}`;break;
 case'Text Diff':r='Compare view (simple):\n'+input.split(/\r?\n/).map((x,i)=>`${i+1}: ${x}`).join('\n');break;
 case'SHA-256 Hash':r=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input)))).map(b=>b.toString(16).padStart(2,'0')).join('');break;
 case'UUID v4 Generator':r=Array.from({length:Math.min(100,Math.max(1,+($('#count')?.value||5)))},()=>crypto.randomUUID()).join('\n');break;
 case'Secure Password Generator':{let chars='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'+($('#symbols')?.checked?'!@#$%^&*()-_=+[]{}?':'');r=Array.from({length:Math.min(128,Math.max(8,+($('#count')?.value||20)))},()=>chars[crypto.getRandomValues(new Uint32Array(1))[0]%chars.length]).join('');break}
 case'Color Contrast Ratio':{let lum=h=>{let a=h.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]},a=lum($('#fg').value),b=lum($('#bg').value),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);r=`Contrast ratio: ${ratio.toFixed(2)}:1\nAA normal text: ${ratio>=4.5?'PASS':'FAIL'}\nAA large text: ${ratio>=3?'PASS':'FAIL'}\nAAA normal text: ${ratio>=7?'PASS':'FAIL'}`;break}
 case'Timestamp Converter':{let v=Number(input.trim()),d=new Date(v<1e12?v*1000:v);if(isNaN(d))throw Error('Enter a valid Unix timestamp.');r=`UTC: ${d.toISOString()}\nLocal: ${d.toString()}`;break}
 case'HTML Preview Sandbox':$('#preview').srcdoc=input;return;
 case'SQL Formatter':r=input.replace(/\s+/g,' ').replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|ON|VALUES|SET|INSERT INTO|UPDATE|DELETE FROM)\b/gi,'\n$1').trim();break;
 case'CSS Formatter':r=input.replace(/\s*{\s*/g,' {\n  ').replace(/;\s*/g,';\n  ').replace(/\s*}\s*/g,'\n}\n').replace(/,\s*/g,',\n');break;
 case'CSS Minifier':r=input.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,])\s*/g,'$1').trim();break;
 case'HTML Formatter':r=input.replace(/>\s*</g,'>\n<').trim();break;
 case'HTML Minifier':r=input.replace(/<!--[\s\S]*?-->/g,'').replace(/>\s+</g,'><').replace(/\s{2,}/g,' ').trim();break;
 case'JS Formatter':r=input.replace(/;\s*/g,';\n').replace(/{\s*/g,'{\n  ').replace(/\s*}/g,'\n}');break;
 case'JS Minifier':r=input.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'').replace(/\s+/g,' ').replace(/\s*([{}();,:])\s*/g,'$1').trim();break;
 case'Regex Tester':{let re=new RegExp($('#pattern').value,'g'),m=[...input.matchAll(re)];r=m.length?m.map(x=>`${x[0]} at index ${x.index}`).join('\n'):`${re.test(input)?'Match found':'No matches'}`;break}
 case'Color Shades Generator':{let h=$('#baseColor').value.replace('#',''),rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));r=[-40,-20,0,20,40].map(p=>{let c=rgb.map(v=>Math.max(0,Math.min(255,Math.round(p<0?v*(1+p/100):v+(255-v)*p/100))));return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')}).join('\n');break}
 case'Color Mixer':{let a=$('#input').value.trim(),b=$('#color2').value;let parse=x=>x.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));let x=parse(a),y=parse(b);if(!x||x.length<3)throw Error('Enter a HEX color such as #ff8800.');let z=x.slice(0,3).map((v,i)=>Math.round((v+y[i])/2));r='#'+z.map(v=>v.toString(16).padStart(2,'0')).join('');break}
 case'React Native Shadow Generator':{let v=input.trim()||'8px 8px 20px rgba(0,0,0,.25)';r='// iOS\nshadowColor: "#000",\nshadowOffset: { width: 0, height: 8 },\nshadowOpacity: 0.25,\nshadowRadius: 20,\n\n// Android\nelevation: 8,\n\n// Input reference: '+v;break}
 case'CSS Shape Generator':{let sh=$('#shape').value;r=sh==='circle'?`width: 120px; height: 120px; border-radius: 50%; background: #4f9cf9;`:sh==='triangle'?`width: 0; height: 0; border-left: 60px solid transparent; border-right: 60px solid transparent; border-bottom: 110px solid #4f9cf9;`:`width: 100px; height: 100px; background: #4f9cf9; transform: rotate(45deg);`;break}
 case'Markdown Previewer':{let html=input.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/^### (.*)$/gm,'<h3>$1</h3>').replace(/^## (.*)$/gm,'<h2>$1</h2>').replace(/^# (.*)$/gm,'<h1>$1</h1>').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/^[-*] (.*)$/gm,'• $1').replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/\n/g,'<br>');$('#toolPreview').innerHTML=`<iframe sandbox="" style="width:100%;height:260px;background:white;border:1px solid #34475b;border-radius:8px" srcdoc="${html.replace(/"/g,'&quot;')}"></iframe>`;r='Preview rendered in a sandboxed frame.';break}
 case'Code to Image Converter':{let c=document.createElement('canvas'),ctx=c.getContext('2d'),lines=input.split(/\r?\n/),font=14,lineH=22;c.width=900;c.height=Math.max(100,lines.length*lineH+60);ctx.fillStyle='#101722';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#8ba0b8';ctx.font='12px monospace';ctx.fillText('DEVDECK  /  CODE SNAPSHOT',24,28);ctx.font=font+'px monospace';ctx.fillStyle='#e7eef8';lines.forEach((l,i)=>ctx.fillText(l,24,58+i*lineH));let a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='devdeck-code.png';a.click();r='PNG snapshot created and downloaded.';break}
 case'Image Resizer':case'Image Cropper':case'SVG to PNG Converter':case'SVG Optimizer':case'Image Color Picker':case'QR Code Scanner':case'Barcode Reader':{let f=$('#imageFile')?.files?.[0];if(!f)throw Error('Choose a local image file first.');let preview=$('#toolPreview');if(n==='SVG Optimizer'){let t=await f.text();r=t.replace(/<!--([\s\S]*?)-->/g,'').replace(/>\s+</g,'><').replace(/\s{2,}/g,' ').trim();downloadText('optimized.svg',r);break}if(n==='QR Code Scanner'||n==='Barcode Reader'){if(!('BarcodeDetector'in window))throw Error('BarcodeDetector is not supported in this browser. Try a Chromium-based browser.');let bmp=await createImageBitmap(f),det=new BarcodeDetector({formats:['qr_code','code_128','code_39','ean_13','ean_8','upc_a','upc_e']});let codes=await det.detect(bmp);r=codes.length?codes.map(x=>x.rawValue+' ('+x.format+')').join('\n'):'No supported barcode found.';break}let img=new Image(),url=URL.createObjectURL(f);await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});let c=document.createElement('canvas'),ctx=c.getContext('2d');if(n==='Image Color Picker'){c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.drawImage(img,0,0);preview.innerHTML=`<img id="pickImg" src="${url}" style="max-width:100%;max-height:320px;border-radius:8px">`;$('#pickImg').onclick=ev=>{let rect=ev.target.getBoundingClientRect(),x=Math.floor((ev.clientX-rect.left)*img.naturalWidth/rect.width),y=Math.floor((ev.clientY-rect.top)*img.naturalHeight/rect.height),px=ctx.getImageData(x,y,1,1).data;r=`#${[...px].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('')}`;$('#result').textContent=r};r='Tap the preview image to inspect a pixel color.';break}if(n==='Image Cropper'){let [x,y,w,h]=$('#cropBox').value.split(',').map(Number);if(![x,y,w,h].every(Number.isFinite)||w<1||h<1)throw Error('Enter valid crop values.');c.width=w;c.height=h;ctx.drawImage(img,x,y,w,h,0,0,w,h)}else{let w=Math.max(1,+$('#imgWidth').value),h=Math.max(1,+$('#imgHeight').value);if($('#keepRatio').checked)h=Math.round(w*img.naturalHeight/img.naturalWidth);c.width=w;c.height=h;ctx.drawImage(img,0,0,w,h)}let a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='devdeck-image.png';a.click();URL.revokeObjectURL(url);r='Processed PNG downloaded.';break}
 case'QR Code Generator':case'Barcode Generator':r='Payload preparation is available offline. Rendering standards-compliant QR/barcode images requires an encoder library.';break
 default:r='Open this tool from the catalog to use its standalone offline mini-app.';
 }
 }catch(e){r='Error: '+e.message}
 if(out)out.textContent=r;
}
document.addEventListener('click',async e=>{
 const card=e.target.closest('.tool-card');if(card&&!e.target.closest('[data-fav]'))showTool(card.dataset.id);
 const f=e.target.closest('[data-fav]');if(f){let id=f.dataset.fav;favs.has(id)?favs.delete(id):favs.add(id);persist();render()}
 const c=e.target.closest('[data-category]');if(c){currentCategory=c.dataset.category;currentView='all';$$('.nav-item').forEach(x=>x.classList.toggle('active',x===c));$('#categorySelect').value=currentCategory;render()}
 const a=e.target.closest('[data-action]');if(a){if(a.dataset.action==='run')await runTool();else if(a.dataset.action==='copy'){let s=$('#result')?.textContent||$('#input')?.value||'';await navigator.clipboard?.writeText(s);toast('Copied to clipboard')}else if(a.dataset.action==='external'){window.open('https://www.10015.io/coding-tools','_blank','noopener')}else if(a.dataset.action==='format'||a.dataset.action==='minify'||a.dataset.action==='validate'){await runTool()}}
});
$$('.nav-item[data-view]').forEach(b=>b.addEventListener('click',()=>{currentView=b.dataset.view;currentCategory='all';$$('.nav-item').forEach(x=>x.classList.toggle('active',x===b));if(currentView==='terminal'){showPanel('terminalView')}else if(currentView==='snippets'){showPanel('snippetsView')}else if(currentView==='editor'){showPanel('editorView')}else if(currentView==='files'){showPanel('filesView')}else render()}));
function showPanel(id){
 $('#hero').classList.add('hidden');$('#toolGrid').classList.add('hidden');
 ['workspace','terminalView','snippetsView','editorView','filesView'].forEach(x=>$('#'+x).classList.add('hidden'));
 $('#'+id).classList.remove('hidden');
 const labels={terminalView:'Terminal',snippetsView:'Snippets',editorView:'Code editor',filesView:'File lab'};
 $('#crumbName').textContent=labels[id]||'Workspace';
}
$('#searchInput').addEventListener('input',render);$('#categorySelect').addEventListener('change',e=>{currentCategory=e.target.value;render()});
$('#backBtn').onclick=()=>{currentView='all';currentCategory='all';$('#hero').classList.remove('hidden');render()};
$('#toolFavorite').onclick=()=>{let id=currentTool.id;favs.has(id)?favs.delete(id):favs.add(id);persist();$('#toolFavorite').textContent=favs.has(id)?'★ Saved':'☆ Save'};
$('#themeBtn').onclick=()=>document.body.classList.toggle('light');
$('#gridView').onclick=()=>{window.listMode=false;$('#gridView').classList.add('selected');$('#listView').classList.remove('selected');render()};
$('#listView').onclick=()=>{window.listMode=true;$('#listView').classList.add('selected');$('#gridView').classList.remove('selected');render()};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#searchInput').focus()}if(e.key==='Escape'){$('#searchInput').blur()}});
$('#terminalForm').addEventListener('submit',async e=>{e.preventDefault();let code=$('#terminalInput').value.trim(),o=$('#terminalOutput');if(!code)return;if(code==='clear'){o.textContent='';$('#terminalInput').value='';return}o.textContent+='\n>>> '+code+'\nRunning Python…\n';try{const response=await fetch('/api/python',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});const data=await response.json();o.textContent+=data.output||data.error||'Python finished with no output.'}catch(err){o.textContent+='Python runner unavailable. Start DevDeck with python server.py.'}o.scrollTop=o.scrollHeight;$('#terminalInput').value='' });

// Code editor: browser-local editing and downloads.
const editor=$('#codeEditor');
function editorStats(){if(!editor)return;$('#editorLines').textContent=editor.value.split(/\r?\n/).length+' lines';$('#editorStatus').textContent='Edited locally · '+editor.value.length+' characters'}
if(editor){editor.addEventListener('input',editorStats);editor.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();let a=editor.selectionStart,b=editor.selectionEnd;editor.setRangeText('  ',a,b,'end');editorStats()}})}
$('#editorLanguage').addEventListener('change',e=>{let ext={html:'html',css:'css',javascript:'js',python:'py',sql:'sql',json:'json',text:'txt'}[e.target.value];$('#editorFilename').value='untitled.'+ext});
$('#editorDownload').onclick=()=>downloadText($('#editorFilename').value||'untitled.txt',editor.value);
$('#editorPreview').onclick=()=>{let frame=$('#editorPreviewFrame');frame.classList.remove('hidden');frame.srcdoc=editor.value;toast('HTML preview updated in sandbox')};
$('#editorOpen').onclick=()=>$('#editorFileInput').click();
$('#editorFileInput').onchange=async e=>{let f=e.target.files[0];if(!f)return;editor.value=await f.text();$('#editorFilename').value=f.name;editorStats();toast('File opened locally')};
function downloadText(name,text){let blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);toast('Download started')}
let loadedFileName='edited.txt';
async function loadLocalFile(file){if(!file)return;loadedFileName=file.name;let text=await file.text();$('#fileContent').value=text;$('#fileMeta').textContent=`${file.name} · ${file.size.toLocaleString()} bytes · ${file.type||'text file'} · loaded locally`;toast('File loaded')}
$('#fileInput').onchange=e=>loadLocalFile(e.target.files[0]);
$('#fileDrop').addEventListener('dragover',e=>{e.preventDefault();$('#fileDrop').style.borderColor='#9ee6c0'});
$('#fileDrop').addEventListener('dragleave',()=>$('#fileDrop').style.borderColor='');
$('#fileDrop').addEventListener('drop',e=>{e.preventDefault();$('#fileDrop').style.borderColor='';loadLocalFile(e.dataTransfer.files[0])});
$('#fileDownload').onclick=()=>downloadText(loadedFileName,$('#fileContent').value);
$('#fileCopy').onclick=async()=>{await navigator.clipboard?.writeText($('#fileContent').value);toast('File contents copied')};
$('#fileClear').onclick=()=>{$('#fileContent').value='';$('#fileMeta').textContent='Contents cleared.'};
editorStats();
init();
