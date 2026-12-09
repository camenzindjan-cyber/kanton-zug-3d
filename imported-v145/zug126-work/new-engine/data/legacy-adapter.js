/* Read-only Adapter zur V141-Datenquelle. Liefert defensive Kopien. */
(function (root) {
  'use strict';
  function bridge() {
    var b = root.__ZUG_LEGACY_BRIDGE;
    if (!b || b.sourceVersion !== 141) throw new Error('V141-Datenbruecke nicht verfuegbar.');
    return b;
  }
  function copyRing(ring) { return ring.map(function (p) { return [Number(p[0]), Number(p[1])]; }); }
  function copyRecord(raw) {
    if (!raw) return null;
    return {
      id: raw.id,
      sourceVersion: 141,
      footprint: copyRing(raw.ring),
      sourceAttributes: raw.attributes.slice(),
      sourceAttributeMeaning: {
        index0: 'Traufhoehe in Dezimetern laut V141-Generator',
        otherIndices: 'Rohattribute; Bedeutung bleibt bis zur vollstaendigen Datenherkunftsklaerung unveraendert'
      },
      sourceFlags: {
        roofMeasurementDatasetPresent: !!raw.roofMeasurementDatasetPresent,
        roofUVDatasetPresent: !!raw.roofUVDatasetPresent
      }
    };
  }
  var api = {
    sourceVersion: 141,
    isReadOnly: true,
    getCount: function () { return bridge().getBuildingCount(); },
    getBuilding: function (id) {
      if (!Number.isInteger(id) || id < 0 || id >= this.getCount()) return null;
      return copyRecord(bridge().getBuildingRecord(id));
    },
    getMetadata: function () { return bridge().getMetadata(); },
    getTerrainHeight: function (x, z) { return bridge().getTerrainHeight(x, z); },
    getRoofTileKeys: function () { return bridge().getRoofTileKeys(); }
  };
  root.ZUG_NEW_ENGINE = root.ZUG_NEW_ENGINE || {};
  root.ZUG_NEW_ENGINE.adapter = api;
})(typeof window !== 'undefined' ? window : globalThis);
