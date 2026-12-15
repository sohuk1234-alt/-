"""Exercise real UI on fresh loopback servers; never accept a remote target."""
import argparse
from contextlib import ExitStack
import os
import re
from pathlib import Path
import sys
import subprocess
import threading
from time import perf_counter

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from serve import SITE, StudioHandler, server

RECENT = "knowledge-studio-recent-v1"
PARL = "parliament-final-v1"
PREF = "parliament-reading-v3"
NK = "nk-final-exam-workspace-v1"
US = "us-imprint-v1"
SEA = "sea-imprint-v1"
PARTIES = "political-parties-imprint-v1"
SEED = {
    PARL: {"5-1": "known", "7-3": "missed"},
    PREF: {"size": "20", "highlight": "bold", "font": "serif", "theme": "light"},
    NK: {"version": 1, "records": {"NK-W08-001": {"status": "wrong", "attempts": 2, "misses": 1, "last": 100}},
         "settings": {"size": "18"}, "exam": None},
    US: {"week": 9, "mode": 30, "checks": {"q1": True}, "notes": {"9": "가상 미국 메모"}, "guideNotes": {"q1": "가상 답안"}},
    SEA: {"w9q0": True, "w9": "가상 동남아 메모"},
    PARTIES: {"mode": 4, "answers": {"functions-0": "가상 정당 답안"}, "done": {"functions-0": True}},
    RECENT: {"course": "parliament", "loc": "7", "label": "가상 기록", "target": "7-3", "time": 100},
}
SAMPLES = {
    "parliament": ("입법생산성의 대표적", "7-3", "#card-7-3"),
    "inter-korean": ("통일의 필요성을 당위론", "NK-W08-001", '[data-id="NK-W08-001"]'),
    "parties": ("정당의 구별 기준", "fact-0", "#functions dl > div"),
    "sea": ("수입대체산업화", "sea-1", "#w9 .keyword"),
    "american": ("Bicameral legislature", "key-0", "#section-2 .chip"),
}


class QuietHandler(StudioHandler):
    def log_message(self, format, *args):
        pass


def start_server(stack):
    httpd = server(0, QuietHandler)
    stack.callback(httpd.server_close)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    stack.callback(httpd.shutdown)
    return f"http://127.0.0.1:{httpd.server_port}"


def saved(page, key):
    return page.evaluate("key => JSON.parse(localStorage.getItem(key))", key)


def expect_seed(page, key):
    assert saved(page, key) == SEED[key], key


def home(page, origin):
    page.goto(origin + "/-/")
    expect(page.locator("a.course")).to_have_count(5)


def search(page, origin, course):
    term, target, selector = SAMPLES[course]
    home(page, origin)
    page.locator("#studio-course").select_option(course)
    page.locator("#studio-search").fill(term)
    link = page.locator(f'#search-results a[href*="target={target}&"]').first
    if not link.count():
        raise AssertionError(f"Search missing {course}/{target}")
    link.focus()
    page.keyboard.press("Enter")
    jump = page.locator(".studio-jump-target")
    expect(jump).to_be_focused()
    assert jump.evaluate("(el, selector) => el.matches(selector)", selector), course
    expect(jump).to_contain_text(term)
    assert saved(page, RECENT)["target"] == target
    return jump


def navigation(page, origin, courses):
    home(page, origin)
    for link in page.locator("link[rel=stylesheet]").all():
        assert link.evaluate("e => !!e.sheet")
    assert page.locator("img").count() == 5
    for image in page.locator("img").all():
        image.scroll_into_view_if_needed()
        expect(image).to_have_js_property("complete", True)
        assert image.evaluate("e => e.naturalWidth > 0")
    for course in courses:
        search(page, origin, course)
        page.locator("a.studio-back,a.studio-return").first.click()
        resume = page.locator("#recent-link")
        expect(resume).to_have_attribute("href", re.compile("target=" + SAMPLES[course][1]))
        resume.click()
        expect(page.locator(".studio-jump-target")).to_be_focused()
        expect(page.locator(".studio-jump-target")).to_contain_text(SAMPLES[course][0])
        assert page.evaluate("Array.from(document.querySelectorAll('link[rel=stylesheet]')).every(e=>!!e.sheet)")
        print("search, focus, recent return and resume:", course, flush=True)


