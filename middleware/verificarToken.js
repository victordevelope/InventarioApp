// middleware/verificarToken.js
const jwt = require("jsonwebtoken");
const secretKey = "UTAGS_YOVOY"; // Usa una clave secreta más segura en producción

function verificarToken(req, res, next) {
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
        return res.status(403).json({ error: "No token provided" });
    }

    // Extraer el token después del prefijo 'Bearer'
    const token = authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(403).json({ error: "No token provided" });
    }

    jwt.verify(token, secretKey, (err, decoded) => {
        if (err) {
            return res.status(401).json({ error: "Token no válido" });
        }

        req.userId = decoded.id;
        req.userRole = decoded.rol;
        next();
    });
}





module.exports = verificarToken;
