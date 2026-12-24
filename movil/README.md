# Finanzas del Hogar · acceso con Google en la vista móvil

[Plan de trabajo, seguridad, escáner Premium y asistente](docs/plan-3-1.md)

Las imágenes siguientes corresponden al diseño 3.0. Los saldos de ejemplo cambiaron en la revisión 3.1.

| Inicio · Verde | Inicio · Azul oscuro | Menú |
|:---:|:---:|:---:|
| ![Saldo y presupuesto en verde](docs/inicio-verde-3.png) | ![Tema azul oscuro](docs/inicio-azul-3.png) | ![Menú de la versión 3.0](docs/menu-3.png) |

Versión de prueba de React Native y Expo para Android e iOS. Capturas de la versión web en Chromium a 390 × 844 con datos ficticios. La versión de distribución de Expo se mantiene sin cambios.

## Probar en desarrollo

Desde esta carpeta con Node 24.12 o superior de la rama 24 y npm, ejecuta `npm ci`, luego `npm run check` y `npm test`. Usa `npm run android` con un emulador configurado o `npm run ios` en macOS con Xcode y un simulador. Requiere un cliente Expo compatible con el SDK 58. Para revisar el diseño en el navegador usa `npm run web`. Para generar la versión web con el lector ejecuta `npm run exportar-web`. El lector usa el código de `../app/src/archivoBoleta.js` y `../app/src/boletaReconocimiento.js`. Conserva la estructura del repositorio.

## Acceso con Google

En el mismo Codespace, la configuración de Expo recupera de `../app/.env.local` solo la configuración web pública del proyecto Firebase. También se puede indicar la clave web en `EXPO_PUBLIC_FIREBASE_API_KEY`. No incluir claves administrativas, secretos OAuth ni cuentas de servicio. Usar Node 24.12 o superior de la rama 24 y ejecutar `npm ci` al actualizar las dependencias.

- **Chrome**. Ejecutar `npm run web -- --port 5173` y abrir el puerto privado en una pestaña de Chrome. El dominio exacto del puerto debe aparecer en Firebase Authentication entre los dominios autorizados. Al pulsar Continuar con Google, el SDK abre una ventana para elegir cuenta. En el primer ingreso elegir la moneda. Para salir, abrir Mi perfil → Cerrar sesión → Confirmar cierre.
- **Privacidad**. El acceso real utiliza Firebase Authentication en memoria. Al recargar se pide iniciar sesión de nuevo. La moneda se recuerda en el almacenamiento local de este dispositivo por identificador de usuario. No se escriben movimientos ni preferencias en el Firestore real. Google y Firebase sí procesan la identidad al iniciar sesión.
- **Android**. Se prepara el paquete `com.braulioapp.finanzashogar`. Para habilitar el botón en un binario propio, registrar el paquete en Firebase, añadir las huellas SHA-1 y SHA-256 del certificado de la compilación que se probará y habilitar Google. Usar el ID de cliente OAuth web de ese proyecto mediante `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` o el archivo actualizado `movil/google-services.json` local e ignorado por Git. La clave pública web también debe estar disponible al compilar. Crear un nuevo binario con el módulo nativo de Google y probarlo en Android. Expo Go y el cliente iOS conservan la demo.
- **Pruebas manuales pendientes en equipo real**. Probar aceptar y cancelar el acceso, cerrar sesión, entrar con una segunda cuenta, volver a la primera y comprobar que se conserva solo su moneda. No introducir datos financieros reales.

## Primera apertura

Tras iniciar sesión o sin configuración de Google se puede **Empezar en cero** con cualquiera de las veinte monedas. Al cambiar a CLP se mantiene el libro vacío. **Abrir demostración** carga los ejemplos de febrero con CLP. En Ajustes → Mis monedas se puede elegir la principal y activar otra moneda sin convertir el historial. Salir desmonta toda la sesión. En ambas opciones los movimientos son temporales y las fechas de referencia son de prueba.

### Laboratorio de perfiles

Solo para probar en la web local con dos identidades ficticias de Google en Firebase Authentication Emulator. El único dato guardado en Firestore Emulator es la moneda principal, bajo usuarios/{uid}/configuracion/movil. El perfil no contiene registros financieros. No hay credenciales de producción. El primer acceso solicita la moneda y los siguientes la recuperan mientras se conserve el emulador. Las reglas restringen el acceso al documento del propietario y rechazan campos adicionales. Nunca desplegar estas reglas de laboratorio en el proyecto real. Los puertos deben permanecer locales.

