# Saca las capturas de la página de Ayuda (ayuda/*.png) con la extensión ya compilada en dist/.
# Uso:  npm run build  y después  python -X utf8 scripts/capturas.py
# Corre en un Chrome de prueba aparte (perfil temporal): no toca tu Chrome ni tus datos.
import json, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
DIST = RAIZ / 'dist'
SALIDA = RAIZ / 'ayuda'
ID = 'elkhkkfhmncenfjodkmlkbgkglmioflk'
EXT = f'chrome-extension://{ID}'

DEMO = """<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Ejemplo</title>
<body style="font:16px/1.5 system-ui,sans-serif;background:#f3f2ef;margin:0;padding:40px">
<div style="background:#fff;border:1px solid #ddd;border-radius:10px;padding:16px 20px;width:640px">
<div style="font-weight:600;margin-bottom:8px">Mensaje nuevo</div>
<div id="campo" contenteditable="true" style="min-height:120px;border:1px solid #ccc;border-radius:8px;padding:10px 12px;padding-right:70px;outline:none">%s</div>
</div></body></html>"""

TEXTO = 'Hola Ruben, haber si mañana podemos ver la propuesta. Ayer fuí a la reunion y quedaron muy contentos.'

PLANTILLAS = {
    'folders': ['Ventas', 'Seguimiento'],
    'items': [
        {'id': 'a1', 'name': 'Primer contacto', 'folder': 'Ventas', 'subject': '',
         'body': '{{saludo}} {{nombre|amigo}}, ¿cómo estás?\n\nVi que estás como {{cargo}} en {{empresa}} y quería contarte algo que puede servirles.\n\nSaludos,\n{{mi nombre}}', 'created': 1, 'updated': 1},
        {'id': 'a2', 'name': 'Seguimiento a 3 días', 'folder': 'Seguimiento', 'subject': '',
         'body': 'Hola {{nombre|amigo}}, te escribo para retomar lo que hablamos. ¿Te parece que lo veamos el {{fecha +3 hábiles}}?', 'created': 2, 'updated': 2},
        {'id': 'a3', 'name': 'Gracias por conectar', 'folder': 'Ventas', 'subject': '',
         'body': '{{saludo}} {{nombre}}, gracias por aceptar la invitación. Quedo a disposición.', 'created': 3, 'updated': 3},
    ],
}


def caja(page, selector, pad=12):
    b = page.locator(selector).first.bounding_box()
    return {'x': max(b['x'] - pad, 0), 'y': max(b['y'] - pad, 0), 'width': b['width'] + 2 * pad, 'height': b['height'] + 2 * pad}


def palabra(page, word):
    # Centro de la palabra dentro del campo editable.
    return page.evaluate("""(w) => {
      const el = document.getElementById('campo'); const t = el.firstChild; const i = t.data.indexOf(w);
      const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + w.length);
      const b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }""", word)


