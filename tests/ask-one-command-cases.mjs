import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const parserSource=readFileSync(new URL('../commands.js',import.meta.url),'utf8');
const adapterSource=readFileSync(new URL('../one-commands.js',import.meta.url),'utf8');
const window={};
const sandbox={window,Date,Intl,console,today:()=> '2026-11-16'};
vm.runInNewContext(parserSource,sandbox);
const parser=window.OneCommands;
assert.ok(parser,'local parser must expose OneCommands');

const cases=[
 ['mere tasks batao','tasks'],['pending task batao','tasks'],['pending tasks dikhao','tasks'],['reminder mai ky set hai batao','reminders'],['show my saved reminders','reminders'],['who owes me money?','money'],['aaj ka kharcha dikhao','money'],
 ['show my pending tasks','tasks'],['list all notes','notes'],['mere projects dikhao','projects'],
 ['daily routine batao','routines'],['show my PDFs','files'],['add task submit assignment tomorrow','tasks'],
 ['create a task to call Raj','tasks'],['kal maths homework complete karna hai','tasks'],
 ['task add karo maths homework','tasks'],['assignment add kar do submit form','tasks'],['homework bana do science chapter 4','tasks'],
 ['remind me to pay 500 to Raj tomorrow at 8pm','reminders'],['kal subah 9 baje bill pay yaad dilana','reminders'],
 ['daily briefing at 8am','reminders'],['weekly reminder every Monday','reminders'],
 ['monthly reminder for rent','reminders'],['save note meeting with Raj','notes'],
 ['remember this idea build a campus app','notes'],['create project Hapn redesign','projects'],
 ['add milestone launch beta to Hapn project','projects'],['spent 250 on auto today','money'],
 ['add expense 500 rupees for groceries','money'],['record income salary 25000','money'],
 ['received 1500 from client','money'],['Raj ko 500 udhaar diye','money'],
 ['borrowed 2000 from Aman','money'],['settled 300 with Raj','money'],
 ['how much did I spend this week?','money'],['monthly budget abhi kitna baaki hai','money'],['how much budget is left this month','money'],['aaj ka income dikhao','money'],
 ['delete task call Raj','tasks'],['mark maths homework done','tasks'],
 ['itne bhi task completed hai sabko delete kardo','tasks'],['delete all completed tasks','tasks'],['remove done tasks','tasks'],
 ['edit task gym to evening gym','tasks'],['search notes about exam','notes'],['search notes about homework','notes'],['find notes about assignment','notes'],
 ['what are my project deadlines?','projects'],['routine roz 7am walk','routines']
];
// A weekday in a timetable question is a lookup filter, never a task command.
for (const phrase of ['itne bhi task completed hai sabko delete kardo','delete all completed tasks','remove done tasks']) {
 const parsed=parser.parseCommand(phrase);
 assert.equal(parsed.section,'tasks',phrase+' should route to tasks');
 assert.equal(parsed.action,'delete',phrase+' should be recognized as bulk delete');
 assert.equal(parsed.bulkDeleteCompletedTasks,true,phrase+' should be flagged for bulk deletion');
}
for (const phrase of ['Tuesday class timetable','show me Tuesday class time table','What is my Tuesday class schedule?']) {
 const result=parser.parseCommand(phrase);
 assert.equal(result.section,null,'weekday timetable question must stay read-only: '+phrase);
}
for(const [phrase,expected] of cases){
 const result=parser.parseCommand(phrase);
 assert.equal(typeof result,'object','parser should handle: '+phrase);
 assert.equal(result.section,expected,'wrong section for: '+phrase);
}
const pay=parser.parseCommand('500 rupees chai pe kharcha add karo');
assert.equal(pay.amount,500);
assert.ok(!parserSource.includes('/\\\\b\\\\d'), 'money regex must use real word-boundary tokens');

const lunchReminder=parser.parseCommand('Remind me for lunch tomorrow with my gf');
assert.equal(lunchReminder.section,'reminders');
assert.equal(lunchReminder.title,'lunch with my gf','reminder title should preserve the subject and relationship context');
assert.equal(lunchReminder.date,'2026-11-17','tomorrow should be resolved to the next local date');
const timedReminder=parser.parseCommand('remind me to pay rent tomorrow at 8pm');
assert.equal(timedReminder.time,'20:00','8pm must parse as a reminder time');
const clockReminder=parser.parseCommand('remind me to call Raj on 20/11 at 18:30');
assert.equal(clockReminder.date,'2026-11-20','day/month dates must not be mistaken for clock values');
assert.equal(clockReminder.time,'18:30','24-hour clock values must parse when explicitly written');
const dateOnlyTask=parser.parseCommand('add task submit report due 20/11');
assert.equal(dateOnlyTask.time,'','a date such as 20/11 must not become a time');
const timeOnlyExpense=parser.parseCommand('add expense 5pm taxi');
assert.equal(timeOnlyExpense.amount,0,'clock values must not be saved as expense amounts');

