#!/usr/bin/env node
'use strict';

// Generates a commit-pinned status snapshot. It does not claim that tests passed.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function git(args) {
  try { return execFileSync('git', args, { encoding: 'utf8' }).trim(); }
  catch { return null; }
}
const output = process.argv[2] || 'zug3d-status.json';
const status = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  repository: 'camenzindjan-cyber/kanton-zug-3d',
  branch: process.env.GITHUB_REF_NAME || git(['branch', '--show-current']) || 'unknown',
  commit: process.env.GITHUB_SHA || git(['rev-parse', 'HEAD']) || 'unknown',
  projectVersion: 'not-integrated',
  validator: {
    name: 'tools/zug3d-status.js',
    version: '1.0.0',
    commit: process.env.GITHUB_SHA || git(['rev-parse', 'HEAD']) || 'unknown'
  },
  testResults: {
    documentationGuard: 'not-run-by-status-generator',
    staticCode: 'not-run',
    geometry: 'not-run',
    browser: 'not-run',
    performance: 'not-measured'
  },
  note: 'Snapshot metadata only. No test pass or geometry correctness is inferred.'
};
const target = path.resolve(output);
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(status, null, 2) + '\n', 'utf8');
console.log(`ZUG3D-STATUS: ${target}`);
