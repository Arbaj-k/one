const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const app = fs.readFileSync('app.js', 'utf8');
const start = app.indexOf('function nextReminderDate(');
const end = app.indexOf('\nfunction notificationCentre()', start);
assert.ok(start >= 0 && end > start, 'Task recurrence helpers must exist');

let todayValue = '2026-12-23';
const data = { tasks: [] };
const context = { data, today: () => todayValue, Date, Math, String, Number };
vm.runInNewContext(
  app.slice(start, end) +
  '\nthis.nextReminderDate=nextReminderDate;' +
  'this.nextFutureReminderDate=nextFutureReminderDate;' +
  'this.completeTaskRecord=completeTaskRecord;' +
  'this.reminderDuplicate=reminderDuplicate;' +
  'this.reminderOccurrenceOn=reminderOccurrenceOn;',
  context
);

const date = (task, from) => context.nextReminderDate(task, from);
assert.equal(date({ due: '2026-12-23', repeatRule: 'daily' }, '2026-12-23'), '2026-12-24');
assert.equal(date({ due: '2026-12-20', repeatRule: 'weekly' }, '2026-12-20'), '2026-12-27');
assert.equal(date({ due: '2026-01-31', repeatRule: 'monthly', repeatAnchorDate: '2026-01-31' }, '2026-01-31'), '2026-02-28');
assert.equal(date({ due: '2026-02-28', repeatRule: 'monthly', repeatAnchorDate: '2026-01-31' }, '2026-02-28'), '2026-03-31');
assert.equal(date({ due: '2024-01-31', repeatRule: 'monthly', repeatAnchorDate: '2024-01-31' }, '2024-01-31'), '2024-02-29');

const repeating = { id: 'repeat', due: '2026-12-20', repeatRule: 'daily', done: false };
assert.equal(context.completeTaskRecord(repeating), true);
assert.equal(repeating.done, false, 'Completing a recurring task must keep the series open');
assert.equal(repeating.due, '2026-12-24', 'Missed recurring occurrences must advance to the next future date');
assert.equal(repeating.completionCount, 1);
assert.ok(repeating.lastCompletedAt > 0);

const oldDaily = { id: 'old-daily', due: '2024-01-01', repeatRule: 'daily', done: false };
assert.equal(context.completeTaskRecord(oldDaily), true);
assert.equal(oldDaily.due, '2026-12-24', 'Daily recurrence must skip more than 500 missed days in one completion');
const oldWeekly = { id: 'old-weekly', due: '2010-01-03', repeatRule: 'weekly', done: false };
assert.equal(context.completeTaskRecord(oldWeekly), true);
assert.ok(oldWeekly.due > todayValue, 'Weekly recurrence must skip long overdue ranges and land in the future');
const oldMonthly = { id: 'old-monthly', due: '2010-01-31', repeatRule: 'monthly', repeatAnchorDate: '2010-01-31', done: false };
assert.equal(context.completeTaskRecord(oldMonthly), true);
assert.equal(oldMonthly.due, '2026-12-31', 'Monthly recurrence must preserve the original day after long overdue ranges');

const once = { id: 'once', due: '2026-12-23', repeatRule: 'none', done: false };
assert.equal(context.completeTaskRecord(once), true);
assert.equal(once.done, true, 'One-off task completion must mark the task complete');
assert.ok(once.completedAt > 0);

assert.equal(context.reminderOccurrenceOn({ due: '2026-02-28', repeatRule: 'monthly', repeatAnchorDate: '2026-01-31' }, '2026-02-28'), true);
assert.equal(context.reminderOccurrenceOn({ due: '2026-02-28', repeatRule: 'monthly', repeatAnchorDate: '2026-01-31' }, '2026-03-31'), true);
assert.equal(context.reminderOccurrenceOn({ due: '2026-02-28', repeatRule: 'monthly', repeatAnchorDate: '2026-01-31' }, '2026-03-30'), false);

