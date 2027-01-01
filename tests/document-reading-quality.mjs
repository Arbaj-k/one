import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const documentExtractorSource=readFileSync(new URL('../document-extractor.js',import.meta.url),'utf8');
const workspaceIntelligence=readFileSync(new URL('../workspace-intelligence.js',import.meta.url),'utf8');
const extractionStart=app.indexOf('function splitDocumentIntoChunks');
const extractionEnd=app.indexOf('function askOneNormalize(query){',extractionStart);
assert.ok(extractionStart>=0&&extractionEnd>extractionStart,'document extraction/retrieval helpers must exist');
const keywordStart=app.indexOf('function askOneNormalize(query){');
const keywordEnd=app.indexOf('function resolveAskDocumentId',keywordStart);
assert.ok(keywordStart>=0&&keywordEnd>keywordStart,'document keyword matcher must exist');
const sandbox={console,Date,Intl};
vm.runInNewContext(app.slice(extractionStart,extractionEnd)+'\n'+app.slice(keywordStart,keywordEnd)+'\nthis.__test={splitDocumentIntoChunks,extractStructuredTables,aiBuildDocumentEvidence,aiDocumentExtractedText,askOneDocumentKeywordMatch};',sandbox);
const api=sandbox.__test;

// Keyword matching: exact terms, Hinglish stop words, Hindi script and one-character OCR errors.
let match=api.askOneDocumentKeywordMatch('hackathon kab hai','CODERED 5.0 HACKATHON 24th and 25th January 2027');
assert.ok(match.matched.includes('hackathon'),'event keyword inside poster text must match');
match=api.askOneDocumentKeywordMatch('hackathom date batao','CODERED 5.0 HACKATHON 24th January 2027');
assert.ok(match.matched.includes('hackathom'),'one-character OCR typo should match long keywords');
match=api.askOneDocumentKeywordMatch('परीक्षा कब है','सेमेस्टर परीक्षा 12 जनवरी 2027');
assert.ok(match.matched.includes('परीक्षा'),'Hindi-script keyword should match');
match=api.askOneDocumentKeywordMatch('semester परीक्षा date','Semester परीक्षा 12 January 2027');
assert.ok(match.coverage>=2/3,'mixed Hindi-English terms should match');

// Multi-page evidence: each page marker must survive chunking and retrieval.
const pages=`[Page 1]
ONE UNIVERSITY
Semester examination schedule
[Page 2]
Subject | Date | Time | Room
DBMS | 12/01/2027 | 09:00 AM | A-101
AEC | 13/01/2027 | 11:00 AM | B-204`;
const chunks=api.splitDocumentIntoChunks(pages);
assert.ok(chunks.some(chunk=>chunk.page===1),'page 1 marker must be retained');
assert.ok(chunks.some(chunk=>chunk.page===2),'page 2 marker must be retained');
assert.ok(chunks.some(chunk=>chunk.text.includes('AEC')),'small/short course-code text must not be dropped');
const tables=api.extractStructuredTables(pages);
assert.equal(tables.length,1,'table should be reconstructed');
assert.deepEqual(Array.from(tables[0].columns),['Subject','Date','Time','Room']);
assert.deepEqual(Array.from(tables[0].rows[0]),['DBMS','12/01/2027','09:00 AM','A-101']);
assert.deepEqual(Array.from(tables[0].rows[1]),['AEC','13/01/2027','11:00 AM','B-204']);

// Mixed-script evidence and precise answer terms must remain available to Ask One.
const mixed=`[Page 1]
परीक्षा / Semester Examination
Subject: गणित (Mathematics)
Date: 12 जनवरी 2027 (12 January 2027)
Time: 09:05 AM`;
const doc={id:'mixed',name:'Semester exam.pdf',extractedText:mixed,chunks:[]};
const evidence=api.aiBuildDocumentEvidence([doc],'exam date mathematics');
assert.ok(evidence.evidence.length>0,'relevant document evidence must be retrieved');
assert.ok(evidence.evidence.some(item=>item.text.includes('12 जनवरी 2027')),'Hindi date text must be preserved');
assert.ok(evidence.evidence.some(item=>item.text.includes('09:05 AM')),'small time text must be preserved');

