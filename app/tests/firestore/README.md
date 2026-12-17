# Pruebas locales de movimientos

Desde app, con Node 24, Java 21, dependencias instaladas y Firebase CLI disponible, ejecutar

```sh
firebase emulators:exec --config tests/firestore/firebase.json --only firestore --project demo-finanzas-hogar "node --test tests/firestore/movimientos.mjs"
```

El cliente de prueba se conecta exclusivamente a 127.0.0.1 en el puerto 8787 y usa identidades ficticias. Mantener el puerto privado. No publicar estas reglas. La configuración está separada del proyecto real.

## Contrato provisional

Cada movimiento vive en usuarios/{uid}/movimientos/{id}. Generar un UUID una sola vez por operación y conservarlo en los reintentos. Tras un rechazo, comprobar la versión y el contenido en el servidor antes de dar por confirmado el movimiento. Un ID diferente puede crear un duplicado.

Usar pesos chilenos enteros y convertir fechas civiles válidas a medianoche UTC tras validar el calendario. Omitir los campos de pago en ingresos. En gastos enviar etiqueta vacía si no existe. Validar el texto en el cliente y evitar datos de tarjeta. Las reglas no detectan toda información sensible en texto libre.

Enviar marcas de tiempo del servidor. Empezar con versión 1 y aumentar en uno por edición. No reintentar conflictos cambiando automáticamente la versión. El borrado lógico y su reversión solo cambian eliminado, version y actualizado. Al calcular saldos excluir los eliminados. La eliminación definitiva de cuenta requiere otro proceso.

La aplicación todavía no consume este contrato. Antes de migrar, validar los datos antiguos, comparar totales, obtener consentimiento y probar la recuperación. Las demás rutas quedan bloqueadas.
