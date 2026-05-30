const STORAGE_KEY='web-study-notes-ultimate-ai-v1';
const HISTORY_LIMIT=80;
const CATEGORIES={
  'Web制作':['HTML','CSS','JavaScript','レスポンシブ','SEO','UI・デザイン','アクセシビリティ','実務メモ'],
  'GitHub':['Git基本操作','GitHub Pages','ブランチ','公開手順','Gitエラー'],
  'Webpack':['基本設定','npm','build','パス設定','Webpackエラー'],
  'エラー解析':['HTMLエラー','CSSエラー','JavaScriptエラー','npmエラー','GASエラー','CSP','404','TypeError'],
  'VSCode':['ショートカット','Emmet','拡張機能','スニペット'],
  '未分類':['未分類']
};
let state={notes:[],selectedId:null,ollamaUrl:'http://localhost:11434',model:'deepseek-coder:6.7b'};
let undoStack=[],redoStack=[];
const $=id=>document.getElementById(id);
const uid=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random());
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
function load(){try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)state={...state,...JSON.parse(raw)}}catch(e){console.warn(e)}}
function snapshot(){undoStack.push(JSON.stringify(state));if(undoStack.length>HISTORY_LIMIT)undoStack.shift();redoStack=[];}
function restore(serialized){state=JSON.parse(serialized);save();render();}
function undo(){if(!undoStack.length)return toast('戻せる履歴がありません');redoStack.push(JSON.stringify(state));restore(undoStack.pop());toast('1つ前に戻しました');}
function redo(){if(!redoStack.length)return toast('やり直せる履歴がありません');undoStack.push(JSON.stringify(state));restore(redoStack.pop());toast('やり直しました');}
function toast(msg){const el=$('toast');el.textContent=msg;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2400)}
function stripCode(text){return text.replace(/```[\s\S]*?```/g,' ').replace(/<[^>]+>/g,' ')}
function extractCodes(text){const blocks=[...text.matchAll(/```([\s\S]*?)```/g)].map(m=>m[1].trim());const lines=text.split('\n').filter(l=>/[{};]|<\/?\w+|const |let |function |npm |git /.test(l));return [...blocks,...lines].slice(0,12)}
function extractUrls(text){return [...text.matchAll(/https?:\/\/\S+/g)].map(m=>m[0].replace(/[)）.,、。]$/,''))}
function autoClassify(text){const t=text.toLowerCase();
  const has=(...ws)=>ws.some(w=>t.includes(w.toLowerCase()));
  if(has('webpack','webpack.config','loader','publicpath'))return ['Webpack',has('npm')?'npm':has('build')?'build':has('error','enoent')?'Webpackエラー':'基本設定'];
  if(has('git ','github','commit','push','repository','pages'))return ['GitHub',has('pages')?'GitHub Pages':has('error','fatal')?'Gitエラー':'Git基本操作'];
  if(has('csp','404','typeerror','enoent','cors','error','エラー'))return ['エラー解析',has('csp')?'CSP':has('404')?'404':has('typeerror')?'TypeError':has('npm','enoent')?'npmエラー':'JavaScriptエラー'];
  if(has('vscode','emmet','snippet','ctrl','command'))return ['VSCode',has('emmet')?'Emmet':has('snippet','スニペット')?'スニペット':'ショートカット'];
  if(has('css','flex','position','sticky','grid','transform','z-index'))return ['Web制作','CSS'];
  if(has('html','header','h1','img','aタグ','タグ'))return ['Web制作','HTML'];
  if(has('seo','検索','メタ','description'))return ['Web制作','SEO'];
  if(has('responsive','レスポンシブ','モバイル'))return ['Web制作','レスポンシブ'];
  if(has('javascript','js','dom','addEventListener'))return ['Web制作','JavaScript'];
  return ['未分類','未分類'];}