// OCR source is canonical when stale cached chunks are shorter.
const stale={id:'stale',name:'Poster.pdf',extractedText:`[Page 1]
CODERED 5.0 HACKATHON
24-25 January 2027`,chunks:[{text:'old short text',page:1}]};
const refreshed=api.aiBuildDocumentEvidence([stale],'hackathon date');
assert.ok(refreshed.evidence.some(item=>item.text.includes('24-25 January 2027')),'fresh full OCR must replace stale short chunks');

// A short follow-up must reuse the only saved event poster even when its wording differs from the OCR text.
const poster={id:'poster-1',name:'WhatsApp Image 2026-12-22 at 7.48.24 PM.jpeg',extractedText:`[Page 1]
CODERED 5.0 HACKATHON
24th-25th January 2027`,chunks:[]};
const followUp=api.aiBuildDocumentEvidence([poster],'hackathon kab hai');
assert.ok(followUp.evidence.length>0,'event follow-up must retrieve the sole saved poster');
assert.ok(followUp.evidence.some(item=>item.text.includes('24th-25th January 2027')),'event date must remain in follow-up evidence');

// Guard the server extraction prompt for visual verification and honest uncertainty.
const endpoint=readFileSync(new URL('../supabase/functions/document-json/index.ts',import.meta.url),'utf8');
assert.ok(endpoint.includes('Inspect every attached page'),'visual extraction must inspect every supplied image or scanned page');
assert.ok(endpoint.includes('const MODEL_CANDIDATES = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]'),'document vision must use current Gemini multimodal model IDs');
assert.ok(!endpoint.includes('gemini-2.5-flash')&&!endpoint.includes('gemini-2.0-flash'),'retired Gemini model IDs must not remain in document vision fallback');
assert.ok(endpoint.includes('Keep table cells associated with their actual headers'),'table columns must remain associated with headers');
assert.ok(endpoint.includes('Never invent or infer absent facts'),'missing/ambiguous values must not be hallucinated');
assert.ok(endpoint.includes('source_pages should list page numbers used'),'page provenance must be returned');
assert.ok(endpoint.includes('result.vision_pages'),'only rendered scan candidates should be sent to Gemini Vision');
assert.ok(endpoint.includes('visualFiles = renderedPages.map'),'Gemini Vision should receive rendered scanned pages, not the whole native PDF');
assert.ok(endpoint.includes('vision_pages_truncated'),'unprocessed scanned pages must be reported honestly');
assert.ok(endpoint.includes('AbortSignal.timeout(Math.min(25_000, remainingMs))'),'Gemini document requests must have a bounded timeout');
assert.ok(endpoint.includes('const extractionDeadline = Date.now() + 55_000'),'initial extraction and JSON repair must share one total deadline');
assert.ok(!endpoint.includes('55_000;\\n    let generated'),'document endpoint must not contain an escaped source newline that breaks Deno bundling');
assert.ok(endpoint.includes('warnings should note unreadable or ambiguous parts'),'uncertainty must be surfaced');
assert.ok(endpoint.includes('Prefer native PDF extraction before sending the original PDF to Gemini Vision'),'native PDF extraction must precede visual fallback');
assert.ok(endpoint.includes('class RequestBodyTooLargeError extends Error'),'oversized document requests must have a distinct safe failure path');
assert.ok(endpoint.includes('req.body?.getReader()')&&endpoint.includes('readJsonBody(req, 6_000_000)'),'document endpoint must enforce the body limit while streaming, including requests without Content-Length');
assert.ok(endpoint.includes('err instanceof RequestBodyTooLargeError')&&endpoint.includes('Request body must be valid JSON.'),'oversized and malformed document requests must return client errors, not generic server failures');
assert.ok(!/,\s*undefined,\s*req\)/.test(endpoint),'document endpoint response helper calls must match the declared signature');
// Browser-local originals are encrypted at rest with non-extractable AES-GCM keys.
assert.ok(app.includes("crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])"),'local file encryption key must be non-extractable AES-GCM');
assert.ok(app.includes("crypto.subtle.encrypt({name:'AES-GCM',iv},key"),'original files must be encrypted before IndexedDB storage');
assert.ok(app.includes("crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv||[])},key"),'local originals must be decrypted only for local processing');
// Privacy invariant: original PDF/image bytes must remain in browser IndexedDB only.
const uploadStart=app.indexOf('async function syncOriginalDocumentToCloud');
const uploadEnd=app.indexOf('async function syncCloudDocumentMetadata',uploadStart);
assert.ok(uploadStart>=0&&uploadEnd>uploadStart,'legacy original-file upload entry point must remain explicitly guarded');
assert.ok(app.slice(uploadStart,uploadEnd).includes("record.cloudUploadStatus='local_only'"),'original-file cloud upload must be disabled');
const pendingStart=app.indexOf('async function syncPendingDocumentFiles');
const pendingEnd=app.indexOf('async function syncPendingDocumentDeletes',pendingStart);
assert.ok(app.slice(pendingStart,pendingEnd).includes('Do not retry or enqueue original-file uploads'),'background sync must not upload original files');
const convertStart=app.indexOf('async function convertDocumentToJSON');
const convertEnd=app.indexOf('function downloadDocumentJSON',convertStart);
const convertSource=app.slice(convertStart,convertEnd);
assert.ok(convertSource.includes('extractedText:doc.extractedText'),'document conversion may send extracted text');
assert.ok(documentExtractorSource.includes('function saveImageKnowledgeNote(doc){'),'uploaded images must create a linked knowledge note');
assert.ok(app.includes('window.StudentBrainDocumentExtractor?.saveImageKnowledgeNote(doc);'),'successful image JSON conversion must save the note before persisting');
assert.ok(workspaceIntelligence.includes("sourceDocumentId:String(note.sourceDocumentId||'')"),'AI note context must retain generated-note provenance');
assert.ok(app.includes("selectedWorkspace.notes=selectedWorkspace.notes.filter(note=>!note.sourceDocumentId)"),'generated image notes must respect the Documents AI privacy toggle');

