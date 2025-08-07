const express = require("express");
const router = express.Router();
const db = require("../config");
const verificarToken = require("../middleware/verificarToken");

// Obtener todos los productos
router.get("/", verificarToken, (req, res) => {
    const query = "SELECT * FROM inventario ORDER BY nombre";
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: "Error al obtener productos" });
        res.json(results);
    });
});

// Obtener un producto específico
router.get("/:id", verificarToken, (req, res) => {
    const query = "SELECT * FROM inventario WHERE id = ?";
    db.query(query, [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: "Error al obtener el producto" });
        if (results.length === 0) return res.status(404).json({ error: "Producto no encontrado" });
        res.json(results[0]);
    });
});

// Crear nuevo producto
router.post("/", verificarToken, (req, res) => {
    const { codigo, nombre, descripcion, cantidad, precio_unitario, stock_minimo, categoria, ubicacion } = req.body;
    
    const query = "INSERT INTO inventario SET ?";
    db.query(query, { 
        codigo, 
        nombre, 
        descripcion, 
        cantidad, 
        precio_unitario, 
        stock_minimo, 
        categoria, 
        ubicacion 
    }, (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: "El código ya existe" });
            }
            return res.status(500).json({ error: "Error al crear el producto" });
        }
        res.status(201).json({ id: result.insertId, mensaje: "Producto creado exitosamente" });
    });
});

// Actualizar producto
router.put("/:id", verificarToken, (req, res) => {
    const { codigo, nombre, descripcion, cantidad, precio_unitario, stock_minimo, categoria, ubicacion } = req.body;
    
    const query = "UPDATE inventario SET ? WHERE id = ?";
    db.query(query, [{ 
        codigo, 
        nombre, 
        descripcion, 
        cantidad, 
        precio_unitario, 
        stock_minimo, 
        categoria, 
        ubicacion 
    }, req.params.id], (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: "El código ya existe" });
            }
            return res.status(500).json({ error: "Error al actualizar el producto" });
        }
        if (result.affectedRows === 0) return res.status(404).json({ error: "Producto no encontrado" });
        res.json({ mensaje: "Producto actualizado exitosamente" });
    });
});

// Eliminar producto
// Eliminar producto
router.delete("/:id", verificarToken, (req, res) => {
    // Iniciar transacción
    db.beginTransaction(err => {
        if (err) return res.status(500).json({ error: "Error al iniciar la transacción" });

        // Primero eliminar los movimientos asociados
        const queryMovimientos = "DELETE FROM movimientos WHERE id_producto = ?";
        db.query(queryMovimientos, [req.params.id], (err, result) => {
            if (err) {
                return db.rollback(() => {
                    res.status(500).json({ error: "Error al eliminar los movimientos asociados" });
                });
            }

            // Luego eliminar el producto
            const queryProducto = "DELETE FROM inventario WHERE id = ?";
            db.query(queryProducto, [req.params.id], (err, result) => {
                if (err) {
                    return db.rollback(() => {
                        res.status(500).json({ error: "Error al eliminar el producto" });
                    });
                }

                if (result.affectedRows === 0) {
                    return db.rollback(() => {
                        res.status(404).json({ error: "Producto no encontrado" });
                    });
                }

                // Confirmar transacción
                db.commit(err => {
                    if (err) {
                        return db.rollback(() => {
                            res.status(500).json({ error: "Error al confirmar la transacción" });
                        });
                    }
                    res.json({ mensaje: "Producto y sus movimientos eliminados exitosamente" });
                });
            });
        });
    });
});

// Registrar movimiento
router.post("/movimiento", verificarToken, (req, res) => {
    const { id_producto, tipo_movimiento, cantidad, descripcion } = req.body;
    
    // Iniciar transacción
    db.beginTransaction(err => {
        if (err) return res.status(500).json({ error: "Error al iniciar la transacción" });

        // Insertar movimiento
        const queryMovimiento = "INSERT INTO movimientos SET ?";
        db.query(queryMovimiento, {
            id_producto,
            tipo_movimiento,
            cantidad,
            usuario_id: req.userId,
            descripcion
        }, (err, result) => {
            if (err) {
                return db.rollback(() => {
                    res.status(500).json({ error: "Error al registrar movimiento" });
                });
            }

            // Actualizar stock
            const cantidadActualizar = tipo_movimiento === 'entrada' ? cantidad : -cantidad;
            const queryStock = "UPDATE inventario SET cantidad = cantidad + ? WHERE id = ?";
            
            db.query(queryStock, [cantidadActualizar, id_producto], (err, result) => {
                if (err) {
                    return db.rollback(() => {
                        res.status(500).json({ error: "Error al actualizar stock" });
                    });
                }

                // Confirmar transacción
                db.commit(err => {
                    if (err) {
                        return db.rollback(() => {
                            res.status(500).json({ error: "Error al confirmar la transacción" });
                        });
                    }
                    res.json({ mensaje: "Movimiento registrado exitosamente" });
                });
            });
        });
    });
});

module.exports = router;