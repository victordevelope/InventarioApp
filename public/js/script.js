// Función para obtener el token CSRF
async function obtenerCSRFToken() {
  try {
      const response = await fetch('/api/csrf-token');
      const data = await response.json();
      return data.csrfToken;
  } catch (error) {
      console.error('Error al obtener token CSRF:', error);
      return null;
  }
}

// Modificar las funciones de fetch para incluir el token CSRF
async function fetchSeguro(url, options = {}) {
  const csrfToken = await obtenerCSRFToken();
  const token = localStorage.getItem('token');

  const headers = {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      'Authorization': token ? `Bearer ${token}` : ''
  };

  return fetch(url, {
      ...options,
      headers: {
          ...headers,
          ...options.headers
      }
  });
}

// Función para manejar el cierre de sesión
async function cerrarSesion() {
  try {
      // Limpiar el token del localStorage
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userName');
      
      // Invalidar la sesión en el servidor
      const token = localStorage.getItem('token');
      if (token) {
          await fetch('/api/usuarios/logout', {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
              }
          });
      }

      // Redirigir al login
      window.location.href = '/login.html';
  } catch (error) {
      console.error('Error al cerrar sesión:', error);
      window.location.href = '/login.html';
  }
}

// Configuración de tiempo de sesión
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutos en milisegundos
const WARNING_BEFORE_TIMEOUT = 5 * 60 * 1000; // Mostrar advertencia 5 minutos antes
let sessionTimeout;
let warningTimeout;