const reminder=parser.parseCommand('remind me to Pay 500 to Raj tomorrow at 8pm');
assert.match(reminder.title,/pay 500 to raj/i,'reminder titles must preserve names, amounts and prepositions');
const chapter=parser.parseCommand('remind me to Read chapter 4 tomorrow at 8pm');
assert.match(chapter.title,/chapter 4/i,'reminder titles must preserve chapter numbers');
const assignment=parser.parseCommand('assignment add kar do submit form');
assert.equal(assignment.section,'tasks');
assert.equal(assignment.title,'submit form','assignment task titles should exclude command words');
const homework=parser.parseCommand('homework bana do science chapter 4');
assert.equal(homework.section,'tasks');
assert.equal(homework.title,'science chapter 4','homework task titles should preserve the actual task');
const taskIntentSource=readFileSync(new URL('../app.js',import.meta.url),'utf8');

assert.ok(taskIntentSource.includes('const commandPrefix=query.match'), 'slash command prefix must be detected');
assert.ok(taskIntentSource.includes("section==='task'")&&taskIntentSource.includes("'add task '+body"), '/task natural phrasing should normalize to task creation intent');
assert.ok(taskIntentSource.includes("section==='expense'")&&taskIntentSource.includes("'add expense '+body"), '/expense free-form entry should normalize to expense creation intent');
const slashTask=parser.parseCommand('add task assignment karna hai kal 7 baje');
assert.equal(slashTask.section,'tasks','slash task body should route to task parser');
assert.equal(slashTask.date,'2026-11-17','slash task tomorrow should resolve the correct date');

assert.ok(taskIntentSource.includes('const originalQuery=String(question||')&&taskIntentSource.includes('const commandPrefix=query.match'), 'slash commands must normalize to deterministic action intents before routing');
assert.ok(taskIntentSource.includes("const navigationMatch=query.match"), 'Ask One must recognize explicit natural-language page navigation commands');
assert.ok(taskIntentSource.includes("'daily planner':'planner'")&&taskIntentSource.includes("'expenses':'expenses'"), 'Ask One must map common feature names to app pages');
assert.ok(taskIntentSource.includes('what can you do'), 'Ask One must explain supported workspace commands on request');
const commandUiSource=readFileSync(new URL('../ask-one-command-ui.js',import.meta.url),'utf8');
assert.ok(commandUiSource.includes('data-one-command-text')&&commandUiSource.includes('Show my pending tasks'), 'Ask One must expose tappable, editable command examples');

const prefixedTask=parser.parseCommand('add task assignment karna hai kal 7 baje');
assert.equal(prefixedTask.section,'tasks','normalized /task requests must be routed to task section');
assert.equal(prefixedTask.date,'2026-11-17','normalized /task requests must resolve tomorrow correctly');
assert.ok(taskIntentSource.includes('add|create|make')&&taskIntentSource.includes('kar(?:o|na'), 'Ask One must recognize Hinglish task-create phrasing before reminder routing');
assert.ok(taskIntentSource.includes('const taskTypeMatch=raw.match')&&taskIntentSource.includes("join(' ')") , 'Ask One must preserve assignment/homework type in the saved task title');
const marked=parser.parseCommand('mark maths homework done');
assert.equal(marked.section,'tasks','homework completion must route to Tasks');
assert.equal(marked.action,'complete');
const recurring=parser.parseCommand('weekly reminder every Monday');
assert.equal(recurring.repeatRule,'weekly','weekly reminder recurrence must be parsed');
assert.equal(recurring.section,'reminders','recurring reminders must be routed separately from tasks');

