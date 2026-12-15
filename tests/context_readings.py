"""Validate registered reading routes against the actual imprint UI."""
from contextlib import ExitStack
import os
from playwright.sync_api import expect, sync_playwright
from browser import start_server, SITE

COURSES = {"american": range(9,16), "inter-korean": range(8,15)}

def main():
    with ExitStack() as stack, sync_playwright() as pw:
        origin = start_server(stack)
        base = origin + "/-/" + SITE + "/"
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE") or None)
        context = browser.new_context(viewport={"width":1280,"height":850}, reduced_motion="reduce")
        errors = []
        context.on("page", lambda p: p.on("pageerror", lambda e: errors.append(str(e))))
        context.on("response", lambda r: errors.append(str(r.status)+" "+r.url) if r.url.startswith(origin) and r.status >= 400 else None)
        page = context.new_page()
        page.set_default_timeout(8000)
        for course, weeks in COURSES.items():
            for n in weeks:
                source = base+course+"/imprint.html?loc="+str(n)
                dest = base+course+f"/readings/week-{n:02d}.html"
                page.goto(source)
                primary = page.locator("#context-reading-end .context-reading-main")
                secondary = page.locator("#context-reading-end .context-reading-new")
                expect(primary).to_be_visible()
                expect(primary).to_have_attribute("href", f"readings/week-{n:02d}.html")
                expect(secondary).to_have_attribute("target", "_blank")
                expect(secondary).to_have_attribute("rel", "noopener noreferrer")
                primary.click()
                expect(page).to_have_url(dest)
                expect(page.locator("#return-link")).to_have_count(1)
                assert page.locator("script[src$='party-reading-motion.js']").count() == 1
                page.locator("#return-link").click()
                expect(page).to_have_url(source+"#context-reading-end")
                expect(primary).to_be_visible()
                expect(primary).to_be_focused()
                if n == weeks.start:
                    with context.expect_page() as popup:
                        secondary.click()
                    opened = popup.value
                    expect(opened).to_have_url(dest)
                    opened.close()
                page.set_viewport_size({"width":390,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (course,n,"imprint mobile")
                page.goto(dest)
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (course,n,"reading mobile")
                page.set_viewport_size({"width":1280,"height":850})
                print(course,n,"primary, return, popup attributes, mobile: passed",flush=True)
        # The existing party links must remain registered on the same candidate.
        page.goto(base+"parties/index.html#nomination")
        expect(page.locator("a.party-reading-link")).to_have_count(18)
        assert not errors, errors
        browser.close()
        print("14 reading routes and nine existing party registrations passed",flush=True)

if __name__ == "__main__":
    main()
