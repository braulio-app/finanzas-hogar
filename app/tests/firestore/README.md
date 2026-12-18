# Pruebas locales de movimientos

Desde app, con Node 24, Java 21, dependencias instaladas y Firebase CLI disponible, ejecutar

```sh
firebase emulators:exec --config tests/firestore/firebase.json --only firestore --project demo-finanzas-hogar "node --test tests/firestore/*.mjs"
```

El cliente de prueba se conecta exclusivamente a 127.0.0.1 en el puerto 8787 y usa identidades ficticias. Mantener el puerto privado. No publicar estas reglas. La configuración está separada del proyecto real.

## Contrato provisional

Cada movimiento vive en usuarios/{uid}/movimientos/{id}. Generar un UUID una sola vez por operación y conservarlo en los reintentos. Tras un rechazo, comprobar la versión y el contenido en el servidor antes de dar por confirmado el movimiento. Un ID diferente puede crear un duplicado.

Usar pesos chilenos enteros y convertir fechas civiles válidas a medianoche UTC tras validar el calendario. Omitir los campos de pago en ingresos. En gastos enviar etiqueta vacía si no existe. Validar el texto en el cliente y evitar datos de tarjeta. Las reglas no detectan toda información sensible en texto libre.

Enviar marcas de tiempo del servidor. Empezar con versión 1 y aumentar en uno por edición. No reintentar conflictos cambiando automáticamente la versión. El borrado lógico y su reversión solo cambian eliminado, version y actualizado. Al calcular saldos excluir los eliminados. La eliminación definitiva de cuenta requiere otro proceso.

La aplicación todavía no consume este contrato. Antes de migrar, validar los datos antiguos, comparar totales, obtener consentimiento y probar la recuperación. Solo se habilitan movimientos, meses y configuracion/financiera bajo el UID propio.

## Importación experimental

El módulo almacen.js admite únicamente el proyecto demo-finanzas-hogar. Usar un cliente conectado al emulador y una función que devuelva el UID actual. La ruta `/acceso` utiliza un ejemplo en memoria tras iniciar sesión. No importa datos del navegador. La ruta `/` conserva el modo local sin autenticación. La versión esperada para crear un saldo o mes es cero.

Se admite una copia v1 con importes enteros CLP, hasta 1500 movimientos y meses en conjunto. Los valores heredados se materializan en los meses de la copia. Se requiere consentimiento vinculado al UID. Los posibles duplicados exactos se bloquean para revisión, incluso cuando podrían ser compras legítimas.

La transacción incluye saldo, meses y movimientos. Después se releen los documentos del servidor. Si se pierde la confirmación, conservar la copia y reintentar con la misma cuenta y los mismos datos. La comprobación previa de colecciones no es atómica ante escritores externos que creen otros documentos sin saldo. Antes de producción se necesita coordinar esos escritores y diseñar la revisión de coincidencias y copias grandes. Nunca borrar la copia local automáticamente.

La transacción mantiene la escritura indivisible. Las lecturas se agrupan de 25 en 25. Se probó con 1499 movimientos y un mes en el emulador. Este límite experimental no garantiza el tamaño, las cuotas ni los tiempos de una operación real. Los saldos se comprueban antes de escribir.

La demostración usa la aplicación principal con un almacén temporal separado por sesión. El adaptador de importación de la pantalla se puede inyectar en pruebas para simular la pérdida de confirmación. Sin adaptador, solo se carga el ejemplo en memoria. El cierre de sesión desmonta la demostración.

## Sincronización experimental en el emulador

Crear un almacén por sesión. Pasar a `sincronizar` una función que observe
el UID (o null al salir) y devuelva su función de cancelación, y otro callback
que sustituya la vista completa. Solo `listo` contiene datos. Descartar la
vista anterior al cargar, al perder confirmación del servidor, ante un error
y al cerrar. Al desmontar, cancelar la suscripción. Tras un cambio de cuenta
crear un almacén nuevo, incluso si se vuelve a la cuenta inicial.

Para cada movimiento nuevo generar un UUID una sola vez. Usar versión cero
para crear y la versión leída para editar. Si falta la confirmación,
reintentar con el mismo ID, contenido y versión de partida tras reconectar.
No hay cola persistente de escrituras sin conexión. Ante un conflicto, leer
la versión actual y pedir revisión antes de volver a guardar. Para borrar
o restaurar, cambiar solo el indicador eliminado. La papelera no entra en
los totales.

Las pruebas usan clientes independientes del SDK y cuentas simuladas.
La vista escucha todo el historial y recalcula los saldos. Antes de usarla
en producción, evaluar el volumen de lecturas, probar la interfaz en equipos
reales y definir cómo recuperar cambios sin confirmar al cerrar el navegador.