Para reproducir con Java 21, Node 24.12 o posterior y Firebase CLI, desde movil, iniciar los emuladores en una terminal y mantenerlos abiertos.

```sh
firebase emulators:start --only auth,firestore --config tests/firebase/firebase.json --project demo-hogar-movil
```

En otra terminal dentro de movil, ejecutar las pruebas y abrir la vista local en localhost.

```sh
node --experimental-strip-types --test tests/firebase/perfil.mjs &&
EXPO_PUBLIC_EMULADORES=1 npm run web -- --localhost --port 8082
```

Comprobar que A elige UYU, registra un ingreso de prueba y sale. B elige CUP y no ve ese ingreso. A recupera UYU al volver a entrar, con los movimientos reiniciados. Probar cambiar la principal en Ajustes, cerrar y volver a entrar. Los códigos de Google son simulados. El inicio de sesión nativo real requiere preparar un cliente Android de desarrollo, sus huellas de firma y la configuración del proyecto de pruebas. No se habilita en Expo Go ni desde el dominio de Codespaces.

## Guía de la demo

Usa solo datos ficticios. La demo móvil es independiente de la web de producción y usa febrero de 2026 con el día 18 seleccionado. Los datos viven en memoria y se pierden al recargar. Cerrar demo descarta todas las pruebas, incluidas las deudas, cuentas y reservas. La demo sin cuenta no ofrece conexión bancaria, sincronización, cobros ni avisos del sistema. La captura desde cámara o galería depende del navegador y todavía no está integrada en el cliente nativo.

### Uso diario

| Acceso | Acción |
| --- | --- |
| Tres líneas | Abre Finanzas, Planificación y Configuración. Toca Mi perfil para acceder a Cuenta y acceso. |
| Cuenta y acceso | Permite cerrar la sesión o la demo con confirmación. |
| Ajustes | Agrupa Apariencia, Mis monedas, Seguridad y privacidad y el estado de las copias de seguridad. No se crean respaldos. |
| Ajustes → Apariencia | Selecciona Verde o Azul, después Sistema, Claro u Oscuro. Los colores de ingresos y gastos conservan su significado. |
| Inicio | Muestra el saldo disponible. El saludo se desvanece y el contador dura 650 ms. La preferencia de movimiento reducido evita las animaciones de apertura. |
| Mes y año | Toca el título para saltar a otro mes o año. Las flechas cambian el período de uno en uno. |
| Presupuesto en Inicio | Muestra el importe que queda o el exceso de la categoría con mayor porcentaje usado. Toca la tarjeta para consultar todos los límites. |
| Ojo | Oculta importes y proporciones en pantalla. No bloquea la aplicación. |
| Ingresos, Gastos y Ver todos | Abren Movimientos con el filtro indicado o con el listado completo. La búsqueda acepta conceptos y categorías sin distinguir tildes. El botón a su derecha filtra una categoría exacta. |
| Ver desglose | Distingue el disponible al día de la proyección al cierre. En la demo son $772.000 y $758.000 respectivamente. Toca de nuevo para cerrar. |
| + | Registra un ingreso o gasto. Escribe dos letras para ver sugerencias de conceptos. El calendario del formulario permite elegir la fecha. Tras guardar, la pantalla se mantiene y el período cambia al del movimiento. Admite ocho cifras enteras y hasta dos decimales, excepto en CLP y PYG que usan enteros. |
| + → Gasto → Escáner inteligente | Con CLP, permite probar con una boleta de ejemplo, seleccionar una imagen en la web o continuar manualmente. Revisa los datos y pulsa Confirmar gasto. Si coinciden comercio, día e importe, cierra el formulario para descartar el duplicado. Solo si son dos compras, toca Es otro gasto y confirma. |
| Fila de movimiento | Muestra el detalle. Los movimientos manuales admiten edición. Eliminar requiere confirmación. |
| Calendario | Alterna mes, semana o día. Los días de la cuadrícula corresponden al mes seleccionado. Verde indica ingreso, rojo gasto y naranja pago pendiente. Toca el día para ver los importes exactos. Toca un pendiente para pagarlo, editarlo o eliminarlo con confirmación sin salir del calendario. Las abreviaturas k y M se truncan. |
| Campana, Próximo pago y Recordatorios | Muestran compromisos del mes, vencidos anteriores e historial. Agregar recordatorio también está en Calendario. Editar o posponer cambia el vencimiento. Confirmar pago registra un solo gasto con la fecha actual de la demo. Eliminar ese gasto restaura el pendiente. |
| Análisis | Compara ingresos o gastos por categoría, períodos de siete días y cinco meses hasta el seleccionado. Toca una porción, barra o fila para ver los movimientos. Si hay importes en los dos meses consecutivos se muestra la diferencia entre sus totales. |
| Premium | Vista previa de beneficios. No inicia compras. |
| Ayuda y Seguridad y privacidad | Guía con búsqueda local por temas, alcance de la demo y visibilidad de montos. |