def records(page, origin, courses):
    path = origin + "/-/" + SITE + "/"
    for course in courses:
        if course == "parliament":
            page.goto(path + "parliament/?loc=7")
            expect(page.locator("#readingSize")).to_have_value("20")
            page.locator('[data-mode="missed"]').click()
            expect(page.locator("#card-7-3")).to_be_visible()
            page.locator('[data-mode="recall"]').click()
            page.locator('[data-act="reveal"]').click()
            expect(page.locator(".flash .answer")).to_be_visible()
            page.locator('[data-mode="blank"]').click()
            expect(page.locator(".flash .blank").first).to_be_visible()
            page.locator('[data-mode="test"]').click()
            page.locator('[data-act="starttest"]').click()
            expect(page.locator("#timer")).to_be_visible()
            page.reload()
            expect_seed(page, PARL)
            expect_seed(page, PREF)
            page.locator('#card-7-3 [data-rate="known"]').click()
            page.reload()
            assert saved(page, PARL) == {"5-1": "known", "7-3": "known"}
        elif course == "inter-korean":
            page.goto(path + "inter-korean/?loc=8")
            page.locator('[data-mode="wrong"]').click()
            expect(page.locator('[data-id="NK-W08-001"]')).to_be_visible()
            page.locator('[data-mode="recall"]').click()
            page.locator('[data-act="reveal"]').first.click()
            expect(page.locator(".answer").first).to_be_visible()
            page.locator('[data-mode="study"]').click()
            page.locator('[data-id="NK-W08-001"] [data-act="wrong"]').click()
            page.reload()
            row = saved(page, NK)["records"]["NK-W08-001"]
            assert (row["status"], row["attempts"], row["misses"]) == ("wrong", 3, 2)
        elif course == "sea":
            page.goto(path + "sea/?loc=9")
            page.locator('[data-mode="1"]').click()
            expect(page.locator('[data-mode="1"]')).to_have_attribute("aria-pressed", "true")
            page.locator('[data-mode="30"]').click()
            expect(page.locator('[data-key="w9q0"]')).to_be_checked()
            memo = page.locator('[data-note="w9"]')
            expect(memo).to_have_value("가상 동남아 메모")
            memo.fill("새 가상 메모")
            page.reload()
            expect(memo).to_have_value("새 가상 메모")
            assert saved(page, SEA)["w9q0"] is True
        elif course == "parties":
            page.goto(path + "parties/?loc=functions")
            mode = page.locator("#mode")
            for value in ("1", "4"):
                mode.select_option(value)
                assert saved(page, PARTIES)["mode"] == int(value)
            memo = page.locator('[data-answer="functions-0"]')
            expect(memo).to_have_value("가상 정당 답안")
            expect(page.locator('[data-done="functions-0"]')).to_have_attribute("aria-pressed", "true")
            memo.fill("수정한 가상 답안")
            page.reload()
            expect(memo).to_have_value("수정한 가상 답안")
            assert saved(page, PARTIES)["done"] == SEED[PARTIES]["done"]
        elif course == "american":
            page.goto(path + "american/?loc=9")
            page.locator('[data-mode="1"]').click()
            page.locator('.modes [data-mode="30"]').click()
            memo = page.locator("#memo")
            expect(memo).to_have_value("가상 미국 메모")
            memo.fill("새 미국 메모")
            page.reload()
            expect(memo).to_have_value("새 미국 메모")
            for key in ("checks", "guideNotes"):
                assert saved(page, US)[key] == SEED[US][key]
        print("legacy record, mode, edit and reload:", course, flush=True)


