'use strict';
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], { stdio: 'ignore' });

(async () => {
  let browser;
  const checks = [];
  try {
    await new Promise(resolve => setTimeout(resolve, 500));
    browser = await chromium.launch({ headless: true });
    async function isolatedPage(route) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
      const welcome = page.locator('#onebuddy-welcome');
      if (await welcome.count()) await welcome.locator('button').click();
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      if (route) {
        await page.locator('.kuro-nav button[data-page="' + route + '"]').first().click();
        await page.waitForTimeout(100);
      }
      return { context, page, errors };
    }
    async function persisted(page, collection, predicate, message) {
      // Playwright cannot serialize Node-side predicate functions into the browser context.
      // Wait for the local write, then evaluate the predicate against the returned data in Node.
      await page.waitForTimeout(100);
      const data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok((data[collection] || []).some(predicate), message);
      return data;
    }
    const today = new Date().toISOString().slice(0, 10);
    async function assertSingleLineVisible(locator, label) {
      await locator.waitFor({ state: 'visible' });
      const result = await locator.evaluate(el => {
        const range = document.createRange(); range.selectNodeContents(el);
        const rect = el.getBoundingClientRect();
        return { lines: range.getClientRects().length, width: rect.width, height: rect.height, text: (el.innerText || el.getAttribute('aria-label') || '').trim() };
      });
      assert.ok(result.width >= 40 && result.height >= 32, label + ' is too small: ' + JSON.stringify(result));
      assert.ok(result.lines <= 1, label + ' wraps onto multiple lines: ' + JSON.stringify(result));
    }

    // Vault: visible top-row controls must remain single-line, and duplicate actions stay out of More.
    {
      const { context, page, errors } = await isolatedPage('vault');
      await page.evaluate(() => {
        const key = 'student-brain-data-v1-guest';
        const data = JSON.parse(localStorage.getItem(key) || '{}');
        data.documents = Array.isArray(data.documents) ? data.documents : [];
        data.documents.push({ id: 'isolated-vault-control', name: 'Isolation notice image', originalName: 'notice.jpg', type: 'image', size: 1024, created: Date.now(), extractedText: 'Synthetic notice text' });
        localStorage.setItem(key, JSON.stringify(data));
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#vault-document-isolated-vault-control');
      const card = page.locator('#vault-document-isolated-vault-control');
      const top = card.locator('.document-card-top');
      assert.equal(await top.evaluate(el => getComputedStyle(el).flexDirection), 'row', 'Vault primary actions must stay in a row.');
      for (const label of ['Pin', 'Ask AI', 'Delete']) await assertSingleLineVisible(top.getByRole('button', { name: label, exact: true }), 'Vault ' + label);
      await assertSingleLineVisible(card.locator('[data-action="open-uploaded-file"]'), 'Vault View');
      assert.equal(await card.locator('.document-more-options [data-action="delete-document"]').count(), 0, 'Vault Delete should appear only once, not duplicated in More.');
      assert.equal(await card.locator('.document-more-options [data-action="toggle-document-pin"]').count(), 0, 'Vault Pin should appear only once, not duplicated in More.');
      page.once('dialog', dialog => dialog.accept());
      await top.getByRole('button', { name: 'Delete', exact: true }).click();
      await page.waitForFunction(() => !(JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}').documents || []).some(d => d.id === 'isolated-vault-control'));
      assert.deepEqual(errors, [], 'Vault journey emitted a browser runtime error.');
      await context.close(); checks.push('Vault visible actions + delete');
    }

    // Tasks: create -> edit -> reload -> delete, all inside a clean browser profile.
    {
      const { context, page, errors } = await isolatedPage('tasks');
      await page.locator('[data-action="new-task"]').first().click();
      let form = page.locator('#edit-form');
      await form.locator('[name="title"]').fill('Isolation task original');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      let data = await persisted(page, 'tasks', t => t.title === 'Isolation task original', 'Task create did not persist.');
      const task = data.tasks.find(t => t.title === 'Isolation task original');
      await page.locator('[data-action="edit-task"][data-id="' + task.id + '"]').first().click();
      form = page.locator('#edit-form');
      await form.locator('[name="title"]').fill('Isolation task edited');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      await persisted(page, 'tasks', t => t.id === task.id && t.title === 'Isolation task edited', 'Task edit did not persist.');
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      await page.locator('.kuro-nav button[data-page="tasks"]').first().click();
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(data.tasks.some(t => t.id === task.id && t.title === 'Isolation task edited'), 'Edited task did not survive reload.')
      // Delete is in the task's More actions menu on the current planner UI.
      // Scope the action to this task so similarly named tasks cannot be affected.
      const taskEditControl = page.locator('[data-action="edit-task"][data-id="' + task.id + '"]:visible').first();
      const taskCard = taskEditControl.locator('xpath=ancestor::article[1]');
      const taskMenu = taskCard.locator('details.daily-task-menu summary');
      if (await taskMenu.count()) await taskMenu.click();
      const deleteTask = taskCard.locator('[data-action="delete-task"][data-id="' + task.id + '"]:visible').first();
      await deleteTask.waitFor({ state: 'visible' });
      page.once('dialog', dialog => dialog.accept());
      await deleteTask.click();
      await page.waitForFunction(id => !(JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}').tasks || []).some(t => t.id === id), task.id);
      await context.setOffline(true);
      await page.locator('[data-action="new-task"]').first().click();
      form = page.locator('#edit-form');
      await form.locator('[name="title"]').fill('Isolation offline task');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(data.tasks.some(t => t.title === 'Isolation offline task'), 'Offline task did not survive reload.');
      assert.deepEqual(errors, [], 'Tasks journey emitted a browser runtime error.');
      await context.close(); checks.push('Tasks CRUD + reload + offline');
    }

    // Notes: separate context prevents task fixtures or storage from leaking into Notes.
    {
      const { context, page, errors } = await isolatedPage('notes');
      await page.locator('[data-action="new-note"]').first().click();
      let form = page.locator('#edit-form');
      await form.locator('[name="title"]').fill('Isolation note original');
      await form.locator('[name="content"]').fill('Private note body one.');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      let data = await persisted(page, 'notes', n => n.title === 'Isolation note original', 'Note create did not persist.');
      const note = data.notes.find(n => n.title === 'Isolation note original');
      const noteCard = page.locator('.note-card').filter({ hasText: 'Isolation note original' });
      await assertSingleLineVisible(noteCard.locator('[data-action="edit-note"]'), 'Notes Edit');
      await assertSingleLineVisible(noteCard.locator('[data-action="delete-note"]'), 'Notes Delete');
      await page.locator('[data-action="edit-note"][data-id="' + note.id + '"]').click();
      form = page.locator('#edit-form');
      await form.locator('[name="title"]').fill('Isolation note edited');
      await form.locator('[name="content"]').fill('Private note body updated.');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      await persisted(page, 'notes', n => n.id === note.id && n.content === 'Private note body updated.', 'Note edit did not persist.');
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      await page.locator('.kuro-nav button[data-page="notes"]').first().click();
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(data.notes.some(n => n.id === note.id && n.title === 'Isolation note edited'), 'Edited note did not survive reload.')
      page.once('dialog', dialog => dialog.accept());
      await page.locator('[data-action="delete-note"][data-id="' + note.id + '"]').click();
      await page.waitForFunction(id => !(JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}').notes || []).some(n => n.id === id), note.id);
      await context.setOffline(true);
      await page.locator('[data-action="new-note"]').first().click();
      form = page.locator('#edit-form');
      await form.locator('[name="title"]').fill('Isolation offline note');
      await form.locator('[name="content"]').fill('Offline note body.');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(data.notes.some(n => n.title === 'Isolation offline note'), 'Offline note did not survive reload.');
      assert.deepEqual(errors, [], 'Notes journey emitted a browser runtime error.');
      await context.close(); checks.push('Notes CRUD + reload + offline');
    }

    // Money: amount and description updates/deletes must remain local and isolated.
    {
      const { context, page, errors } = await isolatedPage('expenses');
      await page.locator('[data-action="new-expense"]').first().click();
      let form = page.locator('#edit-form');
      await form.locator('[name="description"]').fill('Isolation money original');
      await form.locator('[name="amount"]').fill('41');
      await form.locator('[name="date"]').fill(today);
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      let data = await persisted(page, 'expenses', e => e.description === 'Isolation money original', 'Money create did not persist.');
      const expense = data.expenses.find(e => e.description === 'Isolation money original');
      const moneyRow = page.locator('.money-transaction-row').filter({ hasText: 'Isolation money original' });
      assert.equal(await moneyRow.evaluate(el => getComputedStyle(el).display), 'grid', 'Money transaction controls should use the aligned grid layout.');
      await assertSingleLineVisible(moneyRow.locator('[data-action="edit-expense"]'), 'Money Edit');
      await assertSingleLineVisible(moneyRow.locator('[data-action="delete-expense"]'), 'Money Delete');
      await page.locator('[data-action="edit-expense"][data-id="' + expense.id + '"]').click();
      form = page.locator('#edit-form');
      await form.locator('[name="description"]').fill('Isolation money edited');
      await form.locator('[name="amount"]').fill('84');
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      await persisted(page, 'expenses', e => e.id === expense.id && e.description === 'Isolation money edited' && Number(e.amount) === 84, 'Money edit did not persist.');
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      await page.locator('.kuro-nav button[data-page="expenses"]').first().click();
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(data.expenses.some(e => e.id === expense.id && Number(e.amount) === 84), 'Edited Money record did not survive reload.')
      page.once('dialog', dialog => dialog.accept());
      await page.locator('[data-action="delete-expense"][data-id="' + expense.id + '"]').click();
      await page.waitForFunction(id => !(JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}').expenses || []).some(e => e.id === id), expense.id);

      // Income is stored in the same Money ledger but must remain separately typed.
      await page.locator('[data-action="new-expense"]').first().click();
      form = page.locator('#edit-form');
      await form.locator('[name="kind"]').selectOption('income');
      await form.locator('[name="description"]').fill('Isolation income record');
      await form.locator('[name="amount"]').fill('2500');
      await form.locator('[name="date"]').fill(today);
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      data = await persisted(page, 'expenses', e => e.description === 'Isolation income record' && e.kind === 'income' && Number(e.amount) === 2500, 'Income create did not persist as an income record.');

      await context.setOffline(true);
      await page.locator('[data-action="new-expense"]').first().click();
      form = page.locator('#edit-form');
      await form.locator('[name="description"]').fill('Isolation offline money');
      await form.locator('[name="amount"]').fill('19');
      await form.locator('[name="date"]').fill(today);
      await form.locator('button[type="submit"]').click();
      await form.waitFor({ state: 'detached' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(data.expenses.some(e => e.description === 'Isolation offline money'), 'Offline Money record did not survive reload.');
      assert.deepEqual(errors, [], 'Money journey emitted a browser runtime error.');
      await context.close(); checks.push('Money CRUD + reload + offline');
    }

    // Budget: base limit create/edit, extra allocation delete, reload and offline update.
    {
      const { context, page, errors } = await isolatedPage('expenses');
      const budgetTab = page.locator('[data-money-page="budget"]');
      await budgetTab.click();
      await page.locator('#money-budget-amount').fill('5000');
      await page.locator('[data-action="save-money-budget"]').click();
      await page.waitForFunction(() => {
        const d = JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}');
        return Number(d.moneySettings?.baseMonthlyBudget) === 5000 || (d.moneyBudgets || []).some(b => Number(b.amount) === 5000);
      });
      await page.locator('#money-budget-amount').fill('6500');
      await page.locator('[data-action="save-money-budget"]').click();
      await page.waitForFunction(() => {
        const d = JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}');
        return Number(d.moneySettings?.baseMonthlyBudget) === 6500 || (d.moneyBudgets || []).some(b => Number(b.amount) === 6500);
      });
      await page.locator('#money-budget-extra-amount').fill('700');
      await page.locator('#money-budget-extra-purpose').fill('Isolation extra');
      await page.locator('[data-action="add-money-budget-extra"]').click();
      await page.waitForFunction(() => {
        const d = JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}');
        return (d.moneyBudgets || []).some(b => (b.adjustments || []).some(x => x.purpose === 'Isolation extra' && Number(x.amount) === 700));
      });
      await page.locator('[data-action="delete-money-budget-extra"]').waitFor({ state: 'visible' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      await page.locator('.kuro-nav button[data-page="expenses"]').first().click();
      await page.locator('[data-money-page="budget"]').click();
      await page.waitForSelector('.money-budget-card');
      await page.locator('[data-action="delete-money-budget-extra"]').click();
      await page.waitForFunction(() => !(JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}').moneyBudgets || []).some(b => (b.adjustments || []).some(x => x.purpose === 'Isolation extra')));
      await context.setOffline(true);
      await page.locator('#money-budget-amount').fill('7200');
      await page.locator('[data-action="save-money-budget"]').click();
      await page.waitForFunction(() => {
        const d = JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}');
        return Number(d.moneySettings?.baseMonthlyBudget) === 7200 || (d.moneyBudgets || []).some(b => Number(b.baseLimit) === 7200);
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      data = await page.evaluate(() => JSON.parse(localStorage.getItem('student-brain-data-v1-guest') || '{}'));
      assert.ok(Number(data.moneySettings?.baseMonthlyBudget) === 7200 || (data.moneyBudgets || []).some(b => Number(b.baseLimit) === 7200), 'Offline budget edit did not survive reload.');
      assert.deepEqual(errors, [], 'Budget journey emitted a browser runtime error.');
      await context.close(); checks.push('Budget create/edit/delete-extra + reload + offline');
    }

    // Quick Capture: independent profile, IndexedDB create/read/delete and reload recovery.
    {
      const { context, page, errors } = await isolatedPage(null);
      await page.waitForFunction(() => !!window.OneLifeTools?.enhance && !!window.OneLifeTools?.saveCapture && !!window.OneLifeTools?.loadCaptures);
      const capture = { id: 'isolated-quick-capture', content: 'Independent Quick Capture record.', created: Date.now() };
      await page.evaluate(async item => {
        const ctx = { root: document.body, page: 'quick-capture-isolation', workspaceKey: 'quick-capture-isolation-guest',
          data: { lifeTools: { scratchpad: [], items: [], daily: {} } }, persist: async () => ({ localSaved: true }),
          toast() {}, render() {}, today: () => new Date().toLocaleDateString('en-CA') };
        window.OneLifeTools.enhance(ctx); await window.OneLifeTools.saveCapture(item);
      }, capture);
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      await page.waitForFunction(() => !!window.OneLifeTools?.enhance && !!window.OneLifeTools?.loadCaptures);
      const recovered = await page.evaluate(async id => {
        window.OneLifeTools.enhance({ root: document.body, page: 'quick-capture-isolation', workspaceKey: 'quick-capture-isolation-guest',
          data: { lifeTools: { scratchpad: [], items: [], daily: {} } }, persist: async () => ({ localSaved: true }),
          toast() {}, render() {}, today: () => new Date().toLocaleDateString('en-CA') });
        return (await window.OneLifeTools.loadCaptures()).find(item => item.id === id) || null;
      }, capture.id);
      assert.equal(recovered?.content, capture.content, 'Quick Capture did not recover after reload.');
      await context.setOffline(true);
      const offline = { id: 'isolated-quick-capture-offline', content: 'Offline capture persists.', created: Date.now() };
      await page.evaluate(async item => window.OneLifeTools.saveCapture(item), offline);
      await page.reload({ waitUntil: 'domcontentloaded' });
      const welcomeAfterLoad = page.locator('#onebuddy-welcome');
      if (await welcomeAfterLoad.count() && await welcomeAfterLoad.isVisible()) await welcomeAfterLoad.locator('button').first().click();
      await page.waitForSelector('#page-content');
      const offlineRecovered = await page.evaluate(async id => (await window.OneLifeTools.loadCaptures()).find(item => item.id === id) || null, offline.id);
      assert.equal(offlineRecovered?.content, offline.content, 'Offline Quick Capture did not survive reload.');
      assert.deepEqual(errors, [], 'Quick Capture journey emitted a browser runtime error.');
      await context.close(); checks.push('Quick Capture IndexedDB + reload + offline');
    }

    console.log('Isolated core feature journeys passed: ' + checks.join(' | '));
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})();
