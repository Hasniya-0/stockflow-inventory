
import { useEffect, useState } from 'react'
import {
  Package,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  DollarSign,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const emptyForm = {
  name: '',
  sku: '',
  category: '',
  price: '',
  quantity: '',
}

function Products({ products = [], setProducts = () => {}, sales = [] }) {
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  // Load products and categories from Supabase
  useEffect(() => {
    fetchProductsAndCategories()
  }, [])

  async function fetchProductsAndCategories() {
    setLoading(true)
    setLoadError('')

    const [productResult, categoryResult] = await Promise.all([
      supabase
        .from('products')
        .select('*, categories(name)')
        .order('id', { ascending: true }),

      supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true }),
    ])

    if (productResult.error) {
      console.error('Products loading error:', productResult.error.message)
      setLoadError(productResult.error.message)
    } else {
      const formattedProducts = (productResult.data || []).map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        category: product.categories?.name || '',
        categoryId: product.category_id,
        price: Number(product.price),
        quantity: Number(product.quantity),
      }))

      setProducts(formattedProducts)
    }

    if (categoryResult.error) {
      console.error('Categories loading error:', categoryResult.error.message)
      setLoadError((current) =>
        current
          ? `${current}; ${categoryResult.error.message}`
          : categoryResult.error.message
      )
    } else {
      setCategories(categoryResult.data || [])
    }

    setLoading(false)
  }

  // Refresh categories whenever Add Product or Edit Product is opened
  async function refreshCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })

    if (error) {
      console.error('Category refresh error:', error.message)
      setError(`Could not load categories: ${error.message}`)
      return false
    }

    setCategories(data || [])
    return true
  }

  const totalProducts = products.length

  const stockValue = products.reduce(
    (total, product) =>
      total + Number(product.price || 0) * Number(product.quantity || 0),
    0
  )

  const lowStock = products.filter(
    (product) => Number(product.quantity) <= 10
  ).length

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.sku} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase().trim())
  )

  const formatCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const openAddModal = async () => {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowModal(true)

    await refreshCategories()
  }

  const openEditModal = async (product) => {
    setEditingId(product.id)

    setForm({
      name: product.name,
      sku: product.sku,
      category:
        product.categoryId !== null && product.categoryId !== undefined
          ? String(product.categoryId)
          : '',
      price: String(product.price),
      quantity: String(product.quantity),
    })

    setError('')
    setShowModal(true)

    await refreshCategories()
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setSaving(false)
  }

  // Add or update a product in Supabase
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (
      !form.name.trim() ||
      !form.sku.trim() ||
      !form.category ||
      form.price === '' ||
      form.quantity === ''
    ) {
      setError('Please fill in all fields.')
      return
    }

    const price = Number(form.price)
    const quantity = Number(form.quantity)

    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a valid price greater than zero.')
      return
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      setError('Enter a valid whole quantity (0 or more).')
      return
    }

    const duplicateSku = products.some(
      (product) =>
        product.sku.toLowerCase() === form.sku.trim().toLowerCase() &&
        String(product.id) !== String(editingId)
    )

    if (duplicateSku) {
      setError('This SKU already exists.')
      return
    }

    const selectedCategory = categories.find(
      (category) => String(category.id) === String(form.category)
    )

    if (!selectedCategory) {
      setError('Please select a valid category.')
      return
    }

    const productData = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category_id: selectedCategory.id,
      price,
      quantity,
    }

    setSaving(true)

    let result

    if (editingId !== null) {
      result = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingId)
        .select('*, categories(name)')
        .single()
    } else {
      result = await supabase
        .from('products')
        .insert([productData])
        .select('*, categories(name)')
        .single()
    }

    if (result.error) {
      console.error('Product save error:', result.error.message)
      setError(result.error.message)
      setSaving(false)
      return
    }

    const savedProduct = {
      id: result.data.id,
      name: result.data.name,
      sku: result.data.sku,
      category: result.data.categories?.name || selectedCategory.name,
      categoryId: result.data.category_id,
      price: Number(result.data.price),
      quantity: Number(result.data.quantity),
    }

    if (editingId !== null) {
      setProducts((previous) =>
        previous.map((product) =>
          String(product.id) === String(editingId)
            ? savedProduct
            : product
        )
      )
    } else {
      setProducts((previous) => [...previous, savedProduct])
    }

    closeModal()
  }

  // Delete a product from Supabase
  const handleDelete = async (product) => {
    const hasSales = sales.some(
      (sale) => String(sale.productId) === String(product.id)
    )

    if (hasSales) {
      window.alert(
        'This product has sales records. Delete those sales first.'
      )
      return
    }

    const confirmed = window.confirm(`Delete ${product.name}?`)

    if (!confirmed) return

    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)

    if (deleteError) {
      console.error('Product delete error:', deleteError.message)
      window.alert(`Could not delete product: ${deleteError.message}`)
      return
    }

    setProducts((previous) =>
      previous.filter((item) => item.id !== product.id)
    )
  }

  const stats = [
    {
      title: 'Total Products',
      value: totalProducts.toLocaleString(),
      description: 'Products in your inventory',
      icon: Package,
      color: '#2563eb',
      background: '#eff6ff',
    },
    {
      title: 'Stock Value',
      value: formatCurrency(stockValue),
      description: 'Total value of available stock',
      icon: DollarSign,
      color: '#16a34a',
      background: '#f0fdf4',
    },
    {
      title: 'Low Stock Items',
      value: lowStock.toLocaleString(),
      description: 'Products needing attention',
      icon: AlertTriangle,
      color: '#ea580c',
      background: '#fff7ed',
    },
  ]

  return (
    <div className="sf-products-page">
      <style>{`
        .sf-products-page {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          background: #f8fafc;
          color: #1e293b;
          box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-products-page * {
          box-sizing: border-box;
        }

        .sf-products-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }

        .sf-products-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.6px;
          color: #0f172a;
          margin: 0;
        }

        .sf-products-subtitle {
          margin-top: 7px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
        }

        .sf-primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 44px;
          padding: 0 18px;
          border: 1px solid #2563eb;
          border-radius: 9px;
          background: #2563eb;
          color: white;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
        }

        .sf-primary-button:hover {
          background: #1d4ed8;
        }

        .sf-products-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-product-stat {
          min-width: 0;
          padding: 22px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .sf-product-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
        }

        .sf-product-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .sf-product-stat-label {
          color: #64748b;
          font-size: 14px;
          font-weight: 500;
        }

        .sf-product-stat-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 11px;
        }

        .sf-product-stat-value {
          margin-top: 19px;
          color: #0f172a;
          font-size: 25px;
          font-weight: 700;
          letter-spacing: -0.5px;
          overflow-wrap: anywhere;
        }

        .sf-product-stat-description {
          margin-top: 7px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-products-panel {
          overflow: hidden;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-products-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 22px 23px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-products-section-title {
          margin: 0;
          color: #1e293b;
          font-size: 16px;
          font-weight: 700;
        }

        .sf-products-section-description {
          margin-top: 5px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-products-search {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 320px;
          height: 44px;
          padding: 0 13px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          background: white;
          transition: border 0.2s, box-shadow 0.2s;
        }

        .sf-products-search:focus-within {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .sf-products-search input {
          flex: 1;
          width: 0;
          min-width: 0;
          height: 100%;
          padding: 0;
          margin: 0;
          border: 0;
          outline: none;
          background: transparent;
          color: #334155;
          font-size: 13px;
        }

        .sf-products-search input:focus {
          border: 0;
          box-shadow: none;
        }

        .sf-products-search input::placeholder {
          color: #94a3b8;
        }

        .sf-products-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .sf-products-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .sf-products-table thead {
          background: #f8fafc;
        }

        .sf-products-table th {
          padding: 15px 18px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-products-table td {
          padding: 16px 18px;
          color: #475569;
          font-size: 13px;
          border-bottom: 1px solid #f1f5f9;
        }

        .sf-products-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .sf-products-table tbody tr:hover {
          background: #f8fafc;
        }

        .sf-product-name {
          color: #1e293b !important;
          font-weight: 600;
        }

        .sf-status {
          display: inline-flex;
          align-items: center;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
        }

        .sf-status-in {
          color: #15803d;
          background: #dcfce7;
        }

        .sf-status-low {
          color: #c2410c;
          background: #ffedd5;
        }

        .sf-status-out {
          color: #b91c1c;
          background: #fee2e2;
        }

        .sf-product-action {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 33px;
          height: 33px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          cursor: pointer;
        }

        .sf-product-action:hover {
          background: #f1f5f9;
        }

        .sf-products-empty {
          padding: 45px 20px !important;
          text-align: center;
          color: #94a3b8 !important;
        }

        @media (max-width: 1100px) {
          .sf-products-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .sf-products-page {
            padding: 22px;
          }

          .sf-products-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-products-search {
            width: 100%;
          }
        }

        @media (max-width: 520px) {
          .sf-products-page {
            padding: 16px;
          }

          .sf-products-header {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-products-title {
            font-size: 24px;
          }

          .sf-products-stats {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .sf-product-stat {
            padding: 18px;
          }

          .sf-products-toolbar {
            padding: 17px;
          }
        }
      `}</style>

      {/* Page Header */}
      <header className="sf-products-header">
        <div>
          <h1 className="sf-products-title">Products</h1>
          <p className="sf-products-subtitle">
            Manage your inventory products and stock levels.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="sf-primary-button"
        >
          <Plus size={19} />
          Add Product
        </button>
      </header>

      {/* Summary Cards */}
      <section className="sf-products-stats">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="sf-product-stat" key={stat.title}>
              <div className="sf-product-stat-top">
                <span className="sf-product-stat-label">
                  {stat.title}
                </span>

                <div
                  className="sf-product-stat-icon"
                  style={{
                    color: stat.color,
                    background: stat.background,
                  }}
                >
                  <Icon size={21} />
                </div>
              </div>

              <div className="sf-product-stat-value">
                {stat.value}
              </div>

              <p className="sf-product-stat-description">
                {stat.description}
              </p>
            </div>
          )
        })}
      </section>

      {/* Products Table */}
      <section className="sf-products-panel">
        <div className="sf-products-toolbar">
          <div>
            <h2 className="sf-products-section-title">
              All Products
            </h2>
            <p className="sf-products-section-description">
              {filteredProducts.length} products found in your inventory
            </p>
          </div>

          <div className="sf-products-search">
            <Search size={19} className="flex-none text-slate-400" />

            <input
              type="text"
              aria-label="Search products"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear product search"
                className="flex-none text-slate-400 hover:text-slate-700"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        <div className="sf-products-table-wrap">
          <table className="sf-products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7" className="sf-products-empty">
                    Loading products...
                  </td>
                </tr>
              )}

              {!loading && loadError && (
                <tr>
                  <td colSpan="7" className="sf-products-empty">
                    <p className="text-red-600">
                      Could not load data: {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={fetchProductsAndCategories}
                      className="mt-3 text-blue-600 font-semibold"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              )}

              {!loading && !loadError && filteredProducts.map((product) => {
                const stock = Number(product.quantity)

                const status =
                  stock === 0
                    ? 'Out of Stock'
                    : stock <= 10
                      ? 'Low Stock'
                      : 'In Stock'

                return (
                  <tr key={product.id}>
                    <td className="sf-product-name">
                      {product.name}
                    </td>

                    <td>{product.sku}</td>
                    <td>{product.category || 'No category'}</td>
                    <td>{formatCurrency(product.price)}</td>
                    <td>{product.quantity}</td>

                    <td>
                      <span
                        className={`sf-status ${
                          stock === 0
                            ? 'sf-status-out'
                            : stock <= 10
                              ? 'sf-status-low'
                              : 'sf-status-in'
                        }`}
                      >
                        {status}
                      </span>
                    </td>

                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="sf-product-action text-blue-600"
                          title="Edit product"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="sf-product-action text-red-600"
                          title="Delete product"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}

              {!loading && !loadError && filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="7" className="sf-products-empty">
                    {search
                      ? 'No products match your search.'
                      : 'No products available. Add your first product to get started.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div className="sf-modal-backdrop">
          <div className="sf-modal-card">
            <div className="sf-modal-content">
              <div className="sf-modal-header">
                <div>
                  <h2 className="sf-modal-title">
                    {editingId !== null
                      ? 'Edit Product'
                      : 'Add New Product'}
                  </h2>

                  <p className="sf-modal-description">
                    Enter the product information below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Close modal"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="sf-form-fields">
                  <div className="sf-form-group">
                    <label htmlFor="product-name">Product Name</label>
                    <input
                      id="product-name"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      placeholder="Enter product name"
                      required
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="product-sku">SKU</label>
                    <input
                      id="product-sku"
                      value={form.sku}
                      onChange={(e) =>
                        setForm({ ...form, sku: e.target.value })
                      }
                      placeholder="Example: PRD-004"
                      required
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="product-category">Category</label>

                    <select
                      id="product-category"
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                      }
                      required
                    >
                      <option value="">Select a category</option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={String(category.id)}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>

                    {categories.length === 0 && (
                      <p className="mt-2 text-xs text-orange-600">
                        No categories found. Please add a category first.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sf-form-group">
                      <label htmlFor="product-price">Price (Rs.)</label>
                      <input
                        id="product-price"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={form.price}
                        onChange={(e) =>
                          setForm({ ...form, price: e.target.value })
                        }
                        placeholder="Enter price"
                        required
                      />
                    </div>

                    <div className="sf-form-group">
                      <label htmlFor="product-quantity">Quantity</label>
                      <input
                        id="product-quantity"
                        type="number"
                        min="0"
                        step="1"
                        value={form.quantity}
                        onChange={(e) =>
                          setForm({ ...form, quantity: e.target.value })
                        }
                        placeholder="Enter quantity"
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3"
                    >
                      {error}
                    </p>
                  )}

                  <div className="sf-form-actions">
                    <button
                      type="button"
                      onClick={closeModal}
                      disabled={saving}
                      className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={saving || categories.length === 0}
                      className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                    >
                      {saving
                        ? 'Saving...'
                        : editingId !== null
                          ? 'Update Product'
                          : 'Save Product'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Products