// Función para mostrar el modal de advertencia de sesión
function mostrarAdvertenciaSesion() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'modalSesion';
    modal.innerHTML = `
        <div class="modal-contenido">
            <h3>Advertencia de Sesión</h3>
            <p>Su sesión expirará en 5 minutos. ¿Desea extenderla?</p>
            <div class="modal-botones">
                <button onclick="extenderSesion()" class="btn-primario">Sí, extender sesión</button>
                <button onclick="cerrarSesion()" class="btn-secundario">No, cerrar sesión</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.style.display = 'block';
}

// Función para extender la sesión
async function extenderSesion() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/usuarios/extend-session', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            // Cerrar el modal de advertencia
            const modal = document.getElementById('modalSesion');
            if (modal) {
                modal.style.display = 'none';
                modal.remove();
            }
            // Reiniciar los temporizadores
            iniciarTemporizadoresSesion();
        } else {
            throw new Error('No se pudo extender la sesión');
        }
    } catch (error) {
        console.error('Error al extender la sesión:', error);
        cerrarSesion();
    }
}

// Función para iniciar los temporizadores de sesión
function iniciarTemporizadoresSesion() {
    // Limpiar temporizadores existentes
    clearTimeout(sessionTimeout);
    clearTimeout(warningTimeout);

    // Configurar nueva advertencia
    warningTimeout = setTimeout(() => {
        mostrarAdvertenciaSesion();
    }, SESSION_TIMEOUT - WARNING_BEFORE_TIMEOUT);

    // Configurar nuevo timeout de sesión
    sessionTimeout = setTimeout(() => {
        cerrarSesion();
    }, SESSION_TIMEOUT);
}

// Función para verificar la sesión activa
function verificarSesion() {
    const token = localStorage.getItem('token');
    if (!token && !window.location.pathname.includes('login.html')) {
        window.location.href = '/login.html';
        return;
    }

    // Iniciar temporizadores de sesión
    iniciarTemporizadoresSesion();

    // Reiniciar temporizadores en actividad del usuario
    document.addEventListener('mousemove', iniciarTemporizadoresSesion);
    document.addEventListener('keypress', iniciarTemporizadoresSesion);
    document.addEventListener('click', iniciarTemporizadoresSesion);
    document.addEventListener('scroll', iniciarTemporizadoresSesion);
}

// Agregar verificación de sesión al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const forgotPasswordModal = document.getElementById('forgotPasswordModal');
    const resetPasswordModal = document.getElementById('resetPasswordModal');
    const closeForgotModal = document.getElementById('closeForgotModal');
    const closeResetModal = document.getElementById('closeResetModal');
    const forgotPasswordForm = document.getElementById('forgotPasswordForm');
    const resetPasswordForm = document.getElementById('resetPasswordForm');
    
    // Verificar si hay un token de reset en la URL
    const urlParams = new URLSearchParams(window.location.search);
    const resetToken = urlParams.get('token');
    
    if (resetToken) {
        document.getElementById('resetToken').value = resetToken;
        resetPasswordModal.style.display = 'block';
    }
    
    // Abrir modal de recuperar contraseña
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', function(e) {
            e.preventDefault();
            forgotPasswordModal.style.display = 'block';
        });
    }
    
    // Cerrar modales
    if (closeForgotModal) {
        closeForgotModal.addEventListener('click', function() {
            forgotPasswordModal.style.display = 'none';
        });
    }
    
    if (closeResetModal) {
        closeResetModal.addEventListener('click', function() {
            resetPasswordModal.style.display = 'none';
        });
    }
    
    // Cerrar modal al hacer clic fuera
    window.addEventListener('click', function(e) {
        if (e.target === forgotPasswordModal) {
            forgotPasswordModal.style.display = 'none';
        }
        if (e.target === resetPasswordModal) {
            resetPasswordModal.style.display = 'none';
        }
    });
    
    // Manejar envío de solicitud de recuperación
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('resetEmail').value;
            const mensaje = document.getElementById('mensaje');
            
            try {
                const response = await fetch('/api/usuarios/forgot-password', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    mensaje.textContent = 'Se ha enviado un enlace de recuperación a tu correo electrónico.';
                    mensaje.style.color = 'green';
                    forgotPasswordModal.style.display = 'none';
                    document.getElementById('resetEmail').value = '';
                } else {
                    mensaje.textContent = data.error || 'Error al enviar el enlace de recuperación.';
                    mensaje.style.color = 'red';
                }
            } catch (error) {
                console.error('Error:', error);
                mensaje.textContent = 'Error de conexión. Inténtalo de nuevo.';
                mensaje.style.color = 'red';
            }
        });
    }
    
    // Manejar cambio de contraseña
    if (resetPasswordForm) {
        resetPasswordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const newPassword = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const token = document.getElementById('resetToken').value;
            const mensaje = document.getElementById('mensaje');
            
            if (newPassword !== confirmPassword) {
                mensaje.textContent = 'Las contraseñas no coinciden.';
                mensaje.style.color = 'red';
                return;
            }
            
            if (newPassword.length < 6) {
                mensaje.textContent = 'La contraseña debe tener al menos 6 caracteres.';
                mensaje.style.color = 'red';
                return;
            }
            
            try {
                const response = await fetch('/api/usuarios/reset-password', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ token, newPassword })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    mensaje.textContent = 'Contraseña cambiada exitosamente. Ya puedes iniciar sesión.';
                    mensaje.style.color = 'green';
                    resetPasswordModal.style.display = 'none';
                    
                    // Limpiar la URL
                    window.history.replaceState({}, document.title, window.location.pathname);
                    
                    // Limpiar formulario
                    document.getElementById('newPassword').value = '';
                    document.getElementById('confirmPassword').value = '';
                    document.getElementById('resetToken').value = '';
                } else {
                    mensaje.textContent = data.error || 'Error al cambiar la contraseña.';
                    mensaje.style.color = 'red';
                }
            } catch (error) {
                console.error('Error:', error);
                mensaje.textContent = 'Error de conexión. Inténtalo de nuevo.';
                mensaje.style.color = 'red';
            }
        });
    }
    
    // No ejecutar verificación de sesión si estamos en la página de login
    if (!window.location.pathname.includes('login.html')) {
        verificarSesion();
    }
    verificarAccesoInventario();
});

// Función para verificar el rol y mostrar/ocultar el botón de inventario
function verificarAccesoInventario() {
    const userRole = localStorage.getItem('userRole');
    const inventarioLink = document.getElementById('inventarioLink');
    
    if (inventarioLink) {
        inventarioLink.style.display = userRole === 'admin' ? 'block' : 'none';
    }
}

// Detectar inactividad
let inactivityTimeout;
const INACTIVITY_TIME = 30 * 60 * 1000; // 30 minutos

function resetInactivityTimer() {
  clearTimeout(inactivityTimeout);
  inactivityTimeout = setTimeout(cerrarSesion, INACTIVITY_TIME);
}

// Eventos para resetear el timer de inactividad
document.addEventListener('mousemove', resetInactivityTimer);
document.addEventListener('keypress', resetInactivityTimer);
document.addEventListener('click', resetInactivityTimer);
document.addEventListener('scroll', resetInactivityTimer);

// Iniciar el timer
resetInactivityTimer();

async function cargarUsuarios() {
    try {
        const res = await fetch("/api/usuarios");
        if (!res.ok) throw new Error("Error al obtener usuarios");
        
        const usuarios = await res.json();
        const tabla = document.getElementById("tablaUsuarios");
        if (!tabla) return console.warn("Tabla de usuarios no encontrada.");

        tabla.innerHTML = usuarios.map((u) => `
            <tr>
                <td>${u.id}</td>
                <td>${u.nombre}</td>
                <td>${u.correo}</td>
                <td>${u.rol}</td>
                <td>
                    <button onclick="cambiarPassword(${u.id})" class="btn-accion">Cambiar Contraseña</button>
                    <button onclick="cambiarRol(${u.id}, '${u.rol}')" class="btn-accion">Cambiar Rol</button>
                    <button onclick="eliminarUsuario(${u.id})" class="btn-accion">Eliminar</button>
                </td>
            </tr>`).join("");
    } catch (error) {
        console.error("Error cargando usuarios:", error);
    }
}





window.onload = () => {

  cargarUsuarios(); // Si también necesitas cargar usuarios
};

// Función para cambiar contraseña
async function cambiarPassword(id) {
  // Crear modal para ingresar nueva contraseña
  let modal = document.getElementById('modalCambiarPassword');
  
  if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modalCambiarPassword';
      modal.className = 'modal';
      modal.innerHTML = `
          <div class="modal-contenido">
              <span class="cerrar-modal">&times;</span>
              <h3>Cambiar Contraseña</h3>
              <div class="form-group">
                  <label for="nuevaPassword">Nueva Contraseña:</label>
                  <div class="password-container">
                      <input type="password" id="nuevaPassword" class="form-control" required>
                      <svg id="eyeIconModal" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" 
                          stroke="currentColor" class="eye-icon" onclick="togglePasswordModal()">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                  </div>
              </div>
              <button id="guardarPassword" class="btn-primario">Guardar Cambios</button>
          </div>
      `;
      document.body.appendChild(modal);
      
      // Evento para cerrar el modal
      modal.querySelector('.cerrar-modal').addEventListener('click', () => {
          modal.style.display = 'none';
      });
      
      // Cerrar modal al hacer clic fuera
      window.addEventListener('click', (event) => {
          if (event.target === modal) {
              modal.style.display = 'none';
          }
      });
  }
  
  // Mostrar modal
  modal.style.display = 'block';
  
  // Limpiar input
  document.getElementById('nuevaPassword').value = '';
  
  // Configurar evento para guardar
  document.getElementById('guardarPassword').onclick = async () => {
      const nuevaPassword = document.getElementById('nuevaPassword').value;
      
      if (!nuevaPassword) {
          mostrarNotificacion("Por favor, ingrese la nueva contraseña", true);
          return;
      }
      
      try {
          const token = localStorage.getItem("token");
          if (!token) {
              mostrarNotificacion("No hay sesión activa. Por favor inicie sesión nuevamente.", true);
              return;
          }
          
          const res = await fetch(`/api/usuarios/${id}`, {
              method: "PUT",
              headers: { 
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${token}`
              },
              body: JSON.stringify({ password: nuevaPassword }),
          });
          
          const data = await res.json();
          
          if (!res.ok) {
              throw new Error(data.error || "Error al cambiar la contraseña");
          }
          
          mostrarNotificacion("Contraseña actualizada correctamente");
          modal.style.display = 'none';
      } catch (error) {
          console.error("Error:", error);
          mostrarNotificacion(error.message || "Error al cambiar la contraseña", true);
      }
  };
}



