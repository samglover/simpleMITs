import { test, expect } from './fixtures.js';

test.beforeEach(async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => localStorage.clear());
	await page.reload();
});

test('page loads with the add task form focused', async ({ page }) => {
	await expect(page.locator('#add-task-input')).toBeFocused();
	await expect(page.locator('#add-task-form label')).toHaveText(
		"What's the most important thing you could do today?"
	);
});

test('can add a task', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await expect(page.locator('.task-description')).toHaveText('Write tests');
});

test('task input is cleared after adding a task', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await expect(page.locator('#add-task-input')).toHaveValue('');
});

test('can complete a task', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await page.locator('.task-checkbox').click();
	await expect(page.locator('.task')).toHaveClass(/completed/);
});

test('can un-complete a task', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await page.locator('.task-checkbox').click();
	await page.locator('.task-checkbox').click();
	await expect(page.locator('.task')).not.toHaveClass(/completed/);
});

test('can delete a task', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await page.locator('.task-delete').click();
	await expect(page.locator('.task')).toHaveCount(0);
});

// Counts writes to the task list in localStorage, to catch duplicate saves.
async function countTaskSaves(page) {
	await page.evaluate(() => {
		window.__taskSaves = 0;
		const setItem = Storage.prototype.setItem;
		Storage.prototype.setItem = function (key, value) {
			if ('simpleMITs' === key) window.__taskSaves++;
			return setItem.call(this, key, value);
		};
	});
}

test('Enter saves an edited task description once', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await countTaskSaves(page);

	await page.locator('.task-description').fill('Write more tests');
	await page.locator('.task-description').press('Enter');

	await expect(page.locator('.task-description')).toHaveText('Write more tests');
	await expect(page.locator('.task-description')).not.toBeFocused();
	expect(await page.evaluate(() => window.__taskSaves)).toBe(1);

	await page.reload();
	await expect(page.locator('.task-description')).toHaveText('Write more tests');
});

test('clicking away saves an edited task description', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');

	await page.locator('.task-description').fill('Write more tests');
	await page.locator('#add-task-input').click();

	await page.reload();
	await expect(page.locator('.task-description')).toHaveText('Write more tests');
});

test('Escape cancels editing a task description without saving', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await countTaskSaves(page);

	await page.locator('.task-description').fill('Write more tests');
	await page.locator('.task-description').press('Escape');

	await expect(page.locator('.task-description')).toHaveText('Write tests');
	await expect(page.locator('.task-description')).not.toBeFocused();
	expect(await page.evaluate(() => window.__taskSaves)).toBe(0);

	await page.reload();
	await expect(page.locator('.task-description')).toHaveText('Write tests');
});

test('can clear all tasks', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');

	await page.locator('#clear-all-button').click();
	await page.locator('#clear-all-modal .confirm').click();

	await expect(page.locator('.task')).toHaveCount(0);
});

test('can clear completed tasks', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Complete two tasks. After each completion the list re-sorts (completed to
	// end), so clicking nth(0) twice completes First then Second, leaving Third.
	await page.locator('.task-checkbox').nth(0).click();
	await page.locator('.task-checkbox').nth(0).click();

	await page.locator('#clear-completed-button').click();
	await page.locator('#clear-completed-modal .confirm').click();

	await expect(page.locator('.task')).toHaveCount(1);
	await expect(page.locator('.task-description')).toHaveText('Third task');
});

test('form label updates as tasks are added', async ({ page }) => {
	await expect(page.locator('#add-task-form label')).toHaveText(
		"What's the most important thing you could do today?"
	);

	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await expect(page.locator('#add-task-form label')).toHaveText(
		"What's the next important thing you could do today?"
	);

	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await expect(page.locator('#add-task-form label')).toHaveText(
		"What's another important thing you could do today?"
	);
});

