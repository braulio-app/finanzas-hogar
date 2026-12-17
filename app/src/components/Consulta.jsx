import { useState } from 'react'
import App from '../App.jsx'
import { memoriaConfirmada } from '../demostracion.js'

export default function Consulta({ vista }) {
  const [almacen] = useState(() => memoriaConfirmada(vista))
  return <App almacen={almacen} demostracion soloConsulta />
}
