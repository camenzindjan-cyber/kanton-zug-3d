#!/usr/bin/env python3
"""Playwright browser/device smoke tests for Kanton Zug 3D V145.
Runs against a local HTTP server. Does not alter project data.
"""
from __future__ import annotations
import argparse, csv, html as html_lib, io, json, os, socket, subprocess, sys, tempfile, threading, time, traceback
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "artifacts" / "browser"
OUT.mkdir(parents=True, exist_ok=True)

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass
    def do_GET(self):
        # Browsers request a favicon even when the application has no icon.
        # Return an intentional empty response instead of a misleading 404.
        if self.path.split('?', 1)[0] == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass

def start_server():
    handler = lambda *a, **kw: QuietHandler(*a, directory=str(ROOT), **kw)
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/index.html"

def run_case(browser_type, name, url, mobile=False, tablet=False, skip_audit=False):
    profile = "mobile-touch" if mobile else ("tablet-touch" if tablet else "desktop")
    result = {"browser": name, "profile": profile, "status": "failed", "checks": {}, "consoleErrors": [], "pageErrors": [], "failedRequests": []}
    browser = None
    page = None
    try:
        launch_args = ["--no-sandbox", "--disable-dev-shm-usage"] if name == "chromium" else []
        if name == "chromium":
            launch_args += ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader"]
        launch_options = {"headless": os.environ.get("PLAYWRIGHT_HEADED") != "1", "args": launch_args, "timeout": 30000}
        if name == "chromium" and os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"):
            launch_options["executable_path"] = os.environ["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"]
        if name == "firefox":
            # GitHub's Linux runner may expose no hardware GPU. Explicitly
            # request Mesa software rendering instead of silently losing WebGL.
            launch_options["env"] = {**os.environ, "LIBGL_ALWAYS_SOFTWARE": "1",
                                     "MOZ_WEBRENDER": "1", "MOZ_WEBRENDER_SOFTWARE": "1", "MOZ_HEADLESS": "0", "MESA_GL_VERSION_OVERRIDE": "3.3"}
        
        if mobile or tablet:
            viewport = {"width": 390, "height": 844} if mobile else {"width": 820, "height": 1180}
            device = {"viewport": viewport, "device_scale_factor": 2, "is_mobile": mobile, "has_touch": True}
        else:
            device = {"viewport": {"width": 1440, "height": 900}, "device_scale_factor": 1}
        if name == "firefox":
            # Firefox needs an explicit software-rendering path on headless
            # Linux runners; use a fresh profile so the prefs reach the process.
            profile_dir = tempfile.mkdtemp(prefix="zug3d-firefox-")
            context = browser_type.launch_persistent_context(
                profile_dir,
                **launch_options,
                **device,
                firefox_user_prefs={
                    "webgl.disabled": False,
                    "webgl.force-enabled": True,
                    "webgl.enable-webgl2": True,
                    "webgl.min_capability_mode": False,
                    "webgl.disable-fail-if-major-performance-caveat": True,
                    "gfx.webrender.all": True,
                    "gfx.webrender.software": True,
                    "layers.acceleration.force-enabled": True,
                    "webgl.enable-draft-extensions": True,
                    "webgl.allow-fp16": True,
                    "webgl.disable-angle": True,
                    "webgl.max-size": 4096,
                },
            )
            browser = context.browser
        else:
            browser = browser_type.launch(**launch_options)
            context = browser.new_context(**device)
        page = context.new_page()
        page.add_init_script("""(() => {
          window.__zugPerfLongTasks = [];
          try {
            new PerformanceObserver(list => {
              for (const e of list.getEntries()) window.__zugPerfLongTasks.push({
                startTime: Math.round(e.startTime), duration: Math.round(e.duration)
              });
            }).observe({type:'longtask', buffered:true});
          } catch(e) {}
        })();""")
        if skip_audit:
            page.add_init_script("window.__ZUG_SKIP_AUTO_AUDIT = true;")
        page.on("console", lambda msg: result["consoleErrors"].append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda exc: result["pageErrors"].append(str(exc)))
        page.on("crash", lambda: result.update({"status":"failed", "pageCrashed":True}))
        page.on("requestfailed", lambda req: result["failedRequests"].append({"url": req.url, "error": req.failure}))
        page.on("response", lambda res: result.setdefault("httpErrors", []).append({"url": res.url, "status": res.status}) if res.status >= 400 else None)
        page.on("request", lambda req: result.setdefault("requests", []).append(req.url) if req.resource_type in ("script", "stylesheet") else None)
        started = time.perf_counter()
        # Do not wait for DOMContentLoaded here: the legacy map performs large
        # synchronous startup work and may delay that event despite HTTP 200.
        response = page.goto(url, wait_until="commit", timeout=30000)
        result["checks"]["navigation_commit_ms"] = round((time.perf_counter() - started) * 1000, 1)
        result["checks"]["http_status"] = response.status if response else None
        result["checks"]["title"] = page.title()
        # Fail fast with a useful diagnosis when the browser cannot create WebGL.
        # In that case the app intentionally renders an explanatory fallback
        # instead of creating a canvas; waiting two minutes for a canvas hides
        # the real cause and wastes the rest of the matrix.
        if name == "firefox":
            page.wait_for_function("window.__webgl !== undefined", timeout=45000)
            webgl_probe = page.evaluate("() => window.__webgl")
            if webgl_probe == "KEIN KONTEXT" or str(webgl_probe).startswith("Fehler:"):
                raise RuntimeError("Firefox WebGL initialization failed: " + str(webgl_probe))
        # First verify that the canvas exists in the DOM. Visibility is checked
        # only after startup, because the application may still be building its
        # large scene and the browser cannot paint while synchronous work runs.
        page.wait_for_selector("canvas", state="attached", timeout=120000)
        canvas_tag = page.locator("canvas").evaluate("(e) => e.tagName")
        result["checks"]["canvas_tag"] = canvas_tag
        if canvas_tag != "CANVAS":
            raise RuntimeError("Element canvas is not a canvas: " + str(canvas_tag))
        try:
            # __schritt is also used by an asynchronous forest callback and can
            # regress after startup. The V141 API is assigned only after the
            # initial scene construction has completed.
            page.wait_for_function(
                "window.__p && typeof window.__p.aufbauMs === 'function'",
                timeout=180000
            )
        except Exception:
            try:
                result["checks"]["startup_diagnostics"] = page.evaluate("""() => {
                  const c=document.querySelector('canvas'), r=c&&c.getBoundingClientRect();
                  const s=e=>{if(!e)return null;const x=getComputedStyle(e),b=e.getBoundingClientRect();return {
                    display:x.display,visibility:x.visibility,opacity:x.opacity,
                    width:Math.round(b.width),height:Math.round(b.height),position:x.position
                  };};
                  return {
                    readyState:document.readyState,step:window.__schritt||null,
                    visibleStep:document.querySelector('#aufbau_schritt')?.textContent||null,
                    webgl:window.__webgl||null,canvas:s(c),stage:s(c?.parentElement),
                    wrapper:s(document.querySelector('.huelle')),
                    title:document.title,scriptCount:document.scripts.length,
                    heap:performance.memory?{
                      usedMB:Math.round(performance.memory.usedJSHeapSize/1048576),
                      totalMB:Math.round(performance.memory.totalJSHeapSize/1048576),
                      limitMB:Math.round(performance.memory.jsHeapSizeLimit/1048576)
                    }:null,
                    canvasTag:c?c.tagName:null,startupReady:window.__startupReady===true,
                    startupReadyAt:window.__startupReadyAt||null,forestStatus:window.__waldStatus||null,
                    startupSteps:window.__startupSteps||[]
                  };
                }""")
            except Exception as diagnostic_error:
                result["checks"]["startup_diagnostics_error"] = str(diagnostic_error)
            raise
        result["checks"]["startup_observed_ms"] = round((time.perf_counter() - started) * 1000, 1)
        result["checks"]["startup_ready_marker"] = page.evaluate("() => ({step:window.__schritt||null,ready:window.__startupReady===true,readyAt:window.__startupReadyAt||null,api:!!window.__p})")
        result["checks"]["startup_ms"] = page.evaluate(
            "() => window.__p && typeof window.__p.aufbauMs === 'function' ? window.__p.aufbauMs() : (window.__startupReadyAt || null)"
        )
        result["checks"]["startup_steps"] = page.evaluate("() => window.__startupSteps || []")
        result["checks"]["startup_performance"] = page.evaluate("""() => {
          const n=performance.getEntriesByType('navigation')[0];
          const resources=performance.getEntriesByType('resource');
          const paints=performance.getEntriesByType('paint');
          const bytes=resources.reduce((a,r)=>a+(r.transferSize||0),0);
          return {
            navigation:n?{
              responseStartMs:Math.round(n.responseStart),
              domInteractiveMs:Math.round(n.domInteractive),
              domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),
              loadEventMs:Math.round(n.loadEventEnd),
              transferBytes:n.transferSize||0,
              encodedBodyBytes:n.encodedBodySize||0,
              decodedBodyBytes:n.decodedBodySize||0
            }:null,
            resourceCount:resources.length,
            resourceTransferBytes:bytes,
            largestResources:resources.slice().sort((a,b)=>(b.transferSize||0)-(a.transferSize||0)).slice(0,8).map(r=>({
              name:r.name.split('/').slice(-2).join('/'),
              transferBytes:r.transferSize||0,
              durationMs:Math.round(r.duration)
            })),
            paint:Object.fromEntries(paints.map(p=>[p.name,Math.round(p.startTime)])),
            longTasks:window.__zugPerfLongTasks||[],
            longTaskCount:(window.__zugPerfLongTasks||[]).length,
            longestTaskMs:Math.max(0,...(window.__zugPerfLongTasks||[]).map(x=>x.duration))
          };
        }""")
        result["checks"]["forest_status"] = page.evaluate("() => ({status:window.__waldStatus || 'unknown', lastBackgroundStep:window.__lastBackgroundStep || null})")
        result["checks"]["paint_timing"] = page.evaluate("""() => {
          const e=performance.getEntriesByType('paint');
          return Object.fromEntries(e.map(x=>[x.name,Math.round(x.startTime)]));
        }""")
        canvas = page.locator("canvas").first
        canvas.wait_for(state="visible", timeout=60000)
        result["checks"]["canvas_visible"] = canvas.is_visible()
        result["checks"]["canvas_box"] = page.evaluate("""() => {
          const c=document.querySelector("canvas");
          if(!c) return null;
          const r=c.getBoundingClientRect();
          return {x:r.x,y:r.y,width:r.width,height:r.height};
        }""")
        if not result["checks"]["canvas_visible"] or not result["checks"]["canvas_box"]:
            raise RuntimeError("Canvas is attached but not visible: " + json.dumps(result["checks"]["canvas_box"]))
        result["checks"]["webgl"] = page.evaluate("""() => {
          const c=document.querySelector('canvas'); let gl=null, kind=null;
          for (const k of ['webgl2','webgl','experimental-webgl']) { try { gl=c.getContext(k); if(gl){kind=k;break;} } catch(e){} }
          return gl ? {available:true,context:kind,version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),vendor:gl.getParameter(gl.VENDOR)} : {available:false};
        }""")
        result["checks"]["startup_step"] = page.evaluate("""() => {
          const e=document.querySelector('#aufbau_schritt');
          return e ? e.innerText : (window.__schritt || (window.__startupReady ? 'fertig' : 'UI-status-not-exposed'));
        }""")
        page.wait_for_selector("#zug-new-engine-panel", state="attached", timeout=30000)
        result["checks"]["diagnostic_panel"] = page.locator("#zug-new-engine-panel").is_visible()
        result["checks"]["diagnostic_panel_attached"] = True
        # Run the expensive full audit once on Chromium desktop; other profiles verify rendering and input compatibility.
        if skip_audit:
            result["checks"]["automatic_audit_completed"] = None
            result["checks"]["audit_skipped_by_design"] = True
        else:
            try:
                page.wait_for_function("document.querySelector('#zug-new-engine-panel [aria-live]')?.textContent.toLowerCase().includes('scan abgeschlossen')", timeout=180000)
                result["checks"]["automatic_audit_completed"] = True
            except Exception:
                result["checks"]["automatic_audit_completed"] = False
                result["checks"]["audit_status"] = page.locator("#zug-new-engine-panel [aria-live]").inner_text() if page.locator("#zug-new-engine-panel [aria-live]").count() else "missing"
        if not skip_audit:
            # Verify the actual V141-backed dataset was scanned, not only a synthetic fixture.
            result["checks"]["real_building_scan"] = page.evaluate("""() => {
              const api = window.ZUG_NEW_ENGINE;
              const report = api && api.auditRunner && api.auditRunner.lastReport;
              const summary = report && report.summary;
              return {
                adapterCount: api && api.adapter ? api.adapter.getCount() : null,
                scanned: summary ? summary.total : null,
                valid: summary ? summary.valid : null,
                invalid: summary ? summary.invalid : null,
                notAssessed: summary ? summary.notAssessed : null,
                sourceMutated: summary ? summary.sourceMutated : null,
                sourceReadErrors: summary ? summary.sourceReadErrors : null,
                sourceVersionMismatch: summary ? summary.sourceVersionMismatch : null,
                sourceMutationCount: summary ? summary.sourceMutationCount : null,
                automaticRepairsApplied: summary ? summary.automaticRepairsApplied : null,
                engine: report ? report.engine : null
              };
            }""")
            scan = result["checks"]["real_building_scan"]
            result["checks"]["real_building_scan_complete"] = (
                scan.get("engine") == "NE-003"
                and scan.get("adapterCount") == 21573
                and scan.get("scanned") == 21573
                and scan.get("notAssessed") == 0
                and scan.get("sourceMutated") is False
                and scan.get("sourceReadErrors") == 0
                and scan.get("sourceVersionMismatch") == 0
                and scan.get("sourceMutationCount") == 0
                and scan.get("automaticRepairsApplied") == 0
            )
            # Sample isolated facade meshes and report roof-data coverage without scene insertion.
            result["checks"]["facade_mesh_sample"] = page.evaluate("""() => {
              const api = window.ZUG_NEW_ENGINE;
              const count = api.adapter.getCount();
              const roof = {measurementBuildings:0, uvBuildings:0, tileKeys:0};
              let examined=0, candidates=0, validMeshes=0, meshFailures=[];
              for(let i=0;i<Math.min(count,500)&&validMeshes<5;i++) {
                const rec=api.adapter.getBuilding(i);
                if(!rec) continue;
                examined++;
                const flags=rec.sourceFlags||{};
                if(flags.roofMeasurementDatasetPresent) roof.measurementBuildings++;
                if(flags.roofUVDatasetPresent) roof.uvBuildings++;
                let candidate=null;
                try {
                  candidate=api.wallGenerator.buildCandidate(rec,(x,z)=>api.adapter.getTerrainHeight(x,z),window.THREE);
                  if(candidate && candidate.ok && candidate.geometry) {
                    candidates++;
                    const mesh=api.wallGenerator.validateGeometry(candidate.geometry);
                    if(mesh.valid) validMeshes++;
                    else meshFailures.push({buildingId:rec.id,mesh});
                  }
                } catch(e) { meshFailures.push({buildingId:rec.id,error:String(e)}); }
                finally { if(candidate&&candidate.geometry&&candidate.geometry.dispose) candidate.geometry.dispose(); }
              }
              const keys=api.adapter.getRoofTileKeys();
              roof.tileKeys=Array.isArray(keys)?keys.length:0;
              return {
                buildingsExamined:examined, facadeCandidates:candidates, validMeshes:validMeshes,
                meshFailures:meshFailures, roofDataCoverageSample:roof,
                roofGeometryValidated:0,
                roofStatus:'Roof measurement/UV coverage counted; no roof mesh generator is currently available for geometric validation.'
              };
            }""")
            result["checks"]["facade_mesh_sample_valid"] = (
                result["checks"]["facade_mesh_sample"]["validMeshes"] > 0
                and len(result["checks"]["facade_mesh_sample"]["meshFailures"]) == 0
            )
            # Read-only inventory of the already rendered V141 meshes and loaded roof tiles.
            result["checks"]["legacy_live_geometry"] = page.evaluate("""() => {
              if(!window.__p || typeof window.__p.gebaeudeNetzPruefung!=='function') return {available:false};
              const r=window.__p.gebaeudeNetzPruefung();
              return {available:true,gepruefteGebaeude:r.gepruefteGebaeude,untersuchteNetze:r.untersuchteNetze,
                wanddreiecke:r.wanddreiecke,nichtZuordenbareDreiecke:r.nichtZuordenbareDreiecke,
                offeneKantenGesamt:r.offeneKantenGesamt,geometrischVertikaleOffeneKantenGesamt:r.geometrischVertikaleOffeneKantenGesamt,
                nichtMannigfaltigeKantenGesamt:r.nichtMannigfaltigeKantenGesamt,auffaelligeGebaeude:r.auffaelligeGebaeude,
                originaldatenVeraendert:false,einschraenkung:r.einschraenkung};
            }""")
            result["checks"]["all_building_topology"] = page.evaluate("""() => {
              if(!window.__p || typeof window.__p.inspectorGrundrissTopologie!=='function') return {available:false};
              const r=window.__p.inspectorGrundrissTopologie();
              return {available:true,gepruefteGebaeude:r.gepruefteGebaeude,auffaelligeGebaeude:r.auffaelligeGebaeude,
                originaldatenVeraendert:false,resultsCount:(r.ergebnisse||[]).length};
            }""")
            result["checks"]["live_edge_incidence"] = page.evaluate("""() => {
              if(!window.__p || typeof window.__p.gebaeudeKantenDetailPruefung!=='function') return {available:false};
              const r=window.__p.gebaeudeKantenDetailPruefung();
              return {available:true,gepruefteGebaeude:r.gepruefteGebaeude,untersuchteNetze:r.untersuchteNetze,
                wanddreiecke:r.wanddreiecke,offeneKantenGesamt:r.offeneKantenGesamt,
                nichtMannigfaltigeKantenGesamt:r.nichtMannigfaltigeKantenGesamt,
                nichtZuordenbareDreiecke:r.nichtZuordenbareDreiecke,originaldatenVeraendert:false};
            }""")
            result["checks"]["runtime_system"] = page.evaluate("""() => {
              if(!window.__p || typeof window.__p.inspectorSystem!=='function') return {available:false};
              const r=window.__p.inspectorSystem();
              return {available:true,gebaeudeGesamt:r.gebaeudeGesamt,wandNetze:r.wandNetze,geladeneDachkacheln:r.geladeneDachkacheln,
                renderer:r.renderer,fps:r.fps,webgl:r.webgl,strassenObjekte:r.strassenObjekte,schienenSegmente:r.schienenSegmente};
            }""")
            result["checks"]["roof_tile_screening"] = page.evaluate("""() => {
              if(!window.__p || typeof window.__p.dachAbstimmungPruefung!=='function') return {available:false};
              const r=window.__p.dachAbstimmungPruefung();
              return {available:true,geladeneDachkacheln:r.geladeneDachkacheln,gepruefteGebaeude:r.gepruefteGebaeude,
                auffaelligeGebaeude:r.auffaelligeGebaeude,originalDachdatenVeraendert:r.originalDachdatenVeraendert,
                hinweis:r.hinweis};
            }""")
            # Automated camera viewpoints on two known diagnostic targets; screenshots are evidence, not pixel-perfect proof.
            if name == "chromium" and not mobile and not tablet:
                result["checks"]["visual_viewpoints"] = page.evaluate("""() => {
                  if(!window.__p || typeof window.__p.inspectorAnsicht!=='function') return {available:false,views:[]};
                  const out=[];
                  [17524,18549].forEach(id=>{for(let view=0;view<9;view++){try{out.push({buildingId:id,view:view,result:window.__p.inspectorAnsicht(id,view)});}catch(e){out.push({buildingId:id,view:view,error:String(e)});}}});
                  return {available:true,views:out,successful:out.filter(x=>x.result&&x.result.ok).length,failed:out.filter(x=>!x.result||!x.result.ok).length};
                }""")
                for target in [17524,18549]:
                    for view in range(9):
                        try:
                            page.evaluate("(args)=>window.__p.inspectorAnsicht(args.id,args.view)", {"id":target,"view":view})
                            page.wait_for_timeout(120)
                            shot = OUT / f"{name}-{result['profile']}-building-{target}-view-{view}.png"
                            page.screenshot(path=str(shot), full_page=False, timeout=30000, animations="disabled")
                        except Exception:
                            break
            else:
                result["checks"]["visual_viewpoints"] = {"available":False,"status":"only run on Chromium desktop"}

        else:
            result["checks"]["real_building_scan"] = {"skipped":True,"reason":"full real-data scan is performed once on Chromium desktop"}
            result["checks"]["real_building_scan_complete"] = True
            result["checks"]["facade_mesh_sample"] = {"skipped":True}
            result["checks"]["facade_mesh_sample_valid"] = True
            result["checks"]["legacy_live_geometry"] = {"skipped":True}
            result["checks"]["all_building_topology"] = {"skipped":True}
            result["checks"]["live_edge_incidence"] = {"skipped":True}
            result["checks"]["roof_tile_screening"] = {"skipped":True}
        # Observe a short animation window for actual frame progress.
        result["checks"]["raf"] = page.evaluate("""() => new Promise(resolve => {
          let n=0, t0=performance.now(); function tick(t){n++; if(n>=30 || t-t0>=30000) resolve({frames:n,durationMs:Math.round(t-t0),fps:Math.round(n*1000/(t-t0))}); else requestAnimationFrame(tick);} requestAnimationFrame(tick);
        })""")
        result["checks"]["memory"] = page.evaluate("""() => performance.memory ? {usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize,jsHeapSizeLimit:performance.memory.jsHeapSizeLimit} : {available:false,reason:'performance.memory is Chromium-specific'}""")
        result["checks"]["lod_and_scene"] = page.evaluate("""() => {
          const T=window.THREE, found={sceneCount:0,cameraCount:0,rendererCount:0,lodObjects:0,objectCount:0,meshCount:0,triangleCount:0,geometryCount:0,renderCalls:null,rendererMemory:null};
          if(!T) return found;
          const scenes=new Set(), cameras=new Set(), renderers=new Set();
          for(const key of Object.keys(window).slice(0,3000)) {
            try { const v=window[key]; if(v instanceof T.Scene) scenes.add(v); if(v && (v.isCamera || v instanceof T.Camera)) cameras.add(v); if(v && v.isWebGLRenderer) renderers.add(v); } catch(e) {}
          }
          found.sceneCount=scenes.size; found.cameraCount=cameras.size; found.rendererCount=renderers.size;
          scenes.forEach(scene=>scene.traverse(o=>{found.objectCount++;if(o.isMesh){found.meshCount++;const g=o.geometry;if(g){found.geometryCount++;const p=g.getAttribute&&g.getAttribute('position');if(p)found.triangleCount+=g.index?g.index.count/3:(p.count/3);}}if(T.LOD&&o instanceof T.LOD)found.lodObjects++;}));
          const renderer=renderers.values().next().value;
          if(renderer&&renderer.info){found.renderCalls=renderer.info.render.calls;found.rendererMemory=renderer.info.memory;}
          return found;
        }""")
        result["checks"]["camera_streaming_probe"] = page.evaluate("""async () => {
          const T=window.THREE; let camera=null, controls=null;
          for(const key of Object.keys(window).slice(0,3000)){try{const v=window[key];if(!camera&&v&&v.isCamera)camera=v;if(!controls&&v&&v.object&&v.object.isCamera&&typeof v.update==='function')controls=v;}catch(e){}}
          const canvas=document.querySelector('canvas');
          function snapshot(){let objects=0,lods=0,meshes=0;if(T){const scenes=new Set();for(const key of Object.keys(window).slice(0,3000)){try{const v=window[key];if(v instanceof T.Scene)scenes.add(v);}catch(e){}}scenes.forEach(s=>s.traverse(o=>{objects++;if(o.isMesh)meshes++;if(T.LOD&&o instanceof T.LOD)lods++;}));}return {objects:objects,meshes:meshes,lods:lods};}
          const before=camera?{x:camera.position.x,y:camera.position.y,z:camera.position.z}:null,sceneBefore=snapshot(),positions=[];
          for(let i=0;i<24;i++){if(canvas)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:i%2===0?-120:120,bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,20));if(camera)positions.push([camera.position.x,camera.position.y,camera.position.z]);}
          const after=camera?{x:camera.position.x,y:camera.position.y,z:camera.position.z}:null,sceneAfter=snapshot();
          const distinct=new Set(positions.map(p=>p.map(v=>Math.round(v*1000)/1000).join(',')));
          return {cameraFound:!!camera,controlsFound:!!controls,wheelEvents:24,cameraChanged:!!(before&&after&&(before.x!==after.x||before.y!==after.y||before.z!==after.z)),distinctCameraPositions:distinct.size,sceneBefore:sceneBefore,sceneAfter:sceneAfter,streamingEvidence:'24 alternating camera-wheel events; scene/LOD object counts sampled; tile residency events are not instrumented'};
        }""")
        # Touch profile: exercise touch-capable event path on the 3D canvas.
        if mobile:
            box = canvas.bounding_box()
            page.touchscreen.tap(box["x"] + box["width"] * .5, box["y"] + box["height"] * .5)
            result["checks"]["touch_enabled"] = page.evaluate("'ontouchstart' in window || navigator.maxTouchPoints > 0")
        screenshot = OUT / f"{name}-{result['profile']}.png"
        page.screenshot(path=str(screenshot), full_page=False, timeout=30000, animations="disabled")
        result["checks"]["screenshot"] = str(screenshot.relative_to(ROOT))
        result["checks"]["page_crashed"] = False
        full_audit_ok = skip_audit or (result["checks"]["automatic_audit_completed"] and result["checks"]["real_building_scan_complete"] and result["checks"]["facade_mesh_sample_valid"] and result["checks"]["legacy_live_geometry"].get("available") and result["checks"]["legacy_live_geometry"].get("gepruefteGebaeude",0)>0 and result["checks"]["all_building_topology"].get("gepruefteGebaeude")==21573 and result["checks"]["live_edge_incidence"].get("available"))
        result["status"] = "passed" if response and response.status == 200 and result["checks"]["canvas_visible"] and result["checks"]["webgl"].get("available") and full_audit_ok and not result["pageErrors"] and not result["consoleErrors"] else "failed"
        context.close()
    except Exception as exc:
        result["error"] = str(exc)
        result["traceback"] = traceback.format_exc(limit=3)
        if page:
            try:
                if "startup_diagnostics" not in result["checks"]:
                    result["checks"]["startup_diagnostics"] = page.evaluate("""() => {
                      const c=document.querySelector('canvas'), s=e=>{if(!e)return null;const x=getComputedStyle(e),b=e.getBoundingClientRect();return {
                        display:x.display,visibility:x.visibility,opacity:x.opacity,
                        width:Math.round(b.width),height:Math.round(b.height),position:x.position
                      };};
                      return {
                        readyState:document.readyState,step:window.__schritt||null,
                        visibleStep:document.querySelector('#aufbau_schritt')?.textContent||null,
                        webgl:window.__webgl||null,canvas:s(c),stage:s(c?.parentElement),
                        wrapper:s(document.querySelector('.huelle')),title:document.title,
                        heap:performance.memory?{
                          usedMB:Math.round(performance.memory.usedJSHeapSize/1048576),
                          totalMB:Math.round(performance.memory.totalJSHeapSize/1048576),
                          limitMB:Math.round(performance.memory.jsHeapSizeLimit/1048576)
                        }:null,
                        canvasTag:c?c.tagName:null,startupReady:window.__startupReady===true,
                        startupReadyAt:window.__startupReadyAt||null,forestStatus:window.__waldStatus||null,
                        startupSteps:window.__startupSteps||[]
                      };
                    }""")
            except Exception as diagnostic_error:
                result["checks"]["startup_diagnostics_error"] = str(diagnostic_error)
            try:
                diagnostic_shot = OUT / f"{name}-{result['profile']}-startup-failure.png"
                page.screenshot(path=str(diagnostic_shot), full_page=False, timeout=30000, animations="disabled")
                result["checks"]["failure_screenshot"] = str(diagnostic_shot.relative_to(ROOT))
            except Exception as screenshot_error:
                result["checks"]["failure_screenshot_error"] = str(screenshot_error)
        if "ERR_BLOCKED_BY_ADMINISTRATOR" in str(exc):
            result["status"] = "blocked_by_admin_policy"
        elif "Executable doesn't exist" in str(exc):
            result["status"] = "not_installed"
    finally:
        if browser:
            try: browser.close()
            except Exception: pass
    return result

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--browsers", default="chromium,firefox,webkit")
    parser.add_argument("--mobile", action="store_true", help="also run smartphone-touch profile")
    parser.add_argument("--tablet", action="store_true", help="also run tablet-touch profile")
    parser.add_argument("--report", default=str(OUT / "browser-matrix.json"))
    args = parser.parse_args()
    server, url = start_server()
    http_probe = {"status": None, "content_type": None}
    try:
        with urlopen(url, timeout=5) as response:
            http_probe = {"status": response.status, "content_type": response.headers.get("Content-Type")}
    except Exception as exc:
        http_probe = {"error": str(exc)}
    report = {"project":"Kanton Zug 3D", "version":146, "startedAt":datetime.now(timezone.utc).isoformat(), "baseUrl":url, "httpServerProbe":http_probe, "results":[]}
    try:
        with sync_playwright() as p:
            for name in [x.strip() for x in args.browsers.split(",") if x.strip()]:
                bt = getattr(p, name)
                primary = (name == "chromium")
                report["results"].append(run_case(bt, name, url, False, skip_audit=not primary))
                if name == "chromium":
                    if args.mobile:
                        report["results"].append(run_case(bt, name, url, mobile=True, skip_audit=True))
                    if args.tablet:
                        report["results"].append(run_case(bt, name, url, tablet=True, skip_audit=True))
    finally:
        server.shutdown()
    report["completedAt"] = datetime.now(timezone.utc).isoformat()
    report["summary"] = {"total":len(report["results"]), "passed":sum(x["status"]=="passed" for x in report["results"]), "blocked":sum(x["status"]=="blocked_by_admin_policy" for x in report["results"]), "notInstalled":sum(x["status"]=="not_installed" for x in report["results"]), "failed":sum(x["status"]=="failed" for x in report["results"])}
    Path(args.report).parent.mkdir(parents=True, exist_ok=True)
    report_path = Path(args.report)
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    csv_path = report_path.with_suffix(".csv")
    fields = ["browser","profile","status","startup_ms","fps","js_heap_used","scan_total","scan_invalid","scan_not_assessed","source_mutated","facade_candidates","facade_valid_meshes","lod_objects","scene_objects","camera_changed_after_wheel","live_mesh_buildings","live_mesh_open_edges","live_mesh_nonmanifold","topology_buildings","topology_flagged","roof_tiles_loaded","roof_buildings_checked","runtime_fps","renderer_triangles","renderer_geometries","renderer_textures","visual_views_ok","error"]
    with csv_path.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, delimiter=";")
        writer.writeheader()
        for item in report["results"]:
            checks = item.get("checks", {})
            scan = checks.get("real_building_scan", {})
            facade = checks.get("facade_mesh_sample", {})
            lod = checks.get("lod_and_scene", {})
            camera = checks.get("camera_streaming_probe", {})
            writer.writerow({"browser":item.get("browser"),"profile":item.get("profile"),"status":item.get("status"),"startup_ms":checks.get("startup_ms"),"fps":(checks.get("raf") or {}).get("fps"),"js_heap_used":(checks.get("memory") or {}).get("usedJSHeapSize"),"scan_total":scan.get("scanned"),"scan_invalid":scan.get("invalid"),"scan_not_assessed":scan.get("notAssessed"),"source_mutated":scan.get("sourceMutated"),"facade_candidates":facade.get("facadeCandidates"),"facade_valid_meshes":facade.get("validMeshes"),"lod_objects":lod.get("lodObjects"),"scene_objects":lod.get("objectCount"),"camera_changed_after_wheel":camera.get("cameraChanged"),"live_mesh_buildings":(checks.get("legacy_live_geometry") or {}).get("gepruefteGebaeude"),"live_mesh_open_edges":(checks.get("legacy_live_geometry") or {}).get("offeneKantenGesamt"),"live_mesh_nonmanifold":(checks.get("legacy_live_geometry") or {}).get("nichtMannigfaltigeKantenGesamt"),"topology_buildings":(checks.get("all_building_topology") or {}).get("gepruefteGebaeude"),"topology_flagged":(checks.get("all_building_topology") or {}).get("auffaelligeGebaeude"),"roof_tiles_loaded":(checks.get("roof_tile_screening") or {}).get("geladeneDachkacheln"),"roof_buildings_checked":(checks.get("roof_tile_screening") or {}).get("gepruefteGebaeude"),"runtime_fps":((checks.get("runtime_system") or {}).get("fps") or {}).get("bilderProS"),"renderer_triangles":((checks.get("runtime_system") or {}).get("renderer") or {}).get("triangles"),"renderer_geometries":((checks.get("runtime_system") or {}).get("renderer") or {}).get("geometries"),"renderer_textures":((checks.get("runtime_system") or {}).get("renderer") or {}).get("textures"),"visual_views_ok":(checks.get("visual_viewpoints") or {}).get("successful"),"error":item.get("error","")})
    def esc(value): return html_lib.escape(str(value if value is not None else "—"))
    table_rows = []
    for item in report["results"]:
        checks=item.get("checks",{}); scan=checks.get("real_building_scan",{}); lod=checks.get("lod_and_scene",{})
        mesh=checks.get("legacy_live_geometry",{}); topology=checks.get("all_building_topology",{}); roof=checks.get("roof_tile_screening",{}); visual=checks.get("visual_viewpoints",{}); runtime=checks.get("runtime_system",{})
        table_rows.append("<tr>"+"".join("<td>"+esc(v)+"</td>" for v in [item.get("browser"),item.get("profile"),item.get("status"),checks.get("startup_ms"),(checks.get("raf") or {}).get("fps"),((runtime.get("fps") or {}).get("bilderProS")),scan.get("scanned"),scan.get("invalid"),scan.get("notAssessed"),mesh.get("offeneKantenGesamt"),mesh.get("nichtMannigfaltigeKantenGesamt"),topology.get("gepruefteGebaeude"),roof.get("geladeneDachkacheln"),lod.get("lodObjects"),visual.get("successful"),item.get("error","")])+"</tr>")
    html_doc = """<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kanton Zug 3D – V146 Browserbericht</title><style>body{font:14px system-ui;margin:2rem;background:#f5f6f8;color:#17202a}main{max-width:1200px;margin:auto}table{border-collapse:collapse;width:100%;background:white}th,td{padding:9px;border:1px solid #ccd2d9;text-align:left}th{background:#e8edf2}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:white;padding:1rem}</style><main><h1>Kanton Zug 3D – Browser- und Performancebericht</h1><p>Version """+esc(report["version"])+""" · """+esc(report["startedAt"])+""" bis """+esc(report["completedAt"])+"""</p><h2>Zusammenfassung</h2><pre>"""+esc(json.dumps(report["summary"],ensure_ascii=False,indent=2))+"""</pre><h2>Browserprofile</h2><table><thead><tr><th>Browser</th><th>Profil</th><th>Status</th><th>Start ms</th><th>RAF FPS</th><th>Runtime FPS</th><th>Scan</th><th>Ungültig</th><th>Nicht bewertet</th><th>Wand offene Kanten</th><th>Wand Non-Manifold</th><th>Grundriss geprüft</th><th>Dachkacheln</th><th>LOD</th><th>Ansichten OK</th><th>Fehler</th></tr></thead><tbody>"""+ "".join(table_rows)+"""</tbody></table><h2>Hinweise</h2><p>Smartphone- und Tabletprofile sind emulierte Playwright-Profile. FPS-Werte aus headless CI sind keine Messung physischer Geräte. RAM wird nur ausgewiesen, wenn der Browser eine entsprechende API bereitstellt. LOD-Zählung und Kamera-Wheel-Probe sind Diagnosehinweise, kein Beweis für korrektes Kachel-Streaming.</p></main></html>"""
    html_path = report_path.with_suffix(".html")
    html_path.write_text(html_doc, encoding="utf-8")
    print(json.dumps({**report["summary"],"json":str(report_path),"csv":str(csv_path),"html":str(html_path)}, ensure_ascii=False))
    for r in report["results"]: print(f"{r['browser']:8} {r['profile']:12} {r['status']}: {r.get('error','')}")
    return 0 if report["summary"]["passed"] == report["summary"]["total"] and report["summary"]["total"] else 2

if __name__ == "__main__":
    sys.exit(main())
