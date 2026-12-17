/* SynTax Code starter UI. Android operations are backed by AndroidBridge. */
(() => {
  const $ = (id) => document.getElementById(id);
  const native = () => !!(window.SynTax && typeof window.SynTax.listFiles === 'function');
  if (native()) document.getElementById('previewNotice')?.remove();
  const state = { files: [], activePath: null, tabs: [], models: new Map(), dirty: new Set(), editor: null, monacoReady: false, fontSize: 14, project: 'Workspace', terminalOpen: !window.matchMedia('(max-width:760px)').matches, collapsedDirs: new Set(), extensionTab: 'marketplace', extensions: loadExtensionState() };
  let toastTimer;

  function toast(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }
  const EXTENSIONS = [
    {id:'ms-python.python',name:'Python',publisher:'Microsoft',category:'Programming Languages',icon:'🐍',kind:'python',description:'Python language support with syntax highlighting, navigation hints and editor integration.',language:['python']},
    {id:'ms-vscode.cpptools',name:'C/C++',publisher:'Microsoft',category:'Programming Languages',icon:'C++',kind:'code',description:'C and C++ language support with editor grammar and project-file recognition.',language:['c','cpp']},
    {id:'redhat.java',name:'Language Support for Java',publisher:'Red Hat',category:'Programming Languages',icon:'☕',kind:'code',description:'Java syntax highlighting and language-aware editing support.',language:['java']},
    {id:'ms-vscode.js-ts',name:'JavaScript and TypeScript',publisher:'Microsoft',category:'Programming Languages',icon:'JS',kind:'js',description:'JavaScript and TypeScript language modes for editing JS, JSX, TS and TSX files.',language:['javascript','typescript']},
    {id:'vscode.html-css',name:'HTML CSS Support',publisher:'SynTax Community',category:'Programming Languages',icon:'◇',kind:'web',description:'HTML and CSS language modes for web projects.',language:['html','css']},
    {id:'pawn.language',name:'PAWNO Language Support',publisher:'Community',category:'Programming Languages',icon:'P',kind:'code',description:'PAWN / PAWNO file recognition and editor language configuration.',language:[]},
    {id:'esbenp.prettier-vscode',name:'Prettier - Code formatter',publisher:'Prettier',category:'Code Quality',icon:'✦',kind:'tools',description:'Opinionated code formatter for supported languages. Preview catalog entry only.'},
    {id:'dbaeumer.vscode-eslint',name:'ESLint',publisher:'Microsoft',category:'Code Quality',icon:'✓',kind:'tools',description:'Find and highlight JavaScript and TypeScript linting issues.'},
    {id:'usernamehw.errorlens',name:'Error Lens',publisher:'Alexander',category:'Code Quality',icon:'⚠',kind:'tools',description:'Makes diagnostics easier to notice directly in the editor.'},
    {id:'streetsidesoftware.code-spell-checker',name:'Code Spell Checker',publisher:'Street Side Software',category:'Code Quality',icon:'Aa',kind:'tools',description:'Spell checking for source code comments and text.'},
    {id:'editorconfig.editorconfig',name:'EditorConfig for VS Code',publisher:'EditorConfig',category:'Code Quality',icon:'⚙',kind:'tools',description:'Reads EditorConfig settings to keep formatting consistent.'},
    {id:'oderwat.indent-rainbow',name:'indent-rainbow',publisher:'oderwat',category:'Code Quality',icon:'▥',kind:'tools',description:'Colorizes indentation levels for easier code reading.'},
    {id:'2gua.rainbow-brackets',name:'Rainbow Brackets',publisher:'2gua',category:'Code Quality',icon:'()',kind:'tools',description:'Colorizes matching bracket pairs.'},
    {id:'editor.emmet',name:'Emmet',publisher:'Microsoft',category:'Web Development',icon:'⚡',kind:'web',description:'HTML and CSS abbreviation expansion support.'},
    {id:'ritwickdey.liveserver',name:'Live Server',publisher:'Ritwick Dey',category:'Web Development',icon:'◉',kind:'web',description:'Launches a local development server when a compatible runtime is available.'},
    {id:'bradlc.vscode-tailwindcss',name:'Tailwind CSS IntelliSense',publisher:'Tailwind Labs',category:'Web Development',icon:'≋',kind:'web',description:'Autocomplete and editor hints for Tailwind CSS projects.'},
    {id:'formulahendry.auto-rename-tag',name:'Auto Rename Tag',publisher:'Jun Han',category:'Web Development',icon:'⇄',kind:'web',description:'Renames matching HTML and XML tags together.'},
    {id:' christian-kohler.path-intellisense'.trim(),name:'Path IntelliSense',publisher:'Christian Kohler',category:'Web Development',icon:'↗',kind:'web',description:'Path completion for files in a project.'},
    {id:'humao.rest-client',name:'REST Client',publisher:'Huachao Mao',category:'Web Development',icon:'⇧',kind:'web',description:'Send HTTP requests from editable .http request files.'},
    {id:'eamodio.gitlens',name:'GitLens',publisher:'GitKraken',category:'Developer Tools',icon:'⑂',kind:'tools',description:'Git history and repository insights for supported Git integrations.'},
    {id:'ms-azuretools.vscode-docker',name:'Docker',publisher:'Microsoft',category:'Developer Tools',icon:'▣',kind:'tools',description:'Tools for managing Docker containers and images.'},
    {id:'yzhang.markdown-all-in-one',name:'Markdown All in One',publisher:'Yu Zhang',category:'Developer Tools',icon:'M↓',kind:'code',description:'Markdown editing shortcuts, preview helpers and formatting.'},
    {id:'redhat.vscode-yaml',name:'YAML',publisher:'Red Hat',category:'Developer Tools',icon:'Y',kind:'code',description:'YAML language support and validation integration.',language:['yaml']},
    {id:'mtxr.sqltools',name:'SQLTools',publisher:'Mateus Rodrigues',category:'Developer Tools',icon:'▤',kind:'tools',description:'SQL workspace and database tooling for configured drivers.'},
    {id:'eg2.vscode-npm-script',name:'npm IntelliSense',publisher:'Christian Kohler',category:'Developer Tools',icon:'npm',kind:'js',description:'Autocomplete npm dependencies and package scripts.'},
    {id:'pkief.material-icon-theme',name:'Material Icon Theme',publisher:'Philipp Kief',category:'Themes & UI',icon:'🗂',kind:'theme',description:'Material Design file and folder icons.'},
    {id:'zhuangtongfa.material-theme',name:'Material Theme',publisher:'Community',category:'Themes & UI',icon:'◐',kind:'theme',description:'A collection of popular dark editor color themes.'},
    {id:'subtle.solutions.one-dark-pro',name:'One Dark Pro',publisher:'binaryify',category:'Themes & UI',icon:'◑',kind:'theme',description:'One Dark inspired editor theme listing.'}
  ];
  function loadExtensionState(){
    try { const parsed=JSON.parse(localStorage.getItem('syntax_extension_state')||'{}'); return parsed&&typeof parsed==='object'?parsed:{}; }
    catch(_) { return {}; }
  }
  function saveExtensionState(){ localStorage.setItem('syntax_extension_state',JSON.stringify(state.extensions)); }
  function extensionInstalled(id){ return !!state.extensions[id]; }
  function installedCount(){ return Object.values(state.extensions).filter(x=>x&&x.installed).length; }
  function updateExtensionBadges(){
    const count=installedCount(); $('installedCount').textContent=count;
    const badge=$('extensionActivityBadge'); badge.textContent=count; badge.style.display=count?'block':'none';
  }
  function setExtensionTab(tab){
    state.extensionTab=tab;
    $('extTabMarketplace').classList.toggle('active',tab==='marketplace');
    $('extTabInstalled').classList.toggle('active',tab==='installed');
    $('extensionCategory').style.visibility=tab==='marketplace'?'visible':'hidden';
    renderExtensions();
  }
  function refreshExtensions(){ state.extensions=loadExtensionState(); updateExtensionBadges(); renderExtensions(); toast('Extension list refreshed.'); }
  function renderExtensions(){
    const list=$('extensionList'); if(!list)return;
    const query=($('extensionSearch')?.value||'').trim().toLowerCase();
    const category=$('extensionCategory')?.value||'all';
    let entries=EXTENSIONS.filter(ext=>{
      const installed=extensionInstalled(ext.id)&&state.extensions[ext.id].installed;
      if(state.extensionTab==='installed'&&!installed)return false;
      if(state.extensionTab==='marketplace'&&category!=='all'&&ext.category!==category)return false;
      return !query||[ext.name,ext.publisher,ext.description,ext.category].join(' ').toLowerCase().includes(query);
    });
    $('extensionResultLabel').textContent=state.extensionTab==='installed'?'INSTALLED EXTENSIONS':(query?'SEARCH RESULTS':'POPULAR EXTENSIONS');
    list.innerHTML='';
    if(!entries.length){
      const empty=document.createElement('div');empty.className='ext-empty';
      empty.innerHTML=state.extensionTab==='installed'?'<strong>No extensions installed</strong>Install extensions from Marketplace to see them here.':'<strong>No extensions found</strong>Try another search or category.';
      list.append(empty);updateExtensionBadges();return;
    }
    entries.forEach(ext=>{
      const record=state.extensions[ext.id]||{};const installed=!!record.installed;const enabled=installed&&record.enabled!==false;
      const card=document.createElement('article');card.className='ext-card';card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',ext.name+' extension details');
      const icon=document.createElement('div');icon.className='ext-icon '+ext.kind;icon.textContent=ext.icon;
      const main=document.createElement('div');main.className='ext-main';
      const row=document.createElement('div');row.className='ext-name-row';
      const name=document.createElement('span');name.className='ext-name';name.textContent=ext.name;row.append(name);
      
      const publisher=document.createElement('div');publisher.className='ext-publisher';publisher.textContent=ext.publisher+' · Catalog listing';
      const desc=document.createElement('div');desc.className='ext-description';desc.textContent=ext.description;
      const meta=document.createElement('div');meta.className='ext-meta';meta.textContent=ext.category+'  ·  Catalog listing';
      main.append(row,publisher,desc,meta);card.append(icon,main);
      const action=document.createElement('button');action.className='ext-action '+(!installed?'primary':'');
      action.textContent=!installed?'Install':(enabled?'Disable':'Enable');
      action.onclick=(event)=>{event.stopPropagation();toggleExtension(ext.id);};
      if(installed&&state.extensionTab==='installed'){
        const uninstall=document.createElement('button');uninstall.className='ext-action danger';uninstall.textContent='Uninstall';uninstall.onclick=(event)=>{event.stopPropagation();uninstallExtension(ext.id);};main.append(uninstall);
      }
      main.append(action);
      card.onclick=()=>showExtensionDetails(ext.id);card.onkeydown=(event)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showExtensionDetails(ext.id);}};
      list.append(card);
    });
    updateExtensionBadges();
  }
  function toggleExtension(id){
    const ext=EXTENSIONS.find(x=>x.id===id);if(!ext)return;
    const existing=state.extensions[id];
    if(!existing||!existing.installed){state.extensions[id]={installed:true,enabled:true,version:ext.version,installedAt:Date.now()};toast(ext.name+' added to this preview.');}
    else {state.extensions[id].enabled=existing.enabled===false;toast(ext.name+(state.extensions[id].enabled?' enabled.':' disabled.'));}
    saveExtensionState();refreshLanguageForActiveFile();renderExtensions();
  }
  function uninstallExtension(id){
    const ext=EXTENSIONS.find(x=>x.id===id);if(!ext)return;
    if(!confirm('Uninstall '+ext.name+' from this browser preview?'))return;
    delete state.extensions[id];saveExtensionState();refreshLanguageForActiveFile();renderExtensions();toast(ext.name+' removed.');
  }
  function showExtensionDetails(id){
    const ext=EXTENSIONS.find(x=>x.id===id);if(!ext)return;
    const installed=!!(state.extensions[id]&&state.extensions[id].installed);const enabled=installed&&state.extensions[id].enabled!==false;
    const layer=document.createElement('div');layer.className='ext-detail';layer.onclick=(e)=>{if(e.target===layer)layer.remove();};
    const card=document.createElement('div');card.className='ext-detail-card';
    const head=document.createElement('div');head.className='ext-detail-head';
    const icon=document.createElement('div');icon.className='ext-icon '+ext.kind;icon.textContent=ext.icon;
    const titleWrap=document.createElement('div');titleWrap.innerHTML='<div class="ext-detail-title"></div><div class="ext-publisher"></div>';titleWrap.children[0].textContent=ext.name;titleWrap.children[1].textContent=ext.publisher;
    const close=document.createElement('button');close.className='ext-detail-close';close.textContent='×';close.onclick=()=>layer.remove();head.append(icon,titleWrap,close);
    const copy=document.createElement('p');copy.className='ext-detail-copy';copy.textContent=ext.description+' This is a catalog preview entry, not a verified VS Code extension package. No third-party extension package is downloaded or executed.';
    card.append(head,copy);
    [['Package version','Not supplied in browser preview'],['Category',ext.category],['Publisher','Display metadata only; not registry-verified'],['Compatibility','Catalog preview only · Not a .vsix package'],['Preview state',installed?(enabled?'Saved as installed · Enabled':'Saved as installed · Disabled'):'Not installed']].forEach(([k,v])=>{const row=document.createElement('div');row.className='ext-detail-row';const a=document.createElement('span'),b=document.createElement('b');a.textContent=k;b.textContent=v;row.append(a,b);card.append(row);});
    const actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px;justify-content:flex-end;margin-top:16px';
    const action=document.createElement('button');action.className='primary-action';action.textContent=!installed?'Install':(enabled?'Disable':'Enable');action.onclick=()=>{toggleExtension(id);layer.remove();};actions.append(action);
    if(installed){const remove=document.createElement('button');remove.className='secondary-action';remove.textContent='Uninstall';remove.onclick=()=>{layer.remove();uninstallExtension(id);};actions.append(remove);}
    card.append(actions);layer.append(card);document.body.append(layer);
  }
  function extensionEnables(language){
    const ids={python:['ms-python.python'],cpp:['ms-vscode.cpptools'],c:['ms-vscode.cpptools'],java:['redhat.java'],javascript:['ms-vscode.js-ts'],typescript:['ms-vscode.js-ts'],html:['vscode.html-css'],css:['vscode.html-css'],yaml:['redhat.vscode-yaml']};
    return (ids[language]||[]).some(id=>state.extensions[id]?.installed&&state.extensions[id]?.enabled!==false);
  }
  function refreshLanguageForActiveFile(){if(state.activePath){const lang=languageFor(state.activePath);$('languageStatus').textContent=lang==='plaintext'?'Plain Text':lang.toUpperCase();if(state.monacoReady&&state.models.has(state.activePath))monaco.editor.setModelLanguage(state.models.get(state.activePath),lang);}}

  function nativeResult(raw) {
    const result = JSON.parse(raw);
    if (!result.ok) throw new Error(result.error || 'Operation failed');
    return result;
  }
  function fileIcon(path, directory) {
    if (directory) return '▸';
    const ext = path.split('.').pop().toLowerCase();
    return ({js:'◈',mjs:'◈',cjs:'◈',ts:'◈',tsx:'◈',jsx:'◈',py:'🐍',html:'◇',css:'#',json:'{}',md:'M',cpp:'C',h:'C',java:'J',xml:'◇',yml:'Y',yaml:'Y',sql:'▤',sh:'›',env:'⚙'})[ext] || '·';
  }
  function languageFor(path) {
    const ext = (path.split('.').pop() || '').toLowerCase();
    const language = ({js:'javascript',mjs:'javascript',cjs:'javascript',ts:'typescript',tsx:'typescript',jsx:'javascript',py:'python',html:'html',css:'css',json:'json',md:'markdown',cpp:'cpp',cc:'cpp',c:'c',h:'cpp',java:'java',xml:'xml',yml:'yaml',yaml:'yaml',sql:'sql',sh:'shell',bash:'shell'})[ext] || 'plaintext';
    const gated = ['python','cpp','c','java','javascript','typescript','html','css','yaml'];
    return gated.includes(language) && !extensionEnables(language) ? 'plaintext' : language;
  }
  function fileName(path) { return path.split('/').pop(); }
  async function refreshFiles() {
    try {
      if (native()) {
        const data = nativeResult(SynTax.listFiles());
        state.files = data.files || [];
        state.project = SynTax.projectName();
      } else {
        state.files = JSON.parse(localStorage.getItem('syntax_demo_files') || '[]');
        state.project = localStorage.getItem('syntax_demo_project') || 'Browser Workspace';
      }
      $('projectLabel').textContent = state.project;
      $('treeProjectName').textContent = state.project;
      $('statusProject').textContent = state.project;
      renderTree();
      updateEnvStatus();
    } catch (e) { toast(e.message); }
  }
  function renderTree() {
    const tree = $('fileTree'); tree.innerHTML = '';
    if (!state.files.length) {
      tree.innerHTML = '<div class="empty-hint">No files yet. Create a file or folder to begin.</div>';
      return;
    }
    state.files.forEach((item) => {
      const parts = item.path.split('/');
      const hiddenByParent = parts.slice(0, -1).some((_, index) => state.collapsedDirs.has(parts.slice(0, index + 1).join('/')));
      if (hiddenByParent) return;
      const row = document.createElement('button'); row.className = 'tree-item' + (state.activePath === item.path ? ' selected' : ''); row.style.paddingLeft = (10 + parts.length * 12) + 'px';
      const icon = document.createElement('span'); icon.className = 'tree-icon'; icon.textContent = item.directory ? (state.collapsedDirs.has(item.path) ? '▸' : '▾') : fileIcon(item.path, false);
      const name = document.createElement('span'); name.className = 'tree-name'; name.textContent = item.name;
      row.append(icon, name);
      if (!item.directory) row.onclick = () => openFile(item.path);
      else row.onclick = () => { if (state.collapsedDirs.has(item.path)) state.collapsedDirs.delete(item.path); else state.collapsedDirs.add(item.path); renderTree(); };
      row.oncontextmenu = (event) => { event.preventDefault(); manageEntry(item); };
      tree.append(row);
    });
  }
  function manageEntry(item) {
    const choice = prompt(`${item.directory ? 'Folder' : 'File'}: ${item.path}\nType R to rename, D to delete, or cancel.`);
    if (!choice) return;
    if (choice.toLowerCase() === 'r') renameEntry(item.path);
    if (choice.toLowerCase() === 'd') deleteEntry(item.path);
  }
  async function openFile(path) {
    try {
      let content;
      if (native()) content = nativeResult(SynTax.readFile(path)).content;
      else content = localStorage.getItem('syntax_file:' + path) || '';
      if (!state.tabs.includes(path)) state.tabs.push(path);
      state.activePath = path;
      if (state.monacoReady) {
        let model = state.models.get(path);
        if (!model) {
          model = monaco.editor.createModel(content, languageFor(path));
          state.models.set(path, model);
          model.onDidChangeContent(() => {
            state.dirty.add(path); renderTabs(); $('statusMessage').textContent = 'Unsaved changes';
          });
        }
        state.editor.setModel(model);
        $('monacoHost').classList.remove('hidden'); $('fallbackEditor').classList.add('hidden');
      } else {
        $('fallbackEditor').value = content;
        $('fallbackEditor').classList.remove('hidden'); $('monacoHost').classList.add('hidden');
      }
      $('welcome').classList.add('hidden');
      $('languageStatus').textContent = languageFor(path).toUpperCase();
      renderTabs(); renderTree(); updateEnvStatus();
      $('statusMessage').textContent = 'Opened ' + fileName(path);
    } catch (e) { toast(e.message); }
  }
  function renderTabs() {
    const host = $('tabs'); host.innerHTML = '';
    if (!state.tabs.length) { host.innerHTML = '<div class="no-tabs">No file open</div>'; return; }
    state.tabs.forEach(path => {
      const tab = document.createElement('div'); tab.className = 'tab' + (path === state.activePath ? ' active' : '');
      const name = document.createElement('span'); name.className = 'tab-name'; name.textContent = fileName(path);
      tab.append(name);
      if (state.dirty.has(path)) { const dot = document.createElement('span'); dot.className = 'dirty-dot'; tab.append(dot); }
      const close = document.createElement('button'); close.className = 'tab-close'; close.textContent = '×'; close.onclick = (e) => { e.stopPropagation(); closeTab(path); }; tab.append(close);
      tab.onclick = () => openFile(path); host.append(tab);
    });
  }
  async function saveActive() {
    if (!state.activePath) { toast('Open a file before saving.'); return; }
    try {
      const content = state.monacoReady ? (state.models.get(state.activePath)?.getValue() ?? '') : $('fallbackEditor').value;
      if (native()) nativeResult(SynTax.saveFile(state.activePath, content));
      else localStorage.setItem('syntax_file:' + state.activePath, content);
      state.dirty.delete(state.activePath); renderTabs(); $('statusMessage').textContent = 'Saved'; toast('Saved ' + fileName(state.activePath));
      updateEnvStatus();
    } catch (e) { toast(e.message); }
  }
  async function newEntry(directory) {
    const name = prompt(directory ? 'New folder path (example: src/components)' : 'New file path (example: src/main.py)');
    if (!name) return;
    const clean = name.trim().replace(/^\/+/, '');
    if (!clean || clean.split('/').some(part => !part || part === '.' || part === '..')) { toast('Enter a valid relative path.'); return; }
    try {
      if (native()) nativeResult(SynTax.createEntry(clean, directory));
      else {
        if (directory) { state.files.push({name: clean.split('/').pop(), path: clean, directory:true, size:0}); }
        else { localStorage.setItem('syntax_file:' + clean, ''); state.files.push({name: clean.split('/').pop(), path: clean, directory:false, size:0}); }
        localStorage.setItem('syntax_demo_files', JSON.stringify(state.files));
      }
      await refreshFiles();
      if (!directory) await openFile(clean);
      toast(directory ? 'Folder created.' : 'File created.');
    } catch (e) { toast(e.message); }
  }
  async function renameEntry(path) {
    const name = prompt('New name:', fileName(path)); if (!name) return;
    try {
      let result;
      if (native()) result = nativeResult(SynTax.renameEntry(path, name));
      else {
        const newPath = path.split('/').slice(0,-1).concat(name).join('/');
        const value = localStorage.getItem('syntax_file:' + path);
        if (value !== null) { localStorage.setItem('syntax_file:' + newPath, value); localStorage.removeItem('syntax_file:' + path); }
        state.files = state.files.map(f => f.path === path ? {...f, name, path:newPath} : f);
        localStorage.setItem('syntax_demo_files', JSON.stringify(state.files)); result = {newPath};
      }
      if (state.activePath === path) state.activePath = result.newPath;
      state.tabs = state.tabs.map(t => t === path ? result.newPath : t);
      await refreshFiles(); if (state.activePath) await openFile(state.activePath);
    } catch (e) { toast(e.message); }
  }
  async function deleteEntry(path) {
    if (!confirm(`Delete “${path}” and its contents? This cannot be undone.`)) return;
    try {
      if (native()) nativeResult(SynTax.deleteEntry(path));
      else {
        localStorage.removeItem('syntax_file:' + path);
        state.files = state.files.filter(f => f.path !== path && !f.path.startsWith(path + '/'));
        localStorage.setItem('syntax_demo_files', JSON.stringify(state.files));
      }
      state.tabs = state.tabs.filter(t => t !== path && !t.startsWith(path + '/'));
      if (state.activePath === path) { state.activePath = null; showWelcome(); }
      await refreshFiles(); renderTabs();
    } catch (e) { toast(e.message); }
  }
  function showWelcome() {
    $('welcome').classList.remove('hidden'); $('monacoHost').classList.add('hidden'); $('fallbackEditor').classList.add('hidden');
  }
  function closeTab(path) {
    if (state.dirty.has(path) && !confirm('Discard unsaved changes?')) return;
    state.tabs = state.tabs.filter(t => t !== path); state.dirty.delete(path);
    const model = state.models.get(path); if (model) model.dispose(); state.models.delete(path);
    if (state.activePath === path) {
      state.activePath = state.tabs[state.tabs.length - 1] || null;
      if (state.activePath) openFile(state.activePath); else showWelcome();
    }
    renderTabs();
  }
  async function createProject() {
    const name = prompt('Project name'); if (!name) return;
    try {
      if (native()) nativeResult(SynTax.createProject(name));
      else { localStorage.setItem('syntax_demo_project', name); state.files=[]; localStorage.setItem('syntax_demo_files','[]'); }
      state.tabs.forEach(t => { const m=state.models.get(t); if(m)m.dispose(); }); state.tabs=[]; state.models.clear(); state.dirty.clear(); state.activePath=null; showWelcome();
      await refreshFiles(); renderTabs(); toast('Empty project created.');
    } catch(e) { toast(e.message); }
  }
  async function switchProject() {
    if (!native()) { toast('Project switching is available in the Android app.'); return; }
    const projects = JSON.parse(SynTax.projectList()).map(p => p.name);
    const name = prompt('Enter an existing project name:\n' + projects.join('\n'));
    if (!name) return;
    try {
      nativeResult(SynTax.openProject(name));
      state.tabs=[]; state.models.forEach(m=>m.dispose()); state.models.clear(); state.dirty.clear(); state.activePath=null; state.collapsedDirs.clear(); showWelcome();
      await refreshFiles(); renderTabs();
    } catch(e) { toast(e.message); }
  }
  function searchFiles(query) {
    const host = $('searchResults'); host.innerHTML = '';
    if (!query.trim()) return;
    state.files.filter(f => !f.directory && f.path.toLowerCase().includes(query.toLowerCase())).forEach(f => {
      const button = document.createElement('button'); button.className='search-result'; button.textContent=f.path; button.onclick=()=>openFile(f.path); host.append(button);
    });
  }
  function showPanel(panel) {
    ['explorer','search','extensions','settings'].forEach(name => $(name+'Panel').classList.toggle('hidden', name !== panel));
    $('sidebarTitle').textContent = panel.toUpperCase();
    document.querySelectorAll('.activity').forEach(b => b.classList.toggle('active', b.dataset.panel === panel));
    toggleSidebar(true);
    if (panel === 'search') $('fileSearch').focus();
  }
  function toggleSidebar(force) {
    const sidebar = $('sidebar');
    if (window.matchMedia('(max-width:760px)').matches) sidebar.classList.toggle('open', force === undefined ? !sidebar.classList.contains('open') : force);
  }
  function toggleTerminal() {
    state.terminalOpen = !state.terminalOpen;
    $('terminalPanel').classList.toggle('collapsed', !state.terminalOpen);
    if (state.terminalOpen) setTimeout(()=> $('terminalInput').focus(), 100);
  }
  function appendTerminal(message, kind='normal') {
    const line = document.createElement('div'); line.className='terminal-line ' + kind; line.textContent=message;
    $('terminalOutput').append(line); $('terminalOutput').scrollTop=$('terminalOutput').scrollHeight;
  }
  function submitCommand(event) {
    event.preventDefault(); const input=$('terminalInput'); const command=input.value.trim(); if(!command)return; input.value='';
    $('terminalStatus').textContent='Running';
    if (native()) SynTax.runCommand(command);
    else appendTerminal('Desktop browser mode has no native shell connection. Open this project in the Android app for sandboxed shell execution.', 'error');
  }
  function stopProcess() { if(native()) SynTax.stopProcess(); else appendTerminal('No native process is running.','muted'); }
  function clearTerminal() { $('terminalOutput').innerHTML=''; }
  function showRuntimeInfo() {
    if (!native()) { appendTerminal('Browser preview: native runtimes are not available here.','muted'); return; }
    const info=JSON.parse(SynTax.runtimeInfo());
    appendTerminal('Python: ' + info.python, 'info');
    appendTerminal('Node.js: ' + info.node, 'error');
    appendTerminal('Shell: ' + info.shell, 'info');
  }
  function updateEnvStatus() {
    let found=false;
    if(native()) found=SynTax.hasEnvFile();
    else found=state.files.some(f=>f.path==='.env');
    $('envStatus').textContent=found?'.env: detected':'.env: not detected';
    $('envStatus').style.color=found?'#d7e6a5':'';
  }
  function runCurrent() {
    if (!state.activePath) { toast('Open a source file first.'); return; }
    saveActive();
    const path=state.activePath;
    if (path.toLowerCase().endsWith('.py')) {
      if (native()) { if(!$('terminalPanel').classList.contains('collapsed')) {} else toggleTerminal(); SynTax.runPython(path); }
      else appendTerminal('Python runs in the Android app through Chaquopy. Browser preview does not execute Python.', 'error');
    } else if (/\.(js|mjs|cjs|ts)$/.test(path.toLowerCase())) {
      appendTerminal('Node.js runtime is not integrated in this starter build. No JavaScript execution was attempted.', 'error');
      if ($('terminalPanel').classList.contains('collapsed')) toggleTerminal();
    } else {
      appendTerminal('Run is currently wired to Python files. This file type has no configured runtime.', 'muted');
      if ($('terminalPanel').classList.contains('collapsed')) toggleTerminal();
    }
  }
  function onFallbackInput() { if (state.activePath) { state.dirty.add(state.activePath); renderTabs(); $('statusMessage').textContent='Unsaved changes'; } }
  function changeFont(delta) { state.fontSize=Math.max(10,Math.min(24,state.fontSize+delta)); if(state.editor)state.editor.updateOptions({fontSize:state.fontSize}); $('fallbackEditor').style.fontSize=state.fontSize+'px'; }
  function setWordWrap(value) { if(state.editor)state.editor.updateOptions({wordWrap:value?'on':'off'}); }
  function initEditor() {
    if (!window.require) { $('fallbackEditor').classList.remove('hidden'); $('monacoHost').classList.add('hidden'); return; }
    const base='https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/';
    window.MonacoEnvironment = { getWorkerUrl: function () { return 'data:text/javascript;charset=utf-8,' + encodeURIComponent("self.MonacoEnvironment={baseUrl:'"+base+"'};importScripts('"+base+"vs/base/worker/workerMain.js');"); } };
    require.config({paths:{vs:base+'vs'}});
    require(['vs/editor/editor.main'], function () {
      state.editor=monaco.editor.create($('monacoHost'), {
        value:'', language:'plaintext', theme:'vs-dark', automaticLayout:true, fontSize:state.fontSize,
        minimap:{enabled:window.innerWidth>760}, scrollBeyondLastLine:false, smoothScrolling:true,
        wordWrap:'off', tabSize:4, insertSpaces:true, renderWhitespace:'selection',
        automaticLayout:true, bracketPairColorization:{enabled:true}, guides:{bracketPairs:true}
      });
      state.monacoReady=true;
      state.editor.onDidChangeCursorPosition(e => $('cursorStatus').textContent=`Ln ${e.position.lineNumber}, Col ${e.position.column}`);
      state.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, saveActive);
      $('monacoHost').classList.add('hidden');
      $('fallbackEditor').classList.add('hidden');
      if (state.activePath) openFile(state.activePath);
    }, function () { $('fallbackEditor').classList.remove('hidden'); $('monacoHost').classList.add('hidden'); $('statusMessage').textContent = 'Basic editor mode · Monaco unavailable'; });
  }
  function loadMonacoAsync() {
    if (window.require && typeof window.require.config === 'function') { initEditor(); return; }
    const loader = document.createElement('script');
    loader.src = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/loader.js';
    loader.async = true;
    loader.onload = () => {
      try { initEditor(); }
      catch (error) {
        $('fallbackEditor').classList.remove('hidden');
        $('monacoHost').classList.add('hidden');
        $('statusMessage').textContent = 'Basic editor mode · ' + String(error.message || error).slice(0, 70);
      }
    };
    loader.onerror = () => {
      $('fallbackEditor').classList.remove('hidden');
      $('monacoHost').classList.add('hidden');
      $('statusMessage').textContent = 'Basic editor mode · Connect to load Monaco';
    };
    document.head.appendChild(loader);
  }
  window.onNativeOutput = (message, kind) => { appendTerminal(message, kind); $('terminalStatus').textContent=kind==='error'?'Error':'Idle'; };
  window.addEventListener('resize', () => { if(state.editor)state.editor.layout(); });
  window.addEventListener('keydown', (e) => { if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='s') { e.preventDefault(); saveActive(); } });

  // Public handlers used by inline controls.
  Object.assign(window, {saveActive,newEntry,createProject,switchProject,refreshFiles,showPanel,toggleTerminal,submitCommand,stopProcess,clearTerminal,showRuntimeInfo,runCurrent,searchFiles,changeFont,setWordWrap,onFallbackInput,setExtensionTab,renderExtensions,refreshExtensions});
  // Keep the first launch useful even when the Monaco CDN is unavailable.
  // An empty workspace must show New File / Create Project rather than a blank editor.
  if (!state.terminalOpen) $('terminalPanel').classList.add('collapsed');
  showWelcome();
  $('statusMessage').textContent = 'Ready · Create a file to begin';
  refreshFiles();
  updateExtensionBadges();
  renderExtensions();
  initEditor();
  loadMonacoAsync();

  window.addEventListener('error', (event) => {
    const status = $('statusMessage');
    if (status) status.textContent = 'UI error: ' + String(event.message || 'Unknown error').slice(0, 90);
    console.error('SynTax UI error:', event.message, event.filename, event.lineno);
  });
})();