test('can reorder tasks by dragging', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Drag "Third task" (last) to before "First task" (first)
	await page.locator('.task:nth-child(3) .task-grab-handle').dragTo(
		page.locator('.task:nth-child(1)')
	);

	const tasks = page.locator('.task-description');
	await expect(tasks.nth(0)).toHaveText('Third task');
	await expect(tasks.nth(1)).toHaveText('First task');
	await expect(tasks.nth(2)).toHaveText('Second task');
});

test('reordered task order persists after reload', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	await page.locator('.task:nth-child(3) .task-grab-handle').dragTo(
		page.locator('.task:nth-child(1)')
	);

	await page.reload();

	const tasks = page.locator('.task-description');
	await expect(tasks.nth(0)).toHaveText('Third task');
	await expect(tasks.nth(1)).toHaveText('First task');
	await expect(tasks.nth(2)).toHaveText('Second task');
});

test('completed task snaps back when dragged before an active task', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Complete "First task" — sort moves it to the end: [Second, Third, First(completed)]
	await page.locator('.task-checkbox').nth(0).click();

	// Try to drag "First task" (completed, nth(2)) before "Second task" (active, nth(0))
	await page.locator('.task:nth-child(3) .task-grab-handle').dragTo(
		page.locator('.task:nth-child(1)')
	);

	// Sort should push the completed task back to the end
	const tasks = page.locator('.task-description');
	await expect(tasks.nth(0)).toHaveText('Second task');
	await expect(tasks.nth(1)).toHaveText('Third task');
	await expect(tasks.nth(2)).toHaveText('First task');
	await expect(page.locator('.task').nth(2)).toHaveClass(/completed/);
});

test('active task snaps back when dragged after completed tasks', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Complete "Second task" (nth(1)) — sort: [First, Third, Second(completed)]
	await page.locator('.task-checkbox').nth(1).click();
	// Complete "Third task" (now nth(1)) — sort: [First, Third(completed), Second(completed)]
	await page.locator('.task-checkbox').nth(1).click();

	// Try to drag "First task" (active, nth(0)) to drop on the last completed task (nth(2))
	// This places First at the end in storage; sort should pull it back to the front
	await page.locator('.task:nth-child(1) .task-grab-handle').dragTo(
		page.locator('.task:nth-child(3)')
	);

	const tasks = page.locator('.task-description');
	await expect(tasks.nth(0)).toHaveText('First task');
	await expect(page.locator('.task').nth(0)).not.toHaveClass(/completed/);
	await expect(page.locator('.task').nth(1)).toHaveClass(/completed/);
	await expect(page.locator('.task').nth(2)).toHaveClass(/completed/);
});

test('can reorder tasks with the arrow keys on the grab handle', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Tab from the first task to the second task's handle.
	await page.locator('.task-delete').nth(0).focus();
	await page.keyboard.press('Tab');
	const handle = page.getByRole('button', { name: 'Reorder task 2' });
	await expect(handle).toBeFocused();
	await expect(handle).toHaveAccessibleDescription('Use the up and down arrow keys to move the task.');

	// Focus moves with the task, so the task can be moved again.
	const tasks = page.locator('.task-description');
	await page.keyboard.press('ArrowDown');
	await expect(tasks).toHaveText(['First task', 'Third task', 'Second task']);
	await expect(page.getByRole('button', { name: 'Reorder task 3' })).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp');
	await expect(tasks).toHaveText(['Second task', 'First task', 'Third task']);
	await expect(page.getByRole('button', { name: 'Reorder task 1' })).toBeFocused();

	// It also stays there when a sync re-renders the list.
	await page.evaluate(() => listMITs());
	await expect(page.getByRole('button', { name: 'Reorder task 1' })).toBeFocused();

	await page.reload();
	await expect(tasks).toHaveText(['Second task', 'First task', 'Third task']);
});

