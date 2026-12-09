#!/usr/bin/env python3
"""Playwright browser/device smoke tests for Kanton Zug 3D V145.
Runs against a local HTTP server. Does not alter project data.
"""
from __future__ import annotations
import argparse, json, os, socket, subprocess, sys, threading, time, traceback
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

def run_case(browser_type, name, url, mobile=False, tablet=False):
    profile = "mobile-touch" if mobile else ("tablet-touch" if tablet else "desktop")
    result = {"browser": name, "profile": profile, "status": "failed", "checks": {}, "consoleErrors": [], "pageErrors": [], "failedRequests": []}
    browser = None
    try:
        launch_args = ["--no-sandbox", "--disable-dev-shm-usage"] if name == "chromium" else []
        if name == "chromium":
            launch_args += ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader"]
        launch_options = {"headless": True, "args": launch_args, "timeout": 20000}
        if name == "chromium" and os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"):
            launch_options["executable_path"] = os.environ["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"]
        browser = browser_type.launch(**launch_options)
        if mobile or tablet:
            viewport = {"width": 390, "height": 844} if mobile else {"width": 820, "height": 1180}
            device = {"viewport": viewport, "device_scale_factor": 2, "is_mobile": mobile, "has_touch": True}
            context = browser.new_context(**device)
        else:
            context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = context.new_page()
        page.on("console", lambda msg: result["consoleErrors"].append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda exc: result["pageErrors"].append(str(exc)))
        page.on("crash", lambda: result.update({"status":"failed", "pageCrashed":True}))
        page.on("requestfailed", lambda req: result["failedRequests"].append({"url": req.url, "error": req.failure}))
        started = time.perf_counter()
        response = page.goto(url, wait_until="domcontentloaded", timeout=120000)
        result["checks"]["http_status"] = response.status if response else None
        result["checks"]["title"] = page.title()
        page.wait_for_selector("canvas#bild", timeout=60000)
        page.wait_for_function("window.__schritt === 'fertig'", timeout=300000)
        result["checks"]["startup_ms"] = round((time.perf_counter() - started) * 1000, 1)
        canvas = page.locator("canvas#bild")
        result["checks"]["canvas_box"] = canvas.bounding_box()
        result["checks"]["canvas_visible"] = canvas.is_visible()
        result["checks"]["webgl"] = page.evaluate("""() => {
          const c=document.querySelector('#bild'); let gl=null, kind=null;
          for (const k of ['webgl2','webgl','experimental-webgl']) { try { gl=c.getContext(k); if(gl){kind=k;break;} } catch(e){} }
          return gl ? {available:true,context:kind,version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),vendor:gl.getParameter(gl.VENDOR)} : {available:false};
        }""")
        result["checks"]["startup_step"] = page.locator("#aufbau_schritt").inner_text()
        page.wait_for_selector("#zug-new-engine-panel", timeout=30000)
        result["checks"]["diagnostic_panel"] = page.locator("#zug-new-engine-panel").is_visible()
        # Wait for the automatic audit panel to settle, but don't mask app failures with an infinite wait.
        try:
            page.wait_for_function("document.querySelector('#zug-new-engine-panel [aria-live]')?.textContent.toLowerCase().includes('scan abgeschlossen')", timeout=180000)
            result["checks"]["automatic_audit_completed"] = True
        except Exception:
            result["checks"]["automatic_audit_completed"] = False
            result["checks"]["audit_status"] = page.locator("#zug-new-engine-panel [aria-live]").inner_text() if page.locator("#zug-new-engine-panel [aria-live]").count() else "missing"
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
        # Observe a short animation window for actual frame progress.
        result["checks"]["raf"] = page.evaluate("""() => new Promise(resolve => {
          let n=0, t0=performance.now(); function tick(t){n++; if(n>=60) resolve({frames:n,durationMs:Math.round(t-t0),fps:Math.round(n*1000/(t-t0))}); else requestAnimationFrame(tick);} requestAnimationFrame(tick);
        })""")
        result["checks"]["memory"] = page.evaluate("""() => performance.memory ? {usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize,jsHeapSizeLimit:performance.memory.jsHeapSizeLimit} : null""")
        # Touch profile: exercise touch-capable event path on the 3D canvas.
        if mobile:
            box = canvas.bounding_box()
            page.touchscreen.tap(box["x"] + box["width"] * .5, box["y"] + box["height"] * .5)
            result["checks"]["touch_enabled"] = page.evaluate("'ontouchstart' in window || navigator.maxTouchPoints > 0")
        screenshot = OUT / f"{name}-{result['profile']}.png"
        page.screenshot(path=str(screenshot), full_page=False)
        result["checks"]["screenshot"] = str(screenshot.relative_to(ROOT))
        result["checks"]["page_crashed"] = False
        result["status"] = "passed" if response and response.status == 200 and result["checks"]["canvas_visible"] and result["checks"]["webgl"].get("available") and result["checks"]["automatic_audit_completed"] and result["checks"]["real_building_scan_complete"] and result["checks"]["facade_mesh_sample_valid"] and not result["pageErrors"] and not result["consoleErrors"] else "failed"
        context.close()
    except Exception as exc:
        result["error"] = str(exc)
        result["traceback"] = traceback.format_exc(limit=3)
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
    report = {"project":"Kanton Zug 3D", "version":145, "startedAt":datetime.now(timezone.utc).isoformat(), "baseUrl":url, "httpServerProbe":http_probe, "results":[]}
    try:
        with sync_playwright() as p:
            for name in [x.strip() for x in args.browsers.split(",") if x.strip()]:
                bt = getattr(p, name)
                report["results"].append(run_case(bt, name, url, False))
                if name == "chromium":
                    if args.mobile:
                        report["results"].append(run_case(bt, name, url, mobile=True))
                    if args.tablet:
                        report["results"].append(run_case(bt, name, url, tablet=True))
    finally:
        server.shutdown()
    report["completedAt"] = datetime.now(timezone.utc).isoformat()
    report["summary"] = {"total":len(report["results"]), "passed":sum(x["status"]=="passed" for x in report["results"]), "blocked":sum(x["status"]=="blocked_by_admin_policy" for x in report["results"]), "notInstalled":sum(x["status"]=="not_installed" for x in report["results"]), "failed":sum(x["status"]=="failed" for x in report["results"])}
    Path(args.report).parent.mkdir(parents=True, exist_ok=True)
    Path(args.report).write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False))
    for r in report["results"]: print(f"{r['browser']:8} {r['profile']:12} {r['status']}: {r.get('error','')}")
    return 0 if report["summary"]["passed"] == report["summary"]["total"] and report["summary"]["total"] else 2

if __name__ == "__main__":
    sys.exit(main())
