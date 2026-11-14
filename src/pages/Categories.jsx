
import { useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Tags,
  FolderOpen,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const emptyForm = {
  name: '',
  description: '',
}

function Categories() {
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Load categories from Supabase
  useEffect(() => {
    fetchCategories()
  }, [])

  async function fetchCategories() {
    setLoading(true)
    setLoadError('')

    const { data, error: fetchError } = await supabase
      .from('categories')
      .select('*')
      .order('id', { ascending: true })

    if (fetchError) {
      console.error('Error loading categories:', fetchError.message)
      setLoadError(fetchError.message)
    } else {
      setCategories(data || [])
    }

    setLoading(false)
  }

  const filteredCategories = categories.filter((category) => {
    const searchText = search.trim().toLowerCase()

    return (
      category.name.toLowerCase().includes(searchText) ||
      (category.description || '').toLowerCase().includes(searchText)
    )
  })

  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  function handleEdit(category) {
    setForm({
      name: category.name,
      description: category.description || '',
    })

    setEditingId(category.id)
    setError('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
  }

  // Add or update a category in Supabase
  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const categoryName = form.name.trim()
    const categoryDescription = form.description.trim()

    if (!categoryName) {
      setError('Please enter a category name.')
      return
    }

    const duplicate = categories.some(
      (category) =>
        category.name.toLowerCase() === categoryName.toLowerCase() &&
        category.id !== editingId
    )

    if (duplicate) {
      setError('This category already exists.')
      return
    }

    const categoryData = {
      name: categoryName,
      description: categoryDescription,
    }

    let result

    if (editingId !== null) {
      result = await supabase
        .from('categories')
        .update(categoryData)
        .eq('id', editingId)
        .select()
        .single()
    } else {
      result = await supabase
        .from('categories')
        .insert([categoryData])
        .select()
        .single()
    }

    if (result.error) {
      console.error('Category save error:', result.error.message)
      setError(result.error.message)
      return
    }

    if (editingId !== null) {
      setCategories((current) =>
        current.map((category) =>
          category.id === editingId ? result.data : category
        )
      )
    } else {
      setCategories((current) => [...current, result.data])
    }

    closeForm()
  }

  // Delete a category from Supabase
  async function handleDelete(id) {
    const category = categories.find((item) => item.id === id)

    if (!category) return

    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    )

    if (!confirmed) return

    const { error: deleteError } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('Category delete error:', deleteError.message)
      window.alert(`Could not delete category: ${deleteError.message}`)
      return
    }

    setCategories((current) =>
      current.filter((item) => item.id !== id)
    )
  }

  return (
    <div className="sf-categories-page">
      <style>{`
        .sf-categories-page {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          background: #f8fafc;
          color: #1e293b;
          box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-categories-page * {
          box-sizing: border-box;
        }

        .sf-categories-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }

        .sf-categories-title {
          margin: 0;
          color: #0f172a;
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.6px;
        }

        .sf-categories-subtitle {
          margin-top: 7px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
        }

        .sf-categories-primary-button {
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

        .sf-categories-primary-button:hover {
          background: #1d4ed8;
        }

        .sf-categories-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-category-stat {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 22px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .sf-category-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
        }

        .sf-category-stat-label {
          color: #64748b;
          font-size: 14px;
          font-weight: 500;
        }

        .sf-category-stat-value {
          margin-top: 12px;
          color: #0f172a;
          font-size: 26px;
          font-weight: 700;
        }

        .sf-category-stat-description {
          margin-top: 5px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-category-stat-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 11px;
          color: #2563eb;
          background: #eff6ff;
        }

        .sf-categories-panel {
          overflow: hidden;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-categories-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 22px 23px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-categories-section-title {
          margin: 0;
          color: #1e293b;
          font-size: 16px;
          font-weight: 700;
        }

        .sf-categories-section-description {
          margin-top: 5px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-categories-search {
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

        .sf-categories-search:focus-within {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .sf-categories-search input {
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

        .sf-categories-search input:focus {
          border: 0;
          box-shadow: none;
        }

        .sf-categories-search input::placeholder {
          color: #94a3b8;
        }

        .sf-categories-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .sf-categories-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }

        .sf-categories-table thead {
          background: #f8fafc;
        }

        .sf-categories-table th {
          padding: 15px 18px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-categories-table td {
          padding: 16px 18px;
          color: #475569;
          font-size: 13px;
          border-bottom: 1px solid #f1f5f9;
        }

        .sf-categories-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .sf-categories-table tbody tr:hover {
          background: #f8fafc;
        }

        .sf-category-name {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #1e293b;
          font-weight: 600;
        }

        .sf-category-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border-radius: 9px;
          background: #eff6ff;
          color: #2563eb;
        }

        .sf-category-action {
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

        .sf-category-action:hover {
          background: #f1f5f9;
        }

        .sf-categories-empty {
          padding: 45px 20px !important;
          text-align: center;
          color: #94a3b8 !important;
        }

        @media (max-width: 1100px) {
          .sf-categories-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .sf-categories-page {
            padding: 22px;
          }

          .sf-categories-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-categories-search {
            width: 100%;
          }
        }

        @media (max-width: 520px) {
          .sf-categories-page {
            padding: 16px;
          }

          .sf-categories-header {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-categories-title {
            font-size: 24px;
          }

          .sf-categories-stats {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .sf-category-stat {
            padding: 18px;
          }

          .sf-categories-toolbar {
            padding: 17px;
          }
        }
      `}</style>

      {/* Page Header */}
      <header className="sf-categories-header">
        <div>
          <h1 className="sf-categories-title">Categories</h1>
          <p className="sf-categories-subtitle">
            Organize and manage your product categories.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="sf-categories-primary-button"
        >
          <Plus size={19} />
          Add Category
        </button>
      </header>

      {/* Category Summary */}
      <section className="sf-categories-stats">
        <div className="sf-category-stat">
          <div>
            <p className="sf-category-stat-label">
              Total Categories
            </p>
            <h2 className="sf-category-stat-value">
              {categories.length}
            </h2>
            <p className="sf-category-stat-description">
              Categories in your inventory
            </p>
          </div>

          <div className="sf-category-stat-icon">
            <Tags size={21} />
          </div>
        </div>

        <div className="sf-category-stat">
          <div>
            <p className="sf-category-stat-label">
              Search Results
            </p>
            <h2 className="sf-category-stat-value">
              {filteredCategories.length}
            </h2>
            <p className="sf-category-stat-description">
              Matching categories
            </p>
          </div>

          <div className="sf-category-stat-icon">
            <Search size={21} />
          </div>
        </div>

        <div className="sf-category-stat">
          <div>
            <p className="sf-category-stat-label">
              Category Status
            </p>
            <h2 className="sf-category-stat-value text-green-600">
              Active
            </h2>
            <p className="sf-category-stat-description">
              Category management available
            </p>
          </div>

          <div className="sf-category-stat-icon">
            <FolderOpen size={21} />
          </div>
        </div>
      </section>

      {/* Category Table */}
      <section className="sf-categories-panel">
        <div className="sf-categories-toolbar">
          <div>
            <h2 className="sf-categories-section-title">
              All Categories
            </h2>
            <p className="sf-categories-section-description">
              {filteredCategories.length} categories found
            </p>
          </div>

          <div className="sf-categories-search">
            <Search size={19} className="flex-none text-slate-400" />

            <input
              type="text"
              aria-label="Search categories"
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear category search"
                className="flex-none text-slate-400 hover:text-slate-700"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        <div className="sf-categories-table-wrap">
          <table className="sf-categories-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan="3" className="sf-categories-empty">
                    Loading categories...
                  </td>
                </tr>
              )}

              {!loading && loadError && (
                <tr>
                  <td colSpan="3" className="sf-categories-empty">
                    <p className="text-red-600">
                      Could not load categories: {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={fetchCategories}
                      className="mt-3 text-blue-600 font-semibold"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              )}

              {!loading && !loadError && filteredCategories.map((category) => (
                <tr key={category.id}>
                  <td>
                    <div className="sf-category-name">
                      <div className="sf-category-icon">
                        <Tags size={19} />
                      </div>
                      <span>{category.name}</span>
                    </div>
                  </td>

                  <td>
                    {category.description || 'No description'}
                  </td>

                  <td>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(category)}
                        aria-label={`Edit ${category.name}`}
                        title="Edit category"
                        className="sf-category-action text-blue-600"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(category.id)}
                        aria-label={`Delete ${category.name}`}
                        title="Delete category"
                        className="sf-category-action text-red-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && !loadError && filteredCategories.length === 0 && (
                <tr>
                  <td colSpan="3" className="sf-categories-empty">
                    {search
                      ? 'No categories match your search.'
                      : 'No categories available. Add your first category to get started.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Category Modal */}
      {showForm && (
        <div className="sf-modal-backdrop">
          <div className="sf-modal-card">
            <div className="sf-modal-content">
              <div className="sf-modal-header">
                <div>
                  <h2 className="sf-modal-title">
                    {editingId !== null
                      ? 'Edit Category'
                      : 'Add Category'}
                  </h2>

                  <p className="sf-modal-description">
                    {editingId !== null
                      ? 'Update the category information below.'
                      : 'Enter the details to create a new category.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Close form"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="sf-form-fields">
                  <div className="sf-form-group">
                    <label htmlFor="category-name">
                      Category Name
                    </label>

                    <input
                      id="category-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      placeholder="Enter category name"
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="category-description">
                      Description
                    </label>

                    <textarea
                      id="category-description"
                      rows="5"
                      value={form.description}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          description: e.target.value,
                        })
                      }
                      placeholder="Enter category description"
                    />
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
                      onClick={closeForm}
                      className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {editingId !== null
                        ? 'Update Category'
                        : 'Save Category'}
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

export default Categories