### Organización del dinero

- **Mis cuentas** parte de Principal. Nueva cuenta agrega una cuenta de prueba en cero. Toca una cuenta para filtrar movimientos. Con dos cuentas se habilita Transferir. Cada transferencia se valida con los fondos de origen en la fecha elegida. Se registra aparte de los ingresos y gastos y admite reversión con confirmación. Se comprueba el saldo de cierre de los días con transferencias posteriores. Una reversión se bloquea si deja sin fondos la cuenta de destino.
- **Deudas y Préstamos** tienen listas separadas. En Préstamos elige Yo presté o Me prestaron. Registra el importe pendiente inicial, sin generar un movimiento de apertura. Los pagos y cobros se registran en Principal. Se puede editar o borrar el registro antes del primer abono. Para corregir un abono, elimina su movimiento y vuelve a registrarlo. Al llegar a cero el registro pasa a Historial. El vencimiento es informativo y aún no genera recordatorios de cuotas.
- **Presupuestos** permite fijar límites por categoría y definir la meta de reserva mensual. Un límite vacío se elimina. Solo la reserva y los pagos pendientes reducen el saldo disponible. Pagar un compromiso reduce el saldo total y libera su reserva en el mismo paso.

- **Metas de ahorro** permite personalizar el nombre, ícono, color, moneda, importe objetivo, ahorro y lugar. Hay 80 iconos y 30 colores. Al crear la meta, cambiar de moneda limpia los importes. Una vez guardada, conserva su moneda y muestra el historial de aportes y retiros. Al alcanzar el objetivo la meta queda cumplida.
- **Mis monedas** permite elegir entre CLP, USD, UYU, CUP, EUR, MXN, COP, ARS, PEN, BRL, DOP, VES, BOB, PYG, CRC, GTQ, HNL, NIO, CAD y GBP. Cada una tiene cuentas, movimientos, presupuestos y deudas independientes. Registrar cambio anota ambos importes en las cuentas Principal sin generar ingresos ni gastos. La tasa se calcula con los importes introducidos. El ahorro externo se anota por separado y no aumenta el disponible.
- **Categorías** permite añadir sugerencias al formulario. Al quitar una sugerencia se mantienen los registros anteriores.
- **Movimientos recurrentes** crea plantillas mensuales desde una fecha. Para contabilizar el ingreso o gasto, elige el mes y confirma el registro. Febrero ajusta los días inexistentes al último día del mes. Quitar la plantilla conserva el historial.

### Lectura local de prueba

El comando `npm run preparar-lector` instala las dependencias bloqueadas de `lector/` y genera en `public/lector/` el motor de Tesseract, los avisos de licencia y el modelo español. Estos archivos se sirven desde el mismo origen. Las imágenes se procesan en el navegador y no se suben ni se guardan desde la aplicación. La primera lectura necesita acceso a los recursos del sitio. El navegador decide si muestra la cámara o un selector de archivos. Se admiten JPG, PNG y WebP de hasta 30 MB. Si el lector no puede corroborar el total, solicita el ingreso manual. Verifica siempre comercio, fecha, monto y categoría. Para probar sin fotos, elige Usar boleta de ejemplo.

### Pendiente antes de publicar

Probar teclado, accesibilidad y permisos en equipos físicos. Verificar dependencias y preparar paquetes firmados. Completar la validación del acceso nativo y la persistencia con aislamiento entre usuarios antes de utilizar datos reales. El historial avanzado, las cuotas automáticas, los avisos del dispositivo, la captura y lectura nativas, la sincronización de metas y monedas y las compras siguen pendientes.

En la revisión de esta versión, `npm audit` informó de seis alertas moderadas y dos altas en la instalación móvil. Afectan a las cadenas de Expo con `minimatch` y de `react-native-svg` con `css-what` y `domutils`. No se admiten SVG aportados por el usuario en el lector. npm no ofrece una corrección compatible para todas las cadenas y propone retroceder a Expo 52 para una de ellas. Revisar y probar versiones compatibles antes de publicar. La auditoría independiente de `lector/` no informó de vulnerabilidades.
