// routes/usuarios.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config");
const verificarToken = require("../middleware/verificarToken");
const generateOTP = require("../utils/generateOTP");
const { sendMail, sendPasswordResetEmail } = require("../utils/sendMail");

const secretKey = "UTAGS_YOVOY"; 


router.post("/login", (req, res) => {
  const { correo, password } = req.body;

  const query = "SELECT * FROM usuarios WHERE correo = ?";
  db.query(query, [correo], async (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Error en la consulta" });
    }
    if (results.length === 0) {
      return res.status(401).json({ error: "Correo no encontrado" });
    }

    const usuario = results[0];
    const isMatch = await bcrypt.compare(password, usuario.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Contraseña incorrecta" });
    }

    // ✅ Generar OTP y enviarlo por correo
    const otp = generateOTP();
    await sendMail(correo, otp);

    // ✅ Crear token temporal para el OTP
    // ✅ Crear token temporal para el OTP
    const otpToken = jwt.sign({ id: usuario.id, otp, rol: usuario.rol }, secretKey, { expiresIn: "10m" });

    res.json({ message: "Código de verificación enviado.", otpToken });
  });
});

// Función para verificar OTP
function verificarOTP(otp, otpToken) {
  return new Promise((resolve, reject) => {
    try {
      // Decodificar el token para obtener el OTP almacenado
      const decodedToken = jwt.verify(otpToken, secretKey);
      
      // Verificar si el OTP proporcionado coincide con el almacenado en el token
      const esValido = decodedToken.otp === otp;
      
      resolve({ valido: esValido, decodedToken });
    } catch (error) {
      console.error("Error al verificar OTP:", error);
      reject(error);
    }
  });
}

// Función para buscar usuario por token
function buscarUsuarioPorToken(otpToken) {
  return new Promise((resolve, reject) => {
    try {
      // Decodificar el token para obtener el ID del usuario
      const decodedToken = jwt.verify(otpToken, secretKey);
      
      // Buscar el usuario en la base de datos
      const query = "SELECT * FROM usuarios WHERE id = ?";
      db.query(query, [decodedToken.id], (err, results) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (results.length === 0) {
          resolve(null);
          return;
        }
        
        resolve(results[0]);
      });
    } catch (error) {
      console.error("Error al buscar usuario por token:", error);
      reject(error);
    }
  });
}

// Función para generar token de acceso
function generarToken(userId, rol) {
  return jwt.sign({ id: userId, rol }, secretKey, { expiresIn: "1h" });
}

// ✅ Verificación de OTP 
router.post("/verificar-otp", async (req, res) => {
  const { otp, otpToken } = req.body;
  
  try {
    // Verificar OTP usando la función que definimos arriba
    const resultado = await verificarOTP(otp, otpToken);
    
    if (resultado.valido) {
      // Buscar el usuario asociado al token
      const usuario = await buscarUsuarioPorToken(otpToken);
      
      if (!usuario) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }
      
      // Generar token de acceso
      // Generar token de acceso
      // En la ruta /verificar-otp
      const accessToken = generarToken(usuario.id, usuario.rol);
      
      res.json({
        success: true,
        message: "Verificación exitosa",
        accessToken: accessToken,
        rol: usuario.rol,
        nombre: usuario.nombre // Añadimos el nombre del usuario a la respuesta
      });
    } else {
      res.status(400).json({ error: "Código OTP inválido" });
    }
  } catch (error) {
    console.error("Error en verificación OTP:", error);
    res.status(500).json({ error: "Error en la verificación" });
  }
});


// Ruta para obtener todos los usuarios 
router.get("/", (req, res) => {
  const query = "SELECT id, nombre, correo, rol FROM usuarios";
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: "Error al obtener usuarios" });
    res.json(results);
  });
});

// Ruta para crear un nuevo usuario
router.post("/", async (req, res) => {
  const { nombre, correo, password, rol } = req.body;


  const errores = [];
  if (password.length < 8) errores.push("La contraseña debe tener al menos 8 caracteres.");
  if (!/[A-Z]/.test(password)) errores.push("Debe contener al menos una mayúscula.");
  if (!/[a-z]/.test(password)) errores.push("Debe contener al menos una minúscula.");
  if (!/[^A-Za-z0-9]/.test(password)) errores.push("Debe contener al menos un carácter especial.");
  if (/\d{2,}/.test(password)) {

    const consecutivos = password.match(/\d+/g);
    if (consecutivos && consecutivos.some(seq => seq.split('').some((d,i,arr)=>i>0&&parseInt(arr[i])-parseInt(arr[i-1])===1))) {
      errores.push("No se permiten números consecutivos.");
    }
  }
  if (/[a-zA-Z]{2,}/.test(password)) {

    const letras = password.match(/[a-zA-Z]+/g);
    if (letras && letras.some(seq => seq.split('').some((c,i,arr)=>i>0&&arr[i].charCodeAt(0)-arr[i-1].charCodeAt(0)===1))) {
      errores.push("No se permiten letras consecutivas en el abecedario.");
    }
  }
  if (errores.length > 0) {
    return res.status(400).json({ error: errores.join(" ") });
  }
  // Primero verificamos si el correo ya existe
  const queryCheck = "SELECT * FROM usuarios WHERE correo = ?";
  db.query(queryCheck, [correo], async (err, results) => {
    if (err) return res.status(500).json({ error: "Error en la consulta" });
    if (results.length > 0) {
      return res.status(400).json({ error: "El correo ya está registrado" });
    }
    
    // Hasheamos la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);
    const queryInsert = "INSERT INTO usuarios (nombre, correo, password, rol) VALUES (?, ?, ?, ?)";
    db.query(queryInsert, [nombre, correo, hashedPassword, rol], (err, result) => {
      if (err) return res.status(500).json({ error: "Error al crear usuario" });
      res.json({ message: "Usuario creado exitosamente" });
    });
  });
});

