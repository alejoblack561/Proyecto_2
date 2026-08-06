/**
 * CategoryModel: forma canónica de una categoría de ingreso/gasto.
 * Las categorías son propiedad de un usuario (userId): así cada usuario
 * puede modificarlas o eliminarlas sin afectar a los demás.
 */
(function (global) {
  'use strict';

  const { Validators } = global.Finanzas;

  function create({ id, userId, name, type, color, isDefault }) {
    return {
      id,
      userId,
      name: String(name).trim(),
      type,
      color: color || '#6c757d',
      isDefault: Boolean(isDefault),
      createdAt: new Date().toISOString()
    };
  }

  function validate({ name, type, existingCategories, ignoreId }) {
    const nameCheck = Validators.required(name, 'Nombre de categoría');
    if (!nameCheck.valid) return nameCheck;

    const typeCheck = Validators.required(type, 'Tipo de categoría');
    if (!typeCheck.valid) return typeCheck;

    const duplicateCheck = Validators.isDuplicateCategoryName(
      name,
      type,
      existingCategories || [],
      ignoreId
    );
    if (!duplicateCheck.valid) return duplicateCheck;

    return Validators.ok();
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.CategoryModel = { create, validate };
})(window);