test('arrow keys on the grab handle do nothing when the task has nowhere to go', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Complete "Third task", so it has to stay below the active tasks.
	await page.locator('.task-checkbox').nth(2).click();
	await countTaskSaves(page);

	const handles = page.locator('.task-grab-handle');
	await handles.nth(0).press('ArrowUp');
	await expect(handles.nth(0)).toBeFocused();
	await handles.nth(1).press('ArrowDown');
	await expect(handles.nth(1)).toBeFocused();
	await handles.nth(2).press('ArrowUp');
	await handles.nth(2).press('ArrowDown');
	await expect(handles.nth(2)).toBeFocused();

	await expect(page.locator('.task-description')).toHaveText(['First task', 'Second task', 'Third task']);
	expect(await page.evaluate(() => window.__taskSaves)).toBe(0);
});

test('keys pressed on the grab handle do not scroll the page', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');

	// Make the page taller than the window.
	await page.setViewportSize({ width: 600, height: 150 });
	await page.locator('.task-grab-handle').focus();
	await page.evaluate(() => window.scrollTo(0, 50));

	for (const key of ['ArrowUp', 'ArrowDown', 'Space']) {
		await page.keyboard.press(key);
		await page.waitForTimeout(200);
		expect(await page.evaluate(() => window.scrollY)).toBe(50);
	}
});

test('tasks persist after page reload', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');

	await page.reload();

	await expect(page.locator('.task-description')).toHaveText('Write tests');
});

test('completed status persists after page reload', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');
	await page.locator('.task-checkbox').click();

	await page.reload();

	await expect(page.locator('.task')).toHaveClass(/completed/);
});

test('sanitizes malformed MIT data from localStorage', async ({ page }) => {
	await page.evaluate(() => {
		window.__xssFired = false;
		localStorage.setItem('simpleMITs', JSON.stringify([
			{
				id: '!!!',
				date: '2026-03-23T16:24:23.166Z',
				description: 'Invalid id task',
				completed: false
			},
			{
				id: '8f66a5f4-2dc4-4662-a5af-1d93c57f39d0',
				date: 'invalid-date',
				description: 'Invalid date task',
				completed: false
			},
			{
				id: 'a6ee82c1-dd53-4756-89ee-cc4ad8d7f57f',
				date: '2026-03-23T16:24:23.166Z',
				description: 'Invalid completed value task',
				completed: 'in-progress'
			},
			{
				id: 'f0262457-9300-4200-9f34-bf1836c6beed',
				date: '2026-03-23T16:24:23.166Z',
				description: '<img src=x onerror="window.__xssFired=true">  Task',
				completed: false
			},
			{
				id: 'b9fbf648-4193-4f0e-9802-3cdcb78d43ca',
				date: '2024-01-01T00:00:00.000Z',
				description: 'Safe task',
				completed: true
			}
		]));
	});

	await page.reload();

	await expect(page.locator('.task')).toHaveCount(2);
	await expect(page.locator('.task-description img')).toHaveCount(0);
	await expect(page.locator('.task-description').nth(0)).toHaveText(
		'<img src=x onerror="window.__xssFired=true">  Task'
	);
	await expect(page.locator('.task-description').nth(1)).toHaveText('Safe task');
	await expect(page.locator('.task').nth(0)).not.toHaveClass(/completed/);
	await expect(page.locator('.task').nth(1)).toHaveClass(/completed/);
	const didXSSFire = await page.evaluate(() => {
		return typeof window.__xssFired === 'boolean' ? window.__xssFired : false;
	});
	expect(didXSSFire).toBe(false);
});

test('completing a task saves the task list once', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');
	await countTaskSaves(page);

	await page.locator('.task-checkbox').nth(0).click();

	await expect(page.locator('.task').nth(2)).toHaveClass(/completed/);
	expect(await page.evaluate(() => window.__taskSaves)).toBe(1);
});

