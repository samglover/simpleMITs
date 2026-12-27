/* exported addDragHandlers */
/* global taskList, fetchMITs, listMITs, saveTasks */

let draggedTask;

/**
	* Drag & drop functionality.
	*
	* Mouse and pen dragging use Pointer Events rather than the native HTML5
	* drag-and-drop API. Chrome and Safari ignore the CSS `cursor` during a native
	* drag (and show a text cursor when the drag payload looks like text), so the
	* `grabbing` cursor never appeared. Pointer-based dragging keeps the cursor
	* under CSS control. Touch keeps its own handlers so page scrolling can be
	* blocked while a drag is in progress.
	*
	* @link https://codepen.io/retrofuturistic/pen/tlbHE?editors=0010
	* @param {Object} task Task node.
	*/
function addDragHandlers(task) {
	let grabHandle = task.querySelector('.task-grab-handle');

	// Mouse and pen dragging via Pointer Events.
	grabHandle.addEventListener('pointerdown', handlePointerDown);

	// Touch dragging. Listeners live on the grab handle (not the whole task) so
	// the page still scrolls when a touch starts anywhere else on a task. Touch
	// events use implicit capture, so `touchmove` / `touchend` keep firing on the
	// handle once the drag has started. `passive: false` is required for
	// `preventDefault()` and silences Chrome's scroll-blocking listener warning.
	grabHandle.addEventListener('touchstart', handleTouchStart, { passive: false });
	grabHandle.addEventListener('touchmove', handleTouchMove, { passive: false });
	grabHandle.addEventListener('touchend', handleTouchEnd);

	// Keyboard reordering with the up and down arrow keys.
	grabHandle.addEventListener('keydown', handleKeyDown);
}

/**
	* Finds the task element under a viewport coordinate.
	*
	* @param {number} x Client X coordinate.
	* @param {number} y Client Y coordinate.
	* @return {?Element} The task under the point, or null.
	*/
function taskFromPoint(x, y) {
	const element = document.elementFromPoint(x, y);

	for (let node of taskList.childNodes) {
		if (node === element || node.contains(element)) return node;
	}

	return null;
}

/**
	* Removes the drop-target highlight from every task.
	*/
function clearOver() {
	taskList.childNodes.forEach(function (task) {
		task.classList.remove('over');
	});
}

/**
	* Moves draggedTask in front of targetTask, in the DOM and in local storage.
	*
	* @param {?Element} targetTask The task to drop in front of.
	*/
function reorder(targetTask) {
	if (!targetTask || targetTask === draggedTask) return;

	taskList.insertBefore(draggedTask, targetTask);

	let /** @type {Array} */ mits = fetchMITs();
	let oldPosition, targetPosition;

	for (let i = 0; i < mits.length; i++) {
		if (mits[i].id == draggedTask.id) oldPosition = i;
		if (mits[i].id == targetTask.id) targetPosition = i;
	}

	// Either task may have been removed by a sync during the drag. Skip the
	// move rather than splice with an undefined position, which would remove
	// the first task.
	if (undefined === oldPosition || undefined === targetPosition) {
		listMITs();
		return;
	}

	let task = mits[oldPosition];
	mits.splice(oldPosition, 1);
	mits.splice(targetPosition, 0, task);

	saveTasks(mits);
	listMITs();
}

// Handles mouse and pen dragging via Pointer Events.
function handlePointerDown(event) {
	if (event.pointerType === 'touch') return;

	event.preventDefault();

	draggedTask = event.currentTarget.closest('.task');
	draggedTask.classList.add('dragging');
	document.body.classList.add('dragging-task');

	// Pointer capture keeps move/up events coming to the handle even when the
	// pointer leaves it.
	event.currentTarget.setPointerCapture(event.pointerId);
	event.currentTarget.addEventListener('pointermove', handlePointerMove);
	event.currentTarget.addEventListener('pointerup', handlePointerEnd);
	event.currentTarget.addEventListener('pointercancel', handlePointerEnd);
}

function handlePointerMove(event) {
	if (!draggedTask) return;

	const targetTask = taskFromPoint(event.clientX, event.clientY);

	clearOver();

	if (targetTask && targetTask !== draggedTask) targetTask.classList.add('over');
}

function handlePointerEnd(event) {
	if (!draggedTask) return;

	const handle = event.currentTarget;
	handle.removeEventListener('pointermove', handlePointerMove);
	handle.removeEventListener('pointerup', handlePointerEnd);
	handle.removeEventListener('pointercancel', handlePointerEnd);

	if (event.type !== 'pointercancel') {
		reorder(taskFromPoint(event.clientX, event.clientY));
	}

	draggedTask.classList.remove('dragging', 'over');
	document.body.classList.remove('dragging-task');
	clearOver();

	draggedTask = null;
	taskList.dispatchEvent(new Event('taskdragend'));
}

// Handles touch dragging.
function handleTouchStart(event) {
	event.preventDefault();
	draggedTask = event.currentTarget.closest('.task');
	draggedTask.classList.add('dragging');
}

function handleTouchMove(event) {
	if (!draggedTask) return;

	event.preventDefault();
	const touch = event.touches[0];
	const targetTask = taskFromPoint(touch.clientX, touch.clientY);

	clearOver();

	if (targetTask && targetTask !== draggedTask) targetTask.classList.add('over');
}

function handleTouchEnd(event) {
	if (!draggedTask) return;

	const touch = event.changedTouches[0];
	reorder(taskFromPoint(touch.clientX, touch.clientY));

	draggedTask.classList.remove('dragging', 'over');
	clearOver();

	draggedTask = null;
	taskList.dispatchEvent(new Event('taskdragend'));
}

// Handles keys while a grab handle has focus. The up and down arrow keys move
// the task by one position.
function handleKeyDown(event) {
	if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

	// Space would scroll the page, which it doesn't do on a real button.
	if (' ' === event.key) event.preventDefault();

	if ('ArrowUp' !== event.key && 'ArrowDown' !== event.key) return;

	// Keeps the page from scrolling.
	event.preventDefault();

	// Re-rendering would break a drag that is in progress.
	if (draggedTask) return;

	const task = event.currentTarget.closest('.task');
	const neighbor = 'ArrowUp' === event.key ? task.previousElementSibling : task.nextElementSibling;

	// Completed tasks always stay below the active ones.
	if (!neighbor || neighbor.classList.contains('completed') !== task.classList.contains('completed')) return;

	// The same as dropping the task on its neighbor: they trade places.
	draggedTask = task;
	reorder(neighbor);
	draggedTask = null;

	// Moving the task drops focus, so return it to the handle. Keyboard and
	// screen reader users keep their place and hear the new position.
	document.getElementById(task.id)?.querySelector('.task-grab-handle').focus();
}
