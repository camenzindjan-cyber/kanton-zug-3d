/* Read-only V141 adapter with bounded O(1) LRU cache and defensive copies. */
(function (root) {
  'use strict';
  var CACHE_LIMIT=512,cache=new Map(),hits=0,misses=0;
  function bridge() {
    var b = root.__ZUG_LEGACY_BRIDGE;
    if (!b || b.sourceVersion !== 141) throw new Error('V141-Datenbruecke nicht verfuegbar.');
    return b;
  }
  function normalize(raw) {
    if (!raw) return null;
    return {
      id: raw.id, sourceVersion: 141,
      footprint: raw.ring.map(function (p) { return [Number(p[0]), Number(p[1])]; }),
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
  function clone(record) {
    if (!record) return null;
    return {
      id:record.id,sourceVersion:record.sourceVersion,
      footprint:record.footprint.map(function(p){return p.slice();}),
      sourceAttributes:record.sourceAttributes.slice(),
      sourceAttributeMeaning:Object.assign({},record.sourceAttributeMeaning),
      sourceFlags:Object.assign({},record.sourceFlags)
    };
  }
  // Map preserves insertion order: delete+set promotes a hit to MRU in O(1).
  function touch(id) {
    var record=cache.get(id);
    cache.delete(id);
    cache.set(id,record);
    if(cache.size>CACHE_LIMIT) cache.delete(cache.keys().next().value);
  }
  function readFresh(id) {
    if (!Number.isInteger(id) || id < 0 || id >= bridge().getBuildingCount()) return null;
    return normalize(bridge().getBuildingRecord(id));
  }
  var api = {
    sourceVersion: 141,
    isReadOnly: true,
    getCount: function () { return bridge().getBuildingCount(); },
    getBuilding: function (id) {
      if (!Number.isInteger(id) || id < 0 || id >= this.getCount()) return null;
      if(cache.has(id)){hits++;touch(id);return clone(cache.get(id));}
      misses++;var record=readFresh(id);if(!record)return null;
      cache.set(id,record);
      if(cache.size>CACHE_LIMIT) cache.delete(cache.keys().next().value);
      return clone(record);
    },
    getBuildingFresh: function(id){return clone(readFresh(id));},
    clearCache: function(){cache.clear();hits=0;misses=0;},
    cacheStats: function(){return {entries:cache.size,limit:CACHE_LIMIT,hits:hits,misses:misses,policy:'LRU-O(1)',sourceReadOnly:true};},
    getMetadata: function () { return Object.assign({},bridge().getMetadata()); },
    getTerrainHeight: function (x, z) { return bridge().getTerrainHeight(x, z); },
    getRoofTileKeys: function () { return bridge().getRoofTileKeys().slice(); }
  };
  root.ZUG_NEW_ENGINE = root.ZUG_NEW_ENGINE || {};
  root.ZUG_NEW_ENGINE.adapter = api;
})(typeof window !== 'undefined' ? window : globalThis);
