const router = require('express').Router();
const { supabase } = require('../config/db');
const { authMiddleware, requireRole } = require('../middleware/auth');

const rolesPoliciales = ['carabinero', 'pdi', 'admin'];

function toClient(row) {
  return {
    _id: row.id, tipo: row.tipo, descripcion: row.descripcion, serie: row.serie,
    patente: row.patente, procedencia: row.procedencia, fecha: row.fecha,
    estado: row.estado, institucion: row.institucion, userId: row.user_id
  };
}

router.get('/', authMiddleware, async (req, res) => {
  try {
    if (!rolesPoliciales.includes(req.user.rol)) return res.json([]);
    const { institucion } = req.query;
    let query = supabase.from('incautaciones').select('*');
    if (institucion) query = query.eq('institucion', institucion);
    query = query.order('created_at', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    res.json(data.map(toClient));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('incautaciones').select('*').eq('id', req.params.id).single();
    if (error || !data) return res.status(404).json({ error: 'No encontrada' });
    res.json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const { tipo, descripcion, serie, patente, procedencia, institucion } = req.body;
    if (!tipo || !descripcion) return res.status(400).json({ error: 'Tipo y descripción requeridos' });
    const { data, error } = await supabase.from('incautaciones').insert({
      tipo, descripcion, serie: serie || '', patente: patente || '',
      procedencia: procedencia || '',
      fecha: new Date().toISOString().split('T')[0],
      estado: 'En custodia',
      institucion: institucion || 'Carabineros',
      user_id: req.user.id
    }).select().single();
    if (error) throw error;
    res.status(201).json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const { tipo, descripcion, serie, patente, procedencia, institucion, estado } = req.body;
    const updates = {};
    if (tipo !== undefined) updates.tipo = tipo;
    if (descripcion !== undefined) updates.descripcion = descripcion;
    if (serie !== undefined) updates.serie = serie;
    if (patente !== undefined) updates.patente = patente;
    if (procedencia !== undefined) updates.procedencia = procedencia;
    if (institucion !== undefined) updates.institucion = institucion;
    if (estado !== undefined) updates.estado = estado;
    const { data, error } = await supabase.from('incautaciones').update(updates).eq('id', req.params.id).select().single();
    if (error || !data) return res.status(404).json({ error: 'No encontrada' });
    res.json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const { error } = await supabase.from('incautaciones').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
