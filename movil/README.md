# Finanzas del Hogar · prototipo móvil

[Referencia anterior de Inicio y menú](docs/inicio-menu.png)

Proyecto independiente con React Native y Expo para Android e iOS. La captura se obtuvo en Chromium con dos vistas de 390 × 748. Las barras de sistema, los márgenes y las fuentes deben verificarse en teléfonos reales.

## Probar en desarrollo

Desde esta carpeta con Node 24 y npm, ejecuta `npm ci`, luego `npm run check` y `npm test`. Usa `npm run android` con un emulador configurado o `npm run ios` en macOS con Xcode y un simulador. Requiere un cliente Expo compatible con el SDK 58. Para revisar el diseño en el navegador usa `npm start -- --web`.

## Límites de la demostración

- Usa exclusivamente datos ficticios. Inicio muestra febrero de 2026. Ver desglose explica el disponible y Ver calendario abre el día 18. Al pulsar un día se ven el detalle, los ingresos, los gastos y el balance. Los importes compactos en k y M se truncan a una cifra decimal. Los cálculos utilizan pesos enteros. En febrero el arriendo es de $280.000 y la luz figura entre los gastos. El próximo pago es un ejemplo independiente.
- El botón + propone la fecha seleccionada. Se puede cambiar antes de guardar. Toca un movimiento para editar fecha, concepto, tipo o importe, o para eliminarlo con confirmación. Si los montos están ocultos hay que mostrarlos para editar. Se admiten pesos enteros entre $1 y $99.999.999. La búsqueda y los filtros recalculan el resumen de los resultados. Las tarjetas de ingresos y gastos filtran el detalle del día. Al recargar se pierden los cambios. El ojo oculta las cifras de la vista. Apariencia permite elegir Sistema, Claro u Oscuro.
- Al abrir, el saludo usa la hora local y los importes se animan durante 650 ms. Con movimiento reducido se muestran directamente. Análisis agrupa por concepto y por intervalos de siete días desde el inicio del mes. Toca una categoría o barra para consultar sus movimientos. El ojo oculta también las proporciones.
- Las pantallas secundarias ilustran el recorrido. La cuenta, el cierre de sesión y las copias son demostraciones. Obtener Premium muestra una propuesta sin compras ni cobros. Los pagos previstos son ejemplos fijos. El saldo total incluye el saldo anterior y el disponible descuenta compromisos y reservas. No hay conexión a Firebase, almacenamiento financiero, notificaciones reales ni sincronización.
- Pendiente antes de publicar en tiendas: revisar dependencias, comprobar accesibilidad y teclado en equipos reales, integrar autenticación y almacenamiento privado, validar el aislamiento entre cuentas y preparar compilaciones firmadas.

En la revisión inicial, npm audit informó de siete alertas moderadas y ninguna alta o crítica. Revisar las cadenas de dependencias de Expo (minimatch) y del procesamiento de SVG (css-what) antes de conectar datos reales. Los iconos actuales vienen incluidos en la app. Volver a ejecutar `npm audit` al actualizar el SDK.

## Deudas y presupuestos

- En Deudas y préstamos se registra el saldo pendiente inicial. Se puede editar o borrar antes del primer abono. El vencimiento es informativo y el total pendiente incluye todos los meses. Cada pago o cobro genera un movimiento en la fecha elegida. Para corregirlo, elimina el movimiento vinculado y vuelve a registrarlo. La deuda recupera ese importe. El registro inicial no agrega efectivo ni descuenta dinero.
- En Planificar se ajustan la meta, la reserva mensual y los límites de categorías con gastos o límites previos. Un límite vacío se elimina. Solo la reserva reduce el disponible del mes. No hay transferencias ni arrastre automático de reservas. Los cambios se pierden al recargar.