// Función para cambiar rol
async function cambiarRol(id, rolActual) {
  // Crear modal para cambiar rol
  let modal = document.getElementById('modalCambiarRol');
  
  if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modalCambiarRol';
      modal.className = 'modal';
      modal.innerHTML = `
          <div class="modal-contenido">
              <span class="cerrar-modal">&times;</span>
              <h3>Cambiar Rol de Usuario</h3>
              <div class="form-group">
                  <label for="nuevoRol">Seleccione el nuevo rol:</label>
                  <select id="nuevoRol" class="form-control">
                      <option value="admin">Administrador</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="mecanico">Mecánico</option>
                  </select>
              </div>
              <button id="guardarRol" class="btn-primario">Guardar Cambios</button>
          </div>
      `;
      document.body.appendChild(modal);
      
      // Evento para cerrar el modal
      modal.querySelector('.cerrar-modal').addEventListener('click', () => {
          modal.style.display = 'none';
      });
      
      // Cerrar modal al hacer clic fuera
      window.addEventListener('click', (event) => {
          if (event.target === modal) {
              modal.style.display = 'none';
          }
      });
  }
  
  // Mostrar modal y seleccionar rol actual
  modal.style.display = 'block';
  document.getElementById('nuevoRol').value = rolActual;
  
  // Configurar evento para guardar
  document.getElementById('guardarRol').onclick = async () => {
      const nuevoRol = document.getElementById('nuevoRol').value;
      
      try {
          const token = localStorage.getItem("token");
          if (!token) {
              mostrarNotificacion("No hay sesión activa. Por favor inicie sesión nuevamente.", true);
              return;
          }
          
          const res = await fetch(`/api/usuarios/${id}`, {
              method: "PUT",
              headers: { 
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${token}`
              },
              body: JSON.stringify({ rol: nuevoRol }),
          });
          
          const data = await res.json();
          
          if (!res.ok) {
              throw new Error(data.error || "Error al cambiar el rol");
          }
          
          mostrarNotificacion(`Rol actualizado a: ${nuevoRol}`);
          modal.style.display = 'none';
          
          // Recargar la tabla para mostrar los cambios
          await cargarUsuarios();
      } catch (error) {
          console.error("Error:", error);
          mostrarNotificacion(error.message || "Error al cambiar el rol del usuario", true);
      }
  };
}

// Añadir esta función para mostrar notificaciones si no existe
if (typeof mostrarNotificacion !== 'function') {
  function mostrarNotificacion(mensaje, esError = false) {
      // Verificar si ya existe una notificación y removerla
      const notificacionExistente = document.querySelector(".notificacion");
      if (notificacionExistente) {
          notificacionExistente.remove();
      }
      
      // Crear elemento de notificación
      const notificacion = document.createElement("div");
      notificacion.className = `notificacion ${esError ? "error" : "exito"}`;
      notificacion.textContent = mensaje;
      
      // Agregar al DOM
      document.body.appendChild(notificacion);
      
      // Remover después de 3 segundos
      setTimeout(() => {
          notificacion.classList.add("ocultar");
          setTimeout(() => notificacion.remove(), 500);
      }, 3000);
  }
}


function togglePassword() {
  const passwordInput = document.getElementById("password");
  const eyeIcon = document.getElementById("eyeIcon");

  if (passwordInput.type === "password") {
    passwordInput.type = "text";
    eyeIcon.innerHTML = `
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.269-2.943-9.543-7a9.97 9.97 0 012.278-4.118m1.603-1.603A9.954 9.954 0 0112 5c4.477 0 8.268 2.943 9.542 7a9.956 9.956 0 01-4.184 5.319M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
        d="M3 3l18 18" />
    `;
  } else {
    passwordInput.type = "password";
    eyeIcon.innerHTML = `
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    `;
  }
}



// Mostrar formulario para crear usuario
function mostrarFormulario() {
    document.getElementById("formularioUsuario").style.display = "block";
}

async function crearUsuario() {
  const nombre = document.getElementById("nombre").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const password = document.getElementById("password").value.trim();
  const rol = document.getElementById("rol").value;

  if (!nombre || !correo || !password) {
      alert("Todos los campos son obligatorios.");
      return;
  }

  // Validaciones de contraseña
  if (password.length < 8) {
      alert("La contraseña debe tener al menos 8 caracteres.");
      return;
  }

  if (!/[A-Z]/.test(password)) {
      alert("La contraseña debe contener al menos una letra mayúscula.");
      return;
  }

  if (!/[a-z]/.test(password)) {
      alert("La contraseña debe contener al menos una letra minúscula.");
      return;
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
      alert("La contraseña debe contener al menos un carácter especial.");
      return;
  }

  // Validar números consecutivos
  for (let i = 0; i < password.length - 1; i++) {
      if (!isNaN(password[i]) && !isNaN(password[i + 1])) {
          if (Number(password[i]) + 1 === Number(password[i + 1])) {
              alert("La contraseña no puede contener números consecutivos.");
              return;
          }
      }
  }

  // Validar letras consecutivas
  const lowerPassword = password.toLowerCase();
  for (let i = 0; i < lowerPassword.length - 1; i++) {
      if (/[a-z]/.test(lowerPassword[i]) && /[a-z]/.test(lowerPassword[i + 1])) {
          if (lowerPassword.charCodeAt(i + 1) - lowerPassword.charCodeAt(i) === 1) {
              alert("La contraseña no puede contener letras consecutivas del abecedario.");
              return;
          }
      }
  }

  try {
      const res = await fetch("/api/usuarios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombre, correo, password, rol }),
      });

      const data = await res.json();

      if (res.ok) {
          alert("✅ Usuario creado exitosamente.");
          cargarUsuarios(); // Recargar la tabla de usuarios
          document.getElementById("formularioUsuario").style.display = "none";
      } else {
          alert(`⚠️ Error: ${data.error}`);
      }
  } catch (error) {
      console.error("Error al crear usuario:", error);
      alert("⚠️ Hubo un error al crear el usuario.");
  }
}


// Eliminar usuario
async function eliminarUsuario(id) {
    if (confirm("¿Estás seguro de eliminar este usuario?")) {
        await fetch(`/api/usuarios/${id}`, { method: "DELETE" });
        alert("Usuario eliminado correctamente.");
        cargarUsuarios();
    }
}

// Buscar usuario en tiempo real
function buscarUsuario() {
    const filtro = document.getElementById("busqueda").value.toLowerCase();
    const filas = document.querySelectorAll("#tablaUsuarios tr");

    filas.forEach((fila) => {
        const texto = fila.innerText.toLowerCase();
        fila.style.display = texto.includes(filtro) ? "" : "none";
    });
}

window.onload = cargarUsuarios;
document.addEventListener("DOMContentLoaded", () => {
  // Inicializar componentes según la página actual
  if (document.getElementById("tablaUsuarios")) {
      cargarUsuarios();
  }
  
  if (document.getElementById("tablaTickets")) {
      cargarTickets();
  }
  if (document.getElementById("tablaMecanicos")) {
    cargarTicketsMecanicos();
}
  
  // Otros inicializadores...
});



// ✅ login.js corregido
// ✅ login.js corregido
document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const otpContainer = document.getElementById("mfa-container");
  const verificarBtn = document.getElementById("verificarBtn");
  let otpToken = "";

  // ✅ LOGIN: Enviar Credenciales
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const correo = document.getElementById("correo").value;
    const password = document.getElementById("password").value;

    const response = await fetch("/api/usuarios/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo, password }),
    });

    const data = await response.json();

    if (response.ok) {
      otpToken = data.otpToken;
      otpContainer.style.display = "block";
      loginForm.style.display = "none";
      document.getElementById("mensaje").textContent = data.message;
    } else {
      document.getElementById("mensaje").textContent = data.error;
    }
  });

  // ✅ VERIFICAR OTP
  verificarBtn.addEventListener("click", async () => {
    const otp = document.getElementById("otp").value;
  
    const response = await fetch("/api/usuarios/verificar-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp, otpToken }),
    });
  
    const data = await response.json();
  
    if (response.ok) {
      localStorage.setItem("token", data.accessToken);
      
      // Guardar el rol del usuario para verificaciones del lado del cliente
      localStorage.setItem("userRole", data.rol);
      
      // Guardar el nombre del usuario para usarlo en los comentarios
      localStorage.setItem("userName", data.nombre);
      
      // Redireccionar según el rol del usuario
      switch(data.rol) {
        case "admin":
          window.location.href = "./index.html";
          break;
        case "supervisor":
          window.location.href = "./tickets.html";
          break;
        case "mecanico":
          window.location.href = "./mecanicos.html";
          break;
        default:
          // Por defecto, redirigir a dashboard o mostrar error
          window.location.href = "./dashboard.html";
      }
    } else {
      document.getElementById("mensaje").textContent = data.error;
    }
  });  
});

  
  

// Mostrar y ocultar formulario de creación de usuario
function mostrarFormulario() {
    const formulario = document.getElementById("formularioUsuario");
    formulario.style.display = (formulario.style.display === "none" || formulario.style.display === "") ? "block" : "none";
}

// Cerrar sesión
async function cerrarSesion() {
  try {
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userName');
      // Invalidar la sesión en el servidor
      const token = localStorage.getItem('token');
      if (token) {
          await fetch('/api/usuarios/logout', {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
              }
          });
      }
      window.location.href = '/login.html';
  } catch (error) {
      console.error('Error al cerrar sesión:', error);
      window.location.href = '/login.html';
  }
}



// Buscar usuario en la tabla
function buscarUsuario() {
    const input = document.getElementById("busqueda").value.toLowerCase();
    const filas = document.querySelectorAll("#tablaUsuarios tr");

    filas.forEach(fila => {
        const nombre = fila.cells[1]?.textContent.toLowerCase();
        fila.style.display = nombre.includes(input) ? "" : "none";
    });
}


 // Animación para mostrar el contenedor MFA
 document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('correo').value;
    const password = document.getElementById('password').value;
    
    // Simulación de verificación (en un caso real, esto sería una llamada a la API)
    if (email && password) {
      document.getElementById('mensaje').textContent = 'Verificando credenciales...';
      
      // Simulamos una respuesta del servidor después de 1 segundo
      setTimeout(() => {
        const mfaContainer = document.getElementById('mfa-container');
        mfaContainer.style.display = 'flex';
        setTimeout(() => {
          mfaContainer.classList.add('visible');
        }, 10);
        document.getElementById('mensaje').textContent = 'Se requiere verificación adicional';
      }, 1000);
    } else {
      const mensajeEl = document.getElementById('mensaje');
      mensajeEl.textContent = 'Por favor, complete todos los campos';
      mensajeEl.classList.add('error');
      setTimeout(() => mensajeEl.classList.remove('error'), 500);
    }
  });

  // Manejar el botón de verificación OTP
  document.getElementById('verificarBtn').addEventListener('click', function() {
    const otp = document.getElementById('otp').value;
    const mensajeEl = document.getElementById('mensaje');
    
    if (otp) {
      mensajeEl.textContent = 'Verificando código...';
      
      // Simulamos verificación después de 1 segundo
      setTimeout(() => {
        // Simulamos una verificación exitosa si el código es "123456"
        if (otp === '123456') {
          mensajeEl.textContent = '¡Verificación exitosa! Preparando ruta...';
          mensajeEl.classList.add('success');
          // Aquí redirigiríamos al usuario a la página principal
        } else {
          mensajeEl.textContent = 'Código incorrecto. Intente nuevamente.';
          mensajeEl.classList.add('error');
          setTimeout(() => mensajeEl.classList.remove('error'), 500);
        }
      }, 1000);
    } else {
      mensajeEl.textContent = 'Por favor, ingrese el código OTP';
      mensajeEl.classList.add('error');
      setTimeout(() => mensajeEl.classList.remove('error'), 500);
    }
  });

 


// // Cargar Tickets desde la API
// // Cargar tickets al cargar la página
// document.addEventListener("DOMContentLoaded", () => {
//   cargarTickets();
// });

// // Función para obtener los tickets
// async function cargarTickets() {
//   const token = localStorage.getItem('token');
//   if (!token) return; // No intentes cargar si no hay sesión
//   try {
//       const res = await fetch("/api/tickets");
//       if (!res.ok) throw new Error("Error al obtener tickets");

//       const tickets = await res.json();
//       const tabla = document.getElementById("tablaTickets");

//       if (!tabla) return console.warn("Tabla de tickets no encontrada.");

//       tabla.innerHTML = tickets
//           .map(
//               (t) => `
//               <tr>
//                   <td>${t.id_ticket}</td>
//                   <td>${t.titulo}</td>
//                   <td>${t.descripcion}</td>
//                   <td>${t.estado}</td>
//                   <td>${new Date(t.fecha_creacion).toLocaleString()}</td>
//                   <td>
//                       <button onclick="eliminarTicket('${t.id_ticket}')">
//                           ❌ Eliminar
//                       </button>
//                   </td>
//               </tr>
//           `
//           )
//           .join("");
//   } catch (error) {
//       console.error("Error cargando tickets:", error);
//   }
// }


// // Crear Ticket desde el formulario
// async function crearTicket() {
//   const descripcion = document.getElementById("descripcion").value;
//   const titulo = document.getElementById("titulo").value;
//   if (!descripcion) {
//       alert("Por favor ingresa una descripción.");
//       return;
//   }

//   if (!titulo) {
//     alert("Por favor ingresa un titulo.");
//     return;
// }

//   const nuevoTicket = {
//       titulo: titulo,
//       descripcion: descripcion,
//       estado: "Pendiente", // Estado inicial por defecto
//   };

//   try {
//       const res = await fetch("/api/tickets", {
//           method: "POST",
//           headers: {
//               "Content-Type": "application/json",
//           },
//           body: JSON.stringify(nuevoTicket),
//       });

//       if (!res.ok) throw new Error("Error al crear ticket");

//       alert("Ticket creado exitosamente.");
//       document.getElementById("descripcion").value = "";
//       cargarTickets(); // Recargar lista de tickets
//   } catch (error) {
//       console.error("Error creando ticket:", error);
//   }
// }

// // Eliminar Ticket
// async function eliminarTicket(id) {
//   if (confirm("¿Estás seguro de eliminar este usuario?")) {
//     await fetch(`/api/tickets/${id}`, { method: "DELETE" });
//     alert("Usuario eliminado correctamente.");
//     cargarTickets();
//     cargarTicketsMecanicos();
//   } 
// }


// // Buscar Ticket
// function buscarTicket() {
//   const filtro = document
//       .getElementById("busquedaTickets")
//       .value.toLowerCase();
//   const filas = document.querySelectorAll("#tablaTickets tr");

//   filas.forEach((fila) => {
//       const descripcion = fila.cells[1]?.textContent.toLowerCase();
//       if (descripcion.includes(filtro)) {
//           fila.style.display = "";
//       } else {
//           fila.style.display = "none";
//       }
//   });
// }

// // Cargar tickets al iniciar la página
// document.addEventListener("DOMContentLoaded", cargarTickets);




// // Función para obtener y mostrar los tickets 
// async function cargarTicketsMecanicos() {
//   const token = localStorage.getItem('token');
//   if (!token) return; // No intentes cargar si no hay sesión
//   try {
//       const res = await fetch("/api/tickets");
//       if (!res.ok) throw new Error("Error al obtener tickets");

//       const tickets = await res.json();
//       const tabla = document.getElementById("tablaMecanicos");

//       if (!tabla) return console.warn("Tabla de mecánicos no encontrada.");

//       tabla.innerHTML = tickets
//           .map(
//               (t) => `
//               <tr data-ticket-id="${t.id_ticket}">
//                   <td>${t.id_ticket}</td>
//                   <td>${t.titulo}</td>
//                   <td>${t.descripcion}</td>
//                   <td>
//                       <select class="estado-select" onchange="actualizarEstadoTicket('${t.id_ticket}', this.value)">
//                           <option value="Pendiente" ${t.estado === "Pendiente" ? "selected" : ""}>Pendiente</option>
//                           <option value="En Curso" ${t.estado === "En Curso" ? "selected" : ""}>En Curso</option>
//                           <option value="Completado" ${t.estado === "Completado" ? "selected" : ""}>Completado</option>
//                       </select>
//                   </td>
//                   <td>${new Date(t.fecha_creacion).toLocaleString()}</td>
//                   <td>
//                       <button class="btn-accion" onclick="verDetallesTicket('${t.id_ticket}')">
//                           🔍 Ver
//                       </button>

//                   </td>
//               </tr>
//           `
//           )
//           .join("");
          
//       // Aplicar estilos a las filas según su estado
//       aplicarEstilosEstado();
//   } catch (error) {
//       console.error("Error cargando tickets:", error);
//   }
// }

// Aplicar estilos según el estado
function aplicarEstilosEstado() {
  document.querySelectorAll(".estado-select").forEach(select => {
      const fila = select.closest("tr");
      actualizarEstiloFila(fila, select.value);
      
      // Agregar evento para cambiar el estilo al cambiar el estado
      select.addEventListener("change", function() {
          actualizarEstiloFila(fila, this.value);
      });
  });
}

// Función para actualizar el estilo de la fila según el estado
function actualizarEstiloFila(fila, estado) {
  // Remover clases de estado anteriores
  fila.classList.remove("estado-pendiente", "estado-en-curso", "estado-completado");
  
  // Agregar clase según estado actual
  switch(estado) {
      case "Pendiente":
          fila.classList.add("estado-pendiente");
          break;
      case "En Curso":
          fila.classList.add("estado-en-curso");
          break;
      case "Completado":
          fila.classList.add("estado-completado");
          break;
  }
}

// Función para actualizar el estado de un ticket
async function actualizarEstadoTicket(id, nuevoEstado) {
  try {
      const res = await fetch(`/api/tickets/${id}`, {
          method: "PATCH",
          headers: {
              "Content-Type": "application/json",
          },
          body: JSON.stringify({ estado: nuevoEstado }),
      });

      if (!res.ok) throw new Error("Error al actualizar el estado del ticket");

      // Mostrar notificación de éxito
      mostrarNotificacion(`Ticket actualizado a: ${nuevoEstado}`);
      
      // No es necesario recargar toda la tabla porque ya actualizamos la UI localmente
  } catch (error) {
      console.error("Error actualizando estado del ticket:", error);
      mostrarNotificacion("Error al actualizar el ticket", true);
  }
}

// Función para mostrar notificación
function mostrarNotificacion(mensaje, esError = false) {
  // Verificar si ya existe una notificación y removerla
  const notificacionExistente = document.querySelector(".notificacion");
  if (notificacionExistente) {
      notificacionExistente.remove();
  }
  
  // Crear elemento de notificación
  const notificacion = document.createElement("div");
  notificacion.className = `notificacion ${esError ? "error" : "exito"}`;
  notificacion.textContent = mensaje;
  
  // Agregar al DOM
  document.body.appendChild(notificacion);
  
  // Remover después de 3 segundos
  setTimeout(() => {
      notificacion.classList.add("ocultar");
      setTimeout(() => notificacion.remove(), 500);
  }, 3000);
}

// Función para abrir el modal de comentarios
function abrirModalComentario(ticketId) {
  // Crear el modal si no existe
  let modal = document.getElementById('modalComentario');
  
  if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modalComentario';
      modal.className = 'modal';
      modal.innerHTML = `
          <div class="modal-contenido">
              <span class="cerrar-modal">&times;</span>
              <h3>Agregar Comentario</h3>
              <div id="comentarios-previos" class="comentarios-lista"></div>
              <textarea id="texto-comentario" placeholder="Escriba su comentario aquí..."></textarea>
              <button id="enviar-comentario" class="btn-primario">Enviar Comentario</button>
          </div>
      `;
      document.body.appendChild(modal);
      
      // Agregar evento para cerrar el modal
      modal.querySelector('.cerrar-modal').addEventListener('click', () => {
          modal.style.display = 'none';
      });
      
      // Cerrar modal al hacer clic fuera de su contenido
      window.addEventListener('click', (event) => {
          if (event.target === modal) {
              modal.style.display = 'none';
          }
      });
  }
  
  // Limpiar el textarea
  const textarea = modal.querySelector('#texto-comentario');
  textarea.value = '';
  
  // Guardar el ID del ticket actual en el modal
  modal.dataset.ticketId = ticketId;
  
  // Cargar comentarios previos
  cargarComentariosTicket(ticketId);
  
  // Configurar evento para enviar comentario
  const btnEnviar = modal.querySelector('#enviar-comentario');
  btnEnviar.onclick = () => enviarComentario(ticketId, textarea.value);
  
  // Mostrar el modal
  modal.style.display = 'block';
}

// Función para cargar comentarios previos del ticket
// Función actualizada para cargar comentarios previos del ticket
async function cargarComentariosTicket(ticketId) {
  try {
    const res = await fetch(`/api/tickets/${ticketId}/comentarios`);
    if (!res.ok) throw new Error("Error al obtener comentarios");

    const comentarios = await res.json();
    const listaComentarios = document.getElementById('comentarios-previos');
    
    // Obtener el nombre del usuario actual desde localStorage
    const nombre = localStorage.getItem("userName") || 'Usuario sin identificar';
    
    if (comentarios.length === 0) {
        listaComentarios.innerHTML = '<p class="sin-comentarios">Este ticket no tiene comentarios.</p>';
        return;
    }
    
    listaComentarios.innerHTML = comentarios
        .map(
            (c) => `
            <div class="comentario">
                <div class="comentario-header">
                    <span class="comentario-autor">${c.usuario || nombre}</span>
                    <span class="comentario-fecha">${new Date(c.fecha_creacion).toLocaleString()}</span>
                </div>
                <div class="comentario-texto">${c.texto}</div>
            </div>
            `
        )
        .join("");
  } catch (error) {
      console.error("Error cargando comentarios:", error);
      document.getElementById('comentarios-previos').innerHTML = 
          '<p class="error-comentarios">Error al cargar comentarios.</p>';
  }
}
  
  // Función actualizada para enviar un nuevo comentario
  async function enviarComentario(ticketId, texto) {
    if (!texto.trim()) {
        mostrarNotificacion("El comentario no puede estar vacío", true);
        return;
    }
    
    // Obtenemos el token de autenticación
    const token = localStorage.getItem("token");
    
    try {
        const res = await fetch(`/api/tickets/${ticketId}/comentarios`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}` // Incluimos el token de autenticación
            },
            body: JSON.stringify({ 
                texto: texto
                // Ya no enviamos el nombre del usuario, se obtendrá en el backend
            }),
        });
  
        if (!res.ok) throw new Error("Error al enviar el comentario");
  
        // Mostrar notificación de éxito
        mostrarNotificacion("Comentario agregado correctamente");
        
        // Recargar los comentarios
        cargarComentariosTicket(ticketId);
        
        // Limpiar el textarea
        document.getElementById('texto-comentario').value = '';
    } catch (error) {
        console.error("Error enviando comentario:", error);
        mostrarNotificacion("Error al enviar el comentario", true);
    }
}
  
  // Función actualizada para enviar comentario desde la vista de detalles
  async function enviarComentarioDesdeDetalles(ticketId) {
    const textoComentario = document.getElementById('texto-comentario-detalle').value;
    
    if (!textoComentario.trim()) {
        mostrarNotificacion("El comentario no puede estar vacío", true);
        return;
    }
    
    // Obtenemos el token de autenticación
    const token = localStorage.getItem("token");
    
    if (!token) {
        mostrarNotificacion("No hay sesión activa. Por favor inicie sesión nuevamente.", true);
        return;
    }
    
    try {
        console.log("Enviando comentario:", {
            ticketId,
            texto: textoComentario,
            token: token ? "Token presente" : "Token ausente"
        });
        
        // El backend obtendrá el usuario de la base de datos usando el token
        const res = await fetch(`/api/tickets/${ticketId}/comentarios`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ texto: textoComentario }),
        });

        console.log("Respuesta:", res.status, res.statusText);
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            console.error("Error detallado:", errorData);
            throw new Error(`Error al enviar el comentario: ${res.status} ${res.statusText}`);
        }

        // Mostrar notificación de éxito
        mostrarNotificacion("Comentario agregado correctamente");
        
        // Recargar la vista de detalles para mostrar el nuevo comentario con el nombre de usuario actualizado
        verDetallesTicket(ticketId);
    } catch (error) {
        console.error("Error enviando comentario:", error);
        mostrarNotificacion(`Error al enviar el comentario: ${error.message}`, true);
    }
}
  
  // Actualización del código de verificación de OTP para guardar el nombre del usuario
  verificarBtn.addEventListener("click", async () => {
    const otp = document.getElementById("otp").value;
  
    const response = await fetch("/api/usuarios/verificar-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp, otpToken }),
    });
  
    const data = await response.json();
  
    if (response.ok) {
      localStorage.setItem("token", data.accessToken);
      
      // Guardar el rol del usuario para verificaciones del lado del cliente
      localStorage.setItem("userRole", data.rol);
      
      // Guardar el nombre del usuario para usarlo en los comentarios
      localStorage.setItem("userName", data.nombre);
      
      // Redireccionar según el rol del usuario
      switch(data.rol) {
        case "admin":
          window.location.href = "./index.html";
          break;
        case "supervisor":
          window.location.href = "./tickets.html";
          break;
        case "mecanico":
          window.location.href = "./mecanicos.html";
          break;
        default:
          // Por defecto, redirigir a dashboard o mostrar error
          window.location.href = "./dashboard.html";
      }
    } else {
      document.getElementById("mensaje").textContent = data.error;
    }
  });
  
  // Función actualizada para ver detalles del ticket
  // Función actualizada para ver detalles del ticket
async function verDetallesTicket(id) {
  try {
      // Obtenemos los detalles del ticket
      const ticketRes = await fetch(`/api/tickets/${id}`);
      if (!ticketRes.ok) throw new Error("Error al obtener detalles del ticket");
      
      const ticketData = await ticketRes.json();
      
      // Obtenemos los comentarios 
      const comentariosRes = await fetch(`/api/tickets/${id}/comentarios`);
      if (!comentariosRes.ok) throw new Error("Error al obtener comentarios");
      
      const comentariosData = await comentariosRes.json();
      
      // Obtener el nombre del usuario actual desde localStorage
      const nombreUsuario = localStorage.getItem("userName") || 'Usuario';
      
      // Crear el modal si no existe
      let modalDetalles = document.getElementById('modalDetalles');
      
      if (!modalDetalles) {
          modalDetalles = document.createElement('div');
          modalDetalles.id = 'modalDetalles';
          modalDetalles.className = 'modal';
          document.body.appendChild(modalDetalles);
      }
      
      // Construimos el contenido del modal
      modalDetalles.innerHTML = `
      <div class="modal-contenedor">
          <div class="modal-contenido modal-grande">
              <span class="cerrar-modal">&times;</span>
              <h2>Detalles del Ticket #${ticketData.id_ticket}</h2>
              
              <div class="detalles-grid">
                  <div class="detalle-seccion">
                      <h3>Información General</h3>
                      <p><strong>Título:</strong> ${ticketData.titulo}</p>
                      <p><strong>Estado:</strong> ${ticketData.estado}</p>
                      <p><strong>Fecha Creación:</strong> ${new Date(ticketData.fecha_creacion).toLocaleString()}</p>
                      ${ticketData.fecha_actualizacion ? 
                          `<p><strong>Última Actualización:</strong> ${new Date(ticketData.fecha_actualizacion).toLocaleString()}</p>` : ''}
                      <p><strong>Usuario actual:</strong> ${nombreUsuario}</p>
                  </div>
                  
                  <div class="detalle-seccion">
                      <h3>Descripción</h3>
                      <div class="descripcion-ticket">${ticketData.descripcion}</div>
                  </div>
              </div>
              
              <div class="detalle-seccion">
                  <h3>Comentarios</h3>
                  <div class="comentarios-lista">
                      ${comentariosData.length === 0 ? 
                          '<p class="sin-comentarios">Este ticket no tiene comentarios.</p>' : 
                          comentariosData.map(c => `
                              <div class="comentario">
                                  <div class="comentario-header">
                                      <span class="comentario-autor">${c.usuario || nombreUsuario}</span>
                                      <span class="comentario-fecha">${new Date(c.fecha_creacion).toLocaleString()}</span>
                                  </div>
                                  <div class="comentario-texto">${c.texto}</div>
                              </div>
                          `).join('')}
                  </div>
                  
                  <div class="agregar-comentario-seccion">
                      <textarea id="texto-comentario-detalle" placeholder="Escriba un nuevo comentario..."></textarea>
                      <button onclick="enviarComentarioDesdeDetalles('${id}')" class="btn-primario">Agregar Comentario</button>
                  </div>
              </div>
          </div>
      </div>
      `;
      
      // Agregar evento para cerrar el modal
      modalDetalles.querySelector('.cerrar-modal').addEventListener('click', () => {
          modalDetalles.style.display = 'none';
      });
      
      // Cerrar modal al hacer clic fuera de su contenido
      window.addEventListener('click', (event) => {
          if (event.target === modalDetalles) {
              modalDetalles.style.display = 'none';
          }
      });
      
      // Mostrar el modal
      modalDetalles.style.display = 'block';
      
  } catch (error) {
      console.error("Error obteniendo detalles del ticket:", error);
      mostrarNotificacion("Error al cargar los detalles del ticket", true);
  }
}
  // Estilos adicionales para la página de tickets y mecánicos
  document.addEventListener("DOMContentLoaded", function() {
    // Aplicar estilos a la página siguiente
    let pagina = window.location.pathname.split('/').pop();
    
    // Agregar estilos específicos según la página
    if (pagina === "tickets.html" || pagina === "mecanicos.html") {
      document.head.insertAdjacentHTML('beforeend', `
        <style>
          /* Estilos adicionales para tickets y mecánicos */
          body {
            background-color: #f5f7fa;
          }
          
          .tabla-container {
            background-color: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
            padding: 20px;
            margin-bottom: 20px;
          }
          
          table {
            border-collapse: separate;
            border-spacing: 0;
            width: 100%;
            border-radius: 5px;
            overflow: hidden;
          }
          
          table th {
            background-color: #f0f4f8;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #2c3e50;
            border-bottom: 2px solid #e9ecef;
          }
          
          table td {
            padding: 12px;
            border-bottom: 1px solid #e9ecef;
          }
          
          table tr:last-child td {
            border-bottom: none;
          }
          
          .btn-accion {
            background-color: #4a90e2;
            color: white;
            border: none;
            padding: 6px 12px;
            border-radius: 4px;
            cursor: pointer;
            transition: background-color 0.2s;
          }
          
          .btn-accion:hover {
            background-color: #3a80d2;
          }
          
          .estado-select {
            padding: 6px;
            border-radius: 4px;
            border: 1px solid #ddd;
            width: 100%;
          }
          
          /* Estilos mejorados para los estados */
          .estado-pendiente {
            background-color: #fff8e1;
          }
          
          .estado-pendiente td {
            border-bottom: 1px solid #ffecb3;
          }
          
          .estado-en-curso {
            background-color: #e3f2fd;
          }
          
          .estado-en-curso td {
            border-bottom: 1px solid #bbdefb;
          }
          
          .estado-completado {
            background-color: #e8f5e9;
          }
          
          .estado-completado td {
            border-bottom: 1px solid #c8e6c9;
          }
          
          /* Mostrar nombre de usuario en la barra de navegación */
          .user-info {
            display: flex;
            align-items: center;
            margin-left: auto;
            padding-right: 20px;
            color: white;
          }
          
          .user-info span {
            margin-right: 10px;
          }



          
        </style>
      `);
      
      // Agregar información del usuario a la barra de navegación
      const navBar = document.querySelector('nav') || document.querySelector('header');
      if (navBar) {
        const userName = localStorage.getItem("userName") || 'Usuario';
        const userInfoDiv = document.createElement('div');
        userInfoDiv.className = 'user-info';
        userInfoDiv.innerHTML = `<span>Bienvenido, ${userName}</span>`;
        navBar.appendChild(userInfoDiv);
      }
    }
  });
// // Inicializar la carga de tickets cuando el DOM esté listo
// document.addEventListener("DOMContentLoaded", () => {
//     cargarTicketsMecanicos();
// });
// // Buscar Ticket
// function buscarTicket() {
//   const filtro = document.getElementById("busquedaTickets").value.toLowerCase();
//   const filas = document.querySelectorAll("#tablaMecanicos tr");

//   filas.forEach((fila) => {
//       const descripcion = fila.cells[0]?.textContent.toLowerCase() || "";
//       fila.style.display = descripcion.includes(filtro) ? "" : "none";
//   });
// }



 

