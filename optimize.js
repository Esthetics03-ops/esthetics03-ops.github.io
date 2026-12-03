// Disabled legacy optimizer.
// The previous script rewrote index.html, inserted fixed image dimensions and
// generated placeholder content pages. Keep production assets unchanged.
console.error("Legacy optimizer disabled. Use reviewed, non-mutating validation instead.");
process.exitCode = 1;
