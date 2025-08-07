const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const usuarioRoutes = require("./routes/usuarios ");
const ticketRoutes = require("./routes/tickets");
const fs = require("fs");
const https = require("https");
const crypto = require("crypto");  // Add this line to import the crypto module
require("dotenv").config();
const inventarioRoutes = require("./routes/inventario");
const cors = require('cors');

const app = express();

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// Middleware para verificar roles y restringir acceso
function verificarRol(rolesPermitidos) {
    return (req, res, next) => {
        const rolUsuario = req.query.rol || ""; // Obtiene el rol desde query para prueba

        if (rolesPermitidos.includes(rolUsuario)) {
            next(); // Permitir acceso
        } else {
            res.status(403).send(`
                <script>
                    alert("⚠️ No tienes permiso para acceder a esta página.");
                    window.location.href = "/dashboard";
                </script>
            `);
        }
    };
}

// Redirigir a login.html al iniciar el servidor
app.get("/", (req, res) => {
    res.redirect("/login");
});

app.use("/inventario", inventarioRoutes);

// Servir login.html
app.get("/login", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "login.html"));
});

// Páginas restringidas según rol
app.get("/index.html", verificarRol(["admin"]), (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/dashboard.html", verificarRol(["admin", "supervisor"]), (req, res) => {
    res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.get("/tickets.html", verificarRol(["admin", "supervisor"]), (req, res) => {
    res.sendFile(path.join(__dirname, "public", "tickets.html"));
});

app.get("/mecanicos.html", verificarRol(["admin", "mecanico"]), (req, res) => {
    res.sendFile(path.join(__dirname, "public", "mecanicos.html"));
});


app.use("/api/usuarios", usuarioRoutes);
app.use("/api/tickets", ticketRoutes);

const httpsOptions = {
    key: fs.readFileSync(path.join(__dirname, "certs", "server.key")),
    cert: fs.readFileSync(path.join(__dirname, "certs", "server.cert")),
    minVersion: 'TLSv1.2',
    ciphers: [
        'ECDHE-ECDSA-AES128-GCM-SHA256',
        'ECDHE-RSA-AES128-GCM-SHA256',
        'ECDHE-ECDSA-AES256-GCM-SHA384',
        'ECDHE-RSA-AES256-GCM-SHA384'
    ].join(':'),
    honorCipherOrder: true,
    secureOptions: crypto.constants.SSL_OP_NO_TLSv1 | crypto.constants.SSL_OP_NO_TLSv1_1
};

// Iniciar el servidor HTTPS
const PORT = process.env.PORT || 3000;
https.createServer(httpsOptions, app).listen(PORT, () => {
    console.log(`✅ Servidor HTTPS ejecutándose en https://localhost:${PORT}`);
});



app.use((req, res, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';");
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
});


// Configurar CORS
app.use(cors());

// Rutas API
app.use('/api/inventario', require('./routes/inventario'));