let executed=0,callbacks=0;
const adapterWindow={OneCommands:{...parser,executeCommand(q){executed++;return {answer:'ok'}},hasPending:()=>false,hasPendingReminder:()=>false}};
vm.runInNewContext(adapterSource,{window:adapterWindow,console,SpeechSynthesisUtterance:function(){}});
const center=adapterWindow.OneCommands.create({actions:{addTask(){callbacks++;return {answer:'wrong engine'}}},fallback(){}});
for(const phrase of ['mere tasks batao','who owes me money?','aaj ka kharcha dikhao'])assert.equal(center.canHandle(phrase),true,'local query should route: '+phrase);
for(const phrase of ['Read this PDF and tell me what it says','Summarize the uploaded image','What is written in this invoice?','Is PDF ko padh ke samjhao'])assert.equal(center.canHandle(phrase),false,'document-content questions must reach OCR/AI retrieval: '+phrase);
assert.equal(center.canHandle('show my uploaded PDFs'),true,'file-list queries must remain local');
for (const phrase of ['Tuesday class timetable','show me Tuesday class time table','What is my Tuesday class schedule?']) assert.equal(center.canHandle(phrase),false,'timetable questions must bypass command mutations: '+phrase);
// Reminder clarification is owned by app.js sendChat, not the generic adapter draft.
const appReminderSource=readFileSync(new URL('../app.js',import.meta.url),'utf8');
assert.ok(appReminderSource.includes('pendingReminderClarification=null'), 'Ask One must keep reminder clarification state in the chat pipeline');
assert.ok(appReminderSource.includes('if(pendingReminderClarification)'), 'A time-only reply must continue the pending reminder in sendChat');
assert.ok(appReminderSource.includes('makeReminderConfirmation(draft,clock)'), 'Reminder clarification must ask for YES/NO before saving');
await center.run('add task call Raj tomorrow');
assert.equal(executed,1,'all local command mutations must use the one authoritative executor');
assert.equal(callbacks,0,'competing callback mutation engines must not run');
const commandData={tasks:[],notes:[],projects:[],routines:[],expenses:[],moneyBudgets:[],documents:[]};
let persistCount=0,sequence=0;
const commandWindow={};
vm.runInNewContext(parserSource,{window:commandWindow,Date,Intl,console,today:()=> '2026-11-16',data:commandData,persist(){persistCount++},render(){},uid:()=> 'test-'+(++sequence),dateFmt:value=>value,money:value=>'₹'+Number(value).toLocaleString('en-IN'),localStorage:{getItem(){return null},setItem(){}}});
const compoundPreview=commandWindow.OneCommands.executeCommand('Rahul ko 500 rupee diye Friday ko yaad dilana');
assert.equal(commandData.expenses.length,0,'compound command must not save lending before confirmation');
assert.equal(commandData.tasks.length,0,'compound command must not save reminder before confirmation');
assert.match(compoundPreview.answer,/2 actions/i,'compound command must show both planned actions');
assert.match(compoundPreview.answer,/Rahul/i);
assert.match(compoundPreview.answer,/Friday|2026-/i);
const compoundSaved=commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.expenses.length,1,'confirmed compound command must save one lending record');
assert.equal(commandData.expenses[0].kind,'lent');
assert.equal(commandData.expenses[0].person,'Rahul');
assert.equal(Number(commandData.expenses[0].amount),500);
assert.equal(commandData.tasks.length,1,'confirmed compound command must save one reminder');
assert.equal(commandData.tasks[0].isReminder,true);
assert.equal(commandData.tasks[0].repeatRule,'none','single Friday reminder must not recur weekly');
assert.match(compoundSaved.answer,/2 actions completed successfully/i,'both compound actions should complete together');
commandData.expenses.length=0;commandData.tasks.length=0;
const moneyPreview=commandWindow.OneCommands.executeCommand('500 rupees chai pe kharcha add karo');
assert.equal(commandData.expenses.length,0,'expense command must not save before explicit confirmation');
assert.match(moneyPreview.answer,/Reply YES to save or NO to cancel/i,'expense command must show a confirmation preview');
const moneyResult=commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.expenses.length,1,'confirmed expense command must persist one expense record');
assert.equal(Number(commandData.expenses[0].amount),500);
assert.equal(commandData.expenses[0].kind,'expense');
assert.equal(commandData.expenses[0].category,'Food');
assert.ok(persistCount>0,'confirmed expense save must call persistence');
commandData.expenses.length=0; // Keep budget balance assertions isolated from the earlier expense-confirmation case.
const budgetPreview=commandWindow.OneCommands.executeCommand('mera budget isse month ka 2000 rupee hai');
assert.equal(commandData.moneyBudgets.length,0,'budget command must not save before explicit confirmation');
assert.match(budgetPreview.answer,/Reply YES to save or NO to cancel/i,'budget command must show a confirmation preview');
assert.match(budgetPreview.answer,/₹2,000/,'budget preview must show the parsed rupee amount');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.moneyBudgets.length,1,'confirmed monthly budget command must save one budget');
assert.equal(Number(commandData.moneyBudgets[0].amount),2000);
assert.equal(commandData.moneyBudgets[0].month,'2026-11','budget must default to the current month');
const budgetBalance=commandWindow.OneCommands.executeCommand('monthly budget abhi kitna baaki hai');
assert.match(budgetBalance.answer,/Your monthly budget for 2026-11: ₹2,000/,'budget balance query must return the saved monthly limit');
assert.match(budgetBalance.answer,/Remaining budget: ₹2,000/,'budget balance query must calculate the remaining budget');
commandData.expenses.push({id:'test-spend',amount:450,kind:'expense',date:'2026-11-10'});
const budgetAfterSpend=commandWindow.OneCommands.executeCommand('how much budget is left this month');
assert.match(budgetAfterSpend.answer,/Spent so far: ₹450/,'budget balance query must total this month expenses');
assert.match(budgetAfterSpend.answer,/Remaining budget: ₹1,550/,'budget balance query must subtract spending from monthly budget');
const cancelledExpense=commandWindow.OneCommands.executeCommand('250 rupees lunch expense');
assert.equal(commandData.expenses.length,1,'second expense must remain unsaved before confirmation');
commandWindow.OneCommands.executeCommand('no');
assert.equal(commandData.expenses.length,1,'NO must cancel expense creation without changing saved records');