def main():
    if not (DIST / 'manifest.json').exists():
        sys.exit('Falta dist/: corré antes npm run build')
    SALIDA.mkdir(exist_ok=True)
    hechas = []
    with sync_playwright() as p, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
        ctx = p.chromium.launch_persistent_context(
            perfil, channel='chromium', headless=True, viewport={'width': 1100, 'height': 720}, device_scale_factor=1, locale='es-AR',
            args=[f'--disable-extensions-except={DIST}', f'--load-extension={DIST}', '--lang=es-AR'])
        if not ctx.service_workers:
            ctx.wait_for_event('serviceworker', timeout=30000)

        def foto(page, nombre, clip=None, full=False):
            ruta = SALIDA / f'{nombre}.png'
            page.screenshot(path=str(ruta), clip=clip, full_page=full)
            hechas.append(ruta.name)

        # Datos de ejemplo (perfil temporal): plantillas y mi nombre.
        op = ctx.new_page()
        op.goto(f'{EXT}/options.html')
        op.evaluate('(d) => chrome.storage.local.set(d)', {'sitiosActivos': ['docs.google.com', 'linkedin.com', 'web.whatsapp.com', 'ejemplo.corrector'], 'plantillas': PLANTILLAS, 'miPerfil': {'titulo': 'Lic.', 'nombre': 'Juan', 'apellido': 'Pérez', 'cargo': 'Gerente Comercial', 'empresa': 'Ejemplo S.A.', 'telefono': '11 5555-5555', 'email': 'juan@ejemplo.com', 'web': 'ejemplo.com'}})
        op.reload()
        op.wait_for_selector('#palabras', timeout=20000)
        time.sleep(1)
        foto(op, 'opciones', clip={'x': 0, 'y': 0, 'width': 1100, 'height': 720})
        op.locator('#idioma-sec').scroll_into_view_if_needed()
        foto(op, 'idioma-nivel', clip=caja(op, '#idioma-sec, #nivel-sec'))
        bl = ctx.new_page()
        bl.goto(f'{EXT}/bloqueador.html')
        bl.wait_for_selector('#bloqueo-opciones', timeout=20000)
        bl.locator('#bloqueo-opciones').screenshot(path=str(SALIDA / 'bloqueador.png'))
        bl.close()
        hechas.append('bloqueador.png')
        op.close()

        # Corrector sobre un campo de ejemplo.
        pg = ctx.new_page()
        pg.route('http://ejemplo.corrector/**', lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=DEMO % TEXTO))
        pg.goto('http://ejemplo.corrector/')
        pg.click('#campo')
        pg.keyboard.press('End')
        pg.keyboard.type(' ')
        pg.wait_for_timeout(4000)
        zona = {'x': 20, 'y': 20, 'width': 720, 'height': 230}
        foto(pg, 'subrayado', clip=zona)
        c = palabra(pg, 'reunion')
        pg.mouse.click(c['x'], c['y'])
        pg.wait_for_timeout(1200)
        foto(pg, 'tarjeta', clip={'x': 20, 'y': 20, 'width': 980, 'height': 300})
        pg.keyboard.press('Escape')
        c = palabra(pg, 'contentos')
        pg.mouse.click(c['x'] + 40, c['y'])
        pg.wait_for_timeout(1500)
        foto(pg, 'botones-campo', clip={'x': 20, 'y': 20, 'width': 720, 'height': 230})
        # Contador de errores (esquina del campo) y su lista.
        badge = pg.locator('.correctorcillo-badge')
        if badge.count():
            badge.first.click()
            pg.wait_for_timeout(1000)
            foto(pg, 'panel', clip={'x': 0, 'y': 0, 'width': 1100, 'height': 720})
            pg.keyboard.press('Escape')
            pg.mouse.click(c['x'] + 40, c['y'])
            pg.wait_for_timeout(800)
        else:
            print('AVISO: no encontré el contador de errores')
        # Botón azul de plantillas y su lista.
        boton = pg.locator('corrector-plus-plantillas button.boton')
        if boton.count() and boton.first.is_visible():
            boton.first.click()
            pg.wait_for_timeout(1000)
            foto(pg, 'plantillas-boton', clip={'x': 0, 'y': 0, 'width': 1100, 'height': 720})
        else:
            print('AVISO: no encontré el botón de plantillas')
        pg.close()

        # Traducir y parafrasear.
        hp = ctx.new_page()
        hp.goto(f'{EXT}/herramientas.html#traducir')
        hp.wait_for_timeout(1500)
        foto(hp, 'traducir')
        hp.close()

        # Plantillas.
        pl = ctx.new_page()
        pl.goto(f'{EXT}/plantillas.html')
        pl.wait_for_timeout(1500)
        foto(pl, 'plantillas')
        pl.locator('.mis-datos').scroll_into_view_if_needed()
        pl.wait_for_timeout(300)
        b = pl.locator('.mis-datos').bounding_box()
        foto(pl, 'mis-datos', clip={'x': b['x'] - 12, 'y': b['y'] - 90, 'width': b['width'] + 24, 'height': b['height'] + 102})
        pl.evaluate('scrollTo(0, 0)')
        pl.locator('.tarjeta').first.click()
        pl.wait_for_timeout(800)
        foto(pl, 'plantilla-editor')
        pl.close()
        ctx.close()
    print('Capturas:', ', '.join(hechas))


if __name__ == '__main__':
    main()
