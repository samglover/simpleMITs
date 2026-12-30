# How to contribute to simpleMITs

Thanks for your interest in simpleMITs! I maintain it in my spare time, and I want to keep it small and simple. Bug reports and ideas are the most helpful contributions.

## Please don't send "drive-by" AI-generated pull requests

A drive-by AI pull request is one where someone points an AI tool at the repository or an open issue and submits whatever comes out, without discussing it first, trying it, or understanding it. Those take longer to review than they took to make, and I generally close them without a detailed review.

An open issue isn't an invitation to send a pull request. Some are notes to myself, and I may already have a solution in mind.

You're welcome to use AI tools. If you do:

- **Say so** in the pull request, and briefly explain how you used them.
- **Understand the change.** You should be able to explain every line and answer questions yourself, not by pasting my questions into a chatbot.
- **Try it in a browser.** Passing tests aren't enough.

## Report a bug or suggest an idea

[Open an issue](https://github.com/samglover/simpleMITs/issues), after checking that there isn't one already. For bugs, include what you did, what you expected, what happened, and your browser and device.

## Before you open a pull request

1. **Comment on an existing issue or open a new one,** and describe what you'd like to change.
2. **Wait for a reply** before you start, so you don't spend time on something I won't merge. Obvious typo fixes don't need an issue.

## Make your change

See [Development](README.md#development) in the README for setup.

- Keep the pull request to one change, and leave out unrelated cleanup.
- Use plain HTML, SCSS, and JavaScript. Please don't add frameworks or libraries.
- Edit styles in `assets/scss/`, not the compiled CSS, then run `npm run build`.
- Add or update tests when behavior changes.
- Run `npm test` and `npm run lint`.
- In the description, link the issue, explain what changed and why, and say how you tested it. Include screenshots for visual changes.

simpleMITs is licensed under the [GNU General Public License v3.0](LICENSE), and contributions are accepted under the same license.
