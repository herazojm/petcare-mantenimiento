const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const storageSource = fs.readFileSync(path.join(__dirname, '../assets/js/storage.js'), 'utf8');
const source = fs.readFileSync(process.env.PETCARE_STORE_TEST_SOURCE || path.join(__dirname, '../assets/js/store.js'), 'utf8');
const currentKey = 'petcare:datos';
const legacyKey = 'petcare:v1';
const original = {
  esquema: 2,
  user: { nombre: 'Ana', email: 'ana@example.test', celular: '' },
  owner: 'ana@example.test',
  pets: [{ id: 'm-1', nombre: 'Luna', tamano: 'mediano', vacunas: 'al-dia' }],
  citas: [{ id: 'PC-1', servicio: 'vacunacion', estado: 'confirmada' }],
  seq: 18,
  campoExtra: { conservar: true }
};

function preparar(clave, raw) {
  const datos = new Map(clave ? [[clave, raw]] : []);
  let escrituras = 0;
  const entorno = {
    datos,
    rechazarEscritura: false,
    get escrituras() { return escrituras; },
    abrir() {
      const window = {
        PC: { TAMANOS: { mediano: {} } },
        localStorage: {
          getItem: (key) => datos.get(key) ?? null,
          setItem(key, value) {
            if (entorno.rechazarEscritura) throw new Error('Cuota excedida');
            escrituras++;
            datos.set(key, value);
          },
          removeItem: (key) => datos.delete(key)
        }
      };
      const context = vm.createContext({ window });
      vm.runInContext(storageSource, context, { filename: 'storage.js' });
      vm.runInContext(source, context, { filename: 'store.js' });
      return window.PC.store;
    },
    guardado: () => JSON.parse(datos.get(currentKey))
  };
  return entorno;
}

test('v2 sin favoritos conserva todos los campos y permite marcar y desmarcar tras recargar', () => {
  const entorno = preparar(currentKey, JSON.stringify(original));
  const store = entorno.abrir();
  assert.deepEqual(Array.from(store.favoritos()), []);
  assert.equal(store.esFavorito('vacunacion'), false);
  assert.deepEqual(entorno.guardado(), { ...original, favoritos: [] });
  assert.equal(store.toggleFavorito('vacunacion'), true);
  const recargado = entorno.abrir();
  assert.equal(recargado.esFavorito('vacunacion'), true);
  assert.equal(recargado.toggleFavorito('vacunacion'), false);
  assert.deepEqual(entorno.guardado(), { ...original, favoritos: [] });
});

test('v2 conserva los identificadores válidos y normaliza los valores inválidos', () => {
  for (const [entrada, esperado] of [[null, []], ['vacunacion', []], [['vacunacion', null, 3, 'guarderia-dia'], ['vacunacion', 'guarderia-dia']]]) {
    const entorno = preparar(currentKey, JSON.stringify({ ...original, favoritos: entrada }));
    assert.deepEqual(Array.from(entorno.abrir().favoritos()), esperado);
    assert.deepEqual(entorno.guardado(), { ...original, favoritos: esperado });
  }
});

test('v2 válido y una versión futura con favoritos válidos se leen sin reescritura', () => {
  for (const esquema of [2, 3]) {
    const datos = { ...original, esquema, favoritos: ['vacunacion'] };
    const entorno = preparar(currentKey, JSON.stringify(datos));
    assert.equal(entorno.abrir().esFavorito('vacunacion'), true);
    assert.equal(entorno.escrituras, 0);
    assert.deepEqual(entorno.guardado(), datos);
  }
});

test('v1 conserva los datos y favoritos y luego elimina la clave antigua', () => {
  const { esquema, ...legacy } = original;
  const datos = { ...legacy, favoritos: ['vacunacion'] };
  const entorno = preparar(legacyKey, JSON.stringify(datos));
  assert.equal(entorno.abrir().esFavorito('vacunacion'), true);
  assert.deepEqual(entorno.guardado(), { ...datos, esquema });
  assert.equal(entorno.datos.has(legacyKey), false);
});

test('si falla la migración, conserva el original v1 y vuelve a intentar al recargar', () => {
  const { esquema, ...legacy } = original;
  const raw = JSON.stringify(legacy);
  const entorno = preparar(legacyKey, raw);
  entorno.rechazarEscritura = true;
  assert.equal(entorno.abrir().pet('m-1').nombre, 'Luna');
  assert.equal(entorno.datos.get(legacyKey), raw);
  assert.equal(entorno.datos.has(currentKey), false);
  entorno.rechazarEscritura = false;
  assert.deepEqual(Array.from(entorno.abrir().favoritos()), []);
  assert.deepEqual(entorno.guardado(), { ...original, favoritos: [] });
  assert.equal(entorno.datos.has(legacyKey), false);
});

test('JSON dañado o estructura inválida se respaldan y permiten cargar un estado vacío', () => {
  for (const raw of ['{inválido', '{"esquema":2,"pets":[]}']) {
    const entorno = preparar(currentKey, raw);
    assert.deepEqual(Array.from(entorno.abrir().favoritos()), []);
    const respaldo = [...entorno.datos].find(([clave]) => clave.startsWith('petcare:respaldo-'));
    assert.equal(JSON.parse(respaldo[1]).datos, raw);
    assert.equal(entorno.datos.has(currentKey), false);
  }
});
