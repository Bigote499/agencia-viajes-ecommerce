// 1. Inicializar EmailJS arriba del todo
if (typeof emailjs !== 'undefined') {
  emailjs.init('WE8TGqdyRwH5ap2ld')
}

async function enviarComprobanteAlCliente(comprobante, emailCliente) {
  if (typeof emailjs === 'undefined') {
    console.warn('SDK de EmailJS no cargado en esta página')
    return false
  }

  const detalleProductos = comprobante.productos
    .map((p) => `- ${p.nombre}: $ ${Number(p.precio).toLocaleString('es-AR')}`)
    .join('\n')

  const parametros = {
    email_cliente: emailCliente,
    numero: comprobante.numero,
    fecha: comprobante.fecha,
    medio_pago: comprobante.medioPago,
    productos: detalleProductos,
    total: `$ ${Number(comprobante.total).toLocaleString('es-AR')}`,
  }

  try {
    await emailjs.send('service_kzr7png', 'template_ptkg9iq', parametros)
    return true
  } catch (error) {
    console.error('Error al enviar comprobante con EmailJS:', error)
    return false
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Inicializar carrito al cargar
  cargarCarrito()
  actualizarContador()
  actualizarTotal()

  // --- Mostrar y ocultar panel de pago ---
  const finalizarBtn = document.getElementById('finalizar-compra')
  const panelPago = document.getElementById('panel-pago')

  if (finalizarBtn && panelPago) {
    finalizarBtn.addEventListener('click', () => {
      const carrito = JSON.parse(localStorage.getItem('carrito')) || []

      if (carrito.length === 0) {
        panelPago.hidden = true
        return
      }

      panelPago.hidden = !panelPago.hidden
    })
  }

  // --- Confirmar compra simulada ---

  const confirmarBtn = document.getElementById('confirmar-compra')
  const medioPago = document.getElementById('medio-pago')
  const inputEmail = document.getElementById('email-cliente')

  if (confirmarBtn && medioPago && panelPago) {
    confirmarBtn.addEventListener('click', async () => {
      const carrito = JSON.parse(localStorage.getItem('carrito')) || []
      const emailCliente = inputEmail ? inputEmail.value.trim() : ''

      if (carrito.length === 0) {
        mostrarMensajeCompra('El carrito está vacío.')
        return
      }

      if (!emailCliente || !emailCliente.includes('@')) {
        mostrarMensajeCompra(
          'Ingresá un email válido para enviarte el comprobante.',
        )
        return
      }

      if (medioPago.value === '') {
        mostrarMensajeCompra('Seleccioná un medio de pago.')
        return
      }

      // Guardar los datos de la compra simulada
      const totalCompra = carrito.reduce((total, producto) => {
        return total + Number(producto.precio)
      }, 0)

      const comprobante = {
        numero: `SIM-${Date.now()}`,
        fecha: new Date().toLocaleString('es-AR'),
        productos: carrito,
        medioPago: medioPago.value,
        total: totalCompra,
        estado: 'Compra simulada',
      }

      sessionStorage.setItem('ultimoComprobante', JSON.stringify(comprobante))

      // Enviar el comprobante por EmailJS antes de limpiar el formulario
      mostrarMensajeCompra('Enviando comprobante...')
      const enviado = await enviarComprobanteAlCliente(
        comprobante,
        emailCliente,
      )

      // Vaciar el carrito después de confirmar
      localStorage.removeItem('carrito')

      // Actualizar la interfaz
      cargarCarrito()
      actualizarContador()
      actualizarTotal()

      // Ocultar el formulario de pago
      const formularioPago = document.getElementById('formulario-pago')
      formularioPago.hidden = true

      // Mostrar la confirmación
      const compraExitosa = document.getElementById('compra-exitosa')
      compraExitosa.hidden = false

      // Limpiar el medio de pago
      medioPago.value = ''
      if (inputEmail) inputEmail.value = ''

      mostrarMensajeCompra(
        enviado
          ? `Comprobante enviado a ${emailCliente}.`
          : 'Compra simulada registrada, pero no se pudo enviar el correo.',
      )
    })
  }

  // Botón de vaciar carrito (solo existe en carrito.html)
  const vaciarBtn = document.getElementById('vaciar-carrito')
  if (vaciarBtn) {
    vaciarBtn.addEventListener('click', () => {
      localStorage.removeItem('carrito')
      cargarCarrito()
      actualizarContador()
      actualizarTotal()
    })
  }
})

function mostrarMensajeCompra(texto) {
  const mensaje = document.getElementById('mensaje-compra')

  if (mensaje) {
    mensaje.textContent = texto
  }
}

// --- Delegación de eventos para botones dinámicos ---
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('agregar-carrito')) {
    agregarProducto(e)
  }
})

// --- Función para cargar carrito ---
function cargarCarrito() {
  const lista = document.getElementById('lista-carrito')
  if (!lista) return // si no existe el contenedor, no hace nada

  lista.innerHTML = ''
  const carrito = JSON.parse(localStorage.getItem('carrito')) || []

  carrito.forEach((p, index) => {
    const li = document.createElement('li')
    const texto = document.createElement('span')
    texto.textContent = `${p.nombre} - $ ${Number(p.precio).toLocaleString('es-AR')}`

    // Botón eliminar individual
    const btnEliminar = document.createElement('button')
    btnEliminar.textContent = 'Eliminar'
    btnEliminar.addEventListener('click', () => {
      carrito.splice(index, 1)
      localStorage.setItem('carrito', JSON.stringify(carrito))
      cargarCarrito()
      actualizarContador()
      actualizarTotal()
    })

    li.appendChild(texto)
    li.appendChild(btnEliminar)
    lista.appendChild(li)
  })
}

// --- Función para agregar producto ---
function agregarProducto(e) {
  const producto = {
    id: e.target.dataset.id,
    nombre: e.target.dataset.nombre,
    precio: e.target.dataset.precio,
    imagen: e.target.dataset.imagen, // opcional
  }

  let carrito = JSON.parse(localStorage.getItem('carrito')) || []
  carrito.push(producto)
  localStorage.setItem('carrito', JSON.stringify(carrito))

  const tarjeta = e.target.closest('.producto')

  const mensajeExistente = tarjeta.querySelector('.mensaje-carrito')

  if (mensajeExistente) {
    mensajeExistente.remove()
  }

  const mensaje = document.createElement('p')

  mensaje.textContent = '✅ Producto agregado al carrito'

  mensaje.classList.add('mensaje-carrito')

  tarjeta.appendChild(mensaje)

  setTimeout(() => {
    mensaje.remove()
  }, 2000)

  cargarCarrito()
  actualizarContador()
  actualizarTotal()
}

// --- Función para actualizar contador ---
function actualizarContador() {
  const carrito = JSON.parse(localStorage.getItem('carrito')) || []

  const contadorIndex = document.getElementById('contador-index')
  if (contadorIndex) contadorIndex.textContent = carrito.length

  const contadorCarrito = document.getElementById('contador-carrito')
  if (contadorCarrito) contadorCarrito.textContent = carrito.length
}

function actualizarTotal() {
  const carrito = JSON.parse(localStorage.getItem('carrito')) || []

  const total = carrito.reduce((acumulador, producto) => {
    return acumulador + Number(producto.precio)
  }, 0)

  const totalElemento = document.getElementById('total-carrito')

  if (totalElemento) {
    totalElemento.textContent = `Total: $ ${total.toLocaleString('es-AR')}`
  }
}