data.tasks = [
  { id: 'existing', title: '  Submit   Assignment ', due: '2026-12-24', reminderTime: '09:00', repeatRule: 'weekly', done: false }
];
assert.equal(context.reminderDuplicate({ title: 'submit assignment', due: '2026-12-24', reminderTime: '09:00', repeatRule: 'weekly' }), data.tasks[0]);
assert.equal(context.reminderDuplicate({ title: 'submit assignment', due: '2026-12-25', reminderTime: '09:00', repeatRule: 'weekly' }), undefined);
assert.equal(context.reminderDuplicate({ title: 'submit assignment', due: '2026-12-24', reminderTime: '09:00', repeatRule: 'weekly' }, 'existing'), undefined);

for (const required of [
  'function tasks(){',
  'function planner(){',
  'daily-planner-reference',
  'daily-task-footer',
  'daily-reference-fab',
  "const chips=['All',...categories]",
  'function plannerCalendar(){',
  "field('Due date','due'",
  "choiceField('Priority','priority'",
  "field('Repeat','repeatRule'",
  "function completeTaskRecord(task){",
  "function reminderDuplicate(task,excludeId=null){",
  'window.OneUpgrades?.subtaskFieldHtml?.(obj.subtasks)',
]) assert.ok(app.includes(required), 'Missing task-management capability: ' + required);

const upgrades = fs.readFileSync('workspace-upgrades-core.js', 'utf8');
assert.ok(upgrades.includes('function subtaskFieldHtml(items)'), 'Task subtasks editor must remain available');
assert.ok(upgrades.includes('data-upgrade="toggle-subtask"'), 'Task subtasks must be independently checkable');
assert.ok(upgrades.includes("startTimer(25,'focus',task.id,task.title)"), 'Tasks must remain linkable to Focus sessions');

const widgetTest = fs.readFileSync('tests/android-widget-guardrails.cjs', 'utf8');
assert.match(widgetTest, /offline/i, 'Android widget regression must continue covering offline task support');


const projectSource = fs.readFileSync('app.js', 'utf8');
for (const required of [
  'milestones=Array.isArray(p.milestones)?p.milestones:[]',
  "data-action=\"add-project-milestone\"",
  "data-action=\"toggle-project-milestone\"",
  "data-action=\"delete-project-milestone\"",
  'project.milestones.push({id:uid(),title:title.slice(0,120),done:false,created:Date.now()})',
  'milestonesDone/milestones.length*100',
  "if(project.milestones.length>=30)",
  "t.projectId===p.id"
]) assert.ok(projectSource.includes(required), 'Missing project milestone capability: ' + required);

for (const required of [
  "p.targetDate===date",
  "d.expiresOn===date",
  "data-action=\"open-vault-result\"",
  "Project deadlines",
  "Document expiries",
  "projectRows.length",
  "documentRows.length"
]) assert.ok(projectSource.includes(required), 'Calendar must include linked planning event: ' + required);


const taskCss = fs.readFileSync('styles.css', 'utf8');
assert.ok(app.includes('<article class="task-entry">'), 'Task actions must be grouped with their task for responsive layout');
assert.ok(taskCss.includes('.task-entry .task-row-actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))'), 'Desktop task actions must use a compact aligned grid');
assert.ok(taskCss.includes('@media(max-width:600px)'), 'Task list must define a dedicated phone layout');
assert.ok(taskCss.includes('.task-entry .task-row-actions{grid-template-columns:repeat(2,minmax(0,1fr))'), 'Phone task actions must wrap into two readable columns');
assert.ok(taskCss.includes('@media(max-width:360px)'), 'Very narrow phones must receive additional task layout adjustments');


const upgradeCss = fs.readFileSync('workspace-upgrades.css', 'utf8');
assert.ok(upgradeCss.includes('@media(max-width:600px)'), 'Daily habits must have a phone-specific layout');
assert.ok(upgradeCss.includes('grid-template-columns:repeat(7,minmax(0,1fr))'), 'Habit week tracker must fit seven days across a phone');
assert.ok(upgradeCss.includes('.up-habit-form input{grid-column:1/-1}'), 'Habit input must receive a full-width mobile row');

console.log('Task management, responsive mobile layout, daily habits, project milestone and unified calendar regression checks passed.');