// Ruta para actualizar usuario (rol y/o contraseña)
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { rol, password } = req.body;
  
  // Si se actualiza la contraseña, la hasheamos
  const hashedPassword = password ? await bcrypt.hash(password, 10) : null;
  let query = "";
  let params = [];

  if (hashedPassword) {
    query = "UPDATE usuarios SET rol = ?, password = ? WHERE id = ?";
    params = [rol, hashedPassword, id];
  } else {
    query = "UPDATE usuarios SET rol = ? WHERE id = ?";
    params = [rol, id];
  }

  db.query(query, params, (err, result) => {
    if (err) return res.status(500).json({ error: "Error al actualizar usuario" });
    res.json({ message: "Usuario actualizado exitosamente" });
  });
});

// Ruta para eliminar usuario
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM usuarios WHERE id = ?";
  db.query(query, [id], (err, result) => {
    if (err) return res.status(500).json({ error: "Error al eliminar usuario" });
    res.json({ message: "Usuario eliminado exitosamente" });
  });
});

// Ruta protegida: Panel de administración (sólo accesible para usuarios con rol 'admin')
router.get("/panel-admin", verificarToken, (req, res) => {
  if (req.userRole !== "admin") {
    return res.status(403).json({ error: "Acceso denegado: privilegios insuficientes" });
  }
  res.json({ message: "Bienvenido al panel de administración" });
});

// Ruta para extender la sesión
router.post("/extend-session", verificarToken, (req, res) => {
    // Generar nuevo token con tiempo extendido
    const token = generarToken(req.userId);
    res.json({ message: "Sesión extendida exitosamente", token });
});

// Ruta para solicitar recuperación de contraseña
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;
  
  try {
    // Verificar si el usuario existe
    const query = "SELECT * FROM usuarios WHERE correo = ?";
    db.query(query, [email], async (err, results) => {
      if (err) {
        console.error('Error en la consulta:', err);
        return res.status(500).json({ error: "Error en el servidor" });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ error: "No existe una cuenta con este correo electrónico" });
      }
      
      const usuario = results[0];
      
      // Generar token de recuperación (válido por 1 hora)
      const resetToken = jwt.sign(
        { id: usuario.id, email: usuario.correo, purpose: 'password-reset' },
        secretKey,
        { expiresIn: "1h" }
      );
      
      // Guardar el token en la base de datos (opcional, para mayor seguridad)
      const updateQuery = "UPDATE usuarios SET reset_token = ?, reset_token_expires = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE id = ?";
      db.query(updateQuery, [resetToken, usuario.id], async (updateErr) => {
        if (updateErr) {
          console.error('Error al guardar token:', updateErr);
          return res.status(500).json({ error: "Error en el servidor" });
        }
        
        // Enviar correo con enlace de recuperación
        try {
          await sendPasswordResetEmail(email, resetToken);
          res.json({ message: "Se ha enviado un enlace de recuperación a tu correo electrónico" });
        } catch (emailError) {
          console.error('Error al enviar correo:', emailError);
          res.status(500).json({ error: "Error al enviar el correo de recuperación" });
        }
      });
    });
  } catch (error) {
    console.error('Error en forgot-password:', error);
    res.status(500).json({ error: "Error en el servidor" });
  }
});

// Ruta para restablecer contraseña
router.post("/reset-password", async (req, res) => {
  const { token, newPassword } = req.body;
  
  try {
    // Verificar el token
    const decoded = jwt.verify(token, secretKey);
    
    if (decoded.purpose !== 'password-reset') {
      return res.status(400).json({ error: "Token inválido" });
    }
    
    // Verificar que el token existe en la base de datos y no ha expirado
    const query = "SELECT * FROM usuarios WHERE id = ? AND reset_token = ? AND reset_token_expires > NOW()";
    db.query(query, [decoded.id, token], async (err, results) => {
      if (err) {
        console.error('Error en la consulta:', err);
        return res.status(500).json({ error: "Error en el servidor" });
      }
      
      if (results.length === 0) {
        return res.status(400).json({ error: "Token inválido o expirado" });
      }
      
      // Encriptar la nueva contraseña
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      // Actualizar la contraseña y limpiar el token
      const updateQuery = "UPDATE usuarios SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?";
      db.query(updateQuery, [hashedPassword, decoded.id], (updateErr) => {
        if (updateErr) {
          console.error('Error al actualizar contraseña:', updateErr);
          return res.status(500).json({ error: "Error al actualizar la contraseña" });
        }
        
        res.json({ message: "Contraseña actualizada exitosamente" });
      });
    });
  } catch (error) {
    console.error('Error en reset-password:', error);
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(400).json({ error: "Token inválido o expirado" });
    }
    res.status(500).json({ error: "Error en el servidor" });
  }
});

module.exports = router;
