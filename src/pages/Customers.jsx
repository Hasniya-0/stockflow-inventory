
import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserPlus,
  Search,
  Pencil,
  Trash2,
  X,
  Mail,
  Phone,
  MapPin,
  UserCheck,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  address: '',
}

function Customers({ customers = [], setCustomers = () => {} }) {
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Load customers from Supabase
  useEffect(() => {
    async function fetchCustomers() {
      setIsLoading(true)
      setLoadError('')

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('id', { ascending: true })

      if (error) {
        console.error('Customer loading error:', error.message)
        setLoadError(error.message)
      } else {
        setCustomers(
          (data || []).map((customer) => ({
            id: customer.id,
            name: customer.name || '',
            phone: customer.phone || '',
            email: customer.email || '',
            address: customer.address || '',
          }))
        )
      }

      setIsLoading(false)
    }

    fetchCustomers()
  }, [setCustomers])

  const filteredCustomers = useMemo(() => {
    const searchValue = search.toLowerCase().trim()

    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone,
        customer.email,
        customer.address,
      ]
        .join(' ')
        .toLowerCase()
        .includes(searchValue)
    )
  }, [customers, search])

  const customersWithEmail = customers.filter(
    (customer) => customer.email?.trim()
  ).length

  const customersWithPhone = customers.filter(
    (customer) => customer.phone?.trim()
  ).length

  const openAddModal = () => {
    setEditingCustomer(null)
    setForm(emptyForm)
    setError('')
    setShowModal(true)
  }

  const openEditModal = (customer) => {
    setEditingCustomer(customer)
    setForm({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
    })
    setError('')
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingCustomer(null)
    setForm(emptyForm)
    setError('')
  }

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  // Add or update customer in Supabase
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const name = form.name.trim()
    const phone = form.phone.trim()
    const email = form.email.trim()
    const address = form.address.trim()

    if (!name || !phone) {
      setError('Customer name and phone number are required.')
      return
    }

    if (!/^[0-9+\-\s()]{7,15}$/.test(phone)) {
      setError('Please enter a valid phone number.')
      return
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    const duplicatePhone = customers.some(
      (customer) =>
        (customer.phone || '').replace(/\s/g, '') ===
          phone.replace(/\s/g, '') &&
        customer.id !== editingCustomer?.id
    )

    if (duplicatePhone) {
      setError('A customer with this phone number already exists.')
      return
    }

    const customerData = {
      name,
      phone,
      email,
      address,
    }

    setIsSaving(true)

    try {
      if (editingCustomer) {
        const { data, error: updateError } = await supabase
          .from('customers')
          .update(customerData)
          .eq('id', editingCustomer.id)
          .select()
          .single()

        if (updateError) throw updateError

        setCustomers((previous) =>
          previous.map((customer) =>
            customer.id === editingCustomer.id
              ? {
                  id: data.id,
                  name: data.name,
                  phone: data.phone || '',
                  email: data.email || '',
                  address: data.address || '',
                }
              : customer
          )
        )
      } else {
        const { data, error: insertError } = await supabase
          .from('customers')
          .insert([customerData])
          .select()
          .single()

        if (insertError) throw insertError

        setCustomers((previous) => [
          ...previous,
          {
            id: data.id,
            name: data.name,
            phone: data.phone || '',
            email: data.email || '',
            address: data.address || '',
          },
        ])
      }

      closeModal()
    } catch (err) {
      console.error('Customer save error:', err.message)
      setError(err.message || 'Could not save customer.')
    } finally {
      setIsSaving(false)
    }
  }

  // Delete customer from Supabase
  const handleDelete = async (customer) => {
    if (
      !window.confirm(
        `Are you sure you want to delete ${customer.name}?`
      )
    ) {
      return
    }

    const { error: deleteError } = await supabase
      .from('customers')
      .delete()
      .eq('id', customer.id)

    if (deleteError) {
      console.error('Customer delete error:', deleteError.message)
      alert(`Could not delete customer: ${deleteError.message}`)
      return
    }

    setCustomers((previous) =>
      previous.filter((item) => item.id !== customer.id)
    )
  }

  const stats = [
    {
      title: 'Total Customers',
      value: customers.length.toLocaleString(),
      description: 'Registered customers',
      icon: Users,
      color: '#2563eb',
      background: '#eff6ff',
    },
    {
      title: 'Customers with Email',
      value: customersWithEmail.toLocaleString(),
      description: 'Email addresses recorded',
      icon: Mail,
      color: '#16a34a',
      background: '#f0fdf4',
    },
    {
      title: 'Contact Details',
      value: customersWithPhone.toLocaleString(),
      description: 'Customers with phone numbers',
      icon: UserCheck,
      color: '#9333ea',
      background: '#faf5ff',
    },
  ]

  return (
    <div className="sf-customers-page">
      <style>{`
        .sf-customers-page {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          background: #f8fafc;
          color: #1e293b;
          box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-customers-page * {
          box-sizing: border-box;
        }

        .sf-customers-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }

        .sf-customers-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.6px;
          color: #0f172a;
          margin: 0;
        }

        .sf-customers-subtitle {
          margin-top: 7px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
        }

        .sf-customers-primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 44px;
          width: 256px;
          flex-shrink: 0;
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

        .sf-customers-primary-button:hover {
          background: #1d4ed8;
        }

        .sf-customers-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-customer-stat {
          min-width: 0;
          padding: 22px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .sf-customer-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
        }

        .sf-customer-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .sf-customer-stat-label {
          color: #64748b;
          font-size: 14px;
          font-weight: 500;
        }

        .sf-customer-stat-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 11px;
        }

        .sf-customer-stat-value {
          margin-top: 19px;
          color: #0f172a;
          font-size: 25px;
          font-weight: 700;
          letter-spacing: -0.5px;
          overflow-wrap: anywhere;
        }

        .sf-customer-stat-description {
          margin-top: 7px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-customers-panel {
          overflow: hidden;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-customers-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 22px 23px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-customers-section-title {
          margin: 0;
          color: #1e293b;
          font-size: 16px;
          font-weight: 700;
        }

        .sf-customers-section-description {
          margin-top: 5px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-customers-search {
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

        .sf-customers-search:focus-within {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .sf-customers-search input {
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

        .sf-customers-search input:focus {
          border: 0;
          box-shadow: none;
        }

        .sf-customers-search input::placeholder {
          color: #94a3b8;
        }

        .sf-customers-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .sf-customers-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .sf-customers-table thead {
          background: #f8fafc;
        }

        .sf-customers-table th {
          padding: 15px 18px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-customers-table td {
          padding: 16px 18px;
          color: #475569;
          font-size: 13px;
          border-bottom: 1px solid #f1f5f9;
        }

        .sf-customers-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .sf-customers-table tbody tr:hover {
          background: #f8fafc;
        }

        .sf-customer-name {
          color: #1e293b !important;
          font-weight: 600;
        }

        .sf-customer-profile {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .sf-customer-avatar {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #eff6ff;
          color: #2563eb;
          font-size: 14px;
          font-weight: 700;
        }

        .sf-customer-detail {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .sf-customer-detail-icon {
          flex-shrink: 0;
          color: #94a3b8;
        }

        .sf-customer-action {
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

        .sf-customer-action:hover {
          background: #f1f5f9;
        }

        .sf-customers-empty {
          padding: 45px 20px !important;
          text-align: center;
          color: #94a3b8 !important;
        }

        .sf-customers-footer {
          padding: 15px 18px;
          color: #64748b;
          font-size: 12px;
          border-top: 1px solid #f1f5f9;
        }

        @media (max-width: 1100px) {
          .sf-customers-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .sf-customers-page {
            padding: 22px;
          }

          .sf-customers-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-customers-search {
            width: 100%;
          }
        }

        @media (max-width: 520px) {
          .sf-customers-page {
            padding: 16px;
          }

          .sf-customers-header {
            align-items: stretch;
            flex-direction: column;
          }

          .sf-customers-title {
            font-size: 24px;
          }

          .sf-customers-primary-button {
            width: 100%;
          }

          .sf-customers-stats {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .sf-customer-stat {
            padding: 18px;
          }

          .sf-customers-toolbar {
            padding: 17px;
          }
        }
      `}</style>

      {/* Page Header */}
      <header className="sf-customers-header">
        <div>
          <h1 className="sf-customers-title">Customers</h1>
          <p className="sf-customers-subtitle">
            Manage your customer information and contact details.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="sf-customers-primary-button"
        >
          <UserPlus size={19} />
          Add Customer
        </button>
      </header>

      {/* Summary Cards */}
      <section className="sf-customers-stats">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="sf-customer-stat" key={stat.title}>
              <div className="sf-customer-stat-top">
                <span className="sf-customer-stat-label">
                  {stat.title}
                </span>

                <div
                  className="sf-customer-stat-icon"
                  style={{
                    color: stat.color,
                    background: stat.background,
                  }}
                >
                  <Icon size={21} />
                </div>
              </div>

              <div className="sf-customer-stat-value">
                {stat.value}
              </div>

              <p className="sf-customer-stat-description">
                {stat.description}
              </p>
            </div>
          )
        })}
      </section>

      {/* Customers Table */}
      <section className="sf-customers-panel">
        <div className="sf-customers-toolbar">
          <div>
            <h2 className="sf-customers-section-title">
              All Customers
            </h2>
            <p className="sf-customers-section-description">
              {isLoading ? 'Loading customers...' : `${filteredCustomers.length} customers found`}
            </p>
          </div>

          <div className="sf-customers-search">
            <Search size={19} className="text-slate-400" />

            <input
              type="text"
              aria-label="Search customers"
              placeholder="Search customers..."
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
            Could not load customers: {loadError}
          </p>
        )}

        <div className="sf-customers-table-wrap">
          <table className="sf-customers-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone Number</th>
                <th>Email Address</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="sf-customers-empty">
                    Loading customers...
                  </td>
                </tr>
              ) : filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td className="sf-customer-name">
                    <div className="sf-customer-profile">
                      <div className="sf-customer-avatar">
                        {(customer.name || '?')
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <span>{customer.name}</span>
                    </div>
                  </td>

                  <td>
                    <div className="sf-customer-detail">
                      <Phone
                        size={15}
                        className="sf-customer-detail-icon"
                      />
                      {customer.phone || '—'}
                    </div>
                  </td>

                  <td>
                    <div className="sf-customer-detail">
                      <Mail
                        size={15}
                        className="sf-customer-detail-icon"
                      />
                      {customer.email || '—'}
                    </div>
                  </td>

                  <td>
                    <div className="sf-customer-detail">
                      <MapPin
                        size={15}
                        className="sf-customer-detail-icon"
                      />
                      {customer.address || '—'}
                    </div>
                  </td>

                  <td>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(customer)}
                        className="sf-customer-action text-blue-600"
                        title="Edit customer"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(customer)}
                        className="sf-customer-action text-red-600"
                        title="Delete customer"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!isLoading && filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan="5" className="sf-customers-empty">
                    {search
                      ? 'No customers match your search.'
                      : 'No customers available. Add your first customer to get started.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sf-customers-footer">
          Showing {isLoading ? 0 : filteredCustomers.length} of {customers.length} customers
        </div>
      </section>

      {/* Add / Edit Customer Modal */}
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
                    {editingCustomer
                      ? 'Edit Customer'
                      : 'Add New Customer'}
                  </h2>

                  <p className="sf-modal-description">
                    {editingCustomer
                      ? 'Update the customer information below.'
                      : 'Enter the customer details to add a new customer.'}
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
                    <label htmlFor="customer-name">
                      Customer Name *
                    </label>
                    <input
                      id="customer-name"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter customer name"
                      required
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="customer-phone">
                      Phone Number *
                    </label>
                    <input
                      id="customer-phone"
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                      required
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="customer-email">
                      Email Address
                    </label>
                    <input
                      id="customer-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Enter email address"
                    />
                  </div>

                  <div className="sf-form-group">
                    <label htmlFor="customer-address">
                      Address
                    </label>
                    <textarea
                      id="customer-address"
                      name="address"
                      rows="4"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="Enter customer address"
                    />
                  </div>
                </div>

                {error && (
                  <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="sf-form-actions">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSaving}
                    className="border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    {isSaving
                      ? 'Saving...'
                      : editingCustomer
                        ? 'Update Customer'
                        : 'Save Customer'}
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

export default Customers
