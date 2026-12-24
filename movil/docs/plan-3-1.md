# Finanzas del Hogar · Del prototipo 3.1 a la beta de Android

**Primera decisión.** Mantener gratuitos el registro manual, las monedas y la ayuda de uso. Reservar para Premium el escáner avanzado con IA. Evaluar más adelante el asistente de análisis personal. Una persona que cancele conserva acceso a sus registros.

La versión 3.1 sigue siendo una demostración en memoria con fecha fija. No introducir información privada. No hay cobros, cuentas reales ni IA remota en el cliente móvil. Las etapas siguientes son propuestas con condiciones de aceptación. El calendario depende de las pruebas y las cuentas de las tiendas.

## 1. Comprobaciones de la demo

- Inicio usa el 18 de febrero de 2026. Con los datos de ejemplo, $974.000 en cuentas menos $152.000 en pagos y $50.000 de reserva dejan $772.000 disponibles. Se incluyen $32.000 vencidos de enero. El gasto futuro de $14.000 deja una proyección de $758.000. Al confirmar el pago vencido baja el saldo total y se libera esa reserva por el mismo importe.
- En Mis monedas, cambiar 10.000 CLP por 412,25 UYU y registrar un gasto de 12,25 UYU. Quedan 400,00 UYU. La reversión queda bloqueada mientras falten fondos. Crear un ingreso de 300,50 CUP y comprobar que no cambia UYU. No hay cotización automática ni total que mezcle monedas.
- Crear dos cuentas, probar una transferencia con fecha anterior y después editar el ingreso que la financia. Debe mantenerse el saldo necesario al cierre de cada día de transferencia. Comprobar montos ocultos, modo oscuro y textos largos.
- Buscar «¿Cómo cambio a pesos cubanos?» en Ayuda. La guía local responde por temas. Un tema desconocido debe avisar que no se encontró.
- En escritorio, probar una boleta ficticia en CLP desde + → Gasto → Escáner inteligente. Verificar comercio, importe y fecha. Cerrar la demo descarta todo.

## 2. Datos privados y recuperación antes de la beta

1. Separar demo y sesión real. Sustituir la fecha fija por la fecha local en la sesión real y probar cambio de zona horaria, medianoche y cierres de año. Guardar fecha civil, moneda ISO y unidades mínimas enteras. No reinterpretar registros antiguos al cambiar la preferencia.
2. Revisar la autenticación y las reglas de la web como referencia. Configurar una app Android de pruebas con su identificador y huellas de firma. Integrar Firebase Authentication con Google. Preparar el identificador de iOS y revisar los requisitos de acceso de Apple.
3. Aislar documentos bajo el identificador del propietario. Denegar por defecto. Validar identidad, tipos, campos permitidos, importes y vínculos. Validar de nuevo en el servidor cuando se use el SDK de administración. El cliente no otorga Premium ni modifica cuotas. Añadir App Check como protección complementaria.
4. Guardar cada cambio como una operación indivisible con identificador único. Resolver reintentos, doble toque y conflictos entre dos teléfonos. Cifrar los datos locales sensibles, proteger claves en el almacén seguro del sistema y aislar la caché por usuario. Cerrar escuchas y borrar datos locales al salir. Definir qué ocurre con cambios aún sin sincronizar antes de cerrar sesión.
5. Probar reglas en emuladores con usuario A, usuario B y sesión anónima. Intentar leer, escribir y listar datos ajenos. Probar recuperación tras reinicio, modo avión y reconexión. Ensayar exportación, borrado de cuenta y restauración desde una copia de prueba.

**Para avanzar** deben pasar todas las pruebas de aislamiento y conciliación, sin pérdidas ni duplicados. No publicar reglas en producción durante esta fase.

## 3. Última revisión funcional

- Priorizar editar y archivar cuentas con historial, saldos iniciales separados de ingresos, aviso de duplicados manuales, cuotas y recordatorios locales opcionales. Una cuota pagada genera un único gasto. Una meta vinculada a una cuenta no suma dinero adicional.
- Probar teclado decimal, importes extremos, etiquetas de lector de pantalla, contraste, texto grande, navegación atrás, cámara y permisos denegados en un Android físico. Mantener el registro manual disponible. Repetir en iPhone antes de su beta.
- Revisar las cadenas de dependencias de Expo y react-native-svg. Actualizar a versiones compatibles, repetir auditoría y pruebas. Documentar exposición y mitigación si el proveedor aún no tiene corrección. No forzar una degradación automática del SDK.
- Dejar las comparaciones anuales y los informes avanzados para después de validar los saldos y los flujos diarios.

## 4. Escáner Premium con IA

**Experiencia.** En + → Gasto → Escáner inteligente, tomar o elegir una foto, recortar, revisar campos y confirmar. La pantalla marca lo dudoso. El usuario siempre puede corregir o cancelar. Si se pierde la conexión, queda disponible el formulario manual.

