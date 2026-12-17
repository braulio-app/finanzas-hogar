import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import EscanearBoleta from './EscanearBoleta'

const categoriasGasto = [
  'Alimentación',
  'Arriendo',
  'Gastos comunes',
  'Agua',
  'Luz',
  'Gas',
  'Transporte',
  'Salud',
  'Educación',
  'Compras',
  'Ahorro',
  'Otros',
]

const categoriasIngreso = [
  'Sueldo',
  'Ingreso extra',
  'Venta',
  'Reembolso',
  'Otros',
]

const METODOS_PAGO = ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Otro']

function descripcionPago(movimiento) {
  if (movimiento.tipo !== 'gasto') return ''
  const metodo = METODOS_PAGO.includes(movimiento.metodoPago)
    ? movimiento.metodoPago : 'Sin especificar'
  const etiqueta = typeof movimiento.etiquetaPago === 'string'
    ? movimiento.etiquetaPago.trim() : ''
  return `${metodo}${etiqueta ? ` · ${etiqueta}` : ''}`
}

const coloresGrafico = [
  '#28745b',
  '#3ba77b',
  '#6b9f8b',
  '#c69a55',
  '#7a8fb8',
  '#b36f6f',
  '#8b78ad',
  '#58a6a6',
  '#b18a5a',
  '#7f9d63',
  '#a86f8c',
  '#7d8b86',
]

function leerJSON(clave, respaldo) {
  try {
    const valor = localStorage.getItem(clave)
    return valor ? JSON.parse(valor) : respaldo
  } catch {
    return respaldo
  }
}

function fechaLocal() {
  const ahora = new Date()

  const anio = ahora.getFullYear()
  const mes = String(
    ahora.getMonth() + 1
  ).padStart(2, '0')

  const dia = String(
    ahora.getDate()
  ).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

function mesActualReal() {
  return fechaLocal().slice(0, 7)
}

function moverMes(mes, cantidad) {
  const [anio, numeroMes] =
    mes.split('-').map(Number)

  const fecha = new Date(
    anio,
    numeroMes - 1 + cantidad,
    1
  )

  return `${fecha.getFullYear()}-${String(
    fecha.getMonth() + 1
  ).padStart(2, '0')}`
}

function ordenarMeses(lista) {
  return [
    ...new Set(
      lista.filter(Boolean)
    ),
  ].sort()
}

function completarMeses(lista) {
  const ordenados =
    ordenarMeses(lista)

  if (ordenados.length <= 1) {
    return ordenados
  }

  const resultado = []

  let actual = ordenados[0]
  const ultimo =
    ordenados.at(-1)

  while (actual <= ultimo) {
    resultado.push(actual)

    if (actual === ultimo) {
      break
    }

    actual = moverMes(
      actual,
      1
    )
  }

  return resultado
}

function agregarMesesHasta(
  lista,
  objetivo
) {
  const ordenados =
    ordenarMeses(lista)

  if (ordenados.length === 0) {
    return [objetivo]
  }

  const resultado = [
    ...ordenados,
  ]

  let ultimo =
    resultado.at(-1)

  while (ultimo < objetivo) {
    ultimo = moverMes(
      ultimo,
      1
    )

    resultado.push(ultimo)
  }

  return resultado
}

function generarCalendario(
  primerMes,
  cantidadMeses
) {
  return Array.from(
    {
      length:
        cantidadMeses,
    },
    (_, indice) =>
      moverMes(
        primerMes,
        indice
      )
  )
}

function ultimoDiaDelMes(mes) {
  const [anio, numeroMes] =
    mes.split('-').map(Number)

  const dia = new Date(
    anio,
    numeroMes,
    0
  ).getDate()

  return `${mes}-${String(
    dia
  ).padStart(2, '0')}`
}

function fechaParaMes(mes) {
  const hoy = fechaLocal()

  if (hoy.startsWith(mes)) {
    return hoy
  }

  return `${mes}-01`
}

function diferenciaMeses(
  desde,
  hasta
) {
  const [anio1, mes1] =
    desde.split('-').map(Number)

  const [anio2, mes2] =
    hasta.split('-').map(Number)

  return (
    (anio2 - anio1) *
      12 +
    (mes2 - mes1)
  )
}

function descargarArchivo(
  contenido,
  nombre,
  tipo
) {
  const blob = new Blob(
    [contenido],
    {
      type: tipo,
    }
  )

  const url =
    URL.createObjectURL(
      blob
    )

  const enlace =
    document.createElement(
      'a'
    )

  enlace.href = url
  enlace.download = nombre

  document.body.appendChild(
    enlace
  )

  enlace.click()
  enlace.remove()

  URL.revokeObjectURL(url)
}

// Presentación animada: no modifica saldos ni movimientos.
function DineroAnimado({ valor, formatoDinero }) {
  const numero = Number(valor) || 0
  const [mostrado, setMostrado] = useState(numero)

  useEffect(() => {
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reducido || document.visibilityState === 'hidden') {
      setMostrado(numero)
      return undefined
    }

    let animacion = 0
    let inicio = null
    const duracion = 650
    // Se anima solo el texto visible; el dato financiero original permanece intacto.
    setMostrado(0)
    const avanzar = (tiempo) => {
      if (inicio === null) inicio = tiempo
      const progreso = Math.min((tiempo - inicio) / duracion, 1)
      const suavizado = 1 - Math.pow(1 - progreso, 3)
      setMostrado(Math.round(numero * suavizado))
      if (progreso < 1) animacion = requestAnimationFrame(avanzar)
      else setMostrado(numero)
    }
    animacion = requestAnimationFrame(avanzar)
    return () => cancelAnimationFrame(animacion)
  }, [numero])

  return (
    <span aria-label={formatoDinero(numero)}>
      <span aria-hidden="true">{formatoDinero(mostrado)}</span>
    </span>
  )
}

function saludoDelDia() {
  const hora = new Date().getHours()
  return hora < 12 ? '¡Buen día!' : hora < 20 ? '¡Buenas tardes!' : '¡Buenas noches!'
}

