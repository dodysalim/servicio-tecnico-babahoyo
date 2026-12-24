"""Local browser smoke tests. Serve the parent folder on port 8765."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv("SITE_TEST_URL","http://127.0.0.1:8765/servicio-tecnico-babahoyo/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    for size in [(1280,900),(390,844),(320,700)]:
        page=browser.new_page(viewport={"width":size[0],"height":size[1]})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        assert page.goto(url).ok
        page.locator("footer").scroll_into_view_if_needed()
        for image in page.locator("img").all():
            image.scroll_into_view_if_needed()
            image.evaluate("img=>img.complete||new Promise(r=>{img.onload=img.onerror=r})")
            assert image.evaluate("img=>img.complete && img.naturalWidth>0"),image.get_attribute("src")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator("h1").count()==1
        page.locator("[data-equipo='Laptop']").first.click()
        assert page.locator("#equipo").input_value()=="Laptop"
        page.locator("#nombre").fill("Prueba Técnica")
        page.locator("#telefono").fill("0000000000")
        page.locator("#sector").fill("Sector de prueba")
        page.locator("#mensaje").fill("Prueba local, no se envía")
        page.locator("#consent").check()
        # Stub backend calls to make browser tests deterministic and prevent sending real requests.
        if page.evaluate("Boolean(window.SITIO.endpoint)"):
            page.route("https://*.supabase.co/functions/v1/solicitud",lambda route:route.fulfill(status=201,content_type="application/json",body='{"code":"registered"}'))
        page.locator("#submit").click()
        page.locator("#result a").wait_for()
        assert page.locator("#result a").get_attribute("href").startswith("https://wa.me/593982744895?text=")
        assert not errors,errors
        print(size,"PASÓ")
        if size==(1280,900):
            page.goto(url);page.screenshot(path="/tmp/tecnico-desktop.png")
        page.close()
    browser.close()