def upgrade_and_lab(page, origin):
    # Serve the old HTML at exactly the same URL for the first half of an upgrade.
    from content import BASE, ROOT
    path = SITE + "/parliament/index.html"
    old = subprocess.check_output(["git", "show", f"{BASE}:{path}"], cwd=ROOT)
    route = "**/parliament/index.html*"
    page.route(route, lambda request: request.fulfill(body=old, content_type="text/html; charset=utf-8"))
    url = f"{origin}/-/{path}?loc=7&target=7-3"
    page.goto(url)
    page.locator('#card-7-3 [data-rate="missed"]').click()
    page.locator("#readingSize").select_option("22")
    page.locator("a.studio-back").click()
    expect(page.locator("#recent-link")).to_be_visible()
    snapshot = {key: saved(page, key) for key in (PARL, PREF, RECENT)}
    page.unroute(route)
    page.reload()
    assert saved(page, RECENT) == snapshot[RECENT]
    page.locator("#recent-link").click()
    expect(page.locator("#card-7-3")).to_be_focused()
    expect(page.locator("#card-7-3 .meta .missed")).to_be_visible()
    expect(page.locator("#readingSize")).to_have_value("22")
    expect(page.locator(".productivity-lab")).to_have_count(0)
    page.goto(url + "&lab=productivity")
    page.locator(".productivity-lab summary").focus()
    page.keyboard.press("Enter")
    frame = page.frame_locator(".productivity-lab iframe")
    expect(frame.locator("#rate")).to_have_text("40%")
    frame.get_by_role("button", name="발의만 두 배").click()
    expect(frame.locator("#rate")).to_have_text("20%")
    frame.get_by_role("button", name="가결도 10건 증가").click()
    expect(frame.locator("#rate")).to_have_text("30%")
    expect(frame.locator("#comparison")).to_contain_text("10%p")
    slider = frame.get_by_role("slider", name="발의 건수", exact=False)
    slider.focus()
    page.keyboard.press("Home")
    expect(frame.locator("#rate")).to_have_text("계산 불가")
    expect(frame.locator("#passed")).to_be_disabled()
    page.keyboard.press("ArrowRight")
    expect(frame.locator("#rate")).to_have_text("0%")
    frame.locator("#passed").focus()
    page.keyboard.press("End")
    expect(frame.locator("#rate")).to_have_text("100%")
    for key in (PARL, PREF):
        assert saved(page, key) == snapshot[key]
    page.set_viewport_size({"width": 390, "height": 844})
    expect(frame.locator("#formula")).to_be_visible()
    assert frame.locator("html").evaluate("el => el.scrollWidth <= el.clientWidth")
    page.locator(".productivity-lab a").click()
    expect(page.locator("h1")).to_contain_text("가결률")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.go_back()
    expect(page.locator("#card-7-3")).to_be_visible()
    for key in (PARL, PREF):
        assert saved(page, key) == snapshot[key]
    started = perf_counter()
    page.route(route, lambda request: request.fulfill(body=old, content_type="text/html; charset=utf-8"))
    page.goto(url + "&lab=productivity")
    expect(page.locator(".productivity-lab")).to_have_count(0)
    expect(page.locator("#card-7-3 .meta .missed")).to_be_visible()
    expect(page.locator("#readingSize")).to_have_value("22")
    for key in (PARL, PREF):
        assert saved(page, key) == snapshot[key]
    page.unroute(route)
    print(f"Local V4 rollback rehearsal and state check: {perf_counter() - started:.2f}s", flush=True)
    print("same-origin V4 upgrade, gated experiment, keyboard limits and mobile lab: passed", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--course", choices=SAMPLES)
    args = parser.parse_args()
    courses = [args.course] if args.course else list(SAMPLES)
    with ExitStack() as stack, sync_playwright() as pw:
        origin, other = start_server(stack), start_server(stack)
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE") or None)
        print("Chromium", browser.version, flush=True)
        context = browser.new_context(viewport={"width": 1280, "height": 850}, reduced_motion="reduce")
        errors = []
        context.on("page", lambda p: p.on("pageerror", lambda exc: errors.append(str(exc))))
        page = context.new_page()
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("response", lambda r: errors.append(f"{r.status}: {r.url[:170]}") if r.status >= 400 and r.url.startswith(origin) else None)
        page.set_default_timeout(6000)
        home(page, other)
        page.evaluate("([k,v])=>localStorage.setItem(k,v)", [PARL, "isolation-sentinel"])
        home(page, origin)
        assert page.evaluate("localStorage.length") == 0
        page.evaluate("data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem(k, JSON.stringify(v)))", SEED)
        page.reload()
        page.locator("#recent-link").click()
        expect(page.locator("#card-7-3")).to_be_focused()
        navigation(page, origin, courses)
        records(page, origin, courses)
        if "parliament" in courses:
            upgrade_and_lab(page, origin)
        page.set_viewport_size({"width": 390, "height": 844})
        for course in ["", *courses]:
            page.goto(f"{origin}/-/{SITE}/" + (course + "/" if course else ""))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"mobile overflow: {course}"
        home(page, other)
        assert page.evaluate("Object.keys(localStorage)") == [PARL]
        assert page.evaluate("key=>localStorage.getItem(key)", PARL) == "isolation-sentinel"
        assert not errors, errors
        print("mobile widths, assets, JavaScript and origin isolation: passed", flush=True)
        browser.close()


if __name__ == "__main__":
    main()