1. Probar reconocimiento local en Android con ML Kit y en iOS con Vision. Corregir orientación y perspectiva. Verificar tipo, peso y dimensiones del archivo. Eliminar metadatos y recortar identificadores, datos de tarjeta y códigos innecesarios.
2. Explicar qué se enviaría y solicitar consentimiento antes de usar la nube. Preferir texto mínimo. Si hace falta una imagen, mostrar el recorte y pedir autorización. Verificar condiciones de tratamiento, ubicación y retención del proveedor antes del piloto. Evitar imágenes y texto financiero en registros técnicos.
3. Una función del servidor comprueba identidad, App Check, suscripción, cupo y límite de gasto. Solo el servidor accede a la clave. Comparar modelos con visión y salida estructurada, por ejemplo mediante la API Responses de OpenAI. Elegir por precisión, costo por boleta correcta y latencia, usando el mismo conjunto de prueba.
4. Solicitar comercio, fecha, moneda, total, impuestos, descuentos y categoría sugerida. Devolver vacíos los campos inciertos. Tratar el contenido de la boleta como datos, ignorar instrucciones impresas y no conceder al modelo permisos de escritura. Validar cantidades con código. Distinguir total, efectivo entregado, vuelto y propina. Un símbolo $ por sí solo no identifica la moneda.
5. Avisar ante coincidencia de fecha, comercio, monto y moneda. Generar un único gasto tras la confirmación. Evitar duplicados y consumo doble del cupo en reintentos. Descartar la imagen temporal tras el tratamiento.

**Piloto propuesto.** Empezar con 150 boletas ficticias o autorizadas, 50 por cada moneda inicial CLP, UYU y CUP. Incluir sombras, fotos giradas, decimales, descuentos y recibos ilegibles. Separar casos de ajuste y evaluación. Medir por moneda la coincidencia exacta de total y moneda en los legibles, correcciones, rechazos, tiempo y costo. Objetivo inicial del 98 % de aciertos en total y moneda por grupo legible, cero registros sin confirmar y cero duplicados por reintento. Ampliar la muestra antes del lanzamiento. No ofrecer lectura en una moneda que aún no se haya validado.

## 5. Asistente de la app

**Ayuda gratuita.** Ampliar la guía de guia.ts con una ficha aprobada por pantalla, botón, permiso y error. Cada ficha indica versión de app, plataforma, pasos, limitaciones y destino. Actualizarla con cada cambio del menú. Enviar solo la pregunta depurada y los fragmentos pertinentes si el usuario elige la consulta en línea. Mantener la búsqueda local sin conexión.

- «¿Cómo uso pesos cubanos?» → Mis monedas → CUP → Usar CUP.
- «¿Por qué bajó mi disponible?» → explicar la fórmula y ofrecer Ver desglose. Para una respuesta con cifras se necesita una función distinta con permiso explícito.
- Si falta información, pedir una aclaración o abrir el tema de ayuda. Solo permitir enlaces internos conocidos. No inventar botones, precios ni funciones futuras.

**Consultas personales opcionales.** En otra etapa, una consulta de solo lectura obtiene totales de la cuenta autenticada por período y moneda. El cálculo se hace con código. Mostrar las cifras localmente cuando sea posible. No entregar al modelo el historial completo ni permitirle guardar, borrar, transferir o cobrar. Probar preguntas ambiguas, desconocidas y que intenten acceder a otra cuenta. Validar al menos una pregunta por cada acción y repetir las pruebas con cada versión.

## 6. Precio, administración y tiendas

| Decisión | Propuesta para validar |
| --- | --- |
| Gratis | Registro manual, cuentas, calendario, monedas, presupuestos básicos y guía local. |
| Premium individual | Escáner con IA y, tras validarlos, informes avanzados y consultas personales opcionales. |
| Precio inicial en Chile | Ensayar $2.990 CLP mensuales o $29.900 CLP anuales. Es una hipótesis comercial sin cobros. Confirmar después del piloto y revisar precios locales, impuestos y tarifas por tienda. |
| Límite de prueba | Simular 30 lecturas al mes. Medir uso real y costo en el percentil 95. Ajustar el límite antes de anunciarlo. No ofrecer uso ilimitado sin conocer los costos. |
| Rentabilidad | Restar al ingreso neto de tienda el costo de IA, procesamiento, infraestructura y soporte. Hacer también el cálculo con el precio anual prorrateado y uso completo del cupo. |

- **Propietario.** Controlar precios, países, versiones y lanzamientos desde Google Play Console y, después, App Store Connect. Reservar al propietario las cuentas, contratos, información fiscal y firma. Activar verificación en dos pasos y usar permisos mínimos.
- **Compras.** Probar Google Play Billing y StoreKit en entornos de prueba. Verificar compras en servidor, gestionar renovación, gracia, restauración, cancelación, vencimiento y reembolso. Conciliar notificaciones repetidas o desordenadas.
- **Administración.** Mantener configuración del servidor para suspender IA, fijar cuotas y limitar costos. Alertas de facturación y tope propio de consumo. Medir fallos y uso agregado sin abrir finanzas personales. Mantener GitHub para código y revisiones.
- **Salida.** Revisar política de privacidad, eliminación de cuenta, permisos, declaraciones de datos y licencias. Generar un paquete Android firmado para pruebas internas, luego beta cerrada y publicación gradual. Repetir con TestFlight antes de iOS. Supervisar errores sin datos sensibles y preparar una versión correctiva. Las actualizaciones instalables se distribuyen por las tiendas.

**Siguiente entrega recomendada.** Sesión de prueba Android con dos cuentas aisladas, persistencia y recuperación verificadas. El piloto de IA puede prepararse con material sintético en paralelo. La activación de cobros, los envíos de datos a proveedores y la publicación requieren una decisión separada del propietario.