## Prueba visual local

Con el emulador de este proyecto de demostración en 127.0.0.1, puerto 8787,
ejecutar `npm run dev` desde app y abrir `/prueba` en localhost en dos pestañas.
Elegir A en ambas, crear el saldo de ejemplo y añadir un gasto. Verificar que
ambas muestran 8.800 CLP. Moverlo a la papelera y restaurarlo desde la otra
pestaña. Salir y elegir B para comprobar la separación. Los saldos esperados
suponen un emulador vacío. Las cuentas son ficticias y compartidas dentro del
emulador. Salir mantiene los ejemplos en el emulador. La prueba se excluye
de la compilación de producción. No exponer el puerto del emulador.

## Integración local de Authentication y Firestore

Desde app, ejecutar la suite completa con ambos emuladores y el proyecto ficticio.

```sh
firebase emulators:exec --config tests/firestore/firebase.json --only auth,firestore --project demo-finanzas-hogar "node --test tests/*.mjs tests/firestore/*.mjs tests/integracion/*.mjs"
```

Para probar a mano, sustituir `emulators:exec` por `emulators:start` y omitir
el comando de Node. Mantener privados los puertos 9099 y 8787. En otra
terminal iniciar Vite y abrir `/prueba` en localhost. Elegir «Probar
autenticación local» y «Simular Google A». Crear el saldo y registrar el
gasto. Salir, entrar como B y comprobar que el gasto de A no aparece.
Volver a A para verificar el saldo. Recargar debe terminar la sesión.

El emulador de Authentication acepta credenciales ficticias sin firma y
emite la identidad que usa Firestore. Solo se prueba el proveedor simulado,
sin abrir Google ni pedir credenciales reales. Las cuentas A y B del acceso
directo siguen usando tokens simulados de Firestore y son independientes
de las dos cuentas de Authentication.

### Importar un ejemplo y consultar el panel principal

En una cuenta simulada vacía, revisar la copia de enero de 2026 y aceptar
la importación. El saldo inicial de 10.000 CLP, el ingreso de 50.000 CLP
y el gasto de 12.000 CLP dejan 48.000 CLP. Abrir «Ver panel sincronizado».
En otra pestaña con la misma identidad simulada, añadir un gasto de 1.200 CLP.
El panel debe actualizarse a 46.800 CLP. Salir y comprobar que otra cuenta
no muestra esos movimientos.

El panel usa una copia en memoria de la vista confirmada. Los controles de
registro, edición, papelera y restauración escriben en el emulador mediante
el UID de la sesión. Solo se admiten datos ficticios, categorías predefinidas,
fechas del mes seleccionado y montos de 1 a 100.000.000 CLP. No se importa el
almacenamiento del navegador ni se aceptan archivos personales.

Para comprobar conflictos, abrir el mismo gasto en dos pestañas y guardar
montos distintos. La segunda debe avisar del conflicto y conservar el primer
cambio. Al eliminar y restaurar, comprobar el saldo en ambas pestañas.
Si falta confirmación, reintentar desde el mismo formulario para conservar
el identificador. El borrador se pierde al cerrar la pestaña o la sesión.

### Presupuesto mensual en el panel de prueba

Abrir el ejemplo de enero de 2026 en dos pestañas con la misma cuenta.
Antes de registrar otros movimientos, elegir «Editar presupuesto» en ambas.
En una guardar una meta de 40.000 CLP y límites de 10.000 para Agua y 5.000
para Luz. El panel debe mostrar un avance del 95 %, un exceso de 2.000 CLP
en Agua y un presupuesto de 15.000 CLP, que suma solo los límites definidos.
La segunda pestaña debe rechazar un cambio distinto basado en la versión
anterior. Cerrar y abrir el editor de nuevo. Vaciar Agua y poner la meta a
cero debe conservar Luz. En todo momento el saldo debe seguir en 48.000 CLP.

### Arrastre entre meses

El ejemplo comienza en enero de 2026. Desde el último mes, crear febrero y
marzo con el botón del panel. El calendario de prueba permite diez años.
Cada mes nuevo comienza sin metas ni límites y recibe el saldo final del
anterior. No se crea un movimiento de ingreso para trasladar el saldo.

Dejar una pestaña viendo marzo y otra en febrero. Con un cierre de enero
de 48.000 CLP, registrar 60.000 CLP de gasto en febrero. Marzo debe mostrar
un déficit de 12.000 CLP. Al añadir un ingreso de 15.000 CLP en enero, marzo
debe mostrar 3.000 CLP. Comprobar que la selección de cada pestaña se conserva.