test('clearing completed tasks keeps active tasks regardless of stored order', async ({ page }) => {
	await page.evaluate(() => {
		localStorage.setItem('simpleMITs', JSON.stringify([
			{ id: '1b4e28ba-2fa1-41d2-883f-0016d3cca427', date: '2026-03-23T16:24:23.166Z', description: 'Done one', completed: true },
			{ id: '2b4e28ba-2fa1-41d2-883f-0016d3cca427', date: '2026-03-23T16:24:23.166Z', description: 'Active task', completed: false },
			{ id: '3b4e28ba-2fa1-41d2-883f-0016d3cca427', date: '2026-03-23T16:24:23.166Z', description: 'Done two', completed: true }
		]));
	});
	await page.reload();

	await page.locator('#clear-completed-button').click();
	await page.locator('#clear-completed-modal .confirm').click();

	await expect(page.locator('.task')).toHaveCount(1);
	await expect(page.locator('.task-description')).toHaveText('Active task');
});

test('task checkboxes report their state to screen readers', async ({ page }) => {
	await page.fill('#add-task-input', 'Write tests');
	await page.press('#add-task-input', 'Enter');

	const checkbox = page.getByRole('checkbox', { name: '1 Write tests' });
	await expect(checkbox).not.toBeChecked();

	// Hovering swaps the visible number and check, but not the announced state.
	await checkbox.hover();
	await expect(checkbox).not.toBeChecked();

	await checkbox.click();
	await expect(page.getByRole('checkbox', { name: '1 Write tests' })).toBeChecked();
});

test('completing a task from the keyboard keeps focus on its checkbox', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');

	await page.getByRole('checkbox', { name: '1 First task' }).focus();
	await page.keyboard.press('Space');

	// The completed task moves to the end of the list, and focus moves with it.
	const moved = page.getByRole('checkbox', { name: '2 First task' });
	await expect(moved).toBeChecked();
	await expect(moved).toBeFocused();
});

test('tab order is preserved after task DOM updates', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	const secondDescription = page.locator('.task-description').nth(1);
	await secondDescription.focus();

	// listMITs replaces every task element.
	await page.evaluate(() => listMITs());
	await expect(page.locator('.task-description').nth(1)).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.locator('.task-delete').nth(1)).toBeFocused();

	// changeStatus rerenders and moves the task to the completed section.
	await page.locator('.task-checkbox').nth(1).focus();
	await page.keyboard.press('Space');
	const secondCheckbox = page.locator('.task-checkbox').nth(2);
	await expect(secondCheckbox).toBeFocused();
	await page.keyboard.press('Tab');
	const completedDescription = page.locator('.task-description').nth(2);
	await expect(completedDescription).toBeFocused();

	// updateDescription rerenders while a task description is focused.
	await completedDescription.fill('Updated second task');
	await completedDescription.press('Enter');
	await expect(page.locator('.task-description').nth(2)).not.toBeFocused();
	await page.locator('.task-description').nth(2).focus();
	await page.keyboard.press('Tab');
	await expect(page.locator('.task-delete').nth(2)).toBeFocused();
});

test('dropping a task that was removed during the drag leaves the other tasks alone', async ({ page }) => {
	await page.fill('#add-task-input', 'First task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Second task');
	await page.press('#add-task-input', 'Enter');
	await page.fill('#add-task-input', 'Third task');
	await page.press('#add-task-input', 'Enter');

	// Start dragging "Third task".
	const handle = await page.locator('.task:nth-child(3) .task-grab-handle').boundingBox();
	await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
	await page.mouse.down();

	// Remove it from storage mid-drag, as a sync could, without re-rendering.
	await page.evaluate(() => {
		const mits = JSON.parse(localStorage.getItem('simpleMITs'));
		localStorage.setItem('simpleMITs', JSON.stringify(mits.filter((t) => t.description !== 'Third task')));
	});

	const target = await page.locator('.task:nth-child(1)').boundingBox();
	await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
	await page.mouse.up();

	await expect(page.locator('.task-description')).toHaveText(['First task', 'Second task']);
});
