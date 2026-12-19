// Shared Playwright loader for the QA scripts.
// Uses a locally installed `playwright` package, or the path given in PLAYWRIGHT_PATH.
function load() {
  const tries = [];
  if (process.env.PLAYWRIGHT_PATH) tries.push(process.env.PLAYWRIGHT_PATH);
  tries.push('playwright');
  for (const t of tries) {
    try {
      return require(t);
    } catch (e) {
      /* try next */
    }
  }
  throw new Error('Playwright not found. Run `npm i playwright` here, or set PLAYWRIGHT_PATH to an existing playwright package.');
}

module.exports = load();
