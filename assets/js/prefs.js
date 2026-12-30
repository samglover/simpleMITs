/* global loadPrefs, savePrefs */

initPrefs();

/**
	* Restores the saved text size and layout, and sets up their buttons.
	*/
function initPrefs() {
	const defaultSize = 16;
	const minSize = 14;
	const maxSize = 26;
	const increment = 2;

	const pageContainer = document.querySelector('.page-container');
	const increaseButton = document.querySelector('.increase-size-button');
	const decreaseButton = document.querySelector('.decrease-size-button');
	const maxMinButton = document.querySelector('.max-min-button');

	const prefs = loadPrefs({
		maximized: false,
		size: `${defaultSize}px`
	});

	setSize(getSize());
	setMaximized(prefs.maximized);

	increaseButton.addEventListener('click', () => setSize(getSize() + increment));
	decreaseButton.addEventListener('click', () => setSize(getSize() - increment));
	maxMinButton.addEventListener('click', () => setMaximized(!prefs.maximized));

	function getSize() {
		return Number.parseInt(prefs.size, 10) || defaultSize;
	}

	// Keeps the size within the limits, and disables the size buttons at them.
	function setSize(newSize) {
		const size = Math.min(Math.max(newSize, minSize), maxSize);

		pageContainer.style.setProperty('--root-size', `${size}px`);
		increaseButton.disabled = size >= maxSize;
		decreaseButton.disabled = size <= minSize;

		prefs.size = `${size}px`;
		savePrefs(prefs);
	}

	function setMaximized(maximized) {
		pageContainer.classList.toggle('maximized', maximized);
		maxMinButton.classList.toggle('maximize', !maximized);
		maxMinButton.classList.toggle('minimize', maximized);
		maxMinButton.querySelector('.screen-reader-text').textContent = maximized ? 'Minimize' : 'Maximize';

		prefs.maximized = maximized;
		savePrefs(prefs);
	}
}
