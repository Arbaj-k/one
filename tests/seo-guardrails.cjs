const fs = require('node:fs');
const assert = require('node:assert/strict');
const base = 'https://onebuddy.cv/';
const files = {
 home: fs.readFileSync('index.html','utf8'),
 about: fs.readFileSync('about.html','utf8'),
 terms: fs.readFileSync('terms.html','utf8'),
 privacy: fs.readFileSync('privacy.html','utf8'),
 task: fs.readFileSync('features/ai-task-manager/index.html','utf8'),
 notes: fs.readFileSync('features/notes-and-memory/index.html','utf8'),
 money: fs.readFileSync('features/expense-tracker/index.html','utf8'),
 ai: fs.readFileSync('features/personal-ai-assistant/index.html','utf8'),
 projects: fs.readFileSync('features/project-organizer/index.html','utf8'),
 documents: fs.readFileSync('features/document-organizer/index.html','utf8'),
 robots: fs.readFileSync('robots.txt','utf8'),
 sitemap: fs.readFileSync('sitemap.xml','utf8'),
 sitemapHtml: fs.readFileSync('sitemap/index.html','utf8'),
 llms: fs.readFileSync('llms.txt','utf8'),
 ga4: fs.readFileSync('ga4.js','utf8'),
 guides: fs.readFileSync('guides/index.html','utf8'),
 dailyGuide: fs.readFileSync('guides/daily-planning-system/index.html','utf8'),
 notesGuide: fs.readFileSync('guides/personal-knowledge-management/index.html','utf8'),
 expenseGuide: fs.readFileSync('guides/expense-tracking-basics/index.html','utf8')
};
assert.ok(files.home.includes('rel="canonical" href="'+base+'"'));
assert.match(files.home,/meta name="robots" content="index, follow/);
assert.match(files.home,/application\/ld\+json/);
assert.match(files.home,/"@type": "SoftwareApplication"/);
assert.match(files.home,/"@type":"WebSite"/);
assert.ok(files.home.includes('id="page-content"'),'homepage app mount must remain present');
assert.ok(!files.home.includes('seo-home-intro'),'removed homepage SEO intro must stay removed');
assert.ok(!files.home.includes('money-split-bill'),'removed homepage feature links must not return');
assert.match(files.home,/"@type":"FAQPage"/);
assert.match(files.home,/personal AI assistant/i);
assert.ok(files.about.includes('rel="canonical" href="'+base+'about/"'));
for (const [key,slug] of [['ai','personal-ai-assistant'],['projects','project-organizer'],['documents','document-organizer']]) {
 assert.match(files[key],/<title>[^<]+<\/title>/,key+' title');
 assert.match(files[key],/name="description"/,key+' description');
 assert.ok(files[key].includes('rel="canonical" href="'+base+'features/'+slug+'/'),key+' canonical');
 assert.match(files[key],/<h1>/,key+' H1');
 assert.ok(files.sitemap.includes(base+'features/'+slug+'/'),'missing '+slug+' in sitemap');
 assert.ok(files.llms.includes(base+'features/'+slug+'/'),'missing '+slug+' in llms.txt');
}
assert.ok(files.terms.includes('rel="canonical" href="'+base+'terms/"'));
assert.ok(files.privacy.includes('rel="canonical" href="'+base+'privacy/"'));
assert.match(files.privacy,/<h1>Privacy Policy<\/h1>/);
assert.ok(files.privacy.includes('Google Gemini'));
assert.ok(files.privacy.includes('Google Analytics 4'));
assert.ok(files.home.includes('src="ga4.js?v=consent-gated1"'));
assert.ok(files.ga4.includes('G-HELE44ZGB0'));
assert.ok(files.ga4.includes('window.dataLayer'));
assert.ok(!/<script>/.test(files.home));
assert.ok(files.privacy.includes('G-HELE44ZGB0'));
assert.ok(files.privacy.includes('Supabase'));
assert.ok(files.sitemap.includes('<loc>'+base+'privacy/</loc>'));
assert.ok(files.llms.includes(base+'privacy/'));
for (const [key,slug] of [['task','ai-task-manager'],['notes','notes-and-memory'],['money','expense-tracker']]) {
 assert.match(files[key],/<title>[^<]+<\/title>/,key+' title');
 assert.match(files[key],/name="description"/,key+' description');
 assert.match(files[key],/rel="canonical"/,key+' canonical');
 assert.match(files[key],/<h1>/,key+' H1');
 assert.ok(files.sitemap.includes(base+'features/'+slug+'/'),'missing '+slug+' in sitemap');
}
assert.ok(files.robots.includes('Sitemap: '+base+'sitemap.xml'));
for (const bot of ['Googlebot','OAI-SearchBot','ChatGPT-User','Claude-SearchBot','Claude-User','PerplexityBot']) {
 assert.match(files.robots,new RegExp('User-agent: '+bot+'\nAllow: \/'),bot+' should be allowed');
}
assert.ok(files.robots.includes('User-agent: Google-Extended\nDisallow: /'),
 'Google-Extended must remain disallowed to respect the configured extended-use opt-out');
for (const bot of ['GPTBot','ClaudeBot']) {
 assert.match(files.robots,new RegExp('User-agent: '+bot+'\nDisallow: \/'),bot+' training crawler should be disallowed');
}
assert.match(files.llms,/^# One/m);
assert.ok(files.llms.includes(base),'llms.txt should point to canonical homepage');
for (const [key,slug] of [['dailyGuide','daily-planning-system'],['notesGuide','personal-knowledge-management'],['expenseGuide','expense-tracking-basics']]) {
 assert.match(files[key],/<title>[^<]+<\/title>/,key+' title');
 assert.match(files[key],/name="description"/,key+' description');
 assert.ok(files[key].includes('rel="canonical" href="'+base+'guides/'+slug+'/'),key+' canonical');
 assert.match(files[key],/<h1>/,key+' H1');
 assert.ok(files.sitemap.includes(base+'guides/'+slug+'/'),'missing '+slug+' in sitemap');
 assert.ok(files.llms.includes(base+'guides/'+slug+'/'),'missing '+slug+' in llms.txt');
}
assert.ok(files.guides.includes('daily-planning-system/'));
assert.ok(files.sitemap.includes(base+'guides/'));
for (const path of ['', 'about/', 'features/ai-task-manager/', 'features/notes-and-memory/', 'features/expense-tracker/', 'features/personal-ai-assistant/', 'features/project-organizer/', 'features/document-organizer/', 'guides/', 'guides/daily-planning-system/', 'guides/personal-knowledge-management/', 'guides/expense-tracking-basics/', 'terms/']) {
 assert.ok(files.sitemap.includes('<loc>'+base+path+'</loc>'),'missing sitemap URL '+path);
}

const publicPages = [
  ['', 'index.html'],
  ['about/', 'about.html'],
  ['sitemap/', 'sitemap/index.html'],
  ['privacy/', 'privacy.html'],
  ['terms/', 'terms.html'],
  ['features/ai-task-manager/', 'features/ai-task-manager/index.html'],
  ['features/notes-and-memory/', 'features/notes-and-memory/index.html'],
  ['features/expense-tracker/', 'features/expense-tracker/index.html'],
  ['features/personal-ai-assistant/', 'features/personal-ai-assistant/index.html'],
  ['features/project-organizer/', 'features/project-organizer/index.html'],
  ['features/document-organizer/', 'features/document-organizer/index.html'],
  ['guides/', 'guides/index.html'],
  ['guides/ai-task-management/', 'guides/ai-task-management/index.html'],
  ['guides/daily-planner-app/', 'guides/daily-planner-app/index.html'],
  ['guides/daily-planning-system/', 'guides/daily-planning-system/index.html'],
  ['guides/notes-and-knowledge-system/', 'guides/notes-and-knowledge-system/index.html'],
  ['guides/personal-knowledge-management/', 'guides/personal-knowledge-management/index.html'],
  ['guides/expense-tracking-basics/', 'guides/expense-tracking-basics/index.html'],
  ['compare/', 'compare/index.html'],
  ['compare/one-vs-google-keep/', 'compare/one-vs-google-keep/index.html'],
  ['compare/one-vs-notion/', 'compare/one-vs-notion/index.html'],
  ['compare/one-vs-todoist/', 'compare/one-vs-todoist/index.html']
];
const xmlUrls = [...files.sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
assert.equal(xmlUrls.length, publicPages.length, 'sitemap should contain exactly the known public HTML pages');
for (const [urlPath, filePath] of publicPages) {
  const page = fs.readFileSync(filePath, 'utf8');
  const canonical = base + urlPath;
  assert.ok(page.includes('<title>') && page.includes('</title>'), filePath + ' title');
  assert.match(page, /<meta[^>]+name=["']description["']/i, filePath + ' description');
  assert.match(page, /<meta[^>]+name=["']robots["'][^>]*content=["']index[, ]*follow/i, filePath + ' must be indexable');
  assert.ok(page.includes('rel="canonical" href="' + canonical + '"'), filePath + ' self canonical');
  assert.ok(xmlUrls.includes(canonical), 'missing public URL in XML sitemap: ' + canonical);
  const relativeLink = urlPath === '' ? 'href="/"' : 'href="' + urlPath + '"';
  const rootRelativeLink = urlPath === '' ? relativeLink : 'href="/' + urlPath + '"';
  assert.ok(files.sitemapHtml.includes(relativeLink) || files.sitemapHtml.includes(rootRelativeLink), 'missing public URL in HTML sitemap: ' + canonical);
}
assert.ok(!xmlUrls.some(url => /google[0-9a-f]+\.html|404\.html/i.test(url)), 'verification and error pages must not be in sitemap');
assert.ok(files.robots.includes('User-agent: *\nAllow: /'), 'public pages must remain crawlable');

assert.ok(!Object.values(files).some(x=>x.includes('arbaj-k.github.io/student-brain')));
assert.match(files.home,/<title>One \\| Personal AI Assistant/);
assert.match(files.home,/browserRequirements/);
assert.match(files.home,/Plan your day, manage tasks and projects/);
assert.match(files.home,/property="og:description"/);
assert.match(files.home,/name="twitter:description"/);
assert.match(files.terms,/<html lang="en">/);
const manifest = fs.readFileSync('manifest.json','utf8');
assert.match(manifest,/"lang": "en"/);
assert.match(manifest,/"description": "A personal workspace/);
console.log('SEO, AI crawler policy, structured data, landing pages, internal links and sitemap guardrails passed.');
