import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  DollarSign,
  Package,
  Receipt,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const emptyForm = {
  productId: '',
  customer: '',
  quantity: '1',
}

function Sales({
  products = [],
  setProducts = () => {},
  sales = [],
  setSales = () => {},
}) {
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingSale, setEditingSale] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Load sales from Supabase
  useEffect(() => {
    async function fetchSales() {
      setIsLoading(true)
      setLoadError('')

      const { data, error } = await supabase
        .from('sales')
        .select('*')
        .order('id', { ascending: false })

      if (error) {
        console.error('Sales loading error:', error.message)
        setLoadError(error.message)
      } else {
        setSales(
          (data || []).map((sale) => ({
            id: sale.id,
            productId: sale.product_id,
            productName: sale.product_name,
            customer: sale.customer_name || '',
            quantity: Number(sale.quantity),
            unitPrice: Number(sale.unit_price),
            total: Number(sale.total),
            date: sale.date,
          }))
        )
      }

      setIsLoading(false)
    }

    fetchSales()
  }, [setSales])

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const selectedProduct = products.find(
    (product) => String(product.id) === String(form.productId)
  )

  const unitPrice = Number(selectedProduct?.price || 0)
  const quantity = Number(form.quantity || 0)
  const saleTotal = unitPrice * quantity

  const totalRevenue = sales.reduce(
    (total, sale) => total + Number(sale.total || 0),
    0
  )

  const totalItemsSold = sales.reduce(
    (total, sale) => total + Number(sale.quantity || 0),
    0
  )

  const filteredSales = useMemo(() => {
    const keyword = search.toLowerCase().trim()

    return sales.filter((sale) =>
      [sale.id, sale.productName, sale.customer].some((value) =>
        String(value || '').toLowerCase().includes(keyword)
      )
    )
  }, [sales, search])

  const openAddModal = () => {
    setEditingSale(null)
    setForm({
      ...emptyForm,
      productId: products.length > 0 ? String(products[0].id) : '',
    })
    setError('')
    setShowModal(true)
  }

  const openEditModal = (sale) => {
    setEditingSale(sale)
    setForm({
      productId: String(sale.productId),
      customer: sale.customer || '',
      quantity: String(sale.quantity),
    })
    setError('')
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingSale(null)
    setForm(emptyForm)
    setError('')
  }

  // Update product stock in Supabase and in the React state
  const updateStock = async (productId, newQuantity) => {
    const { error } = await supabase
      .from('products')
      .update({ quantity: newQuantity })
      .eq('id', productId)

    if (error) throw error
  }

  // Add or edit a sale
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const product = products.find(
      (item) => String(item.id) === String(form.productId)
    )

    if (!product) {
      setError('Please select a valid product.')
      return
    }

    if (!form.customer.trim()) {
      setError('Please enter the customer name.')
      return
    }

    const saleQuantity = Number(form.quantity)

    if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
      setError('Quantity must be a positive whole number.')
      return
    }

    const oldProduct = editingSale
      ? products.find(
          (item) => String(item.id) === String(editingSale.productId)
        )
      : null

    if (editingSale && !oldProduct) {
      setError('The original product for this sale could not be found.')
      return
    }

    const availableStock =
      Number(product.quantity || 0) +
      (oldProduct && String(oldProduct.id) === String(product.id)
        ? Number(editingSale.quantity || 0)
        : 0)

    if (saleQuantity > availableStock) {
      setError(`Only ${availableStock} units are available in stock.`)
      return
    }

    if (!Number.isFinite(Number(product.price)) || Number(product.price) <= 0) {
      setError('The selected product has an invalid price.')
      return
    }

    const stockChanges = []

    if (
      editingSale &&
      String(oldProduct.id) === String(product.id)
    ) {
      stockChanges.push({
        productId: product.id,
        oldQuantity: Number(product.quantity || 0),
        newQuantity:
          Number(product.quantity || 0) +
          Number(editingSale.quantity || 0) -
          saleQuantity,
      })
    } else {
      if (editingSale && oldProduct) {
        stockChanges.push({
          productId: oldProduct.id,
          oldQuantity: Number(oldProduct.quantity || 0),
          newQuantity:
            Number(oldProduct.quantity || 0) +
            Number(editingSale.quantity || 0),
        })
      }

      stockChanges.push({
        productId: product.id,
        oldQuantity: Number(product.quantity || 0),
        newQuantity: Number(product.quantity || 0) - saleQuantity,
      })
    }

    const saleData = {
      product_id: product.id,
      product_name: product.name,
      customer_name: form.customer.trim(),
      quantity: saleQuantity,
      unit_price: Number(product.price),
      ...(editingSale ? {} : { date: new Date().toISOString() }),
    }

    setIsSaving(true)

    const successfullyUpdated = []

    try {
      // Update stock in the database first
      for (const change of stockChanges) {
        await updateStock(change.productId, change.newQuantity)
        successfullyUpdated.push(change)
      }

      // Save the sale record
      let savedSale

      if (editingSale) {
        const { data, error: updateError } = await supabase
          .from('sales')
          .update(saleData)
          .eq('id', editingSale.id)
          .select()
          .single()

        if (updateError) throw updateError
        savedSale = data
      } else {
        const { data, error: insertError } = await supabase
          .from('sales')
          .insert([saleData])
          .select()
          .single()

        if (insertError) throw insertError
        savedSale = data
      }

      // Update product quantities in the UI
      setProducts((previousProducts) =>
        previousProducts.map((item) => {
          const change = stockChanges.find(
            (stock) => String(stock.productId) === String(item.id)
          )

          return change
            ? { ...item, quantity: change.newQuantity }
            : item
        })
      )

      const mappedSale = {
        id: savedSale.id,
        productId: savedSale.product_id,
        productName: savedSale.product_name,
        customer: savedSale.customer_name || '',
        quantity: Number(savedSale.quantity),
        unitPrice: Number(savedSale.unit_price),
        total: Number(savedSale.total),
        date: savedSale.date,
      }

      if (editingSale) {
        setSales((previousSales) =>
          previousSales.map((sale) =>
            sale.id === editingSale.id ? mappedSale : sale
          )
        )
      } else {
        setSales((previousSales) => [mappedSale, ...previousSales])
      }

      closeModal()
    } catch (err) {
      console.error('Sale save error:', err.message)

      // Try to restore stock if saving the sale failed
      for (const change of successfullyUpdated.reverse()) {
        try {
          await updateStock(change.productId, change.oldQuantity)
        } catch (rollbackError) {
          console.error('Stock rollback error:', rollbackError.message)
        }
      }

      setError(err.message || 'Could not save the sale.')
    } finally {
      setIsSaving(false)
    }
  }

  // Delete sale and restore product stock
  const handleDelete = async (sale) => {
    const confirmed = window.confirm(
      `Delete this sale of ${sale.productName}? The stock quantity will be restored.`
    )

    if (!confirmed) return

    const product = products.find(
      (item) => String(item.id) === String(sale.productId)
    )

    if (!product) {
      alert('The product for this sale could not be found.')
      return
    }

    const oldQuantity = Number(product.quantity || 0)
    const restoredQuantity = oldQuantity + Number(sale.quantity || 0)

    try {
      await updateStock(product.id, restoredQuantity)

      const { error: deleteError } = await supabase
        .from('sales')
        .delete()
        .eq('id', sale.id)

      if (deleteError) {
        // Restore the original stock if deleting the sale fails
        await updateStock(product.id, oldQuantity)
        throw deleteError
      }

      setProducts((previousProducts) =>
        previousProducts.map((item) =>
          String(item.id) === String(product.id)
            ? { ...item, quantity: restoredQuantity }
            : item
        )
      )

      setSales((previousSales) =>
        previousSales.filter((item) => item.id !== sale.id)
      )
    } catch (err) {
      console.error('Sale delete error:', err.message)
      alert(`Could not delete sale: ${err.message}`)
    }
  }

  const stats = [
    {
      title: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      description: 'Revenue from recorded sales',
      icon: DollarSign,
      color: '#16a34a',
      background: '#f0fdf4',
    },
    {
      title: 'Items Sold',
      value: totalItemsSold.toLocaleString(),
      description: 'Total units sold',
      icon: Package,
      color: '#2563eb',
      background: '#eff6ff',
    },
    {
      title: 'Transactions',
      value: sales.length.toLocaleString(),
      description: 'Recorded sales transactions',
      icon: Receipt,
      color: '#9333ea',
      background: '#faf5ff',
    },
  ]

  return (
    <div className="sf-sales-page">
      <style>{`
        .sf-sales-page {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          background: #f8fafc;
          color: #1e293b;
          box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-sales-page * {
          box-sizing: border-box;
        }

        .sf-sales-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }

        .sf-sales-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.6px;
          color: #0f172a;
          margin: 0;
        }

        .sf-sales-subtitle {
          margin-top: 7px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
        }

        .sf-sales-primary-button {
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

        .sf-sales-primary-button:hover {
          background: #1d4ed8;
        }

        .sf-sales-primary-button:disabled {
          background: #cbd5e1;
          border-color: #cbd5e1;
          cursor: not-allowed;
        }

        .sf-sales-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-sales-stat {
          min-width: 0;
          padding: 22px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .sf-sales-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
        }

        .sf-sales-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .sf-sales-stat-label {
          color: #64748b;
          font-size: 14px;
          font-weight: 500;
        }

        .sf-sales-stat-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 11px;
        }

        .sf-sales-stat-value {
          margin-top: 19px;
          color: #0f172a;
          font-size: 25px;
          font-weight: 700;
          letter-spacing: -0.5px;
          overflow-wrap: anywhere;
        }

        .sf-sales-stat-description {
          margin-top: 7px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-sales-panel {
          overflow: hidden;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-sales-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 22px 23px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-sales-section-title {
          margin: 0;
          color: #1e293b;
          font-size: 16px;
          font-weight: 700;
        }

        .sf-sales-section-description {
          margin-top: 5px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-sales-search {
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

        .sf-sales-search:focus-within {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .sf-sales-search input {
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

        .sf-sales-search input:focus {
          border: 0;
          box-shadow: none;
        }

        .sf-sales-search input::placeholder {
          color: #94a3b8;
        }

        .sf-sales-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .sf-sales-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .sf-sales-table thead {
          background: #f8fafc;
        }

        .sf-sales-table th {
          padding: 15px 18px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-sales-table td {
          padding: 16px 18px;
          color: #475569;
          font-size: 13px;
          border-bottom: 1px solid #f1f5f9;
        }

        .sf-sales-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .sf-sales-table tbody tr:hover {
          background: #f8fafc;
        }

        .sf-sales-id {
          color: #1e293b !important;
          font-weight: 600;
        }

        .sf-sales-total {
          color: #1e293b !important;
          font-weight: 600;
        }

        .sf-sales-action {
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

        .sf-sales-action:hover {
          background: #f1f5f9;
        }

        .sf-sales-empty {
          padding: 45px 20px !important;
          text-align: center;
          color: #94a3b8 !important;
        }

        @media (max-width: 1100px) {
          .sf-sales-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .sf-sales-page {
            padding: 22px;
          }

          .sf-sales-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-sales-search {
            width: 100%;
          }
        }

        @media (max-width: 520px) {
          .sf-sales-page {
            padding: 16px;
          }

          .sf-sales-header {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-sales-title {
            font-size: 24px;
          }

          .sf-sales-stats {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .sf-sales-stat {
            padding: 18px;
          }

          .sf-sales-toolbar {
            padding: 17px;
          }
        }
      `}</style>

      {/* Page Header */}
      <header className="sf-sales-header">
        <div>
          <h1 className="sf-sales-title">Sales</h1>
          <p className="sf-sales-subtitle">
            Manage sales transactions and track your revenue.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          disabled={products.length === 0 || isLoading}
          className="sf-sales-primary-button"
        >
          <Plus size={19} />
          Record Sale
        </button>
      </header>

      {/* Summary Cards */}
      <section className="sf-sales-stats">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="sf-sales-stat" key={stat.title}>
              <div className="sf-sales-stat-top">
                <span className="sf-sales-stat-label">
                  {stat.title}
                </span>

                <div
                  className="sf-sales-stat-icon"
                  style={{
                    color: stat.color,
                    background: stat.background,
                  }}
                >
                  <Icon size={21} />
                </div>
              </div>

              <div className="sf-sales-stat-value">
                {stat.value}
              </div>

              <p className="sf-sales-stat-description">
                {stat.description}
              </p>
            </div>
          )
        })}
      </section>

      {/* Sales Table */}
      <section className="sf-sales-panel">
        <div className="sf-sales-toolbar">
          <div>
            <h2 className="sf-sales-section-title">
              Sales Transactions
            </h2>
            <p className="sf-sales-section-description">
              {isLoading
                ? 'Loading sales...'
                : `${filteredSales.length} transactions found`}
            </p>
          </div>

          <div className="sf-sales-search">
            <Search size={19} className="flex-none text-slate-400" />

            <input
              type="text"
              aria-label="Search sales"
              placeholder="Search sales..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="flex-none text-slate-400 hover:text-slate-700"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        {loadError && (
          <p className="p-4 text-sm text-red-600">
            Could not load sales: {loadError}
          </p>
        )}

        <div className="sf-sales-table-wrap">
          <table className="sf-sales-table">
            <thead>
              <tr>
                <th>Sale ID</th>
                <th>Product</th>
                <th>Customer</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="8" className="sf-sales-empty">
                    Loading sales...
                  </td>
                </tr>
              ) : filteredSales.length > 0 ? (
                filteredSales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="sf-sales-id">
                      #{String(sale.id).slice(-6)}
                    </td>

                    <td>{sale.productName}</td>
                    <td>{sale.customer}</td>
                    <td>{sale.quantity}</td>
                    <td>{formatCurrency(sale.unitPrice)}</td>

                    <td className="sf-sales-total">
                      {formatCurrency(sale.total)}
                    </td>

                    <td>
                      {new Date(sale.date).toLocaleDateString('en-LK')}
                    </td>

                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(sale)}
                          className="sf-sales-action text-blue-600"
                          title="Edit sale"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(sale)}
                          className="sf-sales-action text-red-600"
                          title="Delete sale"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="sf-sales-empty">
                    {search
                      ? 'No sales match your search.'
                      : 'No sales recorded yet. Record your first sale to get started.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Sale Modal */}
      {showModal && (
        <div
          className="sf-modal-backdrop"
          onClick={closeModal}
        >
          <div
            className="sf-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sf-modal-content">
              <div className="sf-modal-header">
                <div>
                  <h2 className="sf-modal-title">
                    {editingSale ? 'Edit Sale' : 'Record New Sale'}
                  </h2>

                  <p className="sf-modal-description">
                    Enter the sale details below.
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
                    <label htmlFor="sale-product">
                      Select Product
                    </label>

                    <select
                      id="sale-product"
                      value={form.productId}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          productId: e.target.value,
                        })
                      }
                      required
                      className="w-full h-12 px-4 border border-slate-300 rounded-lg bg-white text-sm outline-none focus:border-blue-500"
                    >
                      {products.map((product) => (
                        <option
                          key={product.id}
                          value={String(product.id)}
                        >
                          {product.name} — Stock: {Number(product.quantity || 0)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="sale-customer">
                      Customer Name
                    </label>

                    <input
                      id="sale-customer"
                      type="text"
                      placeholder="Enter customer name"
                      value={form.customer}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          customer: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="sale-quantity">
                      Quantity
                    </label>

                    <input
                      id="sale-quantity"
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Enter quantity"
                      value={form.quantity}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          quantity: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Available stock</span>

                      <span className="font-semibold">
                        {selectedProduct
                          ? Number(selectedProduct.quantity || 0) +
                            (editingSale &&
                            String(editingSale.productId) === String(selectedProduct.id)
                              ? Number(editingSale.quantity || 0)
                              : 0)
                          : 0}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Unit price</span>

                      <span className="font-semibold">
                        {formatCurrency(unitPrice)}
                      </span>
                    </div>

                    <div className="flex justify-between text-base font-bold text-slate-800 pt-2 border-t border-slate-200">
                      <span>Sale Total</span>
                      <span>{formatCurrency(saleTotal)}</span>
                    </div>
                  </div>

                  {error && (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                      {error}
                    </p>
                  )}
                </div>

                <div className="sf-form-actions">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSaving}
                    className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={products.length === 0 || isSaving}
                    className="bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-300"
                  >
                    {isSaving
                      ? 'Saving...'
                      : editingSale
                        ? 'Update Sale'
                        : 'Save Sale'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sales