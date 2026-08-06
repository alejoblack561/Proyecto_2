/**
 * CategoryService: CRUD de categorías, siempre acotado al usuario dueño
 * de la categoría (userId). Un administrador nunca crea ni modifica
 * categorías de otro usuario a través de este servicio.
 */
(function (global) {
  'use strict';

  const { StorageService, CategoryModel } = global.Finanzas;
  const { STORAGE_KEYS, DEFAULT_CATEGORIES } = global.Finanzas.CONFIG;

  function getAllRaw() {
    return StorageService.getItem(STORAGE_KEYS.CATEGORIES, []);
  }

  function saveAll(categories) {
    StorageService.setItem(STORAGE_KEYS.CATEGORIES, categories);
  }

  function getByUser(userId) {
    return getAllRaw().filter((category) => category.userId === userId);
  }

  function getByUserAndType(userId, type) {
    return getByUser(userId).filter((category) => category.type === type);
  }

  function getById(categoryId) {
    return getAllRaw().find((category) => category.id === categoryId) || null;
  }

  function seedDefaultsForUser(userId) {
    const categories = getAllRaw();
    const created = DEFAULT_CATEGORIES.map((defaultCategory) =>
      CategoryModel.create({
        id: StorageService.generateId('cat'),
        userId,
        name: defaultCategory.name,
        type: defaultCategory.type,
        color: defaultCategory.color,
        isDefault: true
      })
    );
    saveAll(categories.concat(created));
    return created;
  }

  function create(userId, { name, type, color }) {
    const categories = getAllRaw();
    const existingForUser = getByUser(userId);

    const validation = CategoryModel.validate({ name, type, existingCategories: existingForUser });
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const newCategory = CategoryModel.create({
      id: StorageService.generateId('cat'),
      userId,
      name,
      type,
      color,
      isDefault: false
    });

    categories.push(newCategory);
    saveAll(categories);
    return newCategory;
  }

  function update(userId, categoryId, { name, type, color }) {
    const categories = getAllRaw();
    const index = categories.findIndex((category) => category.id === categoryId && category.userId === userId);
    if (index === -1) {
      throw new Error('La categoría no existe o no pertenece al usuario actual.');
    }

    const existingForUser = getByUser(userId);
    const validation = CategoryModel.validate({
      name,
      type,
      existingCategories: existingForUser,
      ignoreId: categoryId
    });
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    categories[index] = {
      ...categories[index],
      name: String(name).trim(),
      type,
      color: color || categories[index].color
    };
    saveAll(categories);
    return categories[index];
  }

  function remove(userId, categoryId, transactionsInUseCount) {
    if (transactionsInUseCount > 0) {
      throw new Error('No se puede eliminar la categoría porque tiene movimientos asociados.');
    }
    const categories = getAllRaw();
    const index = categories.findIndex((category) => category.id === categoryId && category.userId === userId);
    if (index === -1) {
      throw new Error('La categoría no existe o no pertenece al usuario actual.');
    }
    categories.splice(index, 1);
    saveAll(categories);
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.CategoryService = {
    getByUser,
    getByUserAndType,
    getById,
    seedDefaultsForUser,
    create,
    update,
    remove
  };
})(window);
