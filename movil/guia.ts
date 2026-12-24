// Contenido revisado para la demo. La búsqueda solo recibe texto y temas públicos.
export const guia: [string, string, string][] = [
  [
    'Registrar un gasto o ingreso',
    'Toca +, elige Gasto o Ingreso y completa el concepto, el monto y la fecha. Revisa la cuenta y pulsa Guardar.',
    'agregar anotar compra salario sueldo registrar',
  ],
  [
    'Entender el saldo disponible',
    'En Inicio, toca Ver desglose. Al saldo de tus cuentas le restamos los pagos pendientes, incluidos los vencidos, y el ahorro reservado. La proyección incluye los movimientos futuros del mes.',
    'dinero diferencia proyeccion falta total balance',
  ],
  [
    'Elegir moneda',
    'Toca el código de arriba o abre Mis monedas. Busca el nombre o código, selecciona la moneda y pulsa Usar. Para pesos cubanos elige CUP y para uruguayos, UYU. Cada moneda tiene saldos independientes.',
    'cambiar cambio pesos cubanos cuba uruguay uruguayos dolares euros divisas principal clp usd uyu cup eur mxn cop ars pen brl dop ves bob pyg crc gtq hnl nio cad gbp',
  ],
  [
    'Registrar un cambio de moneda',
    'En Mis monedas, selecciona la moneda que entregas y pulsa Registrar cambio. Indica cuánto entregaste y cuánto recibiste. Revisa ambas cifras antes de confirmar. El cambio mueve fondos entre cuentas Principal.',
    'cambiar convertir conversion divisas tasa cotizacion revertir',
  ],
  [
    'Transferir entre cuentas',
    'En Mis cuentas, crea una segunda cuenta y pulsa Transferir. El total de esa moneda se mantiene. Solo puedes revertir si los fondos siguen disponibles.',
    'traspaso mover efectivo banco reversion',
  ],
  [
    'Corregir un movimiento',
    'En Movimientos, toca la fila. Puedes editar un registro manual o confirmar su eliminación. Si los montos están ocultos, toca antes el ojo.',
    'editar borrar eliminar gasto ingreso buscar filtro',
  ],
  [
    'Consultar el calendario',
    'Toca un día para ver importes. El verde indica ingresos, el rojo gastos y el naranja pagos pendientes. Usa las flechas para cambiar de período o toca el mes para elegir otro.',
    'semana dias fechas meses año',
  ],
  [
    'Pagar un recordatorio',
    'Abre la campana, elige el pendiente y toca Marcar como pagado. Al confirmar se registra un gasto hoy, el 18 de febrero en la demo. Si lo eliminas, el recordatorio vuelve a pendientes.',
    'vencimientos vencidos pagos alarmas avisos posponer',
  ],
  [
    'Repetir un movimiento',
    'En Movimientos recurrentes crea una plantilla. Selecciona el mes y confirma el registro una vez. Quitar la plantilla conserva el historial.',
    'recurrente automatico mensual repetir',
  ],
  [
    'Deudas y préstamos',
    'En Deudas o Préstamos anota el saldo pendiente. Cada abono crea un movimiento en Principal. Para corregirlo, elimina el movimiento y registra el abono otra vez.',
    'abonos cobrar pagar deuda prestamo',
  ],
  [
    'Fijar un presupuesto',
    'En Presupuestos toca Editar presupuesto. Puedes fijar límites por categoría. Si reservas dinero, completa la meta. Solo la reserva reduce el disponible.',
    'limites ahorro reservar gastos',
  ],
  [
    'Personalizar una meta',
    'En Metas de ahorro elige Agregar meta. Define moneda, objetivo, icono y color. Usa Actualizar meta para cambiar lo acumulado. Esto no mueve dinero de tus cuentas.',
    'ahorrar aportes retirar iconos colores',
  ],
  [
    'Comparar tus gastos',
    'En Análisis elige ingresos o gastos. Toca una categoría, una barra o un período para ver los movimientos. Se incluyen los registros futuros del mes.',
    'informes graficos pastel barras semanas',
  ],
  [
    'Crear categorías',
    'Abre Categorías, escribe el nombre y pulsa Añadir categoría. Si la quitas, tus registros anteriores se conservan.',
    'rubro clasificar',
  ],
  [
    'Escanear una boleta',
    'En la demo web, elige CLP y toca +, Gasto y Escáner inteligente. Prueba con una boleta ficticia. Verifica fecha, comercio y total antes de confirmar. Si aparece un duplicado, revisa tus movimientos.',
    'escaner factura ticket recibo foto galeria camara ia',
  ],
  [
    'Cambiar la apariencia',
    'Abre Ajustes y toca Apariencia. Elige verde o azul y el modo claro, oscuro o del sistema.',
    'tema diseno noche',
  ],
  [
    'Privacidad y datos de prueba',
    'El ojo oculta los importes en pantalla. Usa solo datos ficticios. Recargar o cerrar la demo borra los cambios. Aún no hay sincronización ni copia de seguridad en la demo móvil.',
    'guardar respaldo nube seguridad borrar cerrar sesion ocultar montos',
  ],
  [
    'Consultar Premium',
    'Abre Premium desde el menú o toca la corona. Es una vista previa sin compras ni cobros.',
    'suscripcion precio pagar planes',
  ],
]
const palabras = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
const omitidas = new Set(
  'que como cual donde puedo para mi mis los las por tengo una con del hago quiero'.split(' '),
)
export function buscarAyuda(texto: string) {
  if (!texto.trim()) return guia
  const terminos = [...new Set(palabras(texto).filter((t) => t.length > 1 && !omitidas.has(t)))]
  return guia
    .map((tema) => {
      const titulo = palabras(tema[0]),
        claves = palabras(tema[2])
      const puntos = terminos.reduce(
        (s, t) =>
          s +
          (titulo.includes(t)
            ? 3
            : claves.includes(t)
              ? 2
              : t.length >= 4 && [...titulo, ...claves].some((p) => p.startsWith(t))
                ? 1
                : 0),
        0,
      )
      return { tema, puntos }
    })
    .filter((r) => r.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos)
    .map((r) => r.tema)
}
