
import { useEffect, useState } from 'react'
import {
  Settings as SettingsIcon,
  Store,
  Bell,
  Save,
  RotateCcw,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const defaultSettings = {
  storeName: 'StockFlow Store',
  ownerName: '',
  email: '',
  phone: '',
  lowStockLimit: '10',
  notifications: true,
}

function Settings() {
  const [settings, setSettings] = useState(defaultSettings)
  const [settingsId, setSettingsId] = useState(null)
  const [saved, setSaved] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  // Load settings from Supabase
  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true)
      setError('')

      try {
        const { data, error } = await supabase
          .from('settings')
          .select('*')
          .order('id', { ascending: true })
          .limit(1)

        if (error) throw error

        if (data && data.length > 0) {
          const row = data[0]

          setSettingsId(row.id)
          setSettings({
            storeName: row.store_name || 'StockFlow Store',
            ownerName: row.owner_name || '',
            email: row.email || '',
            phone: row.phone || '',
            lowStockLimit: String(row.low_stock_limit ?? 10),
            notifications: row.notifications ?? true,
          })
        } else {
          // Create default settings if the table is empty
          const { data: newRow, error: insertError } = await supabase
            .from('settings')
            .insert([{
              store_name: defaultSettings.storeName,
              owner_name: defaultSettings.ownerName,
              email: defaultSettings.email,
              phone: defaultSettings.phone,
              low_stock_limit: Number(defaultSettings.lowStockLimit),
              notifications: defaultSettings.notifications,
            }])
            .select()
            .single()

          if (insertError) throw insertError

          setSettingsId(newRow.id)
          setSettings(defaultSettings)
        }
      } catch (err) {
        console.error('Settings loading error:', err.message)
        setError(err.message || 'Could not load settings.')
      } finally {
        setIsLoading(false)
      }
    }

    loadSettings()
  }, [])

  // Handle input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setSettings((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))

    setSaved(false)
    setError('')
  }

  // Save settings to Supabase
  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)

    const limit = Number(settings.lowStockLimit)

    if (!Number.isInteger(limit) || limit < 1) {
      setError('Low stock limit must be a positive whole number.')
      return
    }

    if (!settings.storeName.trim()) {
      setError('Please enter a store name.')
      return
    }

    const settingsData = {
      store_name: settings.storeName.trim(),
      owner_name: settings.ownerName.trim(),
      email: settings.email.trim(),
      phone: settings.phone.trim(),
      low_stock_limit: limit,
      notifications: settings.notifications,
      updated_at: new Date().toISOString(),
    }

    setIsSaving(true)

    try {
      if (settingsId !== null) {
        const { error } = await supabase
          .from('settings')
          .update(settingsData)
          .eq('id', settingsId)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('settings')
          .insert([settingsData])
          .select()
          .single()

        if (error) throw error

        setSettingsId(data.id)
      }

      setSaved(true)
    } catch (err) {
      console.error('Settings save error:', err.message)
      setError(err.message || 'Could not save settings.')
    } finally {
      setIsSaving(false)
    }
  }

  // Reset settings in Supabase
  const handleReset = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to reset all settings to their defaults?'
    )

    if (!confirmed) return

    setError('')
    setSaved(false)
    setIsSaving(true)

    const resetData = {
      store_name: defaultSettings.storeName,
      owner_name: defaultSettings.ownerName,
      email: defaultSettings.email,
      phone: defaultSettings.phone,
      low_stock_limit: Number(defaultSettings.lowStockLimit),
      notifications: defaultSettings.notifications,
      updated_at: new Date().toISOString(),
    }

    try {
      if (settingsId !== null) {
        const { error } = await supabase
          .from('settings')
          .update(resetData)
          .eq('id', settingsId)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('settings')
          .insert([resetData])
          .select()
          .single()

        if (error) throw error

        setSettingsId(data.id)
      }

      setSettings({ ...defaultSettings })
      setSaved(true)
    } catch (err) {
      console.error('Settings reset error:', err.message)
      setError(err.message || 'Could not reset settings.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="sf-settings-page">
      <style>{`
        .sf-settings-page {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          box-sizing: border-box;
          background: #f8fafc;
          color: #1e293b;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-settings-header {
          margin-bottom: 30px;
        }

        .sf-settings-title {
          margin: 0 0 8px;
          color: #0f172a;
          font-size: 28px;
          font-weight: 700;
        }

        .sf-settings-subtitle {
          margin: 0;
          color: #64748b;
          font-size: 14px;
        }

        .sf-settings-card {
          max-width: 850px;
          margin-bottom: 22px;
          overflow: hidden;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-settings-card-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 21px 23px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-settings-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #eff6ff;
          color: #2563eb;
        }

        .sf-settings-section-title {
          margin: 0 0 5px;
          color: #0f172a;
          font-size: 16px;
          font-weight: 700;
        }

        .sf-settings-section-description {
          margin: 0;
          color: #64748b;
          font-size: 13px;
        }

        .sf-settings-card-body {
          padding: 23px;
        }

        .sf-settings-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }

        .sf-settings-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .sf-settings-field label {
          color: #334155;
          font-size: 13px;
          font-weight: 600;
        }

        .sf-settings-field input {
          width: 100%;
          height: 44px;
          padding: 0 13px;
          box-sizing: border-box;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          outline: none;
          color: #1e293b;
          font-size: 14px;
          background: white;
        }

        .sf-settings-field input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .sf-settings-checkbox {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #334155;
          font-size: 14px;
        }

        .sf-settings-checkbox input {
          width: 17px;
          height: 17px;
          accent-color: #2563eb;
          cursor: pointer;
        }

        .sf-settings-checkbox label {
          cursor: pointer;
        }

        .sf-settings-actions {
          max-width: 850px;
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 12px;
          margin-top: 25px;
        }

        .sf-settings-button {
          min-height: 44px;
          padding: 0 20px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: none;
          border-radius: 9px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
        }

        .sf-settings-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .sf-settings-reset {
          background: white;
          color: #475569;
          border: 1px solid #e2e8f0;
        }

        .sf-settings-save {
          background: #2563eb;
          color: white;
        }

        .sf-settings-save:hover {
          background: #1d4ed8;
        }

        .sf-settings-message {
          max-width: 850px;
          margin-top: 15px;
          color: #15803d;
          font-size: 13px;
          text-align: right;
        }

        .sf-settings-error {
          max-width: 850px;
          margin-top: 15px;
          color: #dc2626;
          font-size: 13px;
        }

        .sf-settings-loading {
          max-width: 850px;
          margin-bottom: 15px;
          color: #2563eb;
          font-size: 13px;
        }

        @media (max-width: 760px) {
          .sf-settings-page {
            padding: 22px;
          }

          .sf-settings-fields {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 520px) {
          .sf-settings-page {
            padding: 16px;
          }

          .sf-settings-title {
            font-size: 24px;
          }

          .sf-settings-card-body {
            padding: 17px;
          }

          .sf-settings-actions {
            flex-direction: column-reverse;
          }

          .sf-settings-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="sf-settings-header">
        <h1 className="sf-settings-title">Settings</h1>
        <p className="sf-settings-subtitle">
          Manage your store information and application preferences.
        </p>
      </div>

      {isLoading && (
        <p className="sf-settings-loading">
          Loading settings from Supabase...
        </p>
      )}

      <form onSubmit={handleSave}>
        {/* Store Information */}
        <section className="sf-settings-card">
          <div className="sf-settings-card-header">
            <div className="sf-settings-icon">
              <Store size={21} />
            </div>

            <div>
              <h2 className="sf-settings-section-title">
                Store Information
              </h2>
              <p className="sf-settings-section-description">
                Configure your store details.
              </p>
            </div>
          </div>

          <div className="sf-settings-card-body">
            <div className="sf-settings-fields">
              <div className="sf-settings-field">
                <label htmlFor="storeName">Store Name</label>
                <input
                  id="storeName"
                  name="storeName"
                  value={settings.storeName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="sf-settings-field">
                <label htmlFor="ownerName">Owner Name</label>
                <input
                  id="ownerName"
                  name="ownerName"
                  value={settings.ownerName}
                  onChange={handleChange}
                  placeholder="Enter owner name"
                />
              </div>

              <div className="sf-settings-field">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={settings.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                />
              </div>

              <div className="sf-settings-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={settings.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Inventory Preferences */}
        <section className="sf-settings-card">
          <div className="sf-settings-card-header">
            <div className="sf-settings-icon">
              <SettingsIcon size={21} />
            </div>

            <div>
              <h2 className="sf-settings-section-title">
                Inventory Preferences
              </h2>
              <p className="sf-settings-section-description">
                Configure stock alert preferences.
              </p>
            </div>
          </div>

          <div className="sf-settings-card-body">
            <div className="sf-settings-fields">
              <div className="sf-settings-field">
                <label htmlFor="lowStockLimit">
                  Low Stock Alert Limit
                </label>
                <input
                  id="lowStockLimit"
                  name="lowStockLimit"
                  type="number"
                  min="1"
                  step="1"
                  value={settings.lowStockLimit}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section className="sf-settings-card">
          <div className="sf-settings-card-header">
            <div className="sf-settings-icon">
              <Bell size={21} />
            </div>

            <div>
              <h2 className="sf-settings-section-title">
                Notifications
              </h2>
              <p className="sf-settings-section-description">
                Manage application notification preferences.
              </p>
            </div>
          </div>

          <div className="sf-settings-card-body">
            <div className="sf-settings-checkbox">
              <input
                id="notifications"
                type="checkbox"
                name="notifications"
                checked={settings.notifications}
                onChange={handleChange}
              />

              <label htmlFor="notifications">
                Enable low-stock notifications
              </label>
            </div>
          </div>
        </section>

        {/* Error Message */}
        {error && (
          <p className="sf-settings-error" role="alert">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="sf-settings-actions">
          <button
            type="button"
            className="sf-settings-button sf-settings-reset"
            onClick={handleReset}
            disabled={isSaving || isLoading}
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="submit"
            className="sf-settings-button sf-settings-save"
            disabled={isSaving || isLoading}
          >
            <Save size={16} />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {saved && (
          <p className="sf-settings-message" role="status">
            Settings saved successfully!
          </p>
        )}
      </form>
    </div>
  )
}

export default Settings
