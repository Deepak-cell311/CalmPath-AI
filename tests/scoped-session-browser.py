"""Optional Playwright check of local production UI using mocked HTTP responses.
Build with NEXT_PUBLIC_API_URL=http://127.0.0.1:3127 and run on port 3126.
No network to external services is allowed. Requires Python Playwright + Chromium.
"""
import base64
import hashlib
import hmac
import json
import os
import time
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:3126"
API = "http://127.0.0.1:3127"
payload = base64.urlsafe_b64encode(json.dumps({"sub": "fictional-browser-user", "exp": int(time.time()) + 3600}).encode()).decode().rstrip("=")
signature = base64.urlsafe_b64encode(hmac.new(b"fictional-browser-test-only", ("calmpath-v1." + payload).encode(), hashlib.sha256).digest()).decode().rstrip("=")
TOKEN = f"v1.{payload}.{signature}"

def exercise(browser, role, path=None):
    context = browser.new_context(viewport={"width": 1200, "height": 800})
    ctx_state = {"patient_status": 200, "delete_status": 204, "calls": []}

    def mock(route):
        req = route.request
        if req.url.startswith(BASE + "/"):
            return route.continue_()
        if not req.url.startswith(API + "/"):
            return route.abort()
        path = req.url[len(API):]
        cors = {"access-control-allow-origin": BASE, "access-control-allow-credentials": "true",
                "access-control-allow-headers": "authorization,content-type",
                "access-control-allow-methods": "GET,DELETE,OPTIONS"}
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=cors)
        supplied = req.headers.get("authorization")
        ctx_state["calls"].append((req.method, path, supplied == "Bearer " + TOKEN))
        status, data = 404, {"error": "mock endpoint not present"}
        if path == "/api/auth/user-token":
            status, data = 200, {"id": "fictional", "accountType": role, "firstName": "Demo", "lastName": "User", "facilityId": "fixture-facility"}
        elif path == "/api/patients":
            status = ctx_state["patient_status"]
            data = [{"id": 1, "firstName": "Fictional", "lastName": "Patient", "status": "ok"},
                    {"id": 2, "firstName": "Other", "lastName": "Fixture", "status": "good"}] if status == 200 else {"error": "denied"}
        elif path == "/api/user/patient":
            status, data = 200, {"patientId": 8}
        elif path == "/api/patients/8/reminders":
            status, data = 200, [{"id": 17, "message": "Fictional reminder one", "scheduledTime": "2099-01-01T12:00:00Z", "isActive": True, "isCompleted": False},
                                 {"id": 19, "message": "Fictional reminder two", "scheduledTime": "2099-01-01T12:00:00Z", "isActive": True, "isCompleted": False}]
        elif path == "/api/patients/8/medications":
            status, data = 200, []
        elif path == "/api/patients/8/dashboard-overview":
            status, data = 200, {"todaySessions": {"count": 0, "sessions": []}, "memoryPhotos": {"count": 0, "photos": []}, "recentActivity": []}
        elif path == "/api/family/memoryPhotos":
            status, data = 200, {"data": []}
        elif path.startswith("/api/reminders/") and req.method == "DELETE":
            status, data = ctx_state["delete_status"], {"error": "denied"}
        # Force actual bearer checks on every mocked protected endpoint above.
        if status != 404 and supplied != "Bearer " + TOKEN:
            status, data = 401, {"error": "missing signed token"}
        if status == 204:
            route.fulfill(status=status, headers=cors)
        else:
            route.fulfill(status=status, headers=cors, json=data)

    context.route("**/*", mock)
    page = context.new_page()
    path = path or ("/dashboard" if role == "Facility Staff" else "/family-dashboard")
    page.add_init_script("if (location.pathname === " + json.dumps(path) + ") localStorage.setItem('authToken', " + json.dumps(TOKEN) + ");")
    page.goto(BASE + path, wait_until="domcontentloaded")

    if path == "/dashboard/patients":
        expect(page.get_by_text("Fictional Patient", exact=True)).to_be_visible(timeout=15000)
        expect(page.get_by_text("Total Patients").locator("..").get_by_text("2", exact=True)).to_be_visible()
        assert ("GET", "/api/patients", True) in ctx_state["calls"]
        assert not any(path.startswith("/api/patients?") for _, path, _ in ctx_state["calls"])
        print("PASS patient management: signed list without identity query, facility records not client-filtered", flush=True)
        ctx_state["patient_status"] = 403
        page.reload(wait_until="domcontentloaded")
        expect(page.get_by_role("alert").filter(has_text="Patient records could not be loaded")).to_be_visible(timeout=15000)
        expect(page.get_by_text("Fictional Patient", exact=True)).not_to_be_visible()
        print("PASS patient management: denied list is unavailable rather than misleading empty result", flush=True)
    elif role == "Facility Staff":
        expect(page.get_by_text("Patients with OK/Good Status")).to_be_visible(timeout=15000)
        expect(page.get_by_text("Fictional Patient", exact=True).first).to_be_visible(timeout=15000)
        expect(page.get_by_text("Invited family-member accounts", exact=False)).to_be_visible()
        assert ("GET", "/api/patients", True) in ctx_state["calls"]
        assert not any("analytics/status-counts" in path or "facility/members" in path for _, path, _ in ctx_state["calls"])
        assert page.get_by_text("Patients with OK/Good Status").locator("..").get_by_text("2", exact=True).is_visible()
        print("PASS dashboard: signed protected UI loaded scoped patient records and accurate count", flush=True)
        ctx_state["patient_status"] = 403
        page.get_by_role("button", name="Refresh").click()
        expect(page.get_by_role("alert").filter(has_text="Patient records could not be loaded")).to_contain_text("Patient records could not be loaded")
        expect(page.get_by_text("Fictional Patient", exact=True).first).not_to_be_visible()
        assert page.evaluate("localStorage.getItem('authToken')") == TOKEN
        print("PASS dashboard: 403 hides records and leaves valid token", flush=True)
        ctx_state["patient_status"] = 401
        page.get_by_role("button", name="Refresh").click()
        page.wait_for_url("**/auth/login")
        assert page.evaluate("localStorage.getItem('authToken')") is None
        print("PASS dashboard: 401 clears token and redirects to login", flush=True)
    else:
        page.get_by_role("tab", name="Reminders").click(timeout=15000)
        expect(page.get_by_text("Fictional reminder one", exact=True)).to_be_visible(timeout=15000)
        assert ("GET", "/api/patients/8/reminders", True) in ctx_state["calls"]
        page.get_by_text("Fictional reminder one", exact=True).locator("../..").get_by_role("button").click()
        expect(page.get_by_text("Fictional reminder one", exact=True)).not_to_be_visible()
        assert ("DELETE", "/api/reminders/17", True) in ctx_state["calls"]
        print("PASS family: signed reminder read and successful signed delete updates list", flush=True)
        ctx_state["delete_status"] = 401
        page.get_by_text("Fictional reminder two", exact=True).locator("../..").get_by_role("button").click()
        page.wait_for_url("**/auth/login")
        assert page.evaluate("localStorage.getItem('authToken')") is None
        assert ("DELETE", "/api/reminders/19", True) in ctx_state["calls"]
        print("PASS family: signed delete 401 clears token and redirects", flush=True)
    context.close()

with sync_playwright() as pw:
    args = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if os.environ.get("QA_CHROMIUM_PATH"):
        args["executable_path"] = os.environ["QA_CHROMIUM_PATH"]
    browser = pw.chromium.launch(**args)
    try:
        exercise(browser, "Facility Staff")
        exercise(browser, "Facility Staff", "/dashboard/patients")
        exercise(browser, "Family Member")
    finally:
        browser.close()
