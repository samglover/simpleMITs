/* global fetch */

// Loads each template named in a `data-modal-content` attribute.
document.querySelectorAll('[data-modal-content]').forEach(async (element) => {
	try {
		const response = await fetch(`template-parts/${element.dataset.modalContent}`);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		element.innerHTML = await response.text();
	} catch (error) {
		console.error('Could not load template', error);
		element.textContent = 'Sorry, this content couldn\'t be loaded.';
	}
});