const express = require("express");
const router = express.Router();
const db = require("../config");
const jwt = require("jsonwebtoken"); // Añadir esta importación

// Definir la clave secreta (debe ser la misma que en usuarios.js)
const secretKey = "UTAGS_YOVOY"; // Asegúrate de que sea la misma que en usuarios.js

// Obtener todos los tickets
router.get("/", (req, res) => {
  const query = "SELECT id_ticket, titulo, descripcion, estado, fecha_creacion FROM tickets";
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Error al obtener los tickets" });
    }
    res.json(results);
  });
});

// Obtener un ticket específico por ID
router.get("/:id", (req, res) => {
  const { id } = req.params;
  const query = "SELECT * FROM tickets WHERE id_ticket = ?";
  
  db.query(query, [id], (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Error al obtener el ticket" });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ error: "Ticket no encontrado" });
    }
    
    res.json(results[0]);
  });
});

// Crear un nuevo ticket
router.post("/", (req, res) => {
  const { titulo, descripcion } = req.body;

  // Validar que el título y la descripción no estén vacíos
  if (!titulo || titulo.trim() === "" || !descripcion || descripcion.trim() === "") {
    return res.status(400).json({ error: "El título y la descripción son obligatorios" });
  }

  const query =
    "INSERT INTO tickets (titulo, descripcion, estado, fecha_creacion) VALUES (?, ?, 'Pendiente', NOW())";
  db.query(query, [titulo, descripcion], (err, result) => {
    if (err) {
      return res.status(500).json({ error: "Error al crear el ticket" });
    }
    res.json({ message: "Ticket creado exitosamente", id: result.insertId });
  });
});

// Actualizar el estado de un ticket
router.patch("/:id", (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;
  
  if (!estado) {
    return res.status(400).json({ error: "El estado es obligatorio" });
  }
  
  const query = "UPDATE tickets SET estado = ?, fecha_actualizacion = NOW() WHERE id_ticket = ?";
  
  db.query(query, [estado, id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: "Error al actualizar el ticket" });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Ticket no encontrado" });
    }
    
    res.json({ message: "Ticket actualizado exitosamente" });
  });
});

// Eliminar un ticket por ID
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM tickets WHERE id_ticket = ?";
  db.query(query, [id], (err, result) => {
    if (err) return res.status(500).json({ error: "Error al eliminar el ticket" });

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Ticket no encontrado" });
    }

    res.json({ message: "Ticket eliminado exitosamente" });
  });
});

// NUEVAS RUTAS PARA COMENTARIOS

// Obtener comentarios de un ticket
router.get("/:id/comentarios", (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT 
      c.id_comentario,
      c.texto,
      c.usuario,
      c.fecha_creacion
    FROM 
      comentarios c
    WHERE 
      c.id_ticket = ?
    ORDER BY 
      c.fecha_creacion DESC
  `;
  
  db.query(query, [id], (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Error al obtener los comentarios" });
    }
    
    res.json(results);
  });
});

// Crear un nuevo comentario
router.post("/:id/comentarios", (req, res) => {
  const { id } = req.params;
  const { texto } = req.body;
  const token = req.headers.authorization?.split(' ')[1];
  
  // Validar que el texto no esté vacío
  if (!texto || texto.trim() === "") {
    return res.status(400).json({ error: "El texto del comentario es obligatorio" });
  }
  
  // Si no hay token, rechazar la solicitud
  if (!token) {
    return res.status(401).json({ error: "No autorizado: Token no proporcionado" });
  }
  
  // Verificar el token y obtener el ID del usuario
  try {
    const decodedToken = jwt.verify(token, secretKey);
    const userId = decodedToken.userId;
    
    // Obtener el nombre del usuario desde la base de datos
    const getUserQuery = "SELECT nombre FROM usuarios WHERE id = ?";
    db.query(getUserQuery, [userId], (userErr, userResults) => {
      if (userErr || userResults.length === 0) {
        return res.status(500).json({ error: "Error al obtener información del usuario" });
      }
      
      const nombreUsuario = userResults[0].nombre;
      
      // Verificar primero si el ticket existe
      const checkTicketQuery = "SELECT id_ticket FROM tickets WHERE id_ticket = ?";
      db.query(checkTicketQuery, [id], (checkErr, checkResults) => {
        if (checkErr) {
          return res.status(500).json({ error: "Error al verificar el ticket" });
        }
        
        if (checkResults.length === 0) {
          return res.status(404).json({ error: "El ticket no existe" });
        }
        
        // Proceder a crear el comentario con el nombre del usuario
        const insertQuery = `
          INSERT INTO comentarios 
            (id_ticket, texto, usuario, fecha_creacion) 
          VALUES 
            (?, ?, ?, NOW())
        `;
        
        db.query(insertQuery, [id, texto, nombreUsuario], (insertErr, insertResult) => {
          if (insertErr) {
            return res.status(500).json({ error: "Error al crear el comentario" });
          }
          
          // Actualizar la fecha de actualización del ticket
          const updateTicketQuery = "UPDATE tickets SET fecha_actualizacion = NOW() WHERE id_ticket = ?";
          db.query(updateTicketQuery, [id]);
          
          res.status(201).json({ 
            message: "Comentario creado exitosamente", 
            id: insertResult.insertId,
            usuario: nombreUsuario
          });
        });
      });
    });
  } catch (error) {
    return res.status(401).json({ error: "Token inválido o expirado" });
  }
});

module.exports = router;