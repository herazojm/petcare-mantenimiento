const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { chromium } = require('playwright');
const { setTimeout } = require('node:timers/promises');

const origin = 'http://127.0.0.1:8765';
const screenshotDir = 'evidencias-navegador';
const favorito = '[data-fav="consulta-veterinaria"]';

async function main() {
  await mkdir(screenshotDir, { recursive: true });
  for (let tries = 0; tries < 20; tries++) {
    try {
      if ((await fetch(origin + '/')).ok) break;
    } catch (error) {
      if (tries === 19) throw error;
      await setTimeout(250);
    }
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 850 }, timezoneId: 'America/Bogota' });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(origin + '/ingresar.html');
    await page.locator('#demo2').click();
    await page.waitForURL('**/mi-cuenta.html');
    await page.locator('#saludo').filter({ hasText: 'Laura' }).waitFor();
    await page.locator('#lista-mascotas').filter({ hasText: 'Luna' }).waitFor();
    console.log('OK 1: ingreso de demostración y mascotas existentes');

    await page.goto(origin + '/servicios.html');
    await page.locator(favorito).click();
    await page.locator(favorito + '[aria-pressed=true]').waitFor();
    await page.goto(origin + '/mi-cuenta.html#favoritos');
    await page.reload();
    const favorite = page.locator('#lista-favoritos ' + favorito);
    await favorite.waitFor();
    await page.locator('#favoritos').screenshot({ path: screenshotDir + '/01-favoritos.jpg', type: 'jpeg', quality: 51 });
    await favorite.click();
    await favorite.waitFor({ state: 'detached' });
    await page.reload();
    assert.equal(await favorite.count(), 0);
    console.log('OK 2: favorito agregado, persistente al recargar y retirado');

    await page.locator('#btn-add-pet').click();
    await page.locator('#m-nombre').fill('Luna QA');
    await page.locator('#m-guardar').click();
    await page.locator('#lista-mascotas').filter({ hasText: 'Luna QA' }).waitFor();
    await page.reload();
    await page.locator('#lista-mascotas').filter({ hasText: 'Luna QA' }).waitFor();
    console.log('OK 3: mascota agregada y recuperada al recargar');

    await page.goto(origin + '/agendar.html');
    await page.locator('#servicio').selectOption('consulta-veterinaria');
    await page.locator('#horarios button[data-hora]:enabled').first().click();
    await page.locator('#c-whatsapp').uncheck();
    await page.locator('#confirmar').click();
    await page.waitForURL('**/confirmacion.html?*');
    await page.locator('#confirmacion').filter({ hasText: 'Consulta veterinaria' }).waitFor();
    const id = new URL(page.url()).searchParams.get('id');
    assert.ok(id);
    await page.locator('#confirmacion').screenshot({ path: screenshotDir + '/02-cita-confirmada.jpg', type: 'jpeg', quality: 51 });
    await page.goto(origin + '/mi-cuenta.html#citas');
    await page.reload();
    await page.locator('#lista-citas [data-cancelar="' + id + '"]').click();
    await page.locator('#dlg-cancelar button[value="si"]').click();
    await page.locator('#lista-citas [data-cancelar="' + id + '"]').waitFor({ state: 'detached' });
    await page.reload();
    const stored = await page.evaluate(appointmentId =>
      JSON.parse(localStorage.getItem('petcare:datos')).citas.find(cita => cita.id === appointmentId), id);
    assert.equal(stored.estado, 'cancelada');
    console.log('OK 4: cita creada, confirmada, recuperada y cancelada');

    assert.deepEqual(errors, []);
    console.log('OK 5: sin excepciones JavaScript en los recorridos anteriores');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
