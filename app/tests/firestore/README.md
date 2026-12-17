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