const pendingQuery=commandWindow.OneCommands.parseCommand('pending task batao');
assert.equal(pendingQuery.action,'show','batao must never be confused with banao/add');
const naturalReminderQuery=commandWindow.OneCommands.executeCommand('jo jo reminder set hai batao');
assert.match(naturalReminderQuery.answer,/saved reminders/i,'natural Hinglish reminder-list request must use the reminder store');
const hinglishMoneyReminderPreview=commandWindow.OneCommands.executeCommand('Rahul ko 500 rupee diye Friday ko yaad dilana');
assert.match(hinglishMoneyReminderPreview.answer,/2 actions/i,'Hinglish money follow-up should preview both lending and reminder actions before confirmation');
assert.equal(commandData.tasks.length,0,'Hinglish money follow-up must not save its reminder before confirmation');
const hinglishMoneyReminder=commandWindow.OneCommands.executeCommand('yes');
assert.match(hinglishMoneyReminder.answer,/2 actions completed successfully/i,'confirmed Hinglish money follow-up should complete lending and reminder actions');
assert.equal(commandData.tasks.at(-1).due,'2026-11-20','Friday follow-up should resolve to the next Friday');
assert.equal(commandData.tasks.at(-1).repeatRule,'none','a single Friday reminder must not silently repeat every week');
assert.equal(commandData.tasks.at(-1).reminderTime,'09:00','date-only reminder should use the existing default reminder time');
commandData.tasks.length=0;
const reminderQuery=commandWindow.OneCommands.executeCommand('reminder mai ky set hai batao');
assert.match(reminderQuery.answer,/saved reminders \(0\)/i,'read-only reminder query must list the saved reminder collection without creating a reminder');
assert.equal(commandData.tasks.length,0,'read-only reminder lookup must not create a task');
commandData.tasks.push({id:'r1',title:'Pay rent',category:'Briefing',due:'2026-11-20',reminderTime:'09:00',repeatRule:'monthly',done:false});
const savedReminders=commandWindow.OneCommands.executeCommand('reminder mai ky set hai batao');
assert.match(savedReminders.answer,/Pay rent/,'reminder lookup must show the saved reminder');
assert.match(savedReminders.answer,/09:00/,'reminder lookup must show the scheduled time');
assert.equal(commandData.tasks.length,1,'reminder lookup must remain read-only');
commandData.tasks.length=0;
const recurringResult=commandWindow.OneCommands.executeCommand('weekly reminder to pay rent every Monday');
assert.equal(commandData.tasks.length,1,'weekly reminder command must create a task');
assert.equal(commandData.tasks[0].repeatRule,'weekly');
assert.equal(commandData.tasks[0].title,'pay rent','weekly reminder must preserve only the reminder subject');
assert.ok(commandData.tasks[0].due,'weekly reminder must have a next occurrence date');
const dailyResult=commandWindow.OneCommands.executeCommand('daily reminder to walk');
assert.equal(commandData.tasks.length,2,'daily reminder without a fixed date must still be scheduled');
assert.equal(commandData.tasks[1].repeatRule,'daily');
assert.equal(commandData.tasks[1].title,'walk');
const monthlyResult=commandWindow.OneCommands.executeCommand('monthly reminder for rent');
assert.equal(commandData.tasks.length,3,'monthly reminder without a fixed date must still be scheduled');
assert.equal(commandData.tasks[2].repeatRule,'monthly');
assert.equal(commandData.tasks[2].title,'rent');

