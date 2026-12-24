# Finanzas del Hogar · prototipo móvil

[Referencia anterior de Inicio y menú](docs/inicio-menu.png)

Proyecto independiente con React Native y Expo para Android e iOS. La captura se obtuvo en Chromium con dos vistas de 390 × 748. Las barras de sistema, los márgenes y las fuentes deben verificarse en teléfonos reales.

## Probar en desarrollo

Desde esta carpeta con Node 24 y npm, ejecuta `npm ci`, luego `npm run check` y `npm test`. Usa `npm run android` con un emulador configurado o `npm run ios` en macOS con Xcode y un simulador. Requiere un cliente Expo compatible con el SDK 58. Para revisar el diseño en el navegador usa `npm start -- --web`.

## Guía de la demo

Usa solo datos ficticios. La demo móvil es independiente de la web de producción y abre febrero de 2026 con el día 18 seleccionado. Los datos viven en memoria y se pierden al recargar. Cerrar demo descarta todas las pruebas, incluidas las deudas, cuentas y reservas. No hay sesión real, conexión bancaria, sincronización, cobros, cámara ni avisos del sistema.

### Uso diario

| Acceso | Acción |
| --- | --- |
| Tres líneas | Abre el menú. La X y el área exterior lo cierran. |
| Apariencia | Selecciona Verde o Azul, después Sistema, Claro u Oscuro. Los colores de ingresos y gastos conservan su significado. |
| Inicio | Muestra el saldo disponible. El saludo se desvanece y el contador dura 650 ms. La preferencia de movimiento reducido evita las animaciones de apertura. |
| Flechas de mes | Cambian el período compartido y adaptan la fecha a la duración del mes. |
| Ojo | Oculta importes y proporciones en pantalla. No bloquea la aplicación. |
| Ingresos, Gastos y Ver todos | Abren Movimientos con el filtro indicado o con el listado completo. La búsqueda acepta conceptos y categorías sin distinguir tildes. |
| Ver desglose | Explica el saldo anterior, balance del mes, pagos pendientes y reserva. Toca de nuevo para cerrar. |
| + | Registra un ingreso o gasto. La fecha y categoría se pueden cambiar. El importe admite de $1 a $99.999.999 CLP. |
| Fila de movimiento | Muestra el detalle. Los movimientos manuales admiten edición. Eliminar requiere confirmación. |
| Calendario | Alterna mes, semana o día. Los días de la cuadrícula corresponden al mes seleccionado. Verde indica ingreso, rojo gasto y naranja pago pendiente. Toca el día para ver los importes exactos. Las abreviaturas k y M se truncan. |
| Campana, Próximo pago y Recordatorios | Muestran compromisos del mes e historial. Agregar recordatorio también está en Calendario. Editar o posponer cambia el vencimiento. Confirmar pago registra un solo gasto con la fecha indicada. Eliminar ese gasto restaura el pendiente. |
| Análisis | Compara ingresos o gastos por categoría, períodos de siete días y cinco meses hasta el seleccionado. Toca una porción, barra o fila para ver los movimientos y vuelve a tocar para cerrar. |
| Premium | Vista previa de beneficios. No inicia compras. |
| Ayuda y Seguridad y privacidad | Guía por temas, alcance de la demo y visibilidad de montos. |

### Organización del dinero

- **Mis cuentas** parte de Principal. Nueva cuenta agrega una cuenta de prueba en cero. Toca una cuenta para filtrar movimientos. Con dos cuentas se habilita Transferir. Cada transferencia se valida con los fondos de origen en la fecha elegida. Se registra aparte de los ingresos y gastos y admite reversión con confirmación. No se valida el saldo de fechas posteriores ante correcciones retroactivas.
- **Deudas y Préstamos** tienen listas separadas. En Préstamos elige Yo presté o Me prestaron. Registra el importe pendiente inicial, sin generar un movimiento de apertura. Los pagos y cobros se registran en Principal. Se puede editar o borrar el registro antes del primer abono. Para corregir un abono, elimina su movimiento y vuelve a registrarlo. Al llegar a cero el registro pasa a Historial. El vencimiento es informativo y aún no genera recordatorios de cuotas.
- **Presupuestos** permite fijar límites por categoría y definir la meta de reserva mensual. Un límite vacío se elimina. Solo la reserva y los pagos pendientes reducen el saldo disponible. Pagar un compromiso reduce el saldo total y libera su reserva en el mismo paso.

### Pendiente antes de publicar

Probar teclado, accesibilidad y permisos en equipos físicos. Verificar dependencias y preparar paquetes firmados. Integrar autenticación, persistencia y aislamiento entre usuarios antes de utilizar datos reales. El historial avanzado, las cuotas automáticas, los avisos del dispositivo, las metas individuales, las monedas, el escáner y las compras siguen pendientes.

En la revisión inicial, npm audit informó de siete alertas moderadas y ninguna alta o crítica. Revisar las cadenas de dependencias de Expo (minimatch) y del procesamiento de SVG (css-what) antes de conectar datos reales. Volver a ejecutar npm audit al actualizar el SDK.
