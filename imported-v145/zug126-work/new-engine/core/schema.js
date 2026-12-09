/* Kanton Zug 3D – neue Gebäude-Engine, Datenvertrag v1.0.0
 * Unabhängig von der Bestands-Engine. Keine Quelldatenmutation.
 */
(function (root) {
  'use strict';
  var api = {
    schemaVersion: '1.0.0',
    engineVersion: 'NE-003',
    sourceVersion: 141,
    municipality: 'Zug',
    statuses: Object.freeze({
      VALID: 'geometrisch_gueltig',
      INVALID: 'geometrisch_ungueltig',
      INCOMPLETE: 'daten_unvollstaendig',
      NOT_ASSESSED: 'nicht_bewertbar',
      VISUAL_PENDING: 'visuell_nicht_geprueft'
    }),
    rules: Object.freeze({
      immutableSource: true,
      automaticRepair: false,
      convexHullFallback: false,
      renderIntoMainScene: false,
      preserveBuildingIds: true
    })
  };
  root.ZUG_NEW_ENGINE = root.ZUG_NEW_ENGINE || {};
  root.ZUG_NEW_ENGINE.schema = api;
})(typeof window !== 'undefined' ? window : globalThis);
