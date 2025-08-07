const jwt = require("jsonwebtoken");

const secretKey = process.env.JWT_SECRET || "UTAGS_YOVOY"; // Lee del .env

function generarToken(payload, tiempo = "1h") {
  return jwt.sign(payload, secretKey, { expiresIn: tiempo });
}

function decodificarToken(token) {
  try {
    return jwt.verify(token, secretKey);
  } catch (error) {
    console.error("Error al verificar token:", error);
    return null;
  }
}

module.exports = {
  generarToken,
  decodificarToken
};