function App() {
  const [
    modoOscuro,
    setModoOscuro,
  ] = useState(
    () =>
      localStorage.getItem(
        'modoOscuro'
      ) === 'true'
  )

  const [
    movimientos,
    setMovimientos,
  ] = useState(
    () =>
      leerJSON(
        'movimientos',
        []
      )
  )

  const [
    meses,
    setMeses,
  ] = useState(() => {
    const nuevos =
      leerJSON(
        'finanzas_meses',
        null
      )

    if (
      Array.isArray(nuevos) &&
      nuevos.length > 0
    ) {
      return completarMeses(
        nuevos
      )
    }

    const mesesViejos =
      leerJSON(
        'meses',
        {}
      )

    const lista = [
      ...Object.keys(
        mesesViejos || {}
      ),

      ...movimientos.map(
        (movimiento) =>
          movimiento.fecha?.slice(
            0,
            7
          )
      ),
    ]

    const encontrados =
      completarMeses(
        lista
      )

    if (
      encontrados.length >
      0
    ) {
      return encontrados
    }

    const presupuestoViejo =
      Number(
        localStorage.getItem(
          'presupuesto'
        )
      ) || 0

    return presupuestoViejo >
      0
      ? [mesActualReal()]
      : []
  })

  const [
    saldoInicialBase,
    setSaldoInicialBase,
  ] = useState(() => {
    const nuevo =
      localStorage.getItem(
        'finanzas_saldo_inicial'
      )

    if (nuevo !== null) {
      return (
        Number(nuevo) || 0
      )
    }

    const mesesViejos =
      leerJSON(
        'meses',
        {}
      )

    const primerMes =
      ordenarMeses(
        Object.keys(
          mesesViejos || {}
        )
      )[0]

    const valorViejo =
      primerMes
        ? Number(
            mesesViejos[
              primerMes
            ]?.dineroInicial
          ) || 0
        : 0

    if (valorViejo > 0) {
      return valorViejo
    }

    return (
      Number(
        localStorage.getItem(
          'presupuesto'
        )
      ) || 0
    )
  })

  const [
    saldoInicialEdicion,
    setSaldoInicialEdicion,
  ] = useState(() =>
    String(
      saldoInicialBase
    )
  )

  const [mostrarEditorSaldo, setMostrarEditorSaldo] = useState(false)
  const [mostrarSaludo, setMostrarSaludo] = useState(true)
  useEffect(() => {
    const temporizador = setTimeout(() => setMostrarSaludo(false), 9000)
    return () => clearTimeout(temporizador)
  }, [])


  const mesesOrdenados =
    useMemo(
      () =>
        ordenarMeses(
          meses
        ),
      [meses]
    )

  const [
    mesSeleccionado,
    setMesSeleccionado,
  ] = useState(() => {
    const guardado =
      localStorage.getItem(
        'finanzas_mes_seleccionado'
      ) ||
      localStorage.getItem(
        'mesSeleccionado'
      )

    if (
      guardado &&
      guardado !==
        'todos' &&
      meses.includes(
        guardado
      )
    ) {
      return guardado
    }

    return (
      ordenarMeses(
        meses
      ).at(-1) || ''
    )
  })

  const [
    seccion,
    setSeccion,
  ] = useState('inicio')

  const [
    mostrarAyuda,
    setMostrarAyuda,
  ] = useState(false)

  const [
    mostrarGuiaInicial,
    setMostrarGuiaInicial,
  ] = useState(
    () =>
      localStorage.getItem(
        'finanzas_guia_inicial_vista'
      ) !== 'true'
  )

  const [
    mostrarNuevoMes,
    setMostrarNuevoMes,
  ] = useState(false)

  const [
    mesNuevo,
    setMesNuevo,
  ] = useState('')

  const [
    notificacionMes,
    setNotificacionMes,
  ] = useState(null)

  const [
    ultimoEliminado,
    setUltimoEliminado,
  ] = useState(null)

  const [
    mesInicio,
    setMesInicio,
  ] = useState(
    mesActualReal()
  )

  const [
    dineroInicio,
    setDineroInicio,
  ] = useState('')

  const [
    metasPorMes,
    setMetasPorMes,
  ] = useState(() => {
    const nuevas =
      leerJSON(
        'finanzas_metas_por_mes',
        null
      )

    if (nuevas) {
      return nuevas
    }

    const vieja =
      Number(
        localStorage.getItem(
          'metaAhorro'
        )
      ) || 0

    return vieja > 0
      ? {
          __legacy__:
            vieja,
        }
      : {}
  })

  const [
    limitesPorMes,
    setLimitesPorMes,
  ] = useState(() => {
    const nuevos =
      leerJSON(
        'finanzas_limites_por_mes',
        null
      )

    if (nuevos) {
      return nuevos
    }

    const viejos =
      leerJSON(
        'presupuestoCategorias',
        {}
      )

    return Object.keys(
      viejos
    ).length > 0
      ? {
          __legacy__:
            viejos,
        }
      : {}
  })

  const [
    tipo,
    setTipo,
  ] = useState('gasto')

  const [
    nombre,
    setNombre,
  ] = useState('')

  const [
    monto,
    setMonto,
  ] = useState('')

  const [
    categoria,
    setCategoria,
  ] = useState(
    'Alimentación'
  )

  const [metodoPago, setMetodoPago] = useState('Débito')
  const [etiquetaPago, setEtiquetaPago] = useState('')

  const [
    fecha,
    setFecha,
  ] = useState(() =>
    mesSeleccionado
      ? fechaParaMes(
          mesSeleccionado
        )
      : fechaLocal()
  )

  const [
    editandoId,
    setEditandoId,
  ] = useState(null)

  const formularioRef =
    useRef(null)

  const archivoRespaldoRef =
    useRef(null)

  const calendario10Anos =
    useMemo(
      () =>
        generarCalendario(
          mesActualReal(),
          120
        ),
      []
    )

  const ultimoMesCalendario =
    calendario10Anos.at(-1)

  useEffect(() => {
    localStorage.setItem(
      'modoOscuro',
      modoOscuro
    )
  }, [modoOscuro])

  useEffect(() => {
    localStorage.setItem(
      'movimientos',
      JSON.stringify(
        movimientos
      )
    )
  }, [movimientos])

  useEffect(() => {
    localStorage.setItem(
      'finanzas_meses',
      JSON.stringify(
        mesesOrdenados
      )
    )
  }, [mesesOrdenados])

  useEffect(() => {
    localStorage.setItem(
      'finanzas_saldo_inicial',
      saldoInicialBase
    )
  }, [saldoInicialBase])

  useEffect(() => {
    setSaldoInicialEdicion(
      String(
        saldoInicialBase
      )
    )
  }, [saldoInicialBase])

  useEffect(() => {
    if (
      mesSeleccionado
    ) {
      localStorage.setItem(
        'finanzas_mes_seleccionado',
        mesSeleccionado
      )
    }
  }, [mesSeleccionado])

  useEffect(() => {
    localStorage.setItem(
      'finanzas_metas_por_mes',
      JSON.stringify(
        metasPorMes
      )
    )
  }, [metasPorMes])

  useEffect(() => {
    localStorage.setItem(
      'finanzas_limites_por_mes',
      JSON.stringify(
        limitesPorMes
      )
    )
  }, [limitesPorMes])

  useEffect(() => {
    if (
      !ultimoEliminado
    ) {
      return undefined
    }

    const temporizador =
      setTimeout(
        () => {
          setUltimoEliminado(
            null
          )
        },
        6000
      )

    return () =>
      clearTimeout(
        temporizador
      )
  }, [ultimoEliminado])

  useEffect(() => {
    if (
      mesesOrdenados.length >
        0 &&
      !mesesOrdenados.includes(
        mesSeleccionado
      )
    ) {
      setMesSeleccionado(
        mesesOrdenados.at(
          -1
        )
      )
    }
  }, [
    mesesOrdenados,
    mesSeleccionado,
  ])

  useEffect(() => {
    if (
      mesSeleccionado &&
      editandoId === null
    ) {
      setFecha(
        fechaParaMes(
          mesSeleccionado
        )
      )
    }
  }, [
    mesSeleccionado,
    editandoId,
  ])

  const datosMeses =
    useMemo(() => {
      const resultado = {}

      mesesOrdenados.forEach(
        (
          mes,
          indice
        ) => {
          const movimientosMes =
            movimientos.filter(
              (
                movimiento
              ) =>
                movimiento.fecha?.startsWith(
                  mes
                )
            )

          const ingresos =
            movimientosMes
              .filter(
                (
                  movimiento
                ) =>
                  movimiento.tipo ===
                  'ingreso'
              )
              .reduce(
                (
                  total,
                  movimiento
                ) =>
                  total +
                  Number(
                    movimiento.monto
                  ),
                0
              )

          const gastos =
            movimientosMes
              .filter(
                (
                  movimiento
                ) =>
                  movimiento.tipo ===
                  'gasto'
              )
              .reduce(
                (
                  total,
                  movimiento
                ) =>
                  total +
                  Number(
                    movimiento.monto
                  ),
                0
              )

          const saldoInicial =
            indice === 0
              ? saldoInicialBase
              : resultado[
                  mesesOrdenados[
                    indice -
                      1
                  ]
                ].saldoFinal

          resultado[mes] = {
            saldoInicial,
            ingresos,
            gastos,

            diferencia:
              ingresos -
              gastos,

            saldoFinal:
              saldoInicial +
              ingresos -
              gastos,
          }
        }
      )

      return resultado
    }, [
      mesesOrdenados,
      movimientos,
      saldoInicialBase,
    ])

  const datosActuales =
    datosMeses[
      mesSeleccionado
    ] || {
      saldoInicial: 0,
      ingresos: 0,
      gastos: 0,
      diferencia: 0,
      saldoFinal: 0,
    }

  const indiceMes =
    mesesOrdenados.indexOf(
      mesSeleccionado
    )

  const mesAnterior =
    indiceMes > 0
      ? mesesOrdenados[
          indiceMes - 1
        ]
      : null

  const mesSiguiente =
    indiceMes >= 0 &&
    indiceMes <
      mesesOrdenados.length -
        1
      ? mesesOrdenados[
          indiceMes + 1
        ]
      : null

  const movimientosMes =
    movimientos
      .filter(
        (movimiento) =>
          movimiento.fecha?.startsWith(
            mesSeleccionado
          )
      )
      .sort((a, b) => {
        const porFecha =
          String(
            b.fecha
          ).localeCompare(
            String(
              a.fecha
            )
          )

        if (
          porFecha !== 0
        ) {
          return porFecha
        }

        return (
          Number(b.id) -
          Number(a.id)
        )
      })

  const gastosPorCategoria =
    categoriasGasto
      .map(
        (
          nombreCategoria
        ) => {
          const total =
            movimientosMes
              .filter(
                (
                  movimiento
                ) =>
                  movimiento.tipo ===
                    'gasto' &&
                  movimiento.categoria ===
                    nombreCategoria
              )
              .reduce(
                (
                  suma,
                  movimiento
                ) =>
                  suma +
                  Number(
                    movimiento.monto
                  ),
                0
              )

          return {
            nombre:
              nombreCategoria,

            total,

            porcentaje:
              datosActuales.gastos >
              0
                ? Math.round(
                    (total /
                      datosActuales.gastos) *
                      100
                  )
                : 0,

            porcentajeExacto:
              datosActuales.gastos >
              0
                ? (total /
                    datosActuales.gastos) *
                  100
                : 0,
          }
        }
      )
      .filter(
        (item) =>
          item.total > 0
      )
      .sort(
        (a, b) =>
          b.total -
          a.total
      )

  const categoriaPrincipal =
    gastosPorCategoria[0] ||
    null

  let acumuladoGrafico = 0

  const segmentosGrafico =
    gastosPorCategoria.map(
      (item, indice) => {
        const inicio =
          acumuladoGrafico

        acumuladoGrafico +=
          item.porcentajeExacto

        const final =
          acumuladoGrafico

        return `${
          coloresGrafico[
            indice %
              coloresGrafico.length
          ]
        } ${inicio}% ${final}%`
      }
    )

  const fondoGrafico =
    segmentosGrafico.length >
    0
      ? `conic-gradient(${segmentosGrafico.join(
          ', '
        )})`
      : '#dce8e2'

  const mesesGrafico =
    mesesOrdenados
      .filter(
        (mes) =>
          mes <=
          mesSeleccionado
      )
      .slice(-6)

  const mayorMovimientoGrafico =
    Math.max(
      1,

      ...mesesGrafico.flatMap(
        (mes) => [
          datosMeses[mes]
            ?.ingresos || 0,

          datosMeses[mes]
            ?.gastos || 0,
        ]
      )
    )

  const metaMes =
    Number(
      metasPorMes[
        mesSeleccionado
      ] ??
        metasPorMes.__legacy__
    ) || 0

  const limitesMes =
    limitesPorMes[
      mesSeleccionado
    ] ||
    limitesPorMes.__legacy__ ||
    {}

  const avanceMeta =
    Math.max(
      datosActuales.diferencia,
      0
    )

  const porcentajeMeta =
    metaMes > 0
      ? Math.min(
          Math.round(
            (avanceMeta /
              metaMes) *
              100
          ),
          100
        )
      : 0

  const formatoDinero = (
    valor
  ) =>
    new Intl.NumberFormat(
      'es-CL',
      {
        style:
          'currency',
        currency: 'CLP',

        maximumFractionDigits:
          0,
      }
    ).format(
      Number(valor) || 0
    )

  const nombreDelMes = (
    mes
  ) => {
    if (!mes) {
      return ''
    }

    const [
      anio,
      numeroMes,
    ] =
      mes
        .split('-')
        .map(Number)

    const nombreMes =
      new Date(
        anio,
        numeroMes - 1,
        1
      ).toLocaleDateString(
        'es-CL',
        {
          month: 'long',
          year: 'numeric',
        }
      )

    return (
      nombreMes
        .charAt(0)
        .toUpperCase() +
      nombreMes.slice(1)
    )
  }

  const nombreMesCorto = (
    mes
  ) => {
    if (!mes) {
      return ''
    }

    const [
      anio,
      numeroMes,
    ] =
      mes
        .split('-')
        .map(Number)

    return new Date(
      anio,
      numeroMes - 1,
      1
    ).toLocaleDateString(
      'es-CL',
      {
        month: 'short',
      }
    )
  }

  const formatoFecha = (
    fechaMovimiento
  ) => {
    if (
      !fechaMovimiento
    ) {
      return ''
    }

    const [
      anio,
      mes,
      dia,
    ] =
      fechaMovimiento.split(
        '-'
      )

    return `${dia}/${mes}/${anio}`
  }

  const obtenerSaldoHasta = (
    mesObjetivo
  ) => {
    const disponibles =
      mesesOrdenados.filter(
        (mes) =>
          mes <=
          mesObjetivo
      )

    const ultimo =
      disponibles.at(-1)

    return ultimo
      ? datosMeses[ultimo]
          ?.saldoFinal || 0
      : saldoInicialBase
  }

  useEffect(() => {
    if (
      mesesOrdenados.length ===
      0
    ) {
      return undefined
    }

    const comprobarCambioDeMes =
      () => {
        const mesReal =
          mesActualReal()

        const ultimoVisto =
          localStorage.getItem(
            'finanzas_ultimo_mes_real'
          )

        const ultimoRegistrado =
          mesesOrdenados.at(
            -1
          )

        if (
          mesReal >
          ultimoRegistrado
        ) {
          setMeses(
            (actuales) =>
              agregarMesesHasta(
                actuales,
                mesReal
              )
          )
        }

        if (!ultimoVisto) {
          localStorage.setItem(
            'finanzas_ultimo_mes_real',
            mesReal
          )

          if (
            mesReal >
            ultimoRegistrado
          ) {
            setMesSeleccionado(
              mesReal
            )

            setSeccion(
              'inicio'
            )
          }

          return
        }

        if (
          mesReal >
          ultimoVisto
        ) {
          const anteriorReal =
            moverMes(
              mesReal,
              -1
            )

          const saldoAnterior =
            obtenerSaldoHasta(
              anteriorReal
            )

          setNotificacionMes({
            mesNuevo:
              mesReal,

            mesAnterior:
              anteriorReal,

            saldoAnterior,

            mesesPasados:
              diferenciaMeses(
                ultimoVisto,
                mesReal
              ),
          })

          setMesSeleccionado(
            mesReal
          )

          setSeccion(
            'inicio'
          )

          localStorage.setItem(
            'finanzas_ultimo_mes_real',
            mesReal
          )
        }
      }

    comprobarCambioDeMes()

    const intervalo =
      setInterval(
        comprobarCambioDeMes,
        60000
      )

    return () =>
      clearInterval(
        intervalo
      )
  }, [
    mesesOrdenados,
    datosMeses,
    saldoInicialBase,
  ])

  const ultimoMesExistente =
    mesesOrdenados.at(-1) ||
    ''

  const proximoMes =
    ultimoMesExistente
      ? moverMes(
          ultimoMesExistente,
          1
        )
      : mesActualReal()

  const opcionesMesNuevo =
    calendario10Anos.filter(
      (mes) =>
        !ultimoMesExistente ||
        mes >
          ultimoMesExistente
    )

  const cerrarGuiaInicial =
    () => {
      localStorage.setItem(
        'finanzas_guia_inicial_vista',
        'true'
      )

      setMostrarGuiaInicial(
        false
      )
    }

  const iniciarAplicacion = (
    e
  ) => {
    e.preventDefault()

    if (!mesInicio) {
      alert(
        'Selecciona el mes con el que quieres comenzar.'
      )
      return
    }

    if (
      dineroInicio === '' ||
      Number(
        dineroInicio
      ) < 0
    ) {
      alert(
        'Escribe cuánto dinero tienes disponible para comenzar.'
      )
      return
    }

    setMeses([
      mesInicio,
    ])

    setSaldoInicialBase(
      Number(
        dineroInicio
      )
    )

    setMesSeleccionado(
      mesInicio
    )

    setFecha(
      fechaParaMes(
        mesInicio
      )
    )

    localStorage.setItem(
      'finanzas_ultimo_mes_real',
      mesActualReal()
    )

    setMostrarGuiaInicial(
      true
    )
  }

  const abrirNuevoMes =
    () => {
      if (
        opcionesMesNuevo.length ===
        0
      ) {
        alert(
          'Has llegado al límite del calendario actual de 10 años.'
        )
        return
      }

      setMesNuevo(
        opcionesMesNuevo.includes(
          proximoMes
        )
          ? proximoMes
          : opcionesMesNuevo[0]
      )

      setMostrarNuevoMes(
        true
      )
    }

  const crearNuevoMes =
    () => {
      if (!mesNuevo) {
        return
      }

      setMeses(
        (actuales) =>
          agregarMesesHasta(
            actuales,
            mesNuevo
          )
      )

      setMesSeleccionado(
        mesNuevo
      )

      setMostrarNuevoMes(
        false
      )

      setSeccion(
        'inicio'
      )

      limpiarFormulario(
        mesNuevo
      )
    }

  const cambiarMes = (
    mes
  ) => {
    setMesSeleccionado(
      mes
    )

    setEditandoId(
      null
    )
  }

  const cambiarTipo = (
    nuevoTipo
  ) => {
    setTipo(
      nuevoTipo
    )

    setCategoria(
      nuevoTipo === 'gasto'
        ? 'Alimentación'
        : 'Sueldo'
    )
  }

  const limpiarFormulario = (
    mes = mesSeleccionado
  ) => {
    setNombre('')
    setMonto('')
    setEditandoId(null)
    setTipo('gasto')
    setMetodoPago('Débito')
    setEtiquetaPago('')

    setCategoria(
      'Alimentación'
    )

    if (mes) {
      setFecha(
        fechaParaMes(
          mes
        )
      )
    }
  }

  const confirmarGastoEscaneado = (datos) => {
    const nombreLimpio = String(datos.nombre || '').trim()
    const montoLimpio = Number(datos.monto)
    const fechaLimpia = String(datos.fecha || '')

    if (!nombreLimpio || !Number.isFinite(montoLimpio) || montoLimpio <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fechaLimpia) ||
        !fechaLimpia.startsWith(mesSeleccionado) ||
        !categoriasGasto.includes(datos.categoria)) {
      window.alert('Revisa los datos de la boleta. La compra debe pertenecer al mes seleccionado.')
      return
    }

    const posibleDuplicado = movimientos.some((item) =>
      item.tipo === 'gasto' &&
      String(item.fecha) === fechaLimpia &&
      Number(item.monto) === montoLimpio &&
      String(item.nombre).trim().toLocaleLowerCase('es-CL') === nombreLimpio.toLocaleLowerCase('es-CL')
    )

    if (posibleDuplicado && !window.confirm(
      'Ya existe un gasto con el mismo comercio, fecha y monto. ¿Quieres registrarlo de todas formas?'
    )) return

    if (String(datos.etiquetaPago || '').replace(/\D/g, '').length >= 12) {
      window.alert('No escribas números de tarjeta. Usa solo un nombre descriptivo.')
      return
    }

    const nuevoMovimiento = {
      id: Date.now() + Math.random(),
      tipo: 'gasto',
      nombre: nombreLimpio,
      monto: montoLimpio,
      categoria: datos.categoria,
      metodoPago: METODOS_PAGO.includes(datos.metodoPago) ? datos.metodoPago : 'Otro',
      etiquetaPago: typeof datos.etiquetaPago === 'string' ? datos.etiquetaPago.trim().slice(0, 40) : '',
      fecha: fechaLimpia,
    }

    setMovimientos((actuales) => [nuevoMovimiento, ...actuales])
    setSeccion('movimientos')
    window.alert('Gasto registrado correctamente.')
  }

  const irARegistrar = (
    tipoDeseado
  ) => {
    setSeccion(
      'movimientos'
    )

    cambiarTipo(
      tipoDeseado
    )

    setEditandoId(
      null
    )

    setNombre('')
    setMonto('')
    setMetodoPago('Débito')
    setEtiquetaPago('')

    setFecha(
      fechaParaMes(
        mesSeleccionado
      )
    )

    setTimeout(() => {
      formularioRef.current?.scrollIntoView(
        {
          behavior:
            'smooth',

          block:
            'start',
        }
      )
    }, 80)
  }

  const guardarMovimiento = (
    e
  ) => {
    e.preventDefault()

    if (
      !nombre.trim() ||
      !monto ||
      Number(monto) <= 0
    ) {
      alert(
        'Completa el nombre y escribe un monto válido.'
      )
      return
    }

    if (
      !fecha.startsWith(
        mesSeleccionado
      )
    ) {
      alert(
        'La fecha debe pertenecer al mes que estás viendo.'
      )
      return
    }

    if (tipo === 'gasto' && etiquetaPago.replace(/\D/g, '').length >= 12) {
      alert('No incluyas números de tarjeta en el nombre. Usa algo como Débito personal.')
      return
    }

    if (tipo === 'gasto' && !METODOS_PAGO.includes(metodoPago)) {
      alert('Selecciona un método de pago válido.')
      return
    }

    if (
      editandoId !== null
    ) {
      setMovimientos(
        (actuales) =>
          actuales.map(
            (movimiento) =>
              movimiento.id ===
              editandoId
                ? {
                    ...movimiento,
                    tipo,

                    nombre:
                      nombre.trim(),

                    monto:
                      Number(
                        monto
                      ),

                    categoria,
                    fecha,
                    metodoPago: tipo === 'gasto' ? metodoPago : undefined,
                    etiquetaPago: tipo === 'gasto' ? etiquetaPago.trim().slice(0, 40) : undefined,
                  }
                : movimiento
          )
      )

      limpiarFormulario()
      return
    }

    const nuevoMovimiento =
      {
        id: Date.now(),
        tipo,

        nombre:
          nombre.trim(),

        monto:
          Number(monto),

        categoria,
        fecha,
        metodoPago: tipo === 'gasto' ? metodoPago : undefined,
        etiquetaPago: tipo === 'gasto' ? etiquetaPago.trim().slice(0, 40) : undefined,
      }

    setMovimientos(
      (actuales) => [
        nuevoMovimiento,
        ...actuales,
      ]
    )

    limpiarFormulario()
  }

  const editarMovimiento = (
    movimiento
  ) => {
    setSeccion(
      'movimientos'
    )

    setTipo(
      movimiento.tipo
    )

    setNombre(
      movimiento.nombre
    )

    setMonto(
      String(
        movimiento.monto
      )
    )

    setCategoria(
      movimiento.categoria
    )
    setMetodoPago(METODOS_PAGO.includes(movimiento.metodoPago) ? movimiento.metodoPago : 'Otro')
    setEtiquetaPago(typeof movimiento.etiquetaPago === 'string' ? movimiento.etiquetaPago : '')

    setFecha(
      movimiento.fecha
    )

    setEditandoId(
      movimiento.id
    )

    setTimeout(() => {
      formularioRef.current?.scrollIntoView(
        {
          behavior:
            'smooth',

          block:
            'start',
        }
      )
    }, 80)
  }

  const eliminarMovimiento = (
    movimiento
  ) => {
    const confirmar =
      window.confirm(
        `¿Eliminar "${movimiento.nombre}" por ${formatoDinero(
          movimiento.monto
        )}?`
      )

    if (!confirmar) {
      return
    }

    const indice =
      movimientos.findIndex(
        (item) =>
          item.id ===
          movimiento.id
      )

    setMovimientos(
      (actuales) =>
        actuales.filter(
          (item) =>
            item.id !==
            movimiento.id
        )
    )

    setUltimoEliminado({
      movimiento,
      indice,
    })

    if (
      editandoId ===
      movimiento.id
    ) {
      limpiarFormulario()
    }
  }

  const deshacerEliminacion =
    () => {
      if (
        !ultimoEliminado
      ) {
        return
      }

      setMovimientos(
        (actuales) => {
          const copia = [
            ...actuales,
          ]

          const posicion =
            Math.min(
              Math.max(
                ultimoEliminado.indice,
                0
              ),

              copia.length
            )

          copia.splice(
            posicion,
            0,
            ultimoEliminado.movimiento
          )

          return copia
        }
      )

      setUltimoEliminado(
        null
      )
    }

  const actualizarLimite = (
    nombreCategoria,
    valor
  ) => {
    setLimitesPorMes(
      (actuales) => ({
        ...actuales,

        [mesSeleccionado]: {
          ...(
            actuales[
              mesSeleccionado
            ] ||
            actuales.__legacy__ ||
            {}
          ),

          [nombreCategoria]:
            Number(
              valor
            ) || 0,
        },
      })
    )
  }

  const guardarSaldoInicial =
    () => {
      if (
        saldoInicialEdicion ===
          '' ||
        Number(
          saldoInicialEdicion
        ) < 0
      ) {
        alert(
          'Escribe un monto válido igual o mayor que cero.'
        )
        return
      }

      const nuevoSaldo =
        Number(
          saldoInicialEdicion
        )

      if (
        nuevoSaldo ===
        saldoInicialBase
      ) {
        alert(
          'El dinero inicial no cambió.'
        )
        return
      }

      const confirmar =
        window.confirm(
          `Vas a cambiar el dinero inicial de ${nombreDelMes(
            mesesOrdenados[0]
          )} de ${formatoDinero(
            saldoInicialBase
          )} a ${formatoDinero(
            nuevoSaldo
          )}.\n\nEsto recalculará automáticamente el saldo de todos los meses posteriores.\n\n¿Quieres continuar?`
        )

      if (!confirmar) {
        setSaldoInicialEdicion(
          String(
            saldoInicialBase
          )
        )

        return
      }

      setSaldoInicialBase(
        nuevoSaldo
      )
      setMostrarEditorSaldo(false)

      alert(
        'Dinero inicial actualizado. Los meses posteriores fueron recalculados automáticamente.'
      )
    }

  const descargarRespaldo =
    () => {
      const respaldo = {
        tipo:
          'finanzas-hogar-respaldo',

        version: 1,

        creado:
          new Date().toISOString(),

        datos: {
          movimientos,

          meses:
            mesesOrdenados,

          saldoInicialBase,

          mesSeleccionado,

          metasPorMes,

          limitesPorMes,

          modoOscuro,

          ultimoMesReal:
            localStorage.getItem(
              'finanzas_ultimo_mes_real'
            ) ||
            mesActualReal(),
        },
      }

      const contenido =
        JSON.stringify(
          respaldo,
          null,
          2
        )

      descargarArchivo(
        contenido,

        `respaldo-finanzas-hogar-${fechaLocal()}.json`,

        'application/json;charset=utf-8'
      )
    }

  const seleccionarRespaldo =
    () => {
      archivoRespaldoRef.current?.click()
    }

  const restaurarRespaldo = (
    evento
  ) => {
    const archivo =
      evento.target.files?.[0]

    if (!archivo) {
      return
    }

    const lector =
      new FileReader()

    lector.onload = () => {
      try {
        const respaldo =
          JSON.parse(
            lector.result
          )

        if (
          respaldo?.tipo !==
            'finanzas-hogar-respaldo' ||
          !respaldo?.datos ||
          !Array.isArray(
            respaldo.datos
              .movimientos
          ) ||
          !Array.isArray(
            respaldo.datos
              .meses
          )
        ) {
          alert(
            'Este archivo no parece ser una copia válida de Finanzas del Hogar.'
          )

          evento.target.value =
            ''

          return
        }

        const fechaCopia =
          respaldo.creado
            ? new Date(
                respaldo.creado
              ).toLocaleString(
                'es-CL'
              )
            : 'fecha desconocida'

        const confirmar =
          window.confirm(
            `Esta copia fue creada el ${fechaCopia}.\n\nRestaurarla reemplazará los datos actuales de la aplicación.\n\n¿Quieres continuar?`
          )

        if (!confirmar) {
          evento.target.value =
            ''

          return
        }

        const datos =
          respaldo.datos

        localStorage.setItem(
          'movimientos',

          JSON.stringify(
            datos.movimientos
          )
        )

        localStorage.setItem(
          'finanzas_meses',

          JSON.stringify(
            completarMeses(
              datos.meses
            )
          )
        )

        localStorage.setItem(
          'finanzas_saldo_inicial',

          Number(
            datos.saldoInicialBase
          ) || 0
        )

        localStorage.setItem(
          'finanzas_metas_por_mes',

          JSON.stringify(
            datos.metasPorMes ||
              {}
          )
        )

        localStorage.setItem(
          'finanzas_limites_por_mes',

          JSON.stringify(
            datos.limitesPorMes ||
              {}
          )
        )

        localStorage.setItem(
          'modoOscuro',

          Boolean(
            datos.modoOscuro
          )
        )

        const mesesRestaurados =
          completarMeses(
            datos.meses
          )

        const mesRestaurado =
          mesesRestaurados.includes(
            datos.mesSeleccionado
          )
            ? datos.mesSeleccionado
            : mesesRestaurados.at(
                -1
              )

        if (
          mesRestaurado
        ) {
          localStorage.setItem(
            'finanzas_mes_seleccionado',
            mesRestaurado
          )
        }

        localStorage.setItem(
          'finanzas_ultimo_mes_real',

          datos.ultimoMesReal ||
            mesActualReal()
        )

        alert(
          'Copia restaurada correctamente. La aplicación se recargará ahora.'
        )

        window.location.reload()
      } catch {
        alert(
          'No se pudo leer el archivo. Comprueba que sea una copia de seguridad válida.'
        )

        evento.target.value =
          ''
      }
    }

    lector.readAsText(
      archivo
    )
  }

  const exportarCSV =
    () => {
      if (
        movimientos.length ===
        0
      ) {
        alert(
          'Todavía no hay movimientos para exportar.'
        )
        return
      }

      const limpiar = (
        valor
      ) =>
        `"${String(
          valor ?? ''
        ).replaceAll(
          '"',
          '""'
        )}"`

      const filas = [
        [
          'Fecha',
          'Tipo',
          'Nombre',
          'Categoría',
          'Monto',
          'Medio de pago',
          'Nombre de tarjeta o cuenta',
        ],

        ...[
          ...movimientos,
        ]
          .sort(
            (a, b) =>
              String(
                a.fecha
              ).localeCompare(
                String(
                  b.fecha
                )
              )
          )
          .map(
            (
              movimiento
            ) => [
              movimiento.fecha,

              movimiento.tipo ===
              'gasto'
                ? 'Gasto'
                : 'Ingreso',

              movimiento.nombre,

              movimiento.categoria,

              Number(
                movimiento.monto
              ) || 0,
              movimiento.tipo === 'gasto' ? (movimiento.metodoPago || 'Sin especificar') : '',
              movimiento.tipo === 'gasto' ? (movimiento.etiquetaPago || '') : '',
            ]
          ),
      ]

      const csv =
        filas
          .map(
            (fila) =>
              fila
                .map(
                  limpiar
                )
                .join(';')
          )
          .join('\n')

      descargarArchivo(
        `\uFEFF${csv}`,

        `movimientos-finanzas-${fechaLocal()}.csv`,

        'text/csv;charset=utf-8'
      )
    }

  const categorias =
    tipo === 'gasto'
      ? categoriasGasto
      : categoriasIngreso

  if (
    mesesOrdenados.length ===
    0
  ) {
    return (
      <div
        className={
          modoOscuro
            ? 'tema-oscuro'
            : 'tema-claro'
        }
      >
        <main className="app">
          <header className="encabezado">
            <div>
              <p className="etiqueta">
                <img src="/pwa-192x192.png" width="36" height="36" alt="" />
                MI HOGAR
              </p>

              <h1>
                Control de Finanzas del Hogar
              </h1>

              <p className="subtitulo">
                Tú registras lo que entra y lo que gastas. La aplicación hace los cálculos.
              </p>
            </div>

            <div className="icono-hogar">
              🏠
            </div>
          </header>

          <section className="panel bienvenida">
            <div className="bienvenida-icono">
              👋
            </div>

            <h2>
              Vamos a preparar tu primer mes
            </h2>

            <p className="subtitulo-panel">
              Solo necesitamos saber con qué mes comienzas y cuánto dinero tienes disponible.
            </p>

            <form
              onSubmit={
                iniciarAplicacion
              }
            >
              <div className="formulario-grid">
                <label>
                  Mes para comenzar

                  <input
                    type="month"
                    value={
                      mesInicio
                    }
                    max={
                      ultimoMesCalendario
                    }
                    onChange={(
                      e
                    ) =>
                      setMesInicio(
                        e.target
                          .value
                      )
                    }
                  />
                </label>

                <label>
                  Dinero disponible al comenzar

                  <input
                    type="number"
                    min="0"
                    value={
                      dineroInicio
                    }
                    onChange={(
                      e
                    ) =>
                      setDineroInicio(
                        e.target
                          .value
                      )
                    }
                    placeholder="Ej: 1000000"
                  />
                </label>
              </div>

              <p className="ayuda-campo">
                En los meses siguientes este monto se calculará automáticamente con lo que te haya quedado.
              </p>

              <button
                className="guardar"
                type="submit"
              >
                Comenzar
              </button>
            </form>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div
      className={
        modoOscuro
          ? 'tema-oscuro'
          : 'tema-claro'
      }
    >
      <main className="app">
        <header className="encabezado">
          <div>
            <p className="etiqueta">
              <img src="/pwa-192x192.png" width="36" height="36" alt="" />
              MI HOGAR
            </p>

            <h1>
              Control de Finanzas del Hogar
            </h1>

            <p className="subtitulo">
              Mira cuánto entra, cuánto gastas y cuánto te queda.
            </p>
          </div>

          <div className="icono-hogar">
            🏠
          </div>
        </header>

        <nav
          className="navegacion-principal"
          aria-label="Secciones de la aplicación"
        >
          <button
            type="button"
            className={
              seccion ===
              'inicio'
                ? 'activo'
                : ''
            }
            onClick={() =>
              setSeccion(
                'inicio'
              )
            }
          >
            🏠 Inicio
          </button>

          <button
            type="button"
            className={
              seccion ===
              'movimientos'
                ? 'activo'
                : ''
            }
            onClick={() =>
              setSeccion(
                'movimientos'
              )
            }
          >
            🧾 Movimientos
          </button>

          <button
            type="button"
            className={
              seccion ===
              'planificacion'
                ? 'activo'
                : ''
            }
            onClick={() =>
              setSeccion(
                'planificacion'
              )
            }
          >
            🎯 Planificación
          </button>

          <button
            type="button"
            className={
              seccion ===
              'mas'
                ? 'activo'
                : ''
            }
            onClick={() =>
              setSeccion(
                'mas'
              )
            }
          >
            ⚙️ Más
          </button>
        </nav>

        <section className="panel selector-mes-panel">
          <div className="selector-mes-cabecera">
            <div>
              <p className="etiqueta-seccion">
                MES QUE ESTÁS VIENDO
              </p>

              <h2>
                📅{' '}
                {nombreDelMes(
                  mesSeleccionado
                )}
              </h2>
            </div>
          </div>

          <div className="navegacion-meses">
            <button
              type="button"
              className="boton-mes"
              disabled={
                !mesAnterior
              }
              onClick={() =>
                mesAnterior &&
                cambiarMes(
                  mesAnterior
                )
              }
              aria-label="Ver mes anterior"
            >
              ‹
            </button>

            <select
              value={
                mesSeleccionado
              }
              onChange={(
                e
              ) =>
                cambiarMes(
                  e.target
                    .value
                )
              }
              aria-label="Elegir mes"
            >
              {mesesOrdenados.map(
                (mes) => (
                  <option
                    key={
                      mes
                    }
                    value={
                      mes
                    }
                  >
                    {nombreDelMes(
                      mes
                    )}
                  </option>
                )
              )}
            </select>

            <button
              type="button"
              className="boton-mes"
              disabled={
                !mesSiguiente
              }
              onClick={() =>
                mesSiguiente &&
                cambiarMes(
                  mesSiguiente
                )
              }
              aria-label="Ver mes siguiente"
            >
              ›
            </button>
          </div>
        </section>

        {seccion ===
          'inicio' && (
          <>
            <style>{`
              /* Inicio 2.0: estilos aislados de las demás pantallas */
              .inicio-v2 { display: grid; gap: 20px; margin-bottom: 22px; }
              .inicio-v2 .bienvenida-v2 { display: flex; justify-content: space-between; gap: 16px; align-items: end; padding: 2px 2px 0; }
              .inicio-v2 .bienvenida-v2 h2 { margin: 5px 0 0; font-size: clamp(1.25rem, 2.8vw, 1.65rem); font-weight: 650; letter-spacing: -.025em; color: #18372c; }
              .inicio-v2 .bienvenida-v2 p { margin: 0; color: #67786e; font-size: .88rem; }
              .inicio-v2 .saldo-v2 { display: grid; grid-template-columns: minmax(0,1.4fr) minmax(200px,.6fr); gap: 22px; padding: clamp(25px,4vw,38px); border: 1px solid #c4dfd1; border-radius: 24px; background: linear-gradient(115deg,#e8f5ed 0%,#f8fcf9 76%); box-shadow: 0 9px 30px rgba(24,55,44,.055); }
              .inicio-v2 .saldo-v2 .saldo-label { margin: 0 0 9px; color: #506d5e; font-size: .9rem; font-weight: 550; }
              .inicio-v2 .saldo-v2 .saldo-importe { display: block; color: #176b52; font-size: clamp(2.2rem,5.5vw,3.6rem); font-weight: 690; line-height: 1.1; letter-spacing: -.05em; overflow-wrap: anywhere; }
              .inicio-v2 .saldo-v2 .saldo-aclaracion { margin: 15px 0 0; color: #526b5f; font-size: .9rem; line-height: 1.55; }
              .inicio-v2 .saldo-v2 .saldo-lateral { padding-left: 24px; border-left: 1px solid #c8dfd2; display: flex; flex-direction: column; justify-content: center; gap: 14px; }
              .inicio-v2 .saldo-v2 .saldo-lateral div { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 6px; }
              .inicio-v2 .saldo-v2 .saldo-lateral span { color: #657a6d; font-size: .85rem; }
              .inicio-v2 .saldo-v2 .saldo-lateral strong { color: #203a2c; font-weight: 650; font-size: 1.05rem; overflow-wrap: anywhere; }
              .inicio-v2 .saldo-v2 .saldo-lateral .salida strong { color: #a34750; }
              .inicio-v2 .acciones-v2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
              .inicio-v2 .acciones-v2 button { display: flex; justify-content: center; align-items: center; gap: 9px; min-height: 58px; padding: 13px 16px; border-radius: 14px; font-weight: 630; font-size: 1rem; transition: transform .15s ease, background .15s ease; }
              .inicio-v2 .acciones-v2 button:hover { transform: translateY(-1px); }
              .inicio-v2 .acciones-v2 .registrar-gasto-v2 { background: #176b52; border: 1px solid #176b52; color: white; }
              .inicio-v2 .acciones-v2 .registrar-gasto-v2:hover { background: #11543f; }
              .inicio-v2 .acciones-v2 .registrar-ingreso-v2 { background: white; border: 1px solid #bfd8c9; color: #176b52; }
              .inicio-v2 .acciones-v2 .registrar-ingreso-v2:hover { background: #f1f8f3; }
              .inicio-v2 .resumen-v2 { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; }
              .inicio-v2 .dato-v2 { display: grid; gap: 8px; min-width: 0; padding: 19px 21px; border: 1px solid #dfe8e2; border-radius: 16px; background: #fff; }
              .inicio-v2 .dato-v2 .dato-titulo { color: #67786e; font-size: .86rem; }
              .inicio-v2 .dato-v2 strong { color: #203a2c; font-size: clamp(1.04rem,2.3vw,1.36rem); font-weight: 650; overflow-wrap: anywhere; }
              .inicio-v2 .dato-v2 .editar-inicial-v2 { justify-self: start; padding: 0; border: 0; background: transparent; color: #176b52; font-size: .85rem; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
              .inicio-v2 .aviso-v2 { padding: 15px 18px; border: 1px solid #e1e9e3; border-radius: 13px; background: #fff; color: #53675b; font-size: .93rem; line-height: 1.55; }
              .inicio-v2 .aviso-v2 strong { color: inherit; font-weight: 650; }
              .inicio-v2 .editar-saldo-v2 { display: grid; gap: 13px; padding: 20px; border: 1px solid #bfd8c9; border-radius: 16px; background: #fff; }
              .inicio-v2 .editar-saldo-v2 h3 { margin: 0; font-size: 1.08rem; font-weight: 650; color: #18372c; }
              .inicio-v2 .editar-saldo-v2 label { display: grid; gap: 7px; color: #42584b; font-size: .91rem; }
              .inicio-v2 .editar-saldo-v2 input { max-width: 340px; min-height: 48px; border: 1px solid #c4d9ce; border-radius: 10px; padding: 10px 12px; background: #fff; color: #18372c; }
              .inicio-v2 .editar-saldo-v2 .botones-saldo-v2 { display: flex; flex-wrap: wrap; gap: 10px; }
              .inicio-v2 .editar-saldo-v2 .botones-saldo-v2 button { min-height: 44px; padding: 10px 16px; border-radius: 10px; font-weight: 600; }
              .inicio-v2 .editar-saldo-v2 .confirmar-saldo-v2 { border: 1px solid #176b52; background: #176b52; color: #fff; }
              .inicio-v2 .editar-saldo-v2 .cancelar-saldo-v2 { border: 1px solid #cfded4; background: #fff; color: #385547; }
              .tema-oscuro .inicio-v2 .bienvenida-v2 h2 { color: #e7f4eb; }
              .tema-oscuro .inicio-v2 .bienvenida-v2 p { color: #adbbb2; }
              .tema-oscuro .inicio-v2 .saldo-v2 { border-color: #355647; background: linear-gradient(115deg,#1c352a,#19251f); }
              .tema-oscuro .inicio-v2 .saldo-v2 .saldo-label, .tema-oscuro .inicio-v2 .saldo-v2 .saldo-aclaracion, .tema-oscuro .inicio-v2 .saldo-v2 .saldo-lateral span { color: #b1c7b9; }
              .tema-oscuro .inicio-v2 .saldo-v2 .saldo-importe { color: #9ce0bd; }
              .tema-oscuro .inicio-v2 .saldo-v2 .saldo-lateral { border-left-color: #42604d; }
              .tema-oscuro .inicio-v2 .saldo-v2 .saldo-lateral strong { color: #e2f0e6; }
              .tema-oscuro .inicio-v2 .saldo-v2 .saldo-lateral .salida strong { color: #ef9d9d; }
              .tema-oscuro .inicio-v2 .acciones-v2 .registrar-ingreso-v2, .tema-oscuro .inicio-v2 .dato-v2, .tema-oscuro .inicio-v2 .aviso-v2, .tema-oscuro .inicio-v2 .editar-saldo-v2 { background: #18221c; border-color: #355044; }
              .tema-oscuro .inicio-v2 .acciones-v2 .registrar-ingreso-v2, .tema-oscuro .inicio-v2 .dato-v2 strong { color: #d6eee0; }
              .tema-oscuro .inicio-v2 .dato-v2 .dato-titulo, .tema-oscuro .inicio-v2 .aviso-v2, .tema-oscuro .inicio-v2 .editar-saldo-v2 label { color: #b1c7b9; }
              .tema-oscuro .inicio-v2 .dato-v2 .editar-inicial-v2, .tema-oscuro .inicio-v2 .editar-saldo-v2 h3 { color: #a5e1be; }
              .tema-oscuro .inicio-v2 .editar-saldo-v2 input { background: #101815; border-color: #3d5849; color: #e9f5ed; }
              @media(max-width:700px) {
                .inicio-v2 .saldo-v2 { grid-template-columns:1fr; gap:20px; padding:25px 22px; }
                .inicio-v2 .saldo-v2 .saldo-lateral { padding-left:0; padding-top:18px; border-left:0; border-top:1px solid #c8dfd2; }
                .tema-oscuro .inicio-v2 .saldo-v2 .saldo-lateral { border-top-color:#42604d; }
                .inicio-v2 .resumen-v2 { grid-template-columns:1fr 1fr; }
                .inicio-v2 .dato-v2:first-child { grid-column:1 / -1; }
                .inicio-v2 .dato-v2 { padding:17px; }
              }
              @media(max-width:420px) {
                .inicio-v2 .acciones-v2 { grid-template-columns:1fr; }
                .inicio-v2 .saldo-v2 .saldo-importe { font-size:2.35rem; }
              }
              /* Entrada discreta: solo se ejecuta al mostrar Inicio. */
              @keyframes aparecer-inicio-v2 {
                from { opacity: 0; transform: translateY(-10px); }
                to { opacity: 1; transform: translateY(0); }
              }
              .inicio-v2 .saldo-v2 { animation: aparecer-inicio-v2 .5s ease-out both; }
              .inicio-v2 .resumen-v2 { animation: aparecer-inicio-v2 .55s .09s ease-out both; }
              .inicio-v2 .bienvenida-v2 .saludo-apertura-v2 {
                display: inline-flex; align-items: center; padding: 7px 12px;
                margin: 0 0 9px; border-radius: 999px;
                background: #e1f2e8; color: #176b52;
                font-size: .85rem; font-weight: 600;
                animation: aparecer-inicio-v2 .4s ease-out both;
                max-height: 80px; overflow: hidden;
                opacity: 1; transform: translateY(0);
                transition: opacity 2.2s ease-in-out, transform 2.2s ease-in-out,
                  max-height 2.2s ease-in-out, padding 2.2s ease-in-out, margin 2.2s ease-in-out;
              }
              .inicio-v2 .bienvenida-v2 .saludo-apertura-v2.saludo-saliendo-v2 {
                opacity: 0; transform: translateY(-7px);
                max-height: 0; padding-top: 0; padding-bottom: 0;
                margin-bottom: 0;
                pointer-events: none;
                animation: none;
              }
              .tema-oscuro .inicio-v2 .bienvenida-v2 .saludo-apertura-v2 {
                background: #244533; color: #c4eed5;
              }
              @media(prefers-reduced-motion:reduce) {
                .inicio-v2 .acciones-v2 button { transition:none; }
                .inicio-v2 .saldo-v2, .inicio-v2 .resumen-v2,
                .inicio-v2 .bienvenida-v2 .saludo-apertura-v2 { animation:none; transition:none; }
              }
            `}</style>

            <div className="inicio-v2">
              <div className="bienvenida-v2">
                <div>
                  <p
                    className={`saludo-apertura-v2${mostrarSaludo ? '' : ' saludo-saliendo-v2'}`}
                    role="status"
                    aria-hidden={!mostrarSaludo}
                  >
                    {saludoDelDia()} Bienvenido a Finanzas del Hogar.
                  </p>
                  <p>Tu panorama financiero</p>
                  <h2>{nombreDelMes(mesSeleccionado)}</h2>
                </div>
              </div>

              <section className="saldo-v2" aria-label="Saldo disponible del mes">
                <div>
                  <p className="saldo-label">Saldo disponible</p>
                  <strong className="saldo-importe"><DineroAnimado valor={datosActuales.saldoFinal} formatoDinero={formatoDinero} /></strong>
                  <p className="saldo-aclaracion">Lo que tienes disponible después de tus ingresos y gastos registrados.</p>
                </div>
                <div className="saldo-lateral">
                  <div><span>Ingresos del mes</span><strong><DineroAnimado valor={datosActuales.ingresos} formatoDinero={formatoDinero} /></strong></div>
                  <div className="salida"><span>Gastos del mes</span><strong><DineroAnimado valor={datosActuales.gastos} formatoDinero={formatoDinero} /></strong></div>
                </div>
              </section>

              <div className="acciones-v2" aria-label="Registrar movimientos">
                <button className="registrar-gasto-v2" type="button" onClick={() => irARegistrar('gasto')}>
                  <span aria-hidden="true">−</span> Registrar gasto
                </button>
                <button className="registrar-ingreso-v2" type="button" onClick={() => irARegistrar('ingreso')}>
                  <span aria-hidden="true">+</span> Registrar ingreso
                </button>
              </div>

              <button
                type="button"
                className="boton-secundario"
                style={{ width: '100%', minHeight: 54, marginBottom: 18, borderRadius: 13 }}
                onClick={() => setSeccion('escanear')}
              >
                📷 Escanear boleta con cámara o subir imagen
              </button>

              <div className="resumen-v2" aria-label="Detalle del mes">
                <article className="dato-v2">
                  <span className="dato-titulo">Comenzaste el mes con</span>
                  <strong>{formatoDinero(datosActuales.saldoInicial)}</strong>
                  {mesSeleccionado === mesesOrdenados[0] && (
                    <button className="editar-inicial-v2" type="button" onClick={() => {
                      setSaldoInicialEdicion(String(saldoInicialBase))
                      setMostrarEditorSaldo(true)
                    }}>Editar monto inicial</button>
                  )}
                </article>
                <article className="dato-v2">
                  <span className="dato-titulo">Total ingresado</span>
                  <strong>{formatoDinero(datosActuales.ingresos)}</strong>
                </article>
                <article className="dato-v2">
                  <span className="dato-titulo">Total gastado</span>
                  <strong>{formatoDinero(datosActuales.gastos)}</strong>
                </article>
              </div>

              {mostrarEditorSaldo && mesSeleccionado === mesesOrdenados[0] && (
                <section className="editar-saldo-v2" aria-label="Editar dinero inicial">
                  <h3>Modificar el dinero inicial</h3>
                  <p>Este es el dinero con el que comenzaste tu primer mes. Si lo cambias, se recalcularán los saldos de los meses siguientes.</p>
                  <label>Nuevo monto en pesos chilenos
                    <input type="number" min="0" step="1" value={saldoInicialEdicion} onChange={(e) => setSaldoInicialEdicion(e.target.value)} />
                  </label>
                  <div className="botones-saldo-v2">
                    <button className="confirmar-saldo-v2" type="button" onClick={() => {
                      guardarSaldoInicial()
                      /* El cuadro de confirmación de la app protege este cambio. */
                    }}>Guardar cambio</button>
                    <button className="cancelar-saldo-v2" type="button" onClick={() => {
                      setMostrarEditorSaldo(false)
                      setSaldoInicialEdicion(String(saldoInicialBase))
                    }}>Cancelar</button>
                  </div>
                </section>
              )}

              <div className="aviso-v2" role="status">
                {datosActuales.diferencia > 0 && <>Este mes ingresaste <strong>{formatoDinero(datosActuales.diferencia)}</strong> más de lo que gastaste.</>}
                {datosActuales.diferencia < 0 && <>Este mes gastaste <strong>{formatoDinero(Math.abs(datosActuales.diferencia))}</strong> más de lo que ingresaste.</>}
                {datosActuales.diferencia === 0 && <>Por ahora, los ingresos y gastos de este mes están equilibrados.</>}
              </div>
            </div>

            <section className="panel">
              <h2>
                📊 Vista rápida del mes
              </h2>

              <div className="panel-graficos-inicio">
                <div className="grafico-circular-contenedor">
                  <div
                    className="grafico-circular"
                    style={{
                      background:
                        fondoGrafico,
                    }}
                  >
                    <div className="grafico-circular-centro">
                      <span>
                        Gastos
                      </span>

                      <strong>
                        {formatoDinero(
                          datosActuales.gastos
                        )}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="leyenda-grafico">
                  {gastosPorCategoria.length ===
                  0 ? (
                    <p className="sin-datos-grafico">
                      Registra gastos para ver cómo se distribuyen.
                    </p>
                  ) : (
                    gastosPorCategoria
                      .slice(
                        0,
                        6
                      )
                      .map(
                        (
                          item,
                          indice
                        ) => (
                          <div
                            className="leyenda-item"
                            key={
                              item.nombre
                            }
                          >
                            <span
                              className="leyenda-color"
                              style={{
                                background:
                                  coloresGrafico[
                                    indice %
                                      coloresGrafico.length
                                  ],
                              }}
                            />

                            <div>
                              <strong>
                                {
                                  item.nombre
                                }
                              </strong>

                              <span>
                                {
                                  item.porcentaje
                                }
                                % ·{' '}
                                {formatoDinero(
                                  item.total
                                )}
                              </span>
                            </div>
                          </div>
                        )
                      )
                  )}
                </div>
              </div>
            </section>

            <section className="panel resumen-mes-texto">
              <h2>
                📌 Resumen sencillo del mes
              </h2>

              <div className="resumen-frases">
                <p>
                  Comenzaste con{' '}
                  <strong>
                    {formatoDinero(
                      datosActuales.saldoInicial
                    )}
                  </strong>
                  .
                </p>

                <p>
                  Entraron{' '}
                  <strong>
                    {formatoDinero(
                      datosActuales.ingresos
                    )}
                  </strong>{' '}
                  y gastaste{' '}
                  <strong>
                    {formatoDinero(
                      datosActuales.gastos
                    )}
                  </strong>
                  .
                </p>

                <p>
                  Ahora te quedan{' '}
                  <strong>
                    {formatoDinero(
                      datosActuales.saldoFinal
                    )}
                  </strong>
                  .
                </p>

                {categoriaPrincipal && (
                  <p>
                    Tu categoría con más gasto es{' '}
                    <strong>
                      {
                        categoriaPrincipal.nombre
                      }
                    </strong>{' '}
                    con{' '}
                    <strong>
                      {formatoDinero(
                        categoriaPrincipal.total
                      )}
                    </strong>
                    .
                  </p>
                )}
              </div>
            </section>

            <section className="panel">
              <div className="panel-cabecera-simple">
                <h2>
                  🕘 Movimientos recientes
                </h2>

                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() =>
                    setSeccion(
                      'movimientos'
                    )
                  }
                >
                  Ver todos
                </button>
              </div>

              {movimientosMes.length ===
              0 ? (
                <p className="sin-movimientos">
                  Todavía no has registrado movimientos en este mes.
                </p>
              ) : (
                <div className="lista">
                  {movimientosMes
                    .slice(
                      0,
                      3
                    )
                    .map(
                      (
                        movimiento
                      ) => (
                        <article
                          className="movimiento"
                          key={
                            movimiento.id
                          }
                        >
                          <div className="movimiento-info">
                            <strong>
                              {
                                movimiento.nombre
                              }
                            </strong>

                            <span>
                              {
                                movimiento.categoria
                              }{' '}
                              ·{' '}
                              {formatoFecha(
                                movimiento.fecha
                              )}
                              {movimiento.tipo === 'gasto' && (<> · {descripcionPago(movimiento)}</>)}
                            </span>
                          </div>

                          <strong
                            className={
                              movimiento.tipo ===
                              'gasto'
                                ? 'cantidad gasto'
                                : 'cantidad ingreso'
                            }
                          >
                            {movimiento.tipo ===
                            'gasto'
                              ? '− '
                              : '+ '}

                            {formatoDinero(
                              movimiento.monto
                            )}
                          </strong>
                        </article>
                      )
                    )}
                </div>
              )}
            </section>
          </>
        )}

        {seccion === 'escanear' && (
          <EscanearBoleta
            key={mesSeleccionado}
            mesSeleccionado={mesSeleccionado}
            onConfirmar={confirmarGastoEscaneado}
            onCerrar={() => setSeccion('inicio')}
          />
        )}

        {seccion ===
          'movimientos' && (
          <>
            <section
              className="panel"
              ref={
                formularioRef
              }
            >
              <h2>
                {editandoId !==
                null
                  ? '✏️ Estás editando un movimiento'
                  : '➕ Registrar un movimiento'}
              </h2>

              <p className="subtitulo-panel">
                {editandoId !==
                null
                  ? 'Corrige lo que necesites y pulsa Guardar cambios.'
                  : 'Primero elige si el dinero salió o entró a tu hogar.'}
              </p>

              <div className="selector-tipo">
                <button
                  type="button"
                  className={
                    tipo ===
                    'gasto'
                      ? 'activo'
                      : ''
                  }
                  onClick={() =>
                    cambiarTipo(
                      'gasto'
                    )
                  }
                >
                  − Gasto
                </button>

                <button
                  type="button"
                  className={
                    tipo ===
                    'ingreso'
                      ? 'activo'
                      : ''
                  }
                  onClick={() =>
                    cambiarTipo(
                      'ingreso'
                    )
                  }
                >
                  + Ingreso
                </button>
              </div>

              <form
                onSubmit={
                  guardarMovimiento
                }
              >
                <div className="formulario-grid">
                  <label>
                    ¿Qué fue?

                    <input
                      type="text"
                      value={
                        nombre
                      }
                      onChange={(
                        e
                      ) =>
                        setNombre(
                          e.target
                            .value
                        )
                      }
                      placeholder={
                        tipo ===
                        'gasto'
                          ? 'Ej: Supermercado'
                          : 'Ej: Sueldo'
                      }
                    />
                  </label>

                  <label>
                    Monto

                    <input
                      type="number"
                      min="1"
                      value={
                        monto
                      }
                      onChange={(
                        e
                      ) =>
                        setMonto(
                          e.target
                            .value
                        )
                      }
                      placeholder="Ej: 25000"
                    />
                  </label>

                  <label>
                    Categoría

                    <select
                      value={
                        categoria
                      }
                      onChange={(
                        e
                      ) =>
                        setCategoria(
                          e.target
                            .value
                        )
                      }
                    >
                      {categorias.map(
                        (
                          opcion
                        ) => (
                          <option
                            key={
                              opcion
                            }
                          >
                            {
                              opcion
                            }
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  {tipo === 'gasto' && (
                    <>
                      <label>
                        ¿Cómo pagaste?
                        <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                          {METODOS_PAGO.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
                        </select>
                      </label>
                      <label>
                        Nombre para reconocer tu tarjeta o cuenta (opcional)
                        <input
                          type="text"
                          maxLength={40}
                          value={etiquetaPago}
                          onChange={(e) => setEtiquetaPago(e.target.value)}
                          placeholder="Ej.: Débito personal"
                          autoComplete="off"
                        />
                      </label>
                    </>
                  )}
                  <label>
                    Fecha

                    <input
                      type="date"
                      min={`${mesSeleccionado}-01`}
                      max={ultimoDiaDelMes(
                        mesSeleccionado
                      )}
                      value={
                        fecha
                      }
                      onChange={(
                        e
                      ) =>
                        setFecha(
                          e.target
                            .value
                        )
                      }
                    />
                  </label>
                </div>
                {tipo === 'gasto' && (
                  <p className="ayuda-campo" style={{ marginTop: 12 }}>
                    Solo usa un nombre que reconozcas. Nunca escribas número de tarjeta, CVV, PIN ni contraseña.
                    {metodoPago === 'Crédito' && ' Esta compra se cuenta como gasto ahora; cuando pagues la tarjeta, no vuelvas a registrarla como gasto.'}
                  </p>
                )}

                <button
                  className="guardar"
                  type="submit"
                >
                  {editandoId !==
                  null
                    ? 'Guardar cambios'
                    : tipo ===
                        'gasto'
                      ? 'Guardar gasto'
                      : 'Guardar ingreso'}
                </button>

                {editandoId !==
                  null && (
                  <button
                    className="cancelar"
                    type="button"
                    onClick={() =>
                      limpiarFormulario()
                    }
                  >
                    Cancelar edición
                  </button>
                )}
              </form>
            </section>

            <section className="panel">
              <h2>
                🧾 Movimientos de{' '}
                {nombreDelMes(
                  mesSeleccionado
                )}
              </h2>

              {movimientosMes.length ===
              0 ? (
                <p className="sin-movimientos">
                  Todavía no hay movimientos en este mes.
                </p>
              ) : (
                <div className="lista">
                  {movimientosMes.map(
                    (
                      movimiento
                    ) => (
                      <article
                        className="movimiento"
                        key={
                          movimiento.id
                        }
                      >
                        <div className="movimiento-info">
                          <strong>
                            {
                              movimiento.nombre
                            }
                          </strong>

                          <span>
                            {
                              movimiento.categoria
                            }{' '}
                            ·{' '}
                            {formatoFecha(
                              movimiento.fecha
                            )}
                              {movimiento.tipo === 'gasto' && (<> · {descripcionPago(movimiento)}</>)}
                          </span>
                        </div>

                        <div className="movimiento-derecha">
                          <strong
                            className={
                              movimiento.tipo ===
                              'gasto'
                                ? 'cantidad gasto'
                                : 'cantidad ingreso'
                            }
                          >
                            {movimiento.tipo ===
                            'gasto'
                              ? '− '
                              : '+ '}

                            {formatoDinero(
                              movimiento.monto
                            )}
                          </strong>

                          <button
                            className="editar"
                            type="button"
                            aria-label={`Editar ${movimiento.nombre}`}
                            onClick={() =>
                              editarMovimiento(
                                movimiento
                              )
                            }
                          >
                            ✏️
                          </button>

                          <button
                            className="eliminar"
                            type="button"
                            aria-label={`Eliminar ${movimiento.nombre}`}
                            onClick={() =>
                              eliminarMovimiento(
                                movimiento
                              )
                            }
                          >
                            🗑️
                          </button>
                        </div>
                      </article>
                    )
                  )}
                </div>
              )}
            </section>
          </>
        )}

        {seccion ===
          'planificacion' && (
          <>
            <section className="panel">
              <h2>
                🎯 Meta para guardar este mes
              </h2>

              <p className="subtitulo-panel">
                Es opcional. Indica cuánto quieres que tus ingresos superen a tus gastos este mes.
              </p>

              <div className="campo-presupuesto">
                <span>
                  $
                </span>

                <input
                  type="number"
                  min="0"
                  value={
                    metaMes ||
                    ''
                  }
                  onChange={(
                    e
                  ) =>
                    setMetasPorMes(
                      (
                        actuales
                      ) => ({
                        ...actuales,

                        [mesSeleccionado]:
                          Number(
                            e
                              .target
                              .value
                          ) ||
                          0,
                      })
                    )
                  }
                  placeholder="Ej: 100000"
                />
              </div>

              {metaMes >
                0 && (
                <div className="meta-ahorro">
                  <div className="progreso-texto">
                    <span>
                      Progreso
                    </span>

                    <strong>
                      {
                        porcentajeMeta
                      }
                      %
                    </strong>
                  </div>

                  <div className="barra">
                    <div
                      className="barra-interior"
                      style={{
                        width: `${porcentajeMeta}%`,
                      }}
                    />
                  </div>

                  <p>
                    {avanceMeta >
                    0
                      ? `Hasta ahora tus ingresos superan tus gastos en ${formatoDinero(
                          avanceMeta
                        )}.`
                      : 'Por ahora tus gastos son iguales o mayores que tus ingresos.'}
                  </p>
                </div>
              )}
            </section>

            <section className="panel">
              <h2>
                🚦 Límites de gasto
              </h2>

              <p className="subtitulo-panel">
                Opcional: decide cuánto quieres gastar como máximo en cada categoría durante este mes.
              </p>

              <div className="presupuestos-categorias">
                {categoriasGasto.map(
                  (
                    nombreCategoria
                  ) => {
                    const gasto =
                      gastosPorCategoria.find(
                        (
                          item
                        ) =>
                          item.nombre ===
                          nombreCategoria
                      )

                    const gastado =
                      gasto?.total ||
                      0

                    const limite =
                      Number(
                        limitesMes[
                          nombreCategoria
                        ]
                      ) ||
                      0

                    const porcentaje =
                      limite >
                      0
                        ? Math.round(
                            (gastado /
                              limite) *
                              100
                          )
                        : 0

                    return (
                      <div
                        className="presupuesto-categoria"
                        key={
                          nombreCategoria
                        }
                      >
                        <div className="categoria-cabecera">
                          <strong>
                            {
                              nombreCategoria
                            }
                          </strong>

                          <span>
                            {formatoDinero(
                              gastado
                            )}

                            {limite >
                              0 &&
                              ` de ${formatoDinero(
                                limite
                              )}`}
                          </span>
                        </div>

                        <input
                          type="number"
                          min="0"
                          value={
                            limitesMes[
                              nombreCategoria
                            ] ||
                            ''
                          }
                          onChange={(
                            e
                          ) =>
                            actualizarLimite(
                              nombreCategoria,
                              e
                                .target
                                .value
                            )
                          }
                          placeholder="Escribe un límite"
                        />

                        {limite >
                          0 && (
                          <>
                            <div className="barra-categoria">
                              <div
                                className="barra-categoria-interior"
                                style={{
                                  width: `${Math.min(
                                    porcentaje,
                                    100
                                  )}%`,
                                }}
                              />
                            </div>

                            {porcentaje >=
                            100 ? (
                              <p className="alerta-gasto alerta-roja">
                                🚨 Superaste este límite.
                              </p>
                            ) : porcentaje >=
                              80 ? (
                              <p className="alerta-gasto alerta-amarilla">
                                ⚠️ Estás cerca del límite.
                              </p>
                            ) : (
                              <p className="alerta-gasto alerta-verde">
                                ✓ Vas dentro del límite.
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    )
                  }
                )}
              </div>
            </section>

            <section className="panel">
              <h2>
                📊 Gastos por categoría
              </h2>

              <div className="panel-graficos-planificacion">
                <div className="grafico-circular-contenedor">
                  <div
                    className="grafico-circular"
                    style={{
                      background:
                        fondoGrafico,
                    }}
                  >
                    <div className="grafico-circular-centro">
                      <span>
                        Total
                      </span>

                      <strong>
                        {formatoDinero(
                          datosActuales.gastos
                        )}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="categorias-resumen">
                  {gastosPorCategoria.length ===
                  0 ? (
                    <p className="sin-movimientos">
                      Cuando registres gastos aparecerán aquí.
                    </p>
                  ) : (
                    gastosPorCategoria.map(
                      (
                        item,
                        indice
                      ) => (
                        <div
                          className="categoria-resumen"
                          key={
                            item.nombre
                          }
                        >
                          <div className="categoria-texto">
                            <strong>
                              <span
                                className="punto-categoria"
                                style={{
                                  background:
                                    coloresGrafico[
                                      indice %
                                        coloresGrafico.length
                                    ],
                                }}
                              />

                              {
                                item.nombre
                              }
                            </strong>

                            <span>
                              {formatoDinero(
                                item.total
                              )}{' '}
                              ·{' '}
                              {
                                item.porcentaje
                              }
                              %
                            </span>
                          </div>

                          <div className="barra-categoria">
                            <div
                              className="barra-categoria-interior"
                              style={{
                                width: `${item.porcentaje}%`,
                              }}
                            />
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>
              </div>
            </section>

            <section className="panel">
              <h2>
                📈 Evolución de los últimos meses
              </h2>

              <p className="subtitulo-panel">
                Compara visualmente cuánto entró y cuánto gastaste.
              </p>

              <div className="grafico-meses">
                {mesesGrafico.map(
                  (
                    mes
                  ) => {
                    const datos =
                      datosMeses[
                        mes
                      ]

                    const anchoIngresos =
                      Math.round(
                        (datos.ingresos /
                          mayorMovimientoGrafico) *
                          100
                      )

                    const anchoGastos =
                      Math.round(
                        (datos.gastos /
                          mayorMovimientoGrafico) *
                          100
                      )

                    return (
                      <div
                        className="fila-grafico-mes"
                        key={
                          mes
                        }
                      >
                        <div className="mes-grafico-nombre">
                          {nombreMesCorto(
                            mes
                          )}
                        </div>

                        <div className="barras-mes">
                          <div className="barra-mes-fila">
                            <span>
                              Entró
                            </span>

                            <div className="barra-mes-fondo">
                              <div
                                className="barra-mes-ingresos"
                                style={{
                                  width: `${anchoIngresos}%`,
                                }}
                              />
                            </div>

                            <strong>
                              {formatoDinero(
                                datos.ingresos
                              )}
                            </strong>
                          </div>

                          <div className="barra-mes-fila">
                            <span>
                              Gastó
                            </span>

                            <div className="barra-mes-fondo">
                              <div
                                className="barra-mes-gastos"
                                style={{
                                  width: `${anchoGastos}%`,
                                }}
                              />
                            </div>

                            <strong>
                              {formatoDinero(
                                datos.gastos
                              )}
                            </strong>
                          </div>
                        </div>
                      </div>
                    )
                  }
                )}
              </div>
            </section>
          </>
        )}

        {seccion ===
          'mas' && (
          <>
            <section className="panel">
              <h2>
                ❓ Ayuda
              </h2>

              <p className="subtitulo-panel">
                Una guía sencilla para entender la aplicación.
              </p>

              <button
                type="button"
                className="guardar"
                onClick={() =>
                  setMostrarAyuda(
                    true
                  )
                }
              >
                Ver cómo usar la aplicación
              </button>
            </section>

            <section className="panel">
              <h2>
                🌙 Apariencia
              </h2>

              <p className="subtitulo-panel">
                El modo oscuro solo cambia el aspecto. Tus datos no cambian.
              </p>

              <button
                type="button"
                className="boton-secundario boton-grande"
                onClick={() =>
                  setModoOscuro(
                    (
                      actual
                    ) =>
                      !actual
                  )
                }
              >
                {modoOscuro
                  ? '☀️ Usar modo claro'
                  : '🌙 Usar modo oscuro'}
              </button>
            </section>

            <section className="panel">
              <h2>
                📆 Calendario automático
              </h2>

              <p className="subtitulo-panel">
                La aplicación reconoce automáticamente los cambios de mes usando la fecha de tu dispositivo. No necesitas crear cada mes manualmente.
              </p>

              <p>
                Calendario disponible hasta{' '}
                <strong>
                  {nombreDelMes(
                    ultimoMesCalendario
                  )}
                </strong>
                .
              </p>

              <p>
                Si quieres organizar con anticipación un mes que todavía no comienza, puedes prepararlo desde aquí.
              </p>

              <button
                type="button"
                className="boton-secundario boton-grande"
                onClick={
                  abrirNuevoMes
                }
              >
                📅 Preparar un mes futuro
              </button>
            </section>

            <section className="panel">
              <h2>
                🏁 Dinero del primer mes
              </h2>

              <p className="subtitulo-panel">
                Este valor es importante: cambiarlo modifica el saldo inicial y recalcula automáticamente todos los meses posteriores.
              </p>

              <div className="campo-presupuesto">
                <span>
                  $
                </span>

                <input
                  type="number"
                  min="0"
                  value={
                    saldoInicialEdicion
                  }
                  onChange={(
                    e
                  ) =>
                    setSaldoInicialEdicion(
                      e.target
                        .value
                    )
                  }
                />
              </div>

              <button
                type="button"
                className="guardar"
                onClick={
                  guardarSaldoInicial
                }
              >
                Guardar cambio
              </button>

              <p className="ayuda-campo">
                ⚠️ Antes de aplicar un cambio, la aplicación te pedirá confirmación.
              </p>
            </section>

            <section className="panel aviso-datos">
              <h2>
                💾 Copia de seguridad
              </h2>

              <p>
                Descarga una copia completa de tus movimientos, meses, metas y límites. Guarda este archivo en un lugar seguro.
              </p>

              <button
                type="button"
                className="guardar"
                onClick={
                  descargarRespaldo
                }
              >
                💾 Descargar copia de seguridad
              </button>

              <button
                type="button"
                className="boton-secundario boton-grande"
                onClick={
                  seleccionarRespaldo
                }
                style={{
                  width:
                    '100%',
                  marginTop:
                    '10px',
                }}
              >
                ♻️ Restaurar una copia
              </button>

              <input
                ref={
                  archivoRespaldoRef
                }
                type="file"
                accept=".json,application/json"
                onChange={
                  restaurarRespaldo
                }
                style={{
                  display:
                    'none',
                }}
              />

              <p className="ayuda-campo">
                Restaurar una copia reemplaza los datos actuales. Antes de hacerlo, verás la fecha de la copia y tendrás que confirmar.
              </p>
            </section>

            <section className="panel">
              <h2>
                📄 Exportar movimientos
              </h2>

              <p className="subtitulo-panel">
                Descarga tus movimientos en un archivo CSV que puedes abrir con Excel u otras hojas de cálculo.
              </p>

              <button
                type="button"
                className="boton-secundario boton-grande"
                onClick={
                  exportarCSV
                }
              >
                📄 Exportar movimientos a CSV
              </button>
            </section>

            <section className="panel aviso-datos">
              <h2>
                🔐 Dónde están tus datos
              </h2>

              <p>
                La aplicación guarda tus datos en este navegador. Para protegerlos, descarga una copia de seguridad regularmente.
              </p>
            </section>
          </>
        )}
      </main>

      {mostrarGuiaInicial && (
        <div className="modal-fondo">
          <div className="modal-ayuda">
            <div className="bienvenida-icono">
              👋
            </div>

            <h2>
              Bienvenido a Finanzas del Hogar
            </h2>

            <p>
              Usarla es sencillo. Solo recuerda estas tres cosas:
            </p>

            <div className="instrucciones">
              <p>
                <strong>
                  1. 🧾 Registra lo que entra y sale.
                </strong>{' '}
                Usa los botones de ingreso y gasto cada vez que quieras anotar un movimiento.
              </p>

              <p>
                <strong>
                  2. 💵 Mira cuánto te queda.
                </strong>{' '}
                Inicio hace los cálculos automáticamente y te muestra el resultado del mes.
              </p>

              <p>
                <strong>
                  3. 📅 No tienes que crear cada mes.
                </strong>{' '}
                Cuando cambie el mes, la aplicación trasladará automáticamente el dinero que quedó.
              </p>
            </div>

            <p className="consejo-ayuda">
              💡 Si alguna vez tienes dudas, encontrarás la guía completa en ⚙️ Más → Ayuda.
            </p>

            <button
              className="guardar"
              type="button"
              onClick={
                cerrarGuiaInicial
              }
            >
              Entendido, comenzar
            </button>
          </div>
        </div>
      )}

      {mostrarNuevoMes && (
        <div className="modal-fondo">
          <div className="modal-ayuda">
            <button
              className="cerrar-ayuda"
              type="button"
              onClick={() =>
                setMostrarNuevoMes(
                  false
                )
              }
              aria-label="Cerrar"
            >
              ✕
            </button>

            <h2>
              📅 Preparar un mes futuro
            </h2>

            <p>
              Esta función es opcional. La aplicación cambiará automáticamente de mes cuando llegue la fecha.
            </p>

            <label>
              Mes que quieres preparar

              <select
                value={
                  mesNuevo
                }
                onChange={(
                  e
                ) =>
                  setMesNuevo(
                    e.target
                      .value
                  )
                }
              >
                {opcionesMesNuevo.map(
                  (
                    mes
                  ) => (
                    <option
                      key={
                        mes
                      }
                      value={
                        mes
                      }
                    >
                      {nombreDelMes(
                        mes
                      )}
                    </option>
                  )
                )}
              </select>
            </label>

            {mesNuevo && (
              <div className="nuevo-mes-resumen">
                <span>
                  Comenzará con el saldo que deje el mes anterior
                </span>

                <strong>
                  {formatoDinero(
                    datosMeses[
                      ultimoMesExistente
                    ]?.saldoFinal ||
                      saldoInicialBase
                  )}
                </strong>
              </div>
            )}

            {mesNuevo &&
              mesNuevo !==
                proximoMes && (
                <p className="consejo-ayuda">
                  💡 Los meses intermedios también se prepararán automáticamente.
                </p>
              )}

            <button
              className="guardar"
              type="button"
              onClick={
                crearNuevoMes
              }
            >
              Preparar{' '}
              {nombreDelMes(
                mesNuevo
              )}
            </button>

            <button
              className="cancelar"
              type="button"
              onClick={() =>
                setMostrarNuevoMes(
                  false
                )
              }
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {notificacionMes && (
        <div className="modal-fondo">
          <div className="modal-ayuda">
            <div className="bienvenida-icono">
              📅
            </div>

            <h2>
              ¡Comenzó{' '}
              {nombreDelMes(
                notificacionMes.mesNuevo
              )}
              !
            </h2>

            <p>
              {nombreDelMes(
                notificacionMes.mesAnterior
              )}{' '}
              terminó con:
            </p>

            <div className="nuevo-mes-resumen">
              <strong>
                {formatoDinero(
                  notificacionMes.saldoAnterior
                )}
              </strong>
            </div>

            <p>
              Ese mismo monto pasa automáticamente como dinero inicial del nuevo mes.
            </p>

            {notificacionMes.mesesPasados >
              1 && (
              <p className="consejo-ayuda">
                La aplicación detectó que pasaron varios meses y preparó los meses intermedios automáticamente.
              </p>
            )}

            <button
              className="guardar"
              type="button"
              onClick={() =>
                setNotificacionMes(
                  null
                )
              }
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {mostrarAyuda && (
        <div className="modal-fondo">
          <div className="modal-ayuda modal-ayuda-grande">
            <button
              className="cerrar-ayuda"
              type="button"
              onClick={() =>
                setMostrarAyuda(
                  false
                )
              }
              aria-label="Cerrar ayuda"
            >
              ✕
            </button>

            <h2>
              ❓ Cómo usar la aplicación
            </h2>

            <div className="instrucciones">
              <p>
                <strong>
                  🏠 Inicio:
                </strong>{' '}
                mira cuánto comenzaste, cuánto entró, cuánto gastaste y cuánto te queda.
              </p>

              <p>
                <strong>
                  🧾 Movimientos:
                </strong>{' '}
                registra ingresos y gastos, o corrige movimientos anteriores.
              </p>

              <p>
                <strong>
                  🎯 Planificación:
                </strong>{' '}
                consulta gráficos, define metas y establece límites de gasto.
              </p>

              <p>
                <strong>
                  📅 Meses:
                </strong>{' '}
                usa las flechas o el selector para consultar otros meses.
              </p>

              <p>
                <strong>
                  🔄 Cambio automático:
                </strong>{' '}
                cuando comience un nuevo mes, el dinero que quedó pasa automáticamente al nuevo período.
              </p>

              <p>
                <strong>
                  🏁 Dinero inicial:
                </strong>{' '}
                si lo modificas, los meses posteriores se recalculan. Por seguridad, la aplicación te pedirá confirmación.
              </p>

              <p>
                <strong>
                  💾 Copia de seguridad:
                </strong>{' '}
                entra en Más y descarga regularmente una copia completa de tus datos.
              </p>

              <p>
                <strong>
                  ♻️ Restaurar:
                </strong>{' '}
                permite recuperar tus datos usando una copia anterior.
              </p>

              <p>
                <strong>
                  📄 Exportar:
                </strong>{' '}
                crea un archivo CSV de tus movimientos para abrirlo en Excel.
              </p>
            </div>

            <p className="consejo-ayuda">
              💡 Tú registras lo que entra y sale. La aplicación hace los cálculos, organiza los meses y protege las acciones importantes con confirmaciones.
            </p>
          </div>
        </div>
      )}

      {ultimoEliminado && (
        <div
          className="aviso-deshacer"
          role="status"
        >
          <span>
            Movimiento eliminado.
          </span>

          <button
            type="button"
            onClick={
              deshacerEliminacion
            }
          >
            Deshacer
          </button>
        </div>
      )}
    </div>
  )
}

export default App