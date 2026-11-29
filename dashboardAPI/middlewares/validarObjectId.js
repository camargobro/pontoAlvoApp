export function objectIdValido(valor) {
  return typeof valor === 'string' && /^[a-f\d]{24}$/i.test(valor);
}

export function validarObjectId(req, res, next) {
  if (!objectIdValido(req.params.id)) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  return next();
}
