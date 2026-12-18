# Finanzas del Hogar · prototipo móvil

![Inicio y menú en la vista de desarrollo](docs/inicio-menu.png)

Proyecto independiente con React Native y Expo para Android e iOS. La captura se obtuvo en Chromium con dos vistas de 390 × 748. Las barras de sistema, los márgenes y las fuentes deben verificarse en teléfonos reales.

## Probar en desarrollo

Desde esta carpeta con Node 24 y npm, ejecuta `npm ci`, luego `npm run check` y `npm test`. Usa `npm run android` con un emulador configurado o `npm run ios` en macOS con Xcode y un simulador. Requiere un cliente Expo compatible con el SDK 58. Para revisar el diseño en el navegador usa `npm start -- --web`.

## Límites de la demostración

- Usa exclusivamente datos ficticios. El ejemplo comienza el 15 de enero de 2026. El arriendo de $324.300 aparece en Movimientos y completa los gastos de $370.000. La luz es un pago futuro.
- El botón + agrega un ejemplo al día 15 del mes seleccionado de 2026. Al recargar se pierden los cambios. El ojo oculta las cifras de la vista. Apariencia permite elegir Sistema, Claro u Oscuro.
- Las pantallas secundarias ilustran el recorrido. La cuenta, el cierre de sesión y las copias son demostraciones. No hay conexión a Firebase, almacenamiento financiero, notificaciones reales ni sincronización.
- Pendiente antes de publicar en tiendas: revisar dependencias, comprobar accesibilidad y teclado en equipos reales, integrar autenticación y almacenamiento privado, validar el aislamiento entre cuentas y preparar compilaciones firmadas.

En la revisión inicial, npm audit informó de siete alertas moderadas y ninguna alta o crítica. Revisar las cadenas de dependencias de Expo (minimatch) y del procesamiento de SVG (css-what) antes de conectar datos reales. Los iconos actuales vienen incluidos en la app. Volver a ejecutar `npm audit` al actualizar el SDK.