// Explicit expenses must override overlapping Hindi money verbs; explicit lending stays Udhaar.
const expenseOnly=parser.parseCommand('expense add 50 rupee');
assert.equal(expenseOnly.domainIntent,'expense','explicit expense command must win over overlapping money verbs');
assert.equal(expenseOnly.udhaarType,'','explicit expense with no lender must not be Udhaar');
const expensePersonMention=parser.parseCommand('expense add 50 to Rahul for lunch');
assert.equal(expensePersonMention.domainIntent,'expense','person/preposition in expense must not change money domain');
assert.equal(expensePersonMention.udhaarType,'','normal expense mention of a person must not be lending');
const clearLending=parser.parseCommand('Raj ko 500 udhaar diye');
assert.equal(clearLending.domainIntent,'udhaar','explicit udhaar must remain lending');
assert.equal(clearLending.udhaarType,'lent','explicit lending direction should stay lent');
const clearBorrowing=parser.parseCommand('borrowed 2000 from Aman');
assert.equal(clearBorrowing.udhaarType,'borrowed','explicit borrowing must remain borrowed');

// Workspace filters, deadline edits and project operations must use the same local data store.
commandData.tasks.push(
 {id:'t-open',title:'DSA assignment',due:'2026-11-16',done:false},
 {id:'t-done',title:'Maths homework',due:'2026-11-15',done:true,completedAt:1},
 {id:'t-rem',title:'Call Rahul',due:'2026-11-16',reminderTime:'08:00',category:'Briefing',taskType:'reminder',isReminder:true,done:false}
);
const completedList=commandWindow.OneCommands.executeCommand('Show completed tasks');
assert.match(completedList.answer,/Maths homework/,'completed-task filter must show completed records');
assert.doesNotMatch(completedList.answer,/DSA assignment/,'completed-task filter must exclude open records');
const todayList=commandWindow.OneCommands.executeCommand('Show my tasks for today');
assert.match(todayList.answer,/DSA assignment/,'today task filter must show tasks due today');
const deadlineDraft=commandWindow.OneCommands.executeCommand('Change DSA deadline to Friday');
assert.match(deadlineDraft.answer,/deadline/,'deadline update must ask for confirmation');
assert.equal(commandData.tasks.find(x=>x.id==='t-open').due,'2026-11-16','deadline must not change before confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.tasks.find(x=>x.id==='t-open').due,'2026-11-20','Friday deadline should save after confirmation');
commandData.projects.push({id:'p1',name:'Hapn Website',status:'Planning',milestones:[]});
const statusDraft=commandWindow.OneCommands.executeCommand('Update Hapn Website project status to active');
assert.match(statusDraft.answer,/status/i,'project status update must ask for confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.projects[0].status,'Active','project status should update after confirmation');

const projectTaskDraft=commandWindow.OneCommands.executeCommand('Add a task to Hapn Website project: Fix login');
assert.match(projectTaskDraft.answer,/Add this project task\?/i,'project task command must ask before saving');
assert.equal(commandData.tasks.some(x=>x.title==='Fix login'),false,'project task must not save before confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.ok(commandData.tasks.some(x=>x.title==='Fix login'&&x.projectId==='p1'),'project task must save with its project relationship');


const namedDate=parser.parseCommand('Remind me about my exam on 20 November');
assert.equal(namedDate.date,'2026-11-20','named month dates must parse for reminders');
const paidAmit=parser.parseCommand('I paid Amit 300 rupees');
assert.equal(paidAmit.udhaarType,'borrowed_repayment','payment to a named person without expense cue should be treated as repayment');
assert.equal(paidAmit.person,'amit','person-payment cue must capture the lender');
const paidUnicode=parser.parseCommand('I paid अमित 300 rupees');
assert.equal(paidUnicode.udhaarType,'borrowed_repayment','Unicode person names must be recognized in repayment phrases');
assert.equal(paidUnicode.person,'अमित','Unicode lender names must be preserved');

const returnedByRahul=parser.parseCommand('Rahul returned 500 rupees');
assert.equal(returnedByRahul.udhaarType,'lent_repayment','money returned by a borrower must reduce lending balance');
assert.equal(returnedByRahul.person,'rahul','returned-payment commands must capture the person');
const lendingHistory=parser.parseCommand('Show my lending history');
assert.equal(lendingHistory.section,'money','lending history must route to Money');
const allTasks=parser.parseCommand('Mere saare tasks batao');
assert.equal(allTasks.section,'tasks','Hinglish all-task listing must route to Tasks');
const mondayQuestion=parser.parseCommand('monday ko refreshment ky hai');
assert.equal(mondayQuestion.action,'question','Hinglish weekday question must remain read-only');
assert.equal(mondayQuestion.section,null,'weekday question must not route to Tasks');
assert.equal(mondayQuestion.repeatRule,'none','weekday question must not create a weekly recurrence');
const mondayReminder=parser.parseCommand('Remind me every Monday to check timetable');
assert.equal(mondayReminder.section,'reminders','explicit Monday reminder must route to Reminders');
assert.equal(mondayReminder.repeatRule,'weekly','explicit recurring reminder must preserve weekly recurrence');

const isolatedDomains=[
 ['Add task pay electricity bill tomorrow','task','tasks'],
 ['Remind me to pay electricity bill tomorrow at 8 pm','reminder','reminders'],
 ['Add expense 500 for electricity bill','expense','money'],
 ['Add income 5000 salary','income','money'],
 ['Add 50 rupee on spending','expense','money'],
 ['Raj ko 500 udhaar diye','udhaar','money'],
 ['Save note electricity bill due date','note','notes']
];
for(const [phrase,domain,section] of isolatedDomains){
 const parsed=parser.parseCommand(phrase);
 assert.equal(parsed.domainIntent,domain,'intent must be isolated for: '+phrase);
 assert.equal(parsed.section,section,'section must match intent for: '+phrase);
}


// Ask One money handler source guardrails. Parser behavior is exercised above;
// this block guards the production money handler without relying on fragile VM
// extraction and scope injection that previously returned undefined drafts.
const appSource=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const moneyStart=appSource.indexOf('const moneyAmountMatch=raw.match');
const moneyEnd=appSource.indexOf('\n const noteReminderIntent=',moneyStart);
assert.ok(moneyStart>=0&&moneyEnd>moneyStart,'Ask One money action block must be present');
const moneyBlock=appSource.slice(moneyStart,moneyEnd);
assert.match(moneyBlock,/explicitExpenseCommand=/,'expense intent classification must exist');
assert.match(moneyBlock,/explicitLendingCommand=/,'explicit lending markers must be distinguished from expense wording');
assert.match(moneyBlock,/!explicitExpenseCommand&&/,'ambiguous Hindi lending verb must not override explicit expense');
assert.match(moneyBlock,/explicitIncomeCommand=/,'income intent classification must exist');
assert.match(moneyBlock,/udhaarCommand=/,'Udhaar intent classification must exist');
assert.match(moneyBlock,/if\(isLoan&&!person\)/,'only lending records require a person');
assert.match(moneyBlock,/kind=isLoan[\s\S]*?'income':'expense'/,'money kind must distinguish lending, income and expense');
assert.match(moneyBlock,/category='Food'/,'food category detection must exist');
assert.match(moneyBlock,/category='Travel'/,'travel category detection must exist');
assert.match(moneyBlock,/const record=\{id:uid\(\),description,person:person\|\|''/,'money record construction must preserve optional person');
assert.match(moneyBlock,/pendingAction=\{type:'create-record',collection:'expenses',record/,'money action must create a confirmation draft');
// Creation handlers must be reachable as siblings inside the add-action router.
const addRouterStart=parserSource.indexOf("if(p.action==='add'){");
const addRouterEnd=parserSource.indexOf("\n if(p.action==='summary'",addRouterStart);
assert.ok(addRouterStart>=0&&addRouterEnd>addRouterStart,'add-action router must be present');
const addRouterSource=parserSource.slice(addRouterStart,addRouterEnd);
for(const section of ['routines','projects','money'])assert.ok(addRouterSource.includes("if(s==='"+section+"')"),section+' creation handler must be inside the add-action router');
assert.ok(addRouterSource.indexOf("if(s==='routines')")<addRouterSource.indexOf("if(s==='money')"),'routine creation must not be nested inside money handling');
assert.ok(addRouterSource.indexOf("if(s==='projects')")<addRouterSource.indexOf("if(s==='money')"),'project creation must not be nested inside money handling');
// End-to-end local executor coverage: deterministic create + readback for the core workspace.
const initialCounts={tasks:commandData.tasks.length,notes:commandData.notes.length,projects:commandData.projects.length,routines:commandData.routines.length};
const taskCreate=commandWindow.OneCommands.executeCommand('Add task E2E audit deliverable tomorrow');
assert.match(taskCreate.answer,/Reply YES to save or NO to cancel/i,'Task command must show a save preview');
assert.equal(commandData.tasks.length,initialCounts.tasks,'Task must not save before confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.tasks.length,initialCounts.tasks+1,'Confirmed task should add exactly one record');
assert.ok(commandData.tasks.some(x=>/E2E audit deliverable/i.test(x.title)),'Confirmed task command should persist a task record');
const noteCreate=commandWindow.OneCommands.executeCommand('Save note E2E audit unique note text');
assert.match(noteCreate.answer,/Reply YES to save or NO to cancel/i,'Note command must show a save preview');
assert.equal(commandData.notes.length,initialCounts.notes,'Note must not save before confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.notes.length,initialCounts.notes+1,'Confirmed note should add exactly one record');
assert.ok(commandData.notes.some(x=>/E2E audit unique text/i.test(x.content)),'Confirmed note command should persist the note body after stripping the structural "note" keyword');
const projectCreate=commandWindow.OneCommands.executeCommand('Create project E2E Audit Unique');
assert.match(projectCreate.answer,/Reply YES to create or NO to cancel/i,'Project command must show a creation preview');
assert.equal(commandData.projects.length,initialCounts.projects,'Project must not save before confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.projects.length,initialCounts.projects+1,'Confirmed project should add exactly one record');
assert.ok(commandData.projects.some(x=>/E2E Audit Unique/i.test(x.name)),'Confirmed project command should persist the project');
const routineCreate=commandWindow.OneCommands.executeCommand('routine daily E2E audit morning walk');
assert.match(routineCreate.answer,/Reply YES to save or NO to cancel/i,'Routine command must show a save preview');
assert.equal(commandData.routines.length,initialCounts.routines,'Routine must not save before confirmation');
commandWindow.OneCommands.executeCommand('yes');
assert.equal(commandData.routines.length,initialCounts.routines+1,'Confirmed routine should add exactly one record');
assert.ok(commandData.routines.some(x=>/E2E audit/i.test(x.title)),'Confirmed routine command should persist the routine subject after structural words are stripped');
const cancelledTask=commandWindow.OneCommands.executeCommand('Add task E2E cancelled task');
assert.equal(commandData.tasks.length,initialCounts.tasks+1,'A second task must remain unsaved until confirmation');
commandWindow.OneCommands.executeCommand('no');
assert.equal(commandData.tasks.length,initialCounts.tasks+1,'NO must cancel task creation');
const noteRead=commandWindow.OneCommands.executeCommand('search notes E2E audit unique note text');
assert.match(noteRead.answer,/E2E audit unique text/i,'Notes retrieval should return the just-saved note body after structural words are stripped');


const multiData={tasks:[],notes:[],projects:[],routines:[],expenses:[],documents:[]};
const multiWindow={};
vm.runInNewContext(parserSource,{window:multiWindow,Date,Intl,console,today:()=> '2026-11-16',data:multiData,persist(){},render(){},uid:(()=>{let i=0;return()=> 'multi-'+(++i)})(),dateFmt:value=>value,money:value=>'₹'+Number(value).toLocaleString('en-IN'),localStorage:{getItem(){return null},setItem(){}}});
multiData.tasks.push({id:'existing-assignment',title:'assignment',done:false});
const naturalCompound=multiWindow.OneCommands.executeCommand('Kal assignment complete karna, Rahul ko 500 rupee diye Friday ko yaad dilana aur project ka naam Website Redesign rakhna.');
assert.match(naturalCompound.answer,/4 actions/i,'natural Hinglish request should split into task, lending, reminder and project actions');
assert.equal(multiData.tasks.length,1,'task completion and reminder must both wait for confirmation');
assert.equal(multiData.expenses.length,0,'lending must wait for confirmation');
assert.equal(multiData.projects.length,0,'project creation must wait for confirmation');
multiWindow.OneCommands.executeCommand('yes');
assert.equal(multiData.tasks.find(x=>x.id==='existing-assignment').done,true,'existing task should complete after confirmation');
assert.equal(multiData.tasks.filter(x=>x.isReminder).length,1,'reminder should be created after confirmation');
assert.equal(multiData.expenses[0].kind,'lent','lending should be saved as a loan');
assert.equal(multiData.projects[0].name,'Website Redesign','project should be created with its intended name');
multiData.tasks.length=0;multiData.expenses.length=0;multiData.projects.length=0;
const multiPreview=multiWindow.OneCommands.executeCommand('Add task finish assignment tomorrow; save note call the college; create project Website Redesign; add expense 250 for groceries');
assert.match(multiPreview.answer,/4 actions/i,'four independent actions should be planned');
assert.equal(multiData.tasks.length,0,'multi-action task must remain unsaved before confirmation');
assert.equal(multiData.notes.length,0,'multi-action note must remain unsaved before confirmation');
assert.equal(multiData.projects.length,0,'multi-action project must remain unsaved before confirmation');
assert.equal(multiData.expenses.length,0,'multi-action money record must remain unsaved before confirmation');
const multiDone=multiWindow.OneCommands.executeCommand('yes');
assert.match(multiDone.answer,/4 actions completed/i);
assert.equal(multiData.tasks.length,1);
assert.equal(multiData.notes.length,1);
assert.equal(multiData.projects.length,1);
assert.equal(multiData.expenses.length,1);
const multiCancelled=multiWindow.OneCommands.executeCommand('Add task should not save; save note should not save');
assert.match(multiCancelled.answer,/2 actions/i);
multiWindow.OneCommands.executeCommand('no');
assert.equal(multiData.tasks.length,1,'NO must cancel all planned actions');
assert.equal(multiData.notes.length,1,'NO must cancel all planned actions');
const multiInvalid=multiWindow.OneCommands.executeCommand('Add task safe task; make something unclear');
assert.match(multiInvalid.answer,/could not safely identify/i,'one invalid part must block the entire plan');
assert.equal(multiData.tasks.length,1,'invalid plan must not partially save');

// Voice adapter regression: interim speech must surface immediately, while a
// repeated final result from the same recognition session is submitted only once.
let mockRecognition;
class MockSpeechRecognition {
  constructor(){mockRecognition=this;}
  start(){this.started=true;}
  stop(){this.stopped=true;}
}
const voiceWindow={OneCommands:commandWindow.OneCommands,SpeechRecognition:MockSpeechRecognition};
const voiceSandbox={window:voiceWindow,Date,Intl,console,today:()=> '2026-11-16'};
vm.runInNewContext(adapterSource,voiceSandbox);
const heardTranscripts=[],submittedTranscripts=[],listeningStates=[];
const voiceController=voiceWindow.OneCommands.create({
  lang:'hi-IN',
  onHeard:value=>heardTranscripts.push(value),
  onVoiceSubmit:value=>submittedTranscripts.push(value),
  onListening:value=>listeningStates.push(value)
});
assert.equal(voiceController.startVoice(),true,'voice recognition should start when browser support exists');
const recognition=mockRecognition;
assert.ok(recognition?.started,'recognition.start() must be called');
recognition.onstart();
recognition.onresult({results:[{0:{transcript:'add task buy groceries'},isFinal:false}]});
assert.deepEqual(heardTranscripts,['add task buy groceries'],'interim transcript must be emitted live');
assert.equal(submittedTranscripts.length,0,'interim transcript must not execute a command');
recognition.onresult({results:[{0:{transcript:'add task buy groceries'},isFinal:true}]});
recognition.onresult({results:[{0:{transcript:'add task buy groceries'},isFinal:true}]});
recognition.onresult({results:[{0:{transcript:'add task buy groceries tomorrow'},isFinal:true}]});
assert.equal(submittedTranscripts.length,1,'replayed or revised final transcripts must not submit twice in one recognition session');
assert.equal(submittedTranscripts[0],'add task buy groceries');
recognition.onend();
assert.deepEqual(listeningStates,[true,false],'listening state must return to inactive when recognition ends');

console.log('Ask One command cases passed: '+cases.length+' natural-language cases, expense persistence, daily/weekly/monthly reminder creation, router, Udhaar and title-preservation checks.');

// Flexible monthly budget: extra money increases this month's total without changing the base.
const flexibleData={tasks:[],notes:[],projects:[],routines:[],expenses:[],moneyBudgets:[],documents:[]};
const flexibleWindow={};
let flexibleToday='2026-11-16';
vm.runInNewContext(parserSource,{window:flexibleWindow,Date,Intl,console,today:()=>flexibleToday,data:flexibleData,persist(){},render(){},uid:(()=>{let i=0;return()=> 'flex-'+(++i)})(),dateFmt:value=>value,money:value=>'₹'+Number(value).toLocaleString('en-IN'),localStorage:{getItem(){return null},setItem(){}}});
const baseDraft=flexibleWindow.OneCommands.executeCommand('my monthly budget is 5000 rupees');
assert.match(baseDraft.answer,/₹5,000/,'base budget should preview the amount');
flexibleWindow.OneCommands.executeCommand('yes');
const extraDraft=flexibleWindow.OneCommands.executeCommand('Ghar se 2000 extra mile personal use ke liye');
assert.match(extraDraft.answer,/extra money/i,'extra funds should be recognized as a budget top-up');
assert.equal(flexibleData.moneyBudgets[0].amount,5000,'extra funds must not overwrite the base budget');
flexibleWindow.OneCommands.executeCommand('yes');
assert.equal(flexibleData.moneyBudgets[0].amount,5000,'base budget must remain unchanged after a top-up');
assert.equal(flexibleData.moneySettings?.baseMonthlyBudget,5000,'base budget should be saved as the recurring monthly default');
assert.equal(flexibleData.moneyBudgets[0].adjustments[0].amount,2000,'extra funds should be stored as a separate adjustment');
assert.match(flexibleWindow.OneCommands.executeCommand('monthly budget abhi kitna baaki hai').answer,/₹7,000/,'budget remaining query should include extra funds');
flexibleToday='2026-12-02';
assert.match(flexibleWindow.OneCommands.executeCommand('monthly budget abhi kitna baaki hai').answer,/₹5,000/,'next month should inherit the base budget without last month extra money');
