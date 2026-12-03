const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const errors = [];
const requiredFiles = [
  'index.html',
  'revenue-dashboard.html',
  'config.json',
  '.github/config.json',
  'api/mpesa-stk.js',
  'api/mpesa-status.js'
];

for (const relative of requiredFiles) {
  if (!fs.existsSync(path.join(root, relative))) errors.push(`Missing required file: ${relative}`);
}

for (const relative of ['config.json', '.github/config.json']) {
  try {
    JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
  } catch (error) {
    errors.push(`Invalid JSON in ${relative}: ${error.message}`);
  }
}

const tracked = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
if (tracked.status !== 0) {
  errors.push('Could not inspect tracked files with git ls-files.');
} else {
  const files = tracked.stdout.split('\0').filter(Boolean);
  const forbidden = files.filter(file =>
    /^\.env$/.test(file) ||
    /(^|\/)(client_secrets?\.json|credentials\.json|service-account[^/]*\.json|token[^/]*\.json)$/i.test(file)
  );
  if (forbidden.length) errors.push('Credential files are tracked: ' + forbidden.join(', '));

  const secretPatterns = [
    /AIzaSy[0-9A-Za-z_-]{30,}/,
    /ghp_[A-Za-z0-9]{30,}/,
    /sk_live_[A-Za-z0-9]{20,}/,
    /-----BEGIN (?:RSA )?PRIVATE KEY-----/
  ];
  const textExtensions = new Set(['.js', '.mjs', '.cjs', '.html', '.json', '.py', '.yml', '.yaml', '.txt', '.md', '.sh', '.css']);
  for (const file of files) {
    if (!textExtensions.has(path.extname(file).toLowerCase())) continue;
    const full = path.join(root, file);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, 'utf8');
    if (secretPatterns.some(pattern => pattern.test(content))) {
      errors.push('Possible hard-coded credential found in tracked file: ' + file);
    }
  }
}

const htmlFiles = ['index.html', 'revenue-dashboard.html', 'Travel-wellness.html', 'Mental-Wellness-Tech.html', 'safari-com-lipa-na-mpesa.html', 'bio-sync-master.html'];
for (const relative of htmlFiles) {
  const full = path.join(root, relative);
  if (!fs.existsSync(full)) continue;
  const html = fs.readFileSync(full, 'utf8');
  const scriptTag = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let match;
  let index = 0;
  while ((match = scriptTag.exec(html))) {
    const attributes = match[1] || '';
    const source = match[2] || '';
    if (/\bsrc\s*=/.test(attributes) || /application\/ld\+json/i.test(attributes) || !source.trim()) continue;
    try {
      new vm.Script(source, { filename: `${relative}:inline-script-${++index}` });
    } catch (error) {
      errors.push(`Inline JavaScript syntax error in ${relative}: ${error.message}`);
    }
  }
}

const revenueDashboard = fs.readFileSync(path.join(root, 'revenue-dashboard.html'), 'utf8');
if (revenueDashboard.includes('Math.random()')) errors.push('Revenue dashboard still contains generated random values.');
if (revenueDashboard.includes('GIT COMMIT SUCCESS')) errors.push('Revenue dashboard still claims an unverified Git commit.');
if (revenueDashboard.includes('NOTIFICATION SUCCESS')) errors.push('Revenue dashboard still claims unverified notification delivery.');

if (errors.length) {
  console.error('Repository validation failed:');
  for (const error of errors) console.error(' - ' + error);
  process.exit(1);
}
console.log('Repository validation passed: required files, JSON, tracked-secret scan and inline JavaScript syntax.');
