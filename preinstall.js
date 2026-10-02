#!/usr/bin/env node
/**
 * Pre-installation checks for clap-its-a-wrap
 */

import { execSync } from 'child_process';

console.log('Running pre-installation checks for clap-its-a-wrap...\n');

// Check Node.js version
const nodeVersion = process.version;
const [major] = nodeVersion.replace('v', '').split('.').map(Number);

if (major < 18) {
    console.error('Error: Node.js v18+ is required.');
    console.error(`Found: ${nodeVersion}`);
    process.exit(1);
}
console.log(`✓ Node.js v${major} detected`);

// Check for git (needed for --update flag)
try {
    execSync('git --version', { stdio: 'ignore' });
    console.log('✓ git is available');
} catch (error) {
    console.warn('⚠ git not found - --update flag will not work');
}

// Check for curl (needed for health checks)
try {
    execSync('curl --version', { stdio: 'ignore' });
    console.log('✓ curl is available');
} catch (error) {
    console.warn('⚠ curl not found - proxy health checks may not work');
}

// Check for claude CLI
try {
    execSync('claude --version', { stdio: 'ignore' });
    console.log('✓ Claude Code CLI is available');
} catch (error) {
    console.warn('⚠ Claude Code CLI not found - install with: npm install -g @anthropic-ai/claude-code');
}

console.log('\nPre-installation checks complete!');
