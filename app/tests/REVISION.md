# Revisión de desarrollo

## Alcance

Se probaron la aplicación local y la PWA compilada en Chromium, con datos
ficticios. La sincronización de prueba utiliza los emuladores de Authentication
y Firestore. Las instrucciones reproducibles están en [firestore/README.md](firestore/README.md).
La verificación no incluyó una publicación, un inicio de sesión real con Google
ni la consulta de las reglas activas del proyecto real.

## Resultados

- Dos ejecuciones finales de la suite con 45 pruebas aprobadas cada una.
  ESLint y la compilación terminaron correctamente.
- Dos pestañas conservaron meses distintos. Con enero en 48.000 CLP y un
  gasto de 60.000 CLP en febrero, marzo mostró −12.000 CLP. Al registrar
  15.000 CLP de ingreso en enero, marzo pasó a 3.000 CLP.
- Se verificaron conflictos de edición, papelera, restauración, aislamiento
  de cuentas y cierre de sesión. Se añadió una lectura transaccional al
  recibir un saldo ausente, incluida la vuelta a la primera cuenta.
- En el modo local se verificó la exportación de CSV, la descarga y
  restauración de JSON y el rechazo de una copia con un mes inválido.
  La prueba de cuota simula un fallo de escritura y verifica la reversión.
- La PWA cargó sin conexión tras la primera visita. El manifiesto y las
  dimensiones de sus tres iconos coincidieron. Se observaron nueve recursos
  locales en CacheStorage. Las rutas de prueba fuera del entorno local y
  las rutas desconocidas dejaron de abrir el panel financiero.
- El escáner pasó las pruebas de archivos, avisos, reconocimiento y reintento
  tras una imagen inválida. Falta verificar cámara y OCR con teléfonos reales.

## Pendientes antes de producción

1. El modo original en la raíz conserva datos en localStorage sin cifrado.
   En un equipo compartido otro usuario del mismo perfil puede verlos. Evitar
   datos reales durante estas pruebas. No borrar el contenido ni vincularlo a
   una identidad sin consentimiento. Los respaldos JSON y CSV contienen datos
   sin cifrar. La reversión de varias escrituras no protege frente a un cierre
   abrupto del navegador o cambios simultáneos en otra pestaña.
2. Verificar el proveedor Google, dominios, reglas y región en Firebase Console.
   Mantener la denegación de acceso real mientras se valida la integración.
   Probar recuperación, revocación, eliminación de cuenta y costos de lectura
   antes de activar la sincronización para personas reales.
3. npm audit informó cuatro paquetes con riesgo moderado en la cadena de
   compilación de la PWA. Revisar actualizaciones compatibles de Workbox,
   glob y minimatch. No se forzaron versiones.
4. El módulo HEIC supera el umbral de tamaño de Vite. Tesseract usa recursos
   externos por defecto. Comprobar la primera carga del OCR sin red, revisar
   el alojamiento de los recursos y configurar las cabeceras de seguridad
   antes del despliegue. Verificar también la instalación en dispositivos físicos.
