const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const source = fs.readFileSync('app.js', 'utf8');
const aiContextSource = fs.readFileSync('workspace-intelligence.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');
const qualityCss = fs.readFileSync('quality-guardrails.css', 'utf8');
const documentFunction = fs.readFileSync('supabase/functions/document-json/index.ts', 'utf8');
const documentExtractor = fs.readFileSync('document-extractor.js', 'utf8');
const analyticsSource = fs.readFileSync('analytics.js', 'utf8');
const authSource = fs.readFileSync('auth.js', 'utf8');
assert.ok(authSource.includes(".from('profiles').upsert(profile,{onConflict:'id'})"), 'Auth profile persistence must target the deployed public.profiles table');
assert.ok(!authSource.includes(".from('user_profiles')"), 'Auth must not write to the nonexistent user_profiles table');
const uiSystemCss = fs.readFileSync('ui-ux-system.css', 'utf8');
assert.match(html, /class="one-more-feature" data-page="profile"[\s\S]*?<b>My profile<\/b>/, 'Mobile More menu must provide a direct My profile route');
assert.match(uiSystemCss, /@media \(max-width: 760px\)[\s\S]*?\.one-account-menu > div#one-account-pop:not\(\[hidden\]\)[\s\S]*?position: fixed/, 'Mobile account popover must escape the horizontally scrolling topbar clipping context');
assert.match(uiSystemCss, /max-height: calc\(100dvh[\s\S]*?overflow-y: auto/, 'Mobile profile menu must remain scrollable on short screens');



// Personal analytics metrics are counts, not arrays; keep the dashboard from rendering "undefined".
assert.ok(source.includes('notes:notes.length,documents:docs.length'), 'Workspace metrics must expose numeric note and document counts');
assert.ok(analyticsSource.includes("metric('Notes',notes,'Saved notes')"), 'Personal analytics must render the numeric notes count');
assert.ok(analyticsSource.includes("metric('Uploaded documents',docs,'Files in your workspace')"), 'Personal analytics must render the numeric document count');
assert.ok(!/metric\('Notes',\s*notes\.length/.test(analyticsSource), 'Personal analytics must not read .length from the numeric notes count');
assert.ok(!/metric\('Uploaded documents',\s*docs\.length/.test(analyticsSource), 'Personal analytics must not read .length from the numeric document count');


// Document JSON must accept a normal HTTP Bearer token (not a literal \\s sequence).
assert.match(documentFunction, /\.match\(\/\^Bearer\\s\+\(\.\+\)\$\/i\)/);
const bearerPattern = /^Bearer\s+(.+)$/i;
for (const header of ['Bearer test-token', 'bearer another-token']) {
  assert.ok(bearerPattern.exec(header)?.[1], 'Document JSON rejected a valid Bearer header');
}
assert.equal(bearerPattern.exec('Basic test-token'), null, 'Document JSON must reject non-Bearer authorization');


// Shared quality guardrails: bounded AI, visible focus, wrapping and scrollable chat.
assert.ok(source.includes('const controller=new AbortController()'), 'Ask One requests need an abortable timeout');
assert.ok(source.includes('setTimeout(()=>controller.abort(),55000)'), 'Ask One requests must not hang indefinitely');
assert.ok(source.includes('signal:controller.signal'), 'AI request must use the abort signal');
assert.ok(html.includes('quality-guardrails.css'), 'Shared UI guardrails must load on every page');
assert.ok(fs.readFileSync('service-worker.js','utf8').includes('"./quality-guardrails.css"'), 'Shared UI guardrails must be precached');
assert.ok(qualityCss.includes('overflow-y:auto!important'), 'Ask One history must scroll vertically');
assert.ok(qualityCss.includes(':focus-visible'), 'Controls must have visible keyboard focus');
assert.ok(qualityCss.includes('overflow-wrap:anywhere'), 'Long text must wrap without clipping');


// Day/night UI system and final contrast layer must load and remain cached.
// Reuse uiSystemCss loaded above; duplicate top-level declaration caused CI syntax failure.
const serviceWorkerSource = fs.readFileSync('service-worker.js', 'utf8');
assert.ok(html.includes('ui-ux-system.css'), 'Unified day/night UI system must load in the app shell');
assert.ok(html.includes('theme-contrast.css'), 'Final accessibility contrast layer must load after feature styles');
assert.ok(serviceWorkerSource.includes('"./theme-contrast.css"'), 'Final contrast layer must be precached for offline use');
assert.ok(serviceWorkerSource.includes('"./ui-ux-system.css"'), 'Unified day/night UI system must be available offline');
assert.match(serviceWorkerSource, /one-shell-v\d+/, 'PWA shell cache must be versioned for the new UI asset');
assert.match(uiSystemCss, /html\[data-kuro="dark"\] body\.kuro/, 'Dark theme tokens must be explicitly defined');
assert.match(uiSystemCss, /--ui-text:#f1f4f8/, 'Dark theme must provide high-contrast primary text');
assert.match(uiSystemCss, /--ui-text-secondary:#c4ceda/, 'Dark theme must provide readable secondary text');
assert.match(uiSystemCss, /:focus-visible/, 'New UI controls must retain visible keyboard focus');
assert.match(uiSystemCss, /prefers-reduced-motion:reduce/, 'New UI system must respect reduced-motion preferences');
const contrastCss = fs.readFileSync('theme-contrast.css', 'utf8');
assert.ok(/--ui-on-accent:#(?:fff|ffffff)/.test(contrastCss), 'Light theme must define readable primary button text');
assert.ok(contrastCss.includes('html[data-kuro="dark"] body.kuro'), 'Dark theme must define its own readable button contrast');
assert.match(contrastCss, /::placeholder/, 'Input placeholders must remain readable in both themes');
assert.ok(uiSystemCss.includes('--ui-muted:#626f80;--ui-placeholder:#626f80;'), 'Light theme muted and placeholder text must meet readable contrast on the app background');
assert.match(contrastCss, /:focus-visible/, 'Contrast layer must preserve visible keyboard focus');

assert.ok(/topbar-right[\s\S]*overflow-x:auto/.test(uiSystemCss), 'Mobile toolbar must remain horizontally reachable without widening the page');
assert.ok(/today-ask-chips[\s\S]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(uiSystemCss), 'Today suggestions must fit a two-column mobile grid');
assert.ok(/today-quick-grid[\s\S]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(uiSystemCss), 'Today quick actions must use a constrained two-column mobile grid');
assert.ok(/today-bottom-dock[\s\S]*max-width:calc\(100vw - 20px\)/.test(uiSystemCss), 'Mobile bottom navigation must stay inside the viewport');



// Parse the application before checking that its key routes remain wired.
// Ask One should only send personal record categories that match the user's intent.
assert.ok(aiContextSource.includes('const asksTasks=overviewIntent||'), 'Ask One task context must be intent-gated');
assert.ok(aiContextSource.includes('const asksMoney=overviewIntent||'), 'Ask One money context must be intent-gated');
assert.ok(source.includes('function isDocumentContentQuestion(question)'), 'Document Q&A intent detection is missing');
assert.ok(source.includes('if(!targetDocId&&asksTimetableContext&&'), 'Only explicit timetable/document questions may select a timetable upload; weekday chat must not auto-select an unrelated file');
assert.ok(source.includes('const asksTimetable=/\\b(?:time ?table|timetable|class ?schedule|lecture ?schedule|periods?|lectures?|classes|which subject|what subject|friday|monday|tuesday|wednesday|thursday|saturday|sunday)'), 'Timetable questions must use uploaded document context even when the user does not mention PDF/image');
assert.ok(source.includes('(hasUploadedDocuments&&(asksTimetable||'), 'Uploaded timetable and referenced-document questions must bypass Tasks/Notes clarification');
assert.ok(source.includes('pdf|image|photo|document|file)\\s+(?:se|mein|me|ka|ki|ke|ko|par|about|from)'), 'Hindi/Hinglish document references must trigger document Q&A');
assert.ok(source.includes('return (mentionsFile&&(asksContent||refersToCurrentFile)&&!isFileLookup)||(hasUploadedDocuments&&(asksTimetable||asksExamDetails||((refersToCurrentFile||asksDocumentField)&&asksContent&&!strongWorkspaceIntent)));'), 'Document and contextual timetable questions must route to document evidence without stealing workspace commands');
assert.ok(aiContextSource.includes('const expenses=asksMoney?'), 'Unrelated money records must not be sent to AI');
assert.ok(aiContextSource.includes('const studySessions=asksRoutines?'), 'Unrelated routine records must not be sent to AI');
assert.ok(source.includes('function isAskOneReadOnlyQuestion(question)'), 'Ask One must identify read-only questions before action planning');
assert.ok(source.includes("if(isAskOneReadOnlyQuestion(question)&&plan.kind==='action'"), 'Question-shaped prompts must not be converted into AI write actions');
assert.ok(source.includes('const explicitTaskAddIntent=/^'), 'Task creation must require an explicit command at the start of the message');
assert.ok(fs.readFileSync('one-commands.js','utf8').includes('if (readOnly && !localSection'), 'Read-only workspace queries must route through the local command pipeline');


assert.ok(source.includes("action==='add_udhaar'") && source.includes("type==='create-batch'"), 'Structured action routing must support Udhaar and multi-action batches');
assert.ok(source.includes('confirm-pending-action') && source.includes('cancel-pending-action'), 'Ask One must expose inline confirmation controls');

// Universal retrieval must not fall back to unrelated records when a query has no match.
assert.ok(aiContextSource.includes('else if(matches.length)selectedTasks=matches.map(item=>item.task).slice(0,40);'), 'Task retrieval must prefer matched records before the explicit full-list fallback');
assert.ok(aiContextSource.includes("else if(/\\b(?:my|mere|meri|saare|all|list|show|batao|dikhao|tasks?|todos?|pending|to.?do|kaam|kam|karna|karne|baaki|bache|adhure)\\b|मेरे|मेरी|काम|कार्य|बाकी|बचे|टास्क/iu.test(String(question||''))"), 'Task retrieval may return all tasks only for explicit list requests');
assert.ok(aiContextSource.includes('selectedProjects=matches.map(item=>item.project).slice(0,15);'), 'Project retrieval must return only matched records');
assert.ok(aiContextSource.includes('selectedMemories=ranked.map(item=>item.memory).slice(0,15);'), 'Memory retrieval must return only matched records');

// Ask One actions must protect against accidental destructive actions and duplicate creation.
const intentStart=source.indexOf('async function chatActionIntent(question)');
const intentEnd=source.indexOf('async function sendChat(question',intentStart);
const intentSource=source.slice(intentStart,intentEnd);
assert.ok(intentSource.indexOf('const verify=')<intentSource.indexOf('if(pendingAction)'), 'Action confirmation must initialize verification before use');
assert.ok(intentSource.includes("pending.type==='create-record'"), 'Create actions must use the shared confirmation handler');
assert.ok(intentSource.includes('2*60*1000'), 'Pending confirmations must expire instead of remaining valid indefinitely');
for (const message of ['Please confirm task:', 'Please confirm note:', 'Please confirm project:', 'Please confirm money record:', 'Please confirm this money record:']) assert.ok(intentSource.includes(message), 'Create confirmation missing: '+message);
assert.match(source, /let data=loadData\(\),page=ONE_FEATURE_DEEP_LINKS\[ONE_REQUESTED_FEATURE\]\|\|ONE_REQUESTED_PAGE\|\|'overview',chatBusy=false,pendingAction=null,pendingReminderClarification=null(?:,activeAskTurnId=null)?;/, 'Ask One confirmation and reminder-clarification state is missing');
assert.ok(source.includes("const ONE_FEATURE_DEEP_LINKS={tasks:'tasks',expenses:'expenses',documents:'vault',notes:'notes',assistant:'ask',projects:'projects'}"), 'Feature deep links must resolve to existing workspace pages');
assert.ok(source.includes("const ONE_PAGE_PATHS={ask:'ask'"), 'Workspace sections must have clean path aliases');
assert.ok(source.includes("splitBills:'split-bills'"), 'Split Bills must have its own clean URL');
assert.ok(source.includes('splitBills:splitBillsPage'), 'Split Bills URL must render the dedicated split-bill page');
assert.ok(source.includes("moneyTab.dataset.moneyTab==='split'"), 'Expenses Split bills tab must navigate to its dedicated page');
assert.ok(source.includes("ONE_PATH_PAGES[ONE_URL_PATH]"), 'Workspace sections must resolve from a direct path URL');
assert.ok(source.includes("routeUrl.pathname='/'+(ONE_PAGE_PATHS[page]||page)+'/'"), 'Workspace navigation must update to a clean page URL');
const cleanWorkspaceRoutes=['ask','search','weekly','habits','knowledge','vault','uploads','notes','planner','tasks','study','backup','projects','expenses','loans','settings','integrations','collaboration','profile','memory','analytics'];
for(const route of cleanWorkspaceRoutes){
 const routeShell=fs.readFileSync(route+'/index.html','utf8');
 assert.ok(routeShell.includes('/?page='+route), 'Direct workspace route must redirect to '+route);
}
assert.ok(source.includes('Please confirm: delete task'), 'Task deletion must require explicit confirmation');
assert.ok(source.includes('A matching open task already exists'), 'Task creation must detect duplicates');
assert.ok(source.includes('This exact note was already saved recently'), 'Note creation must detect recent duplicates');
assert.ok(source.includes('A project with this name already exists'), 'Project creation must detect duplicates');
assert.ok(source.includes('The action was cancelled. No data was changed.'), 'Action cancellation must be supported');

// Ask One Phase 2: amount/date parsing, income/expense capture, record updates and cloud-sync messaging.
assert.ok(source.includes('async function chatActionIntent(question)'), 'Ask One actions must await cloud sync checks');
assert.ok(source.includes('const moneyCreateCue='), 'Natural-language money capture is missing');
assert.ok(source.includes("kind==='income'"), 'Income records must be supported');
assert.ok(source.includes('const fieldDateForMoney='), 'Money date parsing is missing');
assert.ok(source.includes('const relative=lower.match('), 'Relative date parsing is missing');
assert.ok(source.includes('type:\'update-record\''), 'Record updates must require confirmation');
assert.ok(source.includes('Please confirm update for '), 'Record update confirmation prompt is missing');
assert.ok(source.includes('Object.assign(record,pending.patch,{updated:Date.now()})'), 'Confirmed record updates must be applied');
assert.ok(source.includes('await syncQueue'), 'Action confirmation must wait for queued cloud sync');
assert.ok(source.includes('actionResult=await chatActionIntent(query)'), 'Chat handler must await async actions');

// Phase 4 personal intelligence: explicit memory, workspace search,
// deadline-based planning, expense-only category comparisons and project risk checks.
for (const token of [
  'function phase4SearchWorkspace(question)',
  'function phase4DailyPlan()',
  'function phase4SpendingInsights()',
  'function phase4ProjectRisks()',
  'const rememberMatch=raw.match(',
  'Saved to Personal Memory:',
  'return phase4SearchWorkspace(raw)',
  'return phase4DailyPlan()',
  'return phase4SpendingInsights()',
  'return phase4ProjectRisks()',
  "const expenses=(data.expenses||[]).filter(e=>(e.kind||'expense')==='expense')",
  'overdue=open.filter(t=>t.due&&t.due<todayDate)',
  'This is a suggested order, not an automatic change to your tasks.',
  'spendingInsights:asksMoney?phase4SpendingInsights().answer:undefined'
]) {
  assert.ok(source.includes(token)||aiContextSource.includes(token), 'Phase 4 intelligence feature missing: ' + token);
}
assert.ok(source.includes('data.memories.push(memory);persist();'), 'Explicit memory capture must use the existing workspace memory collection');
assert.ok(source.includes('const duplicate=data.memories.find(m=>String(m.content||\'\').trim().toLowerCase()===content.toLowerCase())'), 'Memory capture must prevent exact duplicates');
assert.ok(source.includes("previous=addDaysToDate(month+'-01',-1).slice(0,7)"), 'Spending comparison must use the preceding calendar month');
assert.ok(source.includes("item.extractedText,item.summary,JSON.stringify(item.extractedJson||{})"), 'Workspace search should include extracted document text, summaries and structured data');
assert.ok(source.includes("(data.expenses||[]).forEach(item=>add("), 'Workspace search should include money records');

assert.ok(source.includes('const pageLimit=pdf.numPages'), 'PDF extraction must process every page, without a 100-page cap');
assert.ok(!source.includes('Math.min(pdf.numPages,100)'), 'PDF extraction must not silently cap the page count');
assert.ok(!source.includes('if(pdf.numPages>pageLimit)extracted+='), 'PDF extraction must not append a misleading partial-extraction warning');

// Document vault: page-aware OCR, multilingual extraction, reviewable expiry dates,
 // note connections and reminders. AI summaries are intentionally absent.
for (const token of [
 'function documentVault()',
 'function phase5SearchResults(query)',
 'function personalTimeline()',
 'function documentRelatedNotes(doc)',
 'function openVaultResult(id)',
 "'toggle-document-pin'",
 "'save-document-expiry'",
 "'connect-document-note'",
 "'open-vault-result'",
 "'document-expiry-'+doc.id+'-'+doc.expiresOn+'-'+todayDate",
 'function documentTextQuality(value)',
 'function shouldRunDocumentOCR(value)',
 "window.Tesseract.recognize(source,languages[index])",
 'function normalizeDocumentDigits(value)',
 'function oneExtractExpiryCandidates(text)',
 "'confirm-expiry-candidate'",
 'const pageLimit=pdf.numPages',
 'for(let p=1;p<=pdf.numPages;p++)',
 'ocrQuality:Math.round(documentTextQuality(usableText)*100)',
]) assert.ok(source.includes(token),'Document extraction feature missing: '+token);
assert.ok(documentFunction.includes('Hindi (Devanagari), or mixed Hindi-English/Hinglish'),'Structured extraction prompt must support Hindi and Hinglish');
assert.ok(documentFunction.includes('parts.push({ inline_data: { mime_type: file.mimeType, data: file.dataBase64 } })'),'Document JSON must attach original images or rendered scanned PDF pages as visual evidence.');
assert.ok(documentFunction.includes('visualData.length > 4_194_304'),'Document JSON must reject oversized visual payloads without truncating them.');
assert.ok(documentFunction.includes('image/webp'),'Structured extraction must accept WEBP images');
assert.ok(documentExtractor.includes("type:'expiry'")&&documentExtractor.includes("type:'deadline'")&&documentExtractor.includes("type:'amount'"),'Structured extraction must classify expiry, deadline and amount fields');
assert.ok(documentExtractor.includes('facts,tables,timetable,line_records'),'Structured facts must be retained alongside tables and timetable data');
assert.ok(!source.includes('async function summarizeDocument(id)'), 'Automatic AI summary function should be removed');
assert.ok(!source.includes("'summarize-document':"), 'AI summary action should be removed');
assert.ok(source.includes("doc.expiryDateSource={line:candidate.line,page:candidate.page,confirmedAt:Date.now()}"),'Expiry reminder must retain the user-confirmed source evidence');
assert.ok(source.includes("doc.expiryReminderDays=[30,7,1,0]"),'Confirmed expiry dates must enable reminder thresholds');
assert.ok(source.includes('relatedNoteIds'),'Documents must persist related-note connections');
assert.ok(source.includes('data.documents||[]'),'Vault must use the existing account workspace documents collection');
assert.ok(css.includes('.vault-search-card')&&css.includes('.vault-timeline'),'Vault UI styles are missing');

// Phase 3 smart automation: weekly review, project progress, Udhaar due alerts and natural-language reminders.
assert.ok(source.includes('function smartWeekSummary()'), 'Weekly review summary is missing');
assert.ok(source.includes('function smartProjectProgress()'), 'Project progress intelligence is missing');
assert.ok(source.includes('function upcomingUdhaar()'), 'Upcoming Udhaar summary is missing');
assert.ok(!source.slice(source.indexOf('function overview(){'),source.indexOf('async function summarizeDocument')).includes('upcomingUdhaar()'), 'Home dashboard must keep repayment reminders out of its layout.');
assert.ok(!source.slice(source.indexOf('function overview(){'),source.indexOf('async function summarizeDocument')).includes('today-briefing'), 'Today dashboard should follow the compact Stitch layout without an extra briefing card.');
assert.ok(source.includes('const reminderIntent='), 'Natural-language reminders are missing');
assert.ok(source.includes('actionResult=await chatActionIntent(query);'), 'Ask One text messages must await action handling before read-only routing');
assert.ok(source.includes('(?:add|create|make)\\s+(?:kar|karo|kar\\s+do)'), 'Hinglish add-task commands must be recognized');
assert.ok(source.includes("const taskType=/\\bassignment\\b/i.test(raw)?'Assignment'"), 'Task parser must preserve Assignment type in the task title');

assert.ok(source.includes("successMessage:(daily?'Daily briefing':'Reminder')+' saved: '"), 'Reminder save confirmation is missing.');
assert.ok(source.includes('reminderTime,notes,priority'), 'Task reminder time extraction is missing');
assert.ok(source.includes("const loanRows=(data.expenses||[]).filter(e=>['lent','borrowed'].includes(e.kind)"), 'Udhaar notification checks are missing');
assert.ok(source.includes("const key='loan-'+entry.id"), 'Udhaar notifications need per-record duplicate protection');
assert.ok(source.includes("'go-udhaar':()=>"), 'Dashboard Udhaar shortcut is missing');
assert.ok(source.includes("'go-money-reports':()=>"), 'Dashboard weekly report shortcut is missing');

new vm.Script(source, { filename: 'app.js' });

// Navigation is intentionally removed; every workspace route remains available to the app.
assert.ok(!html.includes('class="sidebar"'), 'The old sidebar navigation must be removed');
assert.ok(!html.includes('id="nav"'), 'The old navigation menu must be removed');
assert.ok(!html.includes('class="nav-item"'), 'Navigation menu items must not render in the app shell');
assert.ok(css.includes('.mobile-nav{display:none!important}'), 'Legacy mobile navigation styles must be explicitly disabled');

// The static app shell must retain the containers required by app.js.
for (const id of ['page-content', 'modal-root', 'toast']) {
  assert.ok(html.includes('id="' + id + '"'), 'Missing app shell id: ' + id);
}

// Core pages, data safety, document handling and CRUD routes.
for (const token of [
  'function render()', 'function aiAnswer(question)', 'function processUploadedDocuments',
  'const structuredDocuments=rankedJson.map(({doc})=>',
  'extracted_text:aiDocumentExtractedText(doc).slice(0,10000)',
  'if(targetDocId||(documentQuestion&&documentList.length===1)||(mealMenuQuestion&&matching.length))',
  'const documentQuestion=/\\b(?:pdfs?|images?|photos?|pictures?|documents?|files?|scans?|receipts?|bills?|invoices?|screenshots?|saved info(?:rmation)?|my knowledge|uploaded|saved file|saved document|hackathons?|events?|fests?|conferences?|menu|mess|meal|breakfast|lunch|dinner|refreshment|hostel)\\b',
  'if(!doc.extractedJson?.structured_data)await convertDocumentToJSON(doc.id)',
  'function persist()', 'function migrateData(raw)', 'function restoreData()',
  'function exportData()', 'function studyPlanner()', 'function projects()',
  'function expenses()', 'function saveForm(', 'function splitDocumentIntoChunks(text)',
  "'delete-document'", 'Unsupported file type. Upload a PDF or image.',
  'const snapshot=JSON.stringify(data)',
  "localStorage.setItem(workspaceStorageKey(),snapshot)",
  "localStorage.setItem(workspaceStorageKey()+'-last-good',snapshot)",
  'saveWorkspaceSnapshot(data)',
  'localStorage.getItem(workspaceStorageKey())'
]) {
  assert.ok(source.includes(token)||aiContextSource.includes(token), 'Missing expected app feature: ' + token);
}

// Money & Udhaar quick-action wiring.
for (const token of [
  "expenseStat('Spending this month'", "expenseStat('You are owed'",
  "expenseStat('You owe others'", 'Income this month',
  'data-action="expense-quick-action"', "'expense-quick-action':()=>",
  "openForm('expense')", 'typeField.value=id', "if(id==='all')",
  "field('Transaction type','kind'", "field('Person','person'", 'expense-quick-action'
]) {
  assert.ok(source.includes(token) || css.includes(token), 'Money & Udhaar quick-action wiring missing: ' + token);
}
assert.ok(css.includes('.expense-quick-action'), 'Money & Udhaar quick-action styles are missing');

// Run database security guardrails and the extended regression suite.
execFileSync(process.execPath, ['tests/cloud-schema-guardrails.cjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['tests/regression-smoke.mjs'], { stdio: 'inherit' });

console.log('Student Brain smoke checks passed: syntax, app shell, core features, data safety, CRUD and quick actions.');

assert.ok(source.includes('const refersToCurrentFile='), 'Follow-up questions must resolve against uploaded file context');
assert.ok(source.includes('const asksDocumentField='), 'Generic document field questions must route to uploaded files');
assert.ok(source.includes('if(isSpendingAmountQuestion(query)&&!targetDocId&&!explicitMoneyWriteIntent)'), 'Money summary shortcut must not intercept explicit expense/income writes or selected document questions');
// Authentication input normalization and request-scoped destructive endpoint responses.
const deleteSource=fs.readFileSync('supabase/functions/account-delete/index.ts','utf8');
assert.ok(authSource.includes("signInWithOAuth({")&&authSource.includes("redirectTo:REDIRECT")&&authSource.includes("prompt:'select_account'"), 'Google-only auth must retain the Supabase OAuth redirect and account-selection prompt');
assert.ok(!authSource.includes('signInWithPassword')&&!authSource.includes('signUp('), 'Google-only auth must not expose email/password login or signup');
assert.ok(!authSource.includes('one-auth-form'), 'Google-only auth must not render email/password inputs');
assert.ok(!deleteSource.includes('activeRequest'), 'Account deletion must not share mutable request state across concurrent invocations');
assert.ok(deleteSource.includes('const json = (req: Request, body: unknown, status = 200)'), 'Account deletion responses must derive CORS from the current request');

// AI Edge Function responses must use request-local CORS state.
const aiFunction=fs.readFileSync('supabase/functions/student-brain-ai/index.ts','utf8');
assert.ok(!aiFunction.includes('activeRequest'), 'AI Edge Function must not share mutable request state across invocations');
assert.ok(aiFunction.includes('function json(req: Request, data: unknown, status = 200)'), 'AI Edge Function JSON responses must receive the current request');
assert.ok(aiFunction.includes('headers: { ...corsFor(req),'), 'AI Edge Function CORS must be derived from the response request');
assert.ok(!/return json\(\{/.test(aiFunction), 'All AI Edge Function JSON responses must pass the current request');

// Phase 3: HEIC/HEIF upload acceptance and safe OCR conversion.
assert.ok(source.includes("if(type==='image/heic'||name.endsWith('.heic'))return 'image/heic'"), 'HEIC MIME normalization is missing');
assert.ok(source.includes("if(type==='image/heif'||name.endsWith('.heif'))return 'image/heif'"), 'HEIF MIME normalization is missing');
assert.ok(source.includes('async function documentFileForOcr(file)'), 'HEIC/HEIF OCR conversion helper is missing');
assert.ok(source.includes("canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not convert HEIC image for OCR.')),'image/jpeg',0.92)"), 'HEIC/HEIF OCR conversion must create a JPEG blob');
assert.ok(source.includes('Only PDF, JPG, PNG, WEBP, HEIC and HEIF files are supported.'), 'Upload validation must explain supported image formats');

// Phase 4: duplicate-action locks and offline reconnect recovery.
assert.ok(source.includes('const oneActionLocks=new Map()'), 'Mutation actions need an in-flight duplicate guard');
assert.ok(source.includes('if(oneMutationActions.has(name)){const until=oneActionLocks.get(lockKey)||0;if(until>Date.now())return'), 'Repeated mutation clicks must be ignored while the action lock is active');
assert.ok(source.includes('let documentUploadInFlight=false;'), 'Document uploads need a single-flight guard');
assert.ok(source.includes('if(documentUploadInFlight){toast('), 'A second upload batch must not start while one is processing');
assert.ok(source.includes("if(e.target.dataset.oneSubmitting==='true')"), 'Edit forms must ignore repeated submit events');
assert.ok(source.includes("window.addEventListener('offline'"), 'Offline state must be surfaced');
assert.ok(source.includes('Connection restored. Recovering queued workspace changes.'), 'Reconnect must start an explicit queued workspace recovery');
assert.ok(source.includes('return queueCloudSave()'), 'Reconnect recovery must flush the current workspace snapshot');


// Phase 5: timezone-aware "today" and timezone-independent date-only arithmetic.
const dateHelperStart=source.indexOf('function workspaceTimezone()');
const dateHelperEnd=source.indexOf('function showOneCommandUndo()',dateHelperStart);
assert.ok(dateHelperStart>=0&&dateHelperEnd>dateHelperStart,'Workspace date helpers must be present');
const dateContext={Intl,Date,oneMoneyPreferences:()=>({locale:'en-GB'})};
vm.runInNewContext(source.slice(dateHelperStart,dateHelperEnd),dateContext);
assert.match(dateContext.workspaceTimezone(),/^[A-Za-z_+-]+(?:\/[A-Za-z0-9_+.-]+)*$/,'Device timezone must be a valid IANA timezone');
assert.equal(dateContext.dateFmt('2026-03-08'),'8 Mar 2026','Date-only display must not shift across timezones');
assert.equal(dateContext.dateFmt('2026-02-30'),'2026-02-30','Invalid calendar dates must not be silently normalized');
const addDaysStart=source.indexOf('function addDaysToDate(');
const addDaysEnd=source.indexOf('function smartProjectProgress()',addDaysStart);
assert.ok(addDaysStart>=0&&addDaysEnd>addDaysStart,'Calendar day helper must be present');
const dayContext={Date};
vm.runInNewContext(source.slice(addDaysStart,addDaysEnd),dayContext);
assert.equal(dayContext.addDaysToDate('2026-03-08',1),'2026-03-09','Calendar day addition must be stable across DST boundaries');
assert.equal(dayContext.addDaysToDate('2024-02-28',1),'2024-02-29','Leap-day calculation must be correct');
assert.equal(dayContext.addDaysToDate('2026-12-31',1),'2027-01-01','Year-boundary calculation must be correct');
assert.ok(source.includes("timezone:workspaceTimezone()"),'Ask One must send the device timezone');
assert.ok(!source.includes("timezone:'Asia/Kolkata'"),'Ask One must not hardcode Asia/Kolkata');
const aiTimezoneSource=fs.readFileSync('supabase/functions/student-brain-ai/index.ts','utf8');
assert.ok(aiTimezoneSource.includes('new Intl.DateTimeFormat("en-US", { timeZone: requestedTimezone })'),'AI Edge Function must validate IANA timezone identifiers');
assert.ok(aiTimezoneSource.includes('workspace.today = `${dateValues.year}-${dateValues.month}-${dateValues.day}`'),'AI Edge Function must calculate today in the validated workspace timezone');
assert.ok(aiTimezoneSource.includes('TODAY: ${workspace.today}'),'AI prompt must use workspace-local today, not UTC date');
assert.ok(!aiTimezoneSource.includes('The workspace timezone is Asia/Kolkata'),'AI prompt must not force a single timezone');


// Original files can be exported as a portable ZIP without uploading them.
assert.ok(source.includes('function makeStoredZip(entries)'), 'Original-file backup must create a portable ZIP');
assert.ok(source.includes("name:'manifest.json'"), 'Original-file ZIP must include a metadata manifest');
assert.ok(source.includes('data-action="export-original-files"'), 'Settings must expose an original-file export action');
assert.ok(source.includes('await getOriginalDocument(record.id)'), 'Original-file export must decrypt files through the local storage reader');
// Device-first original-file storage stays local and encrypted; cloud upload is not automatic.
assert.ok(source.includes('File storage'), 'Settings must expose device-first file storage controls');
assert.ok(source.includes('stored encrypted on this device'), 'Storage status must report encrypted local originals');
assert.ok(source.includes('navigator.storage.persist'), 'Users must be able to request persistent browser storage');
assert.ok(source.includes('Cloud backup will remain off unless you explicitly choose it'), 'Cloud backup must remain opt-in');
assert.ok(source.includes("record.cloudUploadStatus='local_only'"), 'Original files must remain local by default');

// Task cards expose a direct reminder action; task editor includes date/time, repeat and advance-notice controls.
assert.ok(source.includes('⏰ Set reminder'), 'Task cards must expose a direct Set reminder action');
assert.ok(source.includes("field('Reminder time','reminderTime'"), 'Task editor must expose reminder time');
assert.ok(source.includes("field('Notify before','notifyBeforeMinutes'"), 'Task editor must expose advance notification options');

// Today dashboard: glanceable daily metrics, priorities and actual reminder records.
assert.ok(source.includes('todaySpend=(data.expenses||[]).filter(e=>(e.kind||\'expense\')===\'expense\'&&e.date===todayDate)'), 'Today dashboard must calculate spending for the current day');
assert.ok(source.includes('const reminders=open.filter(t=>(t.isReminder||t.taskType===\'reminder\')'), 'Today dashboard must show explicitly-created reminder tasks only');
assert.ok(source.includes('aria-label="Your day at a glance"'), 'Today dashboard must expose its four summary metrics');
assert.ok(source.includes('aria-label="Today\'s priorities"'), 'Today dashboard must show a dedicated priorities section');
assert.ok(source.includes('aria-label="Upcoming reminders"'), 'Today dashboard must show a dedicated upcoming reminders section');
assert.ok(source.includes(".slice(0,3)") && source.includes('const reminderMarkup=reminders.length?reminders.map'), 'Reminder records must be limited to the next three upcoming items');

// Today dashboard responsive layout: desktop columns, compact mobile stack and theme tokens.
const todayCss=fs.readFileSync('stitch-mobile-home.css','utf8');
assert.ok(todayCss.includes('grid-template-areas:"greeting greeting" "stats stats" "priorities reminders"'), 'Desktop Today dashboard must use a clear two-column editorial layout');
assert.ok(todayCss.includes('@media(max-width:700px)'), 'Today dashboard must have a dedicated narrow-screen layout');
assert.ok(todayCss.includes('--today-bg:var(--ui-bg'), 'Today dashboard colors must follow the shared light/dark theme tokens');
assert.ok(todayCss.includes('grid-template-columns:repeat(4,minmax(0,1fr))'), 'Desktop quick actions must fit in one row');

assert.ok(source.includes('Create a task to finish my assignment tomorrow'), 'Ask One should offer a task creation prompt');
assert.ok(source.includes('Remind me tomorrow at 9 AM to study'), 'Ask One should offer a reminder prompt');
assert.ok(source.includes('Log ₹240 metro expense today'), 'Ask One should offer an expense prompt');
assert.ok(source.includes('Find my saved PDF documents'), 'Ask One should offer a document search prompt');
assert.ok(source.includes('data-action="confirm-pending-action"'), 'Ask One actions must remain explicitly confirmable');
assert.ok(source.includes('Nothing changes until you confirm.'), 'Ask One must explain that proposed actions are not applied before confirmation');
const askCss=fs.readFileSync('ask-one-ux.css','utf8');
assert.ok(askCss.includes('.ask-prompt-group .suggestions{display:grid'), 'Ask One prompts should have a clear desktop card layout');
assert.ok(askCss.includes('@media(max-width:700px)'), 'Ask One prompts should adapt to mobile');

assert.ok(source.includes('function universalSearchResults(query)'), 'Universal Search should aggregate searchable workspace records');
assert.ok(source.includes('function universalSearchPage()'), 'Universal Search should have a dedicated workspace page');
assert.ok(source.includes("search:universalSearchPage"), 'Universal Search should be reachable through app navigation');
assert.ok(source.includes("data-action=\"open-universal-result\""), 'Universal Search results should have an open action');
assert.ok(source.includes("message.content"), 'Universal Search should index Ask One conversation text');
assert.ok(source.includes("e.key.toLowerCase()==='k'"), 'Universal Search should support Ctrl/Cmd+K');
assert.ok(source.includes('data-page="search"'), 'Today dashboard should expose a visible Search entry');
const universalSearchCss=fs.readFileSync('universal-search.css','utf8');
assert.ok(universalSearchCss.includes('.universal-search-result{'), 'Universal Search results should have dedicated readable styling');
assert.ok(universalSearchCss.includes('@media(max-width:640px)'), 'Universal Search should adapt to mobile screens');
assert.ok(/route==='search'\?ensureOneStylesheet\(['"]universal-search\.css(?:\?v=[^'"]+)?['"],['"]universal-search['"]\)/.test(source), 'Universal Search stylesheet should load on demand with its route');

assert.ok(source.includes("function ensureOneCommandEngine()"), 'Ask One command engine should load on demand');
assert.ok(source.includes("loadAskScript('commands.js?v="), 'Legacy command parser should be loaded lazily with a cache version');
assert.ok(!html.includes('<script src="commands.js"></script>'), 'Ask One parser should not block initial app entry loading');
assert.ok(!html.includes('<script src="one-commands.js"></script>'), 'Ask One adapter should not block initial app entry loading');
const serviceWorker=fs.readFileSync('service-worker.js','utf8');
assert.ok(/c\.put\(r,response\.clone\(\)\)/.test(serviceWorker) && /c\.match\(r,\{ignoreSearch:true\}\)/.test(serviceWorker), 'Universal Search stylesheet should be runtime-cached for offline use after first visit');
assert.ok(serviceWorker.includes('"./commands.js"')&&serviceWorker.includes('"./one-commands.js"'), 'Lazy Ask One command scripts should remain available offline');

assert.ok(source.includes('function dailyBriefingMarkup(todayDate)'), 'Today dashboard should generate a Smart Daily Briefing');
assert.ok(source.includes('What deserves your attention today'), 'Daily Briefing should explain its purpose');
assert.ok(source.includes('overdue.slice(0,2)'), 'Daily Briefing should surface overdue tasks');
assert.ok(source.includes('todayTasks.slice(0,2)'), 'Daily Briefing should surface tasks due today');
assert.ok(source.includes('docExpiries.slice(0,1)'), 'Daily Briefing should surface upcoming document expiry');
assert.ok(source.includes('projectDeadlines.slice(0,1)'), 'Daily Briefing should surface upcoming project deadlines');
assert.ok(source.includes('Based on your saved tasks, reminders, documents and expenses.'), 'Daily Briefing must disclose the source of its summary');
assert.ok(source.includes('${dailyBriefingMarkup(todayDate)}'), 'Daily Briefing should appear on the Today dashboard');
const briefingCss=fs.readFileSync('daily-briefing.css','utf8');
assert.ok(briefingCss.includes('.daily-briefing-highlights'), 'Daily Briefing should have a compact highlights row');
assert.ok(briefingCss.includes('@media(max-width:640px)'), 'Daily Briefing should adapt to mobile');
assert.ok(/daily-briefing\.css(?:\?[^'"]*)?/.test(html), 'Daily Briefing stylesheet should be loaded');
const briefingWorker=fs.readFileSync('service-worker.js','utf8');
assert.ok(briefingWorker.includes('"./daily-briefing.css"'), 'Daily Briefing styling should be cached for offline access');

// Universal Search must require meaningful query coverage and report true totals rather than the 40-item display cap.
assert.ok(source.includes('function universalSearchScore(query,title,body)'), 'Universal Search must use its own strict relevance scorer');
assert.ok(source.includes('coverage<(terms.length===1?1:0.75)'), 'Universal Search must reject weak one-word overlaps');
assert.ok(source.includes('visible.totalMatches=results.length'), 'Universal Search must preserve the total match count before limiting visible rows');
assert.ok(source.includes('Showing \'+results.length+\' of \'+results.totalMatches+\' relevant matches'), 'Universal Search must distinguish displayed results from the actual match count');
assert.ok(source.includes('function universalSearchSnippet(text,query)'), 'Universal Search should show matching context instead of arbitrary text prefixes');

// Weekly Review is extracted to the lazy-loaded habits module and remains reachable from Today.
const habitsSource=fs.readFileSync('habits.js','utf8');
assert.ok(source.includes('function weeklyReviewPage()'), 'Weekly Review route wrapper should exist');
assert.ok(habitsSource.includes('function weeklyReviewPage(ctx)'), 'Weekly Review implementation should exist in its lazy module');
assert.ok(habitsSource.includes('const week=smartWeekSummary()'), 'Weekly Review should reuse the seven-day summary');
assert.ok(habitsSource.includes('Completed tasks'), 'Weekly Review should show completed tasks');
assert.ok(habitsSource.includes('Next 7 days'), 'Weekly Review should show upcoming priorities');
assert.ok(habitsSource.includes('Spending breakdown'), 'Weekly Review should show spending by category');
assert.ok(habitsSource.includes('Project progress'), 'Weekly Review should show project progress');
assert.ok(habitsSource.includes('weekly:weeklyReviewPage'), 'Weekly Review should be exposed by the lazy module');
assert.ok(source.includes("habits:[['habits.js?v=20270102-habit-copy1'"), 'Habits module should lazy-load');
assert.ok(!source.slice(source.indexOf('function overview('),source.indexOf('function ',source.indexOf('function overview(')+12)).includes('data-page="weekly"'), 'Weekly Review should not add another card to the simplified Today dashboard');
const weeklyCss=fs.readFileSync('weekly-review.css','utf8');
assert.ok(weeklyCss.includes('.weekly-review-metrics'), 'Weekly Review should have summary metrics');
assert.ok(weeklyCss.includes('@media(max-width:680px)'), 'Weekly Review should adapt to mobile');
assert.ok(/weekly-review\.css(?:\?[^'\"]*)?/.test(html), 'Weekly Review stylesheet should load');
const weeklyWorker=fs.readFileSync('service-worker.js','utf8');
assert.ok(!weeklyWorker.includes('"./weekly-review.css"'), 'Weekly Review styles should not be downloaded during initial service-worker precache');
assert.ok(weeklyWorker.includes('c.put(r,response.clone())') && weeklyWorker.includes('c.match(r,{ignoreSearch:true})'), 'On-demand CSS assets should use the runtime offline asset cache');

// Daily Habits: saved check-ins, streaks, weekly consistency and mobile layout.
assert.ok(source.includes('function habitPage()'), 'Daily Habits page should exist');
assert.ok(source.includes('function habitStreak('), 'Habit streak calculation should exist');
assert.ok(source.includes('completedDates'), 'Habit check-ins should be stored by date');
assert.ok(source.includes('toggle-habit-today'), 'Habit check-ins should be toggleable');
assert.ok(habitsSource.includes('habitConsistency'), 'Weekly review should include habit consistency');
assert.ok(source.includes('habits:habitPage'), 'Daily Habits page should be routable');
assert.ok(source.includes("e.target.id==='habit-add-form'"), 'Habit creation form should submit');
assert.ok(/weekly-review\.css(?:\?[^'\"]*)?/.test(html), 'Habit styles should load');
const habitCss=fs.readFileSync('weekly-review.css','utf8');
assert.ok(habitCss.includes('.habit-week-dots'), 'Habit weekly check-in dots should be styled');
assert.ok(habitCss.includes('@media(max-width:600px)'), 'Habit tracker should be responsive');

// Habit schedules and reminders.
assert.ok(source.includes('function habitScheduledOn('), 'Habit schedules should define active days');
assert.ok(source.includes("schedule==='weekdays'"), 'Weekday schedule should be supported');
assert.ok(source.includes("schedule==='weekends'"), 'Weekend schedule should be supported');
assert.ok(habitsSource.includes('habit-reminder-toggle'), 'Habit reminders should be configurable');
assert.ok(source.includes("One · Habit reminder"), 'Habit reminders should enter the notification scheduler');
assert.ok(habitsSource.includes('habitMissed'), 'Weekly review should count missed scheduled check-ins');
assert.ok(habitsSource.includes('function habitCalendarMarkup('), 'Habits should include a monthly calendar in the lazy-loaded module');
assert.ok(source.includes('function habitFreezeDates('), 'Habit streak freezes should have validated date records');
assert.ok(source.includes('use-habit-freeze'), 'Streak freeze use should require an explicit action');
assert.ok(source.includes('Use this month’s streak freeze for'), 'Streak freeze should require confirmation');
assert.ok(habitsSource.includes('habitRecovered'), 'Weekly review should report recovered days separately from completed check-ins');
assert.ok(source.includes('function habitAnalyticsMarkup('), 'Habits should show monthly analytics');
assert.ok(source.includes('function habitBestStreak('), 'Habit analytics should calculate historical best streaks');
assert.ok(source.includes('Most consistent habit'), 'Habit analytics should identify the most consistent habit');
assert.ok(source.includes('habit-analytics-stats'), 'Habit analytics should show responsive metric cards');
assert.ok(habitCss.includes('.habit-calendar-grid'), 'Monthly habit calendar should be styled');
assert.ok(habitCss.includes('.habit-freeze-day'), 'Streak freeze action should be styled');
assert.ok(habitCss.includes('.habit-schedule-fields'), 'Habit schedule fields should be styled');

// PDF-inspired engagement: user-chosen onboarding and a useful next action, without forced loops.
const engagementSource=fs.readFileSync('engagement.js','utf8');
const engagementCss=fs.readFileSync('engagement.css','utf8');
const engagementWorker=fs.readFileSync('service-worker.js','utf8');
assert.ok(source.includes("engagement:[['engagement.js?v=20261229-focus-overdue1'"), 'Engagement module should load on demand');
assert.ok(source.includes("if(page==='overview')ensureOneRouteModules('engagement')"), 'Engagement layer should mount on the dashboard');
assert.ok(engagementSource.includes('What would you like One to help with first?'), 'Onboarding should ask one actionable goal question');
assert.ok(engagementSource.includes('data-skip'), 'Onboarding should be skippable');
assert.ok(engagementSource.includes('Your planned work is complete for today.'), 'The dashboard should provide a clear stopping point');
assert.ok(engagementSource.includes('Is this focus useful?'), 'Personalization should include relevance feedback');
assert.ok(engagementSource.includes(' tasks completed · '), 'Progress should reflect completed work, not app opens');
assert.ok(engagementSource.includes('window.OneEngagement={mount}'), 'Engagement module should expose its dashboard mount');
assert.ok(!engagementWorker.includes('"./engagement.js"')&&!engagementWorker.includes('"./engagement.css"'), 'On-demand engagement assets should not be downloaded during initial service-worker precache');
assert.ok(engagementWorker.includes('c.put(r,response.clone())') && engagementWorker.includes('c.match(r,{ignoreSearch:true})'), 'On-demand engagement assets should remain available through runtime offline caching');
assert.ok(engagementCss.includes('.one-momentum-goals'), 'Personalized goal choices should be styled');

// Multilingual interface engine: explicit language selection, fallback, RTL and offline asset coverage.
const i18nSource=fs.readFileSync('one-i18n.js','utf8');
assert.ok(html.includes('one-i18n.js?v=20270102-consent-language1'), 'Multilingual engine must load before the app');
assert.ok(serviceWorkerSource.includes('"./one-i18n.js"'), 'Multilingual engine must be precached for offline use');
assert.ok(i18nSource.includes("['en','English']") && i18nSource.includes("['hi','हिन्दी']"), 'English and Hindi interface dictionaries must be available');
assert.ok(i18nSource.includes("document.documentElement.dir=rtl?'rtl':'ltr'"), 'RTL languages must set document direction');
assert.ok(source.includes("target?.id==='one-ui-language'"), 'Settings must persist interface language selection');
assert.ok(source.includes("['uiLanguage','uiLanguageUpdatedAt']"), 'Interface language must use timestamp-aware account sync');

assert.ok(i18nSource.includes('Loans & Repayments') && i18nSource.includes('Available integrations'), 'Money, loans and integrations labels should be in the feature translation catalog');
assert.ok(i18nSource.includes('lastText=new WeakMap()'), 'Dynamic text updates should be re-translated without stale source text');
assert.ok(i18nSource.includes("attributeFilter:['placeholder','aria-label','title','alt','value']"), 'Dynamic form placeholders and accessible labels should be translated');
assert.ok(i18nSource.includes('Save today’s check-in') && i18nSource.includes('Could not copy answer'), 'Habit and Ask One controls and feedback should be translated');

assert.ok(i18nSource.includes('File uploaded. Extracting readable text and document data') && i18nSource.includes('Budget saved on this device; cloud sync is pending'), 'Upload and budget feedback should have localized messages');
assert.ok(i18nSource.includes('Browser storage is full or unavailable') && i18nSource.includes('Enter a valid date'), 'Storage and form validation messages should be localized');

assert.ok(i18nSource.includes('Today’s priorities') && i18nSource.includes('Create a split bill'), 'Dashboard and split-bill controls should be translated');
assert.ok(i18nSource.includes('Shared workspace') && i18nSource.includes('Bank statement CSV import'), 'Shared workspace and integrations controls should be translated');
assert.ok(i18nSource.includes('Personal information') && i18nSource.includes('Close trip and lock expenses'), 'Profile and trip controls should be translated');

assert.ok(i18nSource.includes("isActionValue=(el.tagName==='BUTTON')"), 'Only action-control values should be translated; user-entered text must remain unchanged');
assert.ok(i18nSource.includes('Create a split bill') && i18nSource.includes('Skill-learning roadmap'), 'Money, projects and student/career feature controls should be covered');
assert.ok(i18nSource.includes('No open tasks yet. Add a task to get started.') && i18nSource.includes('Check your connection and try again.'), 'Empty states and error messages should be covered');
assert.ok(i18nSource.includes('No document expiries for this date.') && i18nSource.includes('Save project'), 'Calendar, document and project workflows should be covered');

assert.ok(source.includes('function oneAutomaticCurrency()') && source.includes("currencies[region]||'USD'"), 'New visitors should receive a region-aware currency default without overriding saved preferences');
assert.ok(source.includes('settings.displayCurrency||legacy.currency||oneAutomaticCurrency()'), 'Explicit account or legacy currency preferences must take priority over automatic currency');
assert.ok(source.includes('<option value="es-ES">Español</option>') && source.includes('<option value="ja-JP">日本語</option>'), 'Voice language settings should include international languages');
assert.ok(source.includes('function workspaceTimezone()'), 'Dates and reminders should use the visitor device time zone by default');
