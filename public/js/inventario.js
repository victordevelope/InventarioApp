document.addEventListener('DOMContentLoaded', () => {
    verificarAccesoInventario();
    cargarProductos();
});

document.addEventListener('DOMContentLoaded', () => {
          const userName = localStorage.getItem('userName');
          const welcomeMessage = document.getElementById('welcomeMessage');
          if (userName && welcomeMessage) {
              welcomeMessage.textContent = `Bienvenido, ${userName}`;
          }
      });

function verificarAccesoInventario() {
    const userRole = localStorage.getItem('userRole');
    const inventarioLink = document.getElementById('inventarioLink');
    
    if (inventarioLink) {
        inventarioLink.style.display = userRole === 'admin' ? 'block' : 'none';
    }
}

async function cargarProductos() {
    try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/inventario', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!res.ok) throw new Error('Error al cargar productos');
        
        const productos = await res.json();
        const tabla = document.getElementById('tablaProductos').getElementsByTagName('tbody')[0];
        
        tabla.innerHTML = productos.map(p => `
            <tr class="${p.cantidad <= p.stock_minimo ? 'stock-bajo' : ''}">
                <td>${p.codigo}</td>
                <td>${p.nombre}</td>
                <td>${p.cantidad}</td>
                <td>$${p.precio_unitario.toFixed(2)}</td>
                <td>${p.categoria || '-'}</td>
                <td>${p.ubicacion || '-'}</td>
                <td>
                    <button onclick="mostrarModalMovimiento(${p.id})" class="btn-accion">Movimiento</button>
                    <button onclick="editarProducto(${p.id})" class="btn-accion">Editar</button>
                    <button onclick="eliminarProducto(${p.id})" class="btn-accion">Eliminar</button>
                </td>
            </tr>
        `).join('');

        actualizarCategorias(productos);
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta('Error al cargar productos', 'error');
    }
}

function mostrarFormulario() {
    document.getElementById('productoForm').reset();
    document.getElementById('formularioProducto').style.display = 'block';
    document.getElementById('productoForm').onsubmit = guardarProducto;
}

function cerrarFormulario() {
    document.getElementById('formularioProducto').style.display = 'none';
}

async function guardarProducto(event) {
    event.preventDefault();
    
    const producto = {
        codigo: document.getElementById('codigo').value,
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        cantidad: parseInt(document.getElementById('cantidad').value),
        precio_unitario: parseFloat(document.getElementById('precio_unitario').value),
        stock_minimo: parseInt(document.getElementById('stock_minimo').value),
        categoria: document.getElementById('categoria').value,
        ubicacion: document.getElementById('ubicacion').value
    };

    try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/inventario', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(producto)
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        mostrarAlerta('Producto guardado exitosamente', 'success');
        cerrarFormulario();
        cargarProductos();
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta(error.message, 'error');
    }
}

async function editarProducto(id) {
    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/inventario/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!res.ok) throw new Error('Error al obtener el producto');
        
        const producto = await res.json();
        
        document.getElementById('codigo').value = producto.codigo;
        document.getElementById('nombre').value = producto.nombre;
        document.getElementById('descripcion').value = producto.descripcion;
        document.getElementById('cantidad').value = producto.cantidad;
        document.getElementById('precio_unitario').value = producto.precio_unitario;
        document.getElementById('stock_minimo').value = producto.stock_minimo;
        document.getElementById('categoria').value = producto.categoria;
        document.getElementById('ubicacion').value = producto.ubicacion;
        
        document.getElementById('formularioProducto').style.display = 'block';
        
        const form = document.getElementById('productoForm');
        form.onsubmit = (e) => actualizarProducto(e, id);
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta(error.message, 'error');
    }
}

async function actualizarProducto(event, id) {
    event.preventDefault();
    
    const producto = {
        codigo: document.getElementById('codigo').value,
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        cantidad: parseInt(document.getElementById('cantidad').value),
        precio_unitario: parseFloat(document.getElementById('precio_unitario').value),
        stock_minimo: parseInt(document.getElementById('stock_minimo').value),
        categoria: document.getElementById('categoria').value,
        ubicacion: document.getElementById('ubicacion').value
    };

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/inventario/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(producto)
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        mostrarAlerta('Producto actualizado exitosamente', 'success');
        cerrarFormulario();
        cargarProductos();
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta(error.message, 'error');
    }
}

async function eliminarProducto(id) {
    if (!confirm('¿Está seguro de que desea eliminar este producto?')) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/inventario/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Error al eliminar el producto');
        }

        mostrarAlerta('Producto eliminado exitosamente', 'success');
        cargarProductos();
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta(error.message, 'error');
    }
}

function mostrarModalMovimiento(id) {
    document.getElementById('producto_id').value = id;
    document.getElementById('movimientoForm').reset();
    document.getElementById('modalMovimiento').style.display = 'block';
}

function cerrarModalMovimiento() {
    document.getElementById('modalMovimiento').style.display = 'none';
}

async function guardarMovimiento(event) {
    event.preventDefault();
    
    const movimiento = {
        id_producto: document.getElementById('producto_id').value,
        tipo_movimiento: document.getElementById('tipo_movimiento').value,
        cantidad: parseInt(document.getElementById('cantidad_movimiento').value),
        descripcion: document.getElementById('descripcion_movimiento').value
    };

    try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/inventario/movimiento', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(movimiento)
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        mostrarAlerta('Movimiento registrado exitosamente', 'success');
        cerrarModalMovimiento();
        cargarProductos();
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta(error.message, 'error');
    }
}

function buscarProducto() {
    const busqueda = document.getElementById('busqueda').value.toLowerCase();
    const filas = document.getElementById('tablaProductos').getElementsByTagName('tr');

    Array.from(filas).forEach(fila => {
        if (fila.getElementsByTagName('th').length > 0) return; // Ignorar encabezados
        const texto = fila.textContent.toLowerCase();
        fila.style.display = texto.includes(busqueda) ? '' : 'none';
    });
}

function filtrarProductos() {
    const categoria = document.getElementById('filtroCategoria').value.toLowerCase();
    const filas = document.getElementById('tablaProductos').getElementsByTagName('tr');

    Array.from(filas).forEach(fila => {
        if (fila.getElementsByTagName('th').length > 0) return; // Ignorar encabezados
        if (!categoria) {
            fila.style.display = '';
            return;
        }
        const categoriaFila = fila.getElementsByTagName('td')[4].textContent.toLowerCase();
        fila.style.display = categoriaFila === categoria ? '' : 'none';
    });
}

function actualizarCategorias(productos) {
    const categorias = [...new Set(productos.map(p => p.categoria).filter(Boolean))];
    const select = document.getElementById('filtroCategoria');
    
    select.innerHTML = `
        <option value="">Todas las categorías</option>
        ${categorias.map(c => `<option value="${c}">${c}</option>`).join('')}
    `;
}

function mostrarAlerta(mensaje, tipo) {
    const div = document.createElement('div');
    div.className = `notificacion ${tipo}`;
    div.textContent = mensaje;
    document.body.appendChild(div);

    setTimeout(() => {
        div.style.animation = 'slideOut 0.5s ease-in';
        setTimeout(() => div.remove(), 500);
    }, 3000);
}

function cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    window.location.href = 'login.html';
}

// Event Listeners
document.getElementById('busqueda').addEventListener('keyup', buscarProducto);
document.getElementById('filtroCategoria').addEventListener('change', filtrarProductos);