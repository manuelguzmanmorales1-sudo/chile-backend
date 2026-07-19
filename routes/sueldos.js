const router = require('express').Router();
const { supabase } = require('../config/db');
const { authMiddleware, requireRole } = require('../middleware/auth');

const ROLES = ['ciudadano', 'carabinero', 'pdi', 'municipal', 'admin'];

function toClient(row) {
  return { _id: row.id, rol: row.rol, monto: row.monto, intervaloMinutos: row.intervalo_minutos, activo: row.activo };
}

// Lista la config de sueldos de cada rol (crea las que falten con valores por defecto)
router.get('/', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    for (const rol of ROLES) {
      const { data: existe } = await supabase.from('sueldos_config').select('id').eq('rol', rol).single();
      if (!existe) await supabase.from('sueldos_config').insert({ rol, monto: 0, intervalo_minutos: 60, activo: true });
    }
    const { data, error } = await supabase.from('sueldos_config').select('*').order('rol', { ascending: true });
    if (error) throw error;
    res.json(data.map(toClient));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Actualiza el sueldo, intervalo o estado de un rol puntual
router.put('/:rol', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    if (!ROLES.includes(req.params.rol)) return res.status(400).json({ error: 'Rol inválido' });
    const { monto, intervaloMinutos, activo } = req.body;
    const updates = {};
    if (monto !== undefined) updates.monto = monto;
    if (intervaloMinutos !== undefined) updates.intervalo_minutos = intervaloMinutos;
    if (activo !== undefined) updates.activo = activo;

    const { data: existe } = await supabase.from('sueldos_config').select('id').eq('rol', req.params.rol).single();
    let config, error;
    if (existe) {
      ({ data: config, error } = await supabase.from('sueldos_config').update(updates).eq('rol', req.params.rol).select().single());
    } else {
      ({ data: config, error } = await supabase.from('sueldos_config').insert({ rol: req.params.rol, ...updates }).select().single());
    }
    if (error) throw error;
    res.json(toClient(config));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
