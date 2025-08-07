const mysql = require("mysql");

// Parámetros de conexión
const db = mysql.createConnection({
  host: "127.0.0.1",    // Dirección del servidor
  user: "root",         // Usuario de la BD
  password: "",         // Contraseña (vacía en este caso)
  database: "yovoy_bd", // Nombre de la BD
  port: 3306,           // Puerto de MySQL
  socketPath: "",       // Sin socket especificado
});

// Conectar a la BD
db.connect((err) => {
  if (err) {
    console.error("Error al conectar a la base de datos: " + err.message);
    return;
  }
  console.log("Conexión exitosa a la base de datos yovoy_bd");
});

module.exports = db;
