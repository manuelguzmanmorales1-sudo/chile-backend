const router = require('express').Router();
const { supabase } = require('../config/db');
const { authMiddleware, requireRole } = require('../middleware/auth');

function toClient(row) {
  return { _id: row.id, rut: row.rut, nombre: row.nombre, motivo: row.motivo, monto: row.monto, pagada: row.pagada, fecha: row.fecha, institucion: row.institucion };
}

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { rut, institucion } = req.query;
    let query = supabase.from('multas').select('*');
    if (rut) query = query.eq('rut', rut);
    if (institucion) query = query.eq('institucion', institucion);
    if (req.user.rol === 'ciudadano') query = query.eq('rut', req.user.rut);
    query = query.order('created_at', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    res.json(data.map(toClient));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/ciudadano/:rut', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('multas').select('*').eq('rut', req.params.rut).order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(toClient));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', authMiddleware, requireRole('carabinero', 'municipal', 'admin'), async (req, res) => {
  try {
    const { rut, nombre, motivo, monto, institucion } = req.body;
    if (!rut || !motivo || !monto) return res.status(400).json({ error: 'RUT, motivo y monto requeridos' });
    const { data, error } = await supabase.from('multas').insert({
      rut, nombre: nombre || '', motivo, monto, pagada: false,
      fecha: new Date().toISOString().split('T')[0], institucion: institucion || 'Carabineros', user_id: req.user.id
    }).select().single();
    if (error) throw error;
    res.status(201).json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id/pagar', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('multas').update({ pagada: true }).eq('id', req.params.id).select().single();
    if (error || !data) return res.status(404).json({ error: 'Multa no encontrada' });
    res.json(toClient(data));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase.from('multas').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