assert.ok(convertSource.includes("data.aiPrivacy?.documents===true"),'image bytes may be sent to Gemini Vision only when Documents AI sharing is explicitly enabled');
assert.ok(convertSource.includes('saved.blob.size<=3*1024*1024'),'inline visual analysis must enforce the 3 MB source-image limit');
assert.ok(convertSource.includes('originalFile={mimeType:doc.mimeType,dataBase64:btoa(binary)}'),'opted-in image uploads must include the original image for vision extraction');
assert.ok(!convertSource.includes('.download(')&&!convertSource.includes('storage.from('),'document conversion must not download original files from cloud storage');
// Structured OCR contract: exact transcription, dates/events, document type and searchable summary.
assert.ok(endpoint.includes('exact_text_ocr'),'structured OCR must preserve complete verbatim text');
assert.ok(endpoint.includes('key_dates_events'),'structured OCR must extract dates and events');
assert.ok(endpoint.includes('short_summary'),'structured OCR must include a searchable 2–3 line summary');
assert.ok(endpoint.includes('tiny footer/header text'),'small print and headers must not be skipped');
assert.ok(endpoint.includes('key_dates_events: Array.isArray(parsed.key_dates_events)'),'top-level date/event array must be normalized');
assert.ok(endpoint.includes('exact_text_ocr: typeof structuredData.exact_text_ocr'),'exact OCR text must be retained in structured data');
const aiEndpoint=readFileSync(new URL('../supabase/functions/student-brain-ai/index.ts',import.meta.url),'utf8');
assert.ok(aiEndpoint.includes('/v1/retrieve'),'Ask One must call the private LlamaIndex retrieval endpoint');
assert.ok(aiEndpoint.includes('Array.isArray(workspace.documents) || Array.isArray(workspace.structuredDocuments)'),'Ask One hybrid retrieval must run when only structured document JSON is available');
assert.ok(aiEndpoint.includes('Array.isArray(workspace.documents) ? workspace.documents : []'),'missing plain-text document arrays must not block structured-document retrieval');
assert.ok(aiEndpoint.includes('llamaindex-hybrid'),'Ask One must identify hybrid retrieval evidence');
assert.ok(aiEndpoint.includes('allowedSources.includes(String(item.source || ""))'),'retrieved source labels must be allow-listed');
assert.ok(aiEndpoint.indexOf('const allowedSources = Array.isArray(body?.allowedSources)') < aiEndpoint.indexOf('// LlamaIndex hybrid retrieval'),'source allow-list must be initialized before hybrid retrieval');
const extractor=readFileSync(new URL('../services/pdf-extractor/main.py',import.meta.url),'utf8');
assert.ok(extractor.indexOf('table_warnings: list[str] = []') < extractor.indexOf('for index, page in enumerate(document):'),'PDF render warnings must be initialized before page processing');
const retrieval=readFileSync(new URL('../services/pdf-extractor/retrieval.py',import.meta.url),'utf8');
assert.ok(retrieval.includes('VectorStoreIndex'),'semantic vector retrieval must be enabled');
assert.ok(retrieval.includes('BM25Retriever'),'keyword retrieval must be enabled');
assert.ok(retrieval.includes('QueryFusionRetriever'),'semantic and keyword results must be fused');
assert.ok(retrieval.includes('document_id'),'document ownership/provenance metadata must be retained');
// Ask One must cross-check retrieved documents and supplied recent chat context before fallback.
assert.ok(aiEndpoint.includes('BOTH the retrieved document/image evidence'),'document and chat context must both be checked');
assert.ok(aiEndpoint.includes('recent conversation/chat history actually supplied'),'recent chat context must only be used when supplied');
assert.ok(aiEndpoint.includes('Never say "Saved documents mein iski jankari nahi hai"'),'fallback must happen only after evidence checks');
assert.ok(aiEndpoint.includes('Sources: File: <exact filename> · Page <page number>'),'document answers must cite exact filename and page');
assert.ok(aiEndpoint.includes('Page reference unavailable'),'missing page metadata must be stated honestly');
assert.ok(aiEndpoint.includes('semantically related headings, aliases, partial phrases'),'semantic/partial matching must be required');
assert.ok(aiEndpoint.includes('same language as the question'),"answer language must follow the user's language");
assert.ok(app.includes('recentChatContext=(Array.isArray(data.messages)?data.messages:[])'),'recent Ask One chat must be included as evidence');
assert.ok(app.includes('.slice(-12)'),'recent chat context must be bounded to the latest 12 messages');
assert.ok(app.includes("String(message.content).slice(0,1400)"),'each recent chat message must be size-limited');
assert.ok(app.includes('workspace:{...selectedWorkspace,recentChatContext,'),'recent chat context must reach the AI endpoint');
// Vault documents can be explicitly connected to a project and surface in that project's related items.
assert.ok(app.includes('data-document-project-select='),'document cards must expose a project selector');
assert.ok(app.includes("data-action=\"connect-document-project\""),'document cards must offer an explicit project-connect action');
assert.ok(app.includes('doc.projectId=projectId'),'project links must be saved on the document record');
assert.ok(app.includes('item.projectId===project.id'),'project views must include explicitly linked documents');
assert.ok(app.includes('Connected to '+"'"+'+esc(data.projects.find(p=>p.id===d.projectId).name)'),'document cards must show their linked project');
console.log('Document reading quality: extraction, retrieval and project-link checks passed (synthetic fixtures; no live Gemini calls).');
