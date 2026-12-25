"""Pruebas en navegador. Servir la raíz del repositorio en el puerto 8765. No envía nada al servidor real."""
from playwright.sync_api import sync_playwright
from urllib.parse import unquote
import json, os
url = os.getenv("SITE_TEST_URL", "http://127.0.0.1:8765/")
calls = []

def fake(route):
    calls.append((route.request.url, route.request.post_data))
    route.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}, body="[]")

with sync_playwright() as p:
    browser = p.chromium.launch()
    for size in [(1280, 800), (768, 1024), (390, 844), (320, 700)]:
        page = browser.new_page(viewport={"width": size[0], "height": size[1]})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.route("https://*.supabase.co/**", fake)
        assert page.goto(url).ok
        for path in ["", "datos/", "privacidad.html", "aires-acondicionados-babahoyo/", "refrigeradoras-babahoyo/", "computadoras-babahoyo/", "portafolio-babahoyo/", "?equipo=refri"]:
            page.goto(url + path)
            for image in page.locator("img:visible").all():
                image.scroll_into_view_if_needed()
                assert image.evaluate("i=>i.decode().then(()=>i.naturalWidth>0)"), image.get_attribute("src")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), path
            assert page.locator("h1").count() == 1
        page.goto(url)
        # preventDefault en fotos
        assert page.evaluate("!document.querySelector('.cmp img').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))")
        for tab in ["aire", "refri", "compu"]:
            page.click(f".eq [data-t={tab}]")
            for chip in page.locator(".chips button").all():
                chip.click()
                assert page.locator(".fa article:visible").count() == 1
                assert page.locator(".fa article:visible").get_attribute("data-n") == chip.text_content()
        page.click(".pl label:has-text('Mantenimiento de split')")
        page.click(".pl label:has-text('Carga de gas')")
        assert page.text_content("#total") == "Desde $60"
        page.click(".pl label:has-text('Vitrina')")
        assert page.text_content("#total") == "Desde $60 + revisión"
        sent = unquote(page.get_attribute("#enviar", "href"))
        assert "Mantenimiento de split ($25)" in sent and "Carga de gas refrigerante (desde $35)" in sent and "593997982699" in sent
        page.click("#visita")
        assert page.input_value("#equipo") == "Otro" and "Vitrina" in page.input_value("#mensaje")
        page.click("#submit")
        assert page.text_content("#result") == ""
        page.fill("#nombre", "Prueba"); page.fill("#telefono", "0991234567"); page.fill("#sector", "Centro"); page.check("#consent")
        page.click("#submit")
        assert "soy Prueba" in unquote(page.get_attribute("#result a", "href"))
        page.wait_for_timeout(100)
        page.fill("#fecha", "2030-01-06"); page.click("#submit")  # domingo
        assert not any("frost_visita" in u for u, _ in calls)
        page.fill("#fecha", "2030-01-07"); page.click("#submit")
        page.wait_for_selector("text=Recibí tu solicitud")
        body = json.loads([d for u, d in calls if "frost_visita" in u][-1])
        assert body["f"] == "2030-01-07" and body["h"] == "08:00" and body["acepto"] is True and body["t"] == "0991234567"
        calls.clear()
        page.goto("about:blank"); page.goto(url + "#panel"); page.wait_for_url("**/gestion.html#panel")
        page.wait_for_selector("#gestion[open] #clave")
        page.click("#cerrar"); page.click("#abrir"); page.wait_for_selector("#gestion[open]")
        page.goto("about:blank"); page.goto(url + "#access_token=x&type=recovery"); page.wait_for_url("**/gestion.html#access_token**")
        assert not errors, errors
        print(size, "PASÓ")
        page.close()
    browser.close()