function makeTitle(text){const first=text.split('\n').map(s=>s.trim()).find(Boolean)||'無題メモ';return first.replace(/^【|】$/g,'').slice(0,42)}
function makeSummary(text){return stripCode(text).replace(/\s+/g,' ').trim().slice(0,120)||'コード・リンク中心のメモです。'}
function makeTags(text,major,minor){const base=[major,minor];const words=['HTML','CSS','JavaScript','flex','position','sticky','GitHub','Webpack','npm','CSP','SEO','VSCode','Emmet','GAS','エラー'];return [...new Set([...base,...words.filter(w=>text.toLowerCase().includes(w.toLowerCase()))])].slice(0,8)}
function createNote(text,aiData){const [major,minor]=autoClassify(text);return {id:uid(),title:aiData?.title||makeTitle(text),body:text,summary:aiData?.summary||makeSummary(text),major:aiData?.major||major,minor:aiData?.minor||minor,tags:aiData?.tags||makeTags(text,major,minor),favorite:false,codes:extractCodes(text),urls:extractUrls(text),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}}
function addNote(aiData){const text=$('rawInput').value.trim();if(!text)return toast('入力欄にメモを貼り付けてください');snapshot();state.notes.unshift(createNote(text,aiData));$('rawInput').value='';save();render();toast('保存しました');}
async function callOllama(prompt){const url=$('ollamaUrl').value.trim().replace(/\/$/,'');const model=$('modelSelect').value;const res=await fetch(`${url}/api/generate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,prompt,stream:false,format:'json'})});if(!res.ok)throw new Error('Ollama接続に失敗しました');const data=await res.json();return JSON.parse(data.response)}
async function aiOrganize(){const text=$('rawInput').value.trim();if(!text)return toast('入力欄にメモを貼り付けてください');try{$('aiStatus').textContent='AI整理中...';const schema=`次の学習メモをJSONだけで整理してください。キーは title, summary, major, minor, tags。大カテゴリーは Web制作/GitHub/Webpack/エラー解析/VSCode/未分類 から選択。小カテゴリーも自然に選択。本文:${text}`;const data=await callOllama(schema);addNote(data);$('aiStatus').textContent='AI整理完了';}catch(e){$('aiStatus').textContent='AI未接続。通常整理で保存しました。';addNote();}}
async function testAi(){try{$('aiStatus').textContent='確認中...';await callOllama('JSONで {"title":"接続OK","summary":"Ollama接続成功","major":"未分類","minor":"未分類","tags":["AI"]} だけ返してください');$('aiStatus').textContent='接続OK';}catch(e){$('aiStatus').textContent='接続できません。Ollama起動とモデル名を確認してください。'}}
function filteredNotes(){const q=$('searchInput').value.toLowerCase();const maj=$('majorFilter').value;const min=$('minorFilter').value;const fav=$('favoriteOnly').checked;return state.notes.filter(n=>(!q||[n.title,n.body,n.summary,...n.tags].join(' ').toLowerCase().includes(q))&&(!maj||n.major===maj)&&(!min||n.minor===min)&&(!fav||n.favorite));}
function renderFilters(){const maj=$('majorFilter'),min=$('minorFilter');const oldMaj=maj.value,oldMin=min.value;maj.innerHTML='<option value="">大カテゴリーすべて</option>'+Object.keys(CATEGORIES).map(c=>`<option>${c}</option>`).join('');maj.value=oldMaj;const minors=oldMaj?CATEGORIES[oldMaj]:[...new Set(Object.values(CATEGORIES).flat())];min.innerHTML='<option value="">小カテゴリーすべて</option>'+minors.map(c=>`<option>${c}</option>`).join('');min.value=oldMin;}
function render(){renderFilters();const board=$('board');const notes=filteredNotes();const groups=Object.entries(CATEGORIES);board.innerHTML=groups.map(([major,minors])=>`<div class="column" data-major="${major}" data-minor="${minors[0]}"><div class="column-head"><span class="column-title">${major}</span><span class="count">${notes.filter(n=>n.major===major).length}</span></div>${notes.filter(n=>n.major===major).map(cardHtml).join('')||'<div class="empty">ここにドラッグで移動</div>'}</div>`).join('');bindDrag();renderDetail();}
function cardHtml(n){return `<article class="card" draggable="true" data-id="${n.id}"><h3>${n.favorite?'★ ':''}${escapeHtml(n.title)}</h3><p>${escapeHtml(n.summary)}</p><div class="meta"><span class="tag">${escapeHtml(n.major)}</span><span class="tag">${escapeHtml(n.minor)}</span>${n.tags.slice(0,4).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join('')}</div><div class="card-actions"><button onclick="selectNote('${n.id}')">修正</button><button onclick="toggleFav('${n.id}')">★</button><button onclick="duplicateNote('${n.id}')">複製</button><button class="danger" onclick="deleteNote('${n.id}')">削除</button></div></article>`}
function escapeHtml(s=''){return String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}
function bindDrag(){document.querySelectorAll('.card').forEach(c=>{c.addEventListener('dragstart',e=>e.dataTransfer.setData('id',c.dataset.id))});document.querySelectorAll('.column').forEach(col=>{col.addEventListener('dragover',e=>{e.preventDefault();col.classList.add('drag-over')});col.addEventListener('dragleave',()=>col.classList.remove('drag-over'));col.addEventListener('drop',e=>{e.preventDefault();col.classList.remove('drag-over');const id=e.dataTransfer.getData('id');moveNote(id,col.dataset.major)})})}
function moveNote(id,major){const note=state.notes.find(n=>n.id===id);if(!note)return;snapshot();note.major=major;note.minor=CATEGORIES[major][0];note.updatedAt=new Date().toISOString();save();render();toast(`${major}へ移動しました`)}
window.selectNote=id=>{state.selectedId=id;save();renderDetail()}
function renderDetail(){const box=$('detailContent');const n=state.notes.find(x=>x.id===state.selectedId);if(!n){box.innerHTML='<p class="muted">メモが選択されていません。</p>';return}box.innerHTML=`<div class="edit-grid"><label>タイトル<input id="editTitle" value="${escapeHtml(n.title)}"></label><label>大カテゴリー<select id="editMajor">${Object.keys(CATEGORIES).map(c=>`<option ${c===n.major?'selected':''}>${c}</option>`).join('')}</select></label><label>小カテゴリー<select id="editMinor"></select></label><label>タグ<input id="editTags" value="${escapeHtml(n.tags.join(', '))}"></label><label>本文<textarea id="editBody">${escapeHtml(n.body)}</textarea></label><button class="primary" onclick="saveEdit('${n.id}')">修正を保存</button><h3>コード抽出</h3>${n.codes.length?`<pre class="code-box">${escapeHtml(n.codes.join('\n\n'))}</pre>`:'<p class="muted">コードは見つかりませんでした。</p>'}<h3>URL</h3>${n.urls.map(u=>`<p><a href="${u}" target="_blank" rel="noopener">${u}</a></p>`).join('')||'<p class="muted">URLなし</p>'}</div>`;updateEditMinor(n.minor);$('editMajor').addEventListener('change',()=>updateEditMinor())}
function updateEditMinor(selected){const major=$('editMajor').value;const el=$('editMinor');el.innerHTML=CATEGORIES[major].map(m=>`<option ${m===selected?'selected':''}>${m}</option>`).join('')}
window.saveEdit=id=>{const n=state.notes.find(x=>x.id===id);if(!n)return;snapshot();n.title=$('editTitle').value.trim()||'無題メモ';n.major=$('editMajor').value;n.minor=$('editMinor').value;n.tags=$('editTags').value.split(',').map(s=>s.trim()).filter(Boolean);n.body=$('editBody').value;n.summary=makeSummary(n.body);n.codes=extractCodes(n.body);n.urls=extractUrls(n.body);n.updatedAt=new Date().toISOString();save();render();toast('修正しました')}
window.toggleFav=id=>{snapshot();const n=state.notes.find(x=>x.id===id);n.favorite=!n.favorite;save();render()}
window.duplicateNote=id=>{const n=state.notes.find(x=>x.id===id);if(!n)return;snapshot();state.notes.unshift({...n,id:uid(),title:n.title+' コピー',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});save();render();toast('複製しました')}
window.deleteNote=id=>{if(!confirm('削除しますか？ Command/Ctrl+Zで戻せます。'))return;snapshot();state.notes=state.notes.filter(n=>n.id!==id);if(state.selectedId===id)state.selectedId=null;save();render();toast('削除しました')}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='web-study-notes-backup.json';a.click();URL.revokeObjectURL(a.href)}
function importData(file){const r=new FileReader();r.onload=()=>{try{snapshot();state=JSON.parse(r.result);save();render();toast('復元しました')}catch(e){toast('復元に失敗しました')}};r.readAsText(file)}
function boot(){load();$('ollamaUrl').value=state.ollamaUrl;$('modelSelect').value=state.model;['searchInput','majorFilter','minorFilter','favoriteOnly'].forEach(id=>$(id).addEventListener('input',render));$('majorFilter').addEventListener('change',()=>{$('minorFilter').value='';render()});$('addNoteBtn').addEventListener('click',()=>addNote());$('aiOrganizeBtn').addEventListener('click',aiOrganize);$('testAiBtn').addEventListener('click',testAi);$('undoBtn').addEventListener('click',undo);$('redoBtn').addEventListener('click',redo);$('exportBtn').addEventListener('click',exportData);$('importInput').addEventListener('change',e=>e.target.files[0]&&importData(e.target.files[0]));$('ollamaUrl').addEventListener('change',e=>{state.ollamaUrl=e.target.value;save()});$('modelSelect').addEventListener('change',e=>{state.model=e.target.value;save()});document.addEventListener('keydown',e=>{const mod=e.metaKey||e.ctrlKey;if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}if((e.ctrlKey&&e.key.toLowerCase()==='y')){e.preventDefault();redo()}});render()}
boot();
