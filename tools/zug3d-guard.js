#!/usr/bin/env node
'use strict';

// Package-free documentation and rule-structure guard for ZUG3D.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const required = [
  'ZUG3D-START.md',
  'docs/rules/ZUG3D-REGELN.md',
  'docs/rules/GEOMETRIE-REGELN.md',
  'docs/rules/DATENQUELLEN.md',
  'docs/protocol/ARBEITSPROTOKOLL.md',
  'docs/protocol/AENDERUNGSPROTOKOLL.md',
  'docs/quality/FEHLERREGISTER.md',
  'docs/quality/PRUEFPLAN.md',
  'docs/quality/RULE-PROPOSALS.md',
  'docs/handover/LETZTER-STAND.md'
];
const errors = [];
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Pflichtdatei fehlt: ${file}`);
}
const rulesPath = path.join(root, 'docs/rules/ZUG3D-REGELN.md');
if (fs.existsSync(rulesPath)) {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const ids = [...rules.matchAll(/^## (R-\d{3}) – /gm)].map(m => m[1]);
  if (ids.length === 0) errors.push('Keine Regel-IDs im Format R-NNN gefunden.');
  if (new Set(ids).size !== ids.length) errors.push('Doppelte Regel-ID gefunden.');
  for (const id of ids) {
    const start = rules.indexOf(`## ${id} – `);
    const next = rules.indexOf('\n## ', start + 1);
    const block = rules.slice(start, next < 0 ? undefined : next);
    for (const field of ['**Regel:**', '**Anlass:**', '**Prüfung:**', '**Fehlerreaktion:**']) {
      if (!block.includes(field)) errors.push(`${id}: Pflichtfeld fehlt: ${field}`);
    }
  }
}
const proposalsPath = path.join(root, 'docs/quality/RULE-PROPOSALS.md');
if (fs.existsSync(proposalsPath)) {
  const proposals = fs.readFileSync(proposalsPath, 'utf8');
  if (!proposals.includes('vorgeschlagen | freigegeben | abgelehnt')) {
    errors.push('Regelvorschlagsdatei enthält kein gültiges Freigabemodell.');
  }
}
if (errors.length) {
  console.error('ZUG3D-GUARD: FEHLER');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`ZUG3D-GUARD: OK – ${required.length} Pflichtdateien, Regelstruktur und Freigabemodell geprüft.`);
