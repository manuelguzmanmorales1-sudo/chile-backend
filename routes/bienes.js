const router = require('express').Router();
const { supabase } = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

function toClient(row) {
  return {
    _id: row.id, tipo: row.tipo, descripcion: row.descripcion, direccion: row.direccion,
    patente: row.patente, duenio: row.duenio, rutDuenio: row.rut_duenio, userId: row.user_id
  };
}

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { rutDuenio } = req.query;
    let query = supabase.from('bienes').select('*');
    if (rutDuenio) query = query.eq('rut_duenio', rutDuenio);
    query = query.order('created_at', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    res.json(data.map(toClient));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('bienes').select('*').eq('id', req.params.id).single();
    if (error || !data) return res.status(404).json({ error: 'Bien no encontrado' });
    res.json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { tipo, descripcion, direccion, patente, duenio, rutDuenio } = req.body;
    if (!tipo || !descripcion) return res.status(400).json({ error: 'Tipo y descripción requeridos' });
    const { data, error } = await supabase.from('bienes').insert({
      tipo, descripcion, direccion: direccion || '', patente: patente || '',
      duenio: duenio || '', rut_duenio: rutDuenio || '', user_id: req.user.id
    }).select().single();
    if (error) throw error;
    res.status(201).json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { tipo, descripcion, direccion, patente, duenio, rutDuenio } = req.body;
    const updates = {};
    if (tipo !== undefined) updates.tipo = tipo;
    if (descripcion !== undefined) updates.descripcion = descripcion;
    if (direccion !== undefined) updates.direccion = direccion;
    if (patente !== undefined) updates.patente = patente;
    if (duenio !== undefined) updates.duenio = duenio;
    if (rutDuenio !== undefined) updates.rut_duenio = rutDuenio;
    const { data, error } = await supabase.from('bienes').update(updates).eq('id', req.params.id).select().single();
    if (error || !data) return res.status(404).json({ error: 'Bien no encontrado' });
    res.json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase.from('bienes').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
