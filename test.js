#!/usr/bin/env node
/**
 * Simple test runner for clap-its-a-wrap
 */

import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

console.log('Running clap-its-a-wrap tests...\n');

let passed = 0;
let failed = 0;

function test(description, fn) {
    try {
        fn();
        console.log(`✓ ${description}`);
        passed++;
    } catch (error) {
        console.error(`✗ ${description}`);
        console.error(`  ${error.message}`);
        failed++;
    }
}

// Test 1: Required files exist
const pkgDir = path.dirname(fileURLToPath(import.meta.url));
const binDir = path.join(pkgDir, 'bin');
const libDir = path.join(pkgDir, 'lib');

test('bin/clap exists', () => {
    if (!fs.existsSync(path.join(binDir, 'clap'))) {
        throw new Error('bin/clap not found');
    }
});

for (const file of ['server.js', 'config.js', 'codeium.js', 'models.js', 'models.json', 'translate.js', 'proto.js']) {
    test(`lib/proxy/src/${file} exists`, () => {
        if (!fs.existsSync(path.join(libDir, 'proxy', 'src', file))) {
            throw new Error(`proxy ${file} not found`);
        }
    });
}

// Test 1b: Proxy and CLI parse (catches syntax errors that existence checks miss)
for (const rel of ['bin/clap', ...fs.readdirSync(path.join(libDir, 'proxy', 'src'))
        .filter((f) => f.endsWith('.js'))
        .map((f) => path.join('lib', 'proxy', 'src', f))]) {
    test(`${rel} passes node --check`, () => {
        execFileSync(process.execPath, ['--check', path.join(pkgDir, rel)], { stdio: 'pipe' });
    });
}

// Test 2: bin/clap is executable
try {
    const stats = fs.statSync(path.join(binDir, 'clap'));
    test('bin/clap has correct permissions', () => {
        // On Unix, check executable bit
        if (process.platform !== 'win32' && !(stats.mode & fs.constants.S_IXUSR)) {
            throw new Error('bin/clap is not executable');
        }
    });
} catch (error) {
    // Skip on Windows or if file doesn't exist
}

// Test 3: bin/clap has shebang
test('bin/clap has shebang', () => {
    const content = fs.readFileSync(path.join(binDir, 'clap'), 'utf8');
    if (!content.startsWith('#!')) {
        throw new Error('Missing shebang line');
    }
});

// Test 4: bin/clap has proxy resolution logic
test('bin/clap has proxy resolution logic', () => {
    const content = fs.readFileSync(path.join(binDir, 'clap'), 'utf8');
    if (!content.includes('resolveProxyDir')) {
        throw new Error('Missing resolveProxyDir function');
    }
    if (!content.includes('--proxy')) {
        throw new Error('Missing --proxy flag handling');
    }
    if (!content.includes('--update')) {
        throw new Error('Missing --update flag handling');
    }
});

// Test 5: bin/clap sets ANTHROPIC_BASE_URL
test('bin/clap sets ANTHROPIC_BASE_URL', () => {
    const content = fs.readFileSync(path.join(binDir, 'clap'), 'utf8');
    if (!content.includes('ANTHROPIC_BASE_URL')) {
        throw new Error('Missing ANTHROPIC_BASE_URL setup');
    }
});

// Test 6: Models JSON has content
test('models.json has content', () => {
    const modelsJsonPath = path.join(libDir, 'proxy', 'src', 'models.json');
    const content = fs.readFileSync(modelsJsonPath, 'utf8');
    const models = JSON.parse(content);
    if (!Array.isArray(models) || models.length === 0) {
        throw new Error('models.json is empty or invalid');
    }
});

// Summary
console.log('\n' + '='.repeat(50));
console.log(`Tests passed: ${passed}`);
console.log(`Tests failed: ${failed}`);
console.log('='.repeat(50));

if (failed > 0) {
    process.exit(1);
}
