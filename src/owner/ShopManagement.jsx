// src/owner/ShopManagement.jsx
import { useState, useEffect } from "react";
import { addMenuItem, updateMenuItem, toggleOutOfStock, deleteMenuItem } from "../firebase/menuService";
import { getCategories, addCategory, renameCategory, deleteCategory } from "../firebase/categoryService";
import { useMenu } from "../hooks/useMenu";

export default function ShopManagement() {
  const { menuItems, categories: menuCategories, loading } = useMenu();
  const [categories, setCategories] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState({ name: false, price: false, category: false });
  const [touched, setTouched] = useState({ name: false, price: false, category: false });

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    const cats = await getCategories();
    setCategories(cats);
  }

  function validateForm(name, price, category) {
    const errors = {
      name: !name || name.trim() === "",
      price: isNaN(price) || price <= 0,
      category: !category || category === ""
    };
    setFormErrors(errors);
    return !errors.name && !errors.price && !errors.category;
  }

  async function handleAddItem(e) {
    e.preventDefault();
    const form = e.target;
    const name = form.name.value;
    const price = parseFloat(form.price.value);
    const category = form.category.value;
    setTouched({ name: true, price: true, category: true });
    if (!validateForm(name, price, category)) return;
    await addMenuItem({ name, price, category, outOfStock: false });
    form.reset();
    setFormErrors({ name: false, price: false, category: false });
    setTouched({ name: false, price: false, category: false });
    setError("");
  }

  async function handleUpdateItem(e) {
    e.preventDefault();
    const form = e.target;
    await updateMenuItem(editingItem.itemId, {
      name: form.name.value,
      price: parseFloat(form.price.value),
      category: form.category.value
    });
    setEditingItem(null);
  }

  async function handleToggleStock(item) {
    await toggleOutOfStock(item.itemId, item.outOfStock);
  }

  async function handleDeleteItem(itemId) {
    if (window.confirm("Delete this item permanently?")) {
      await deleteMenuItem(itemId);
    }
  }

  async function handleAddCategory() {
    if (!newCategoryName.trim()) return;
    await addCategory(newCategoryName.trim());
    setNewCategoryName("");
    await loadCategories();
  }

  async function handleRenameCategory(cat) {
    const newName = prompt("New category name:", cat.name);
    if (newName && newName !== cat.name) {
      await renameCategory(cat.categoryId, newName);
      await loadCategories();
    }
  }

  async function handleDeleteCategory(cat) {
    const used = menuItems.some(item => item.category === cat.name);
    if (used) {
      setError("Cannot delete category with items using it");
      return;
    }
    if (window.confirm(`Delete category "${cat.name}"?`)) {
      await deleteCategory(cat.categoryId);
      await loadCategories();
    }
  }

  if (loading) return <div>Loading menu...</div>;

  return (
    <div>
      <div className="card">
        <h3>Add New Item</h3>
        <form onSubmit={handleAddItem}>
          <input
            name="name"
            placeholder="Item name"
            onBlur={() => setTouched({ ...touched, name: true })}
            onChange={() => setFormErrors({ ...formErrors, name: false })}
            style={{ borderColor: touched.name && formErrors.name ? "var(--red)" : "" }}
          />
          {touched.name && formErrors.name && <div className="inline-error">Name is required</div>}
          
          <input
            name="price"
            type="number"
            step="0.01"
            placeholder="Price"
            onBlur={() => setTouched({ ...touched, price: true })}
            onChange={() => setFormErrors({ ...formErrors, price: false })}
            style={{ borderColor: touched.price && formErrors.price ? "var(--red)" : "", marginTop: 8 }}
          />
          {touched.price && formErrors.price && <div className="inline-error">Valid price greater than 0 required</div>}
          
          <select
            name="category"
            onBlur={() => setTouched({ ...touched, category: true })}
            onChange={() => setFormErrors({ ...formErrors, category: false })}
            style={{ borderColor: touched.category && formErrors.category ? "var(--red)" : "", marginTop: 8 }}
          >
            <option value="">Select category</option>
            {categories.map(cat => <option key={cat.categoryId} value={cat.name}>{cat.name}</option>)}
          </select>
          {touched.category && formErrors.category && <div className="inline-error">Please select a category</div>}
          
          <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>Add Item</button>
        </form>
      </div>

      <div className="card">
        <h3>Manage Categories</h3>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="New category" />
          <button className="btn-secondary" onClick={handleAddCategory}>Add</button>
        </div>
        {categories.map(cat => (
          <div key={cat.categoryId} style={{ display: "flex", gap: 8, marginBottom: 4 }}>
            <span style={{ flex: 1 }}>{cat.name}</span>
            <button className="btn-secondary" onClick={() => handleRenameCategory(cat)}>Rename</button>
            <button className="btn-danger" onClick={() => handleDeleteCategory(cat)}>Delete</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Menu Items</h3>
        {error && <div className="error-message">{error}</div>}
        {menuItems.map(item => (
          <div key={item.itemId} style={{ borderBottom: "1px solid var(--border)", padding: "8px 0" }}>
            {editingItem?.itemId === item.itemId ? (
              <form onSubmit={handleUpdateItem}>
                <input name="name" defaultValue={item.name} required />
                <input name="price" type="number" step="0.01" defaultValue={item.price} required />
                <select name="category" defaultValue={item.category} required>
                  {categories.map(cat => <option key={cat.categoryId} value={cat.name}>{cat.name}</option>)}
                </select>
                <button type="submit" className="btn-primary">Save</button>
                <button type="button" className="btn-secondary" onClick={() => setEditingItem(null)}>Cancel</button>
              </form>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ flex: 1 }}><strong>{item.name}</strong> - ₱{item.price} ({item.category}) {item.outOfStock && " [OUT]"}</span>
                <button className="btn-secondary" onClick={() => setEditingItem(item)}>Edit</button>
                <button className="btn-secondary" onClick={() => handleToggleStock(item)}>{item.outOfStock ? "Restore" : "Out of Stock"}</button>
                <button className="btn-danger" onClick={() => handleDeleteItem(item.itemId)}>Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
