
import { useEffect, useState } from 'react'
import {
  Package,
  DollarSign,
  AlertTriangle,
  Tags,
  Activity,
  Boxes,
  ArrowUpRight,
  ClipboardList,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function Dashboard({ products = [], sales = [] }) {
  const [categoryCount, setCategoryCount] = useState(0)
  const [lowStockLimit, setLowStockLimit] = useState(10)

  // Load category count and low-stock setting from Supabase
  useEffect(() => {
    async function loadDashboardData() {
      const [categoryResult, settingsResult] = await Promise.all([
        supabase
          .from('categories')
          .select('id', { count: 'exact', head: true }),

        supabase
          .from('settings')
          .select('low_stock_limit')
          .order('id', { ascending: true })
          .limit(1)
          .maybeSingle(),
      ])

      if (categoryResult.error) {
        console.error(
          'Category loading error:',
          categoryResult.error.message
        )
      } else {
        setCategoryCount(categoryResult.count || 0)
      }

      if (settingsResult.error) {
        console.error(
          'Settings loading error:',
          settingsResult.error.message
        )
      } else if (settingsResult.data) {
        setLowStockLimit(
          Number(settingsResult.data.low_stock_limit ?? 10)
        )
      }
    }

    loadDashboardData()
  }, [])

  // Format currency
  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  // Calculate dashboard statistics
  const totalProducts = products.length

  const stockValue = products.reduce(
    (total, product) =>
      total +
      Number(product.price || 0) *
        Number(product.quantity || 0),
    0
  )

  const lowStockProducts = products.filter(
    (product) =>
      Number(product.quantity || 0) <= lowStockLimit
  )

  const recentSales = [...sales]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5)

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
      description: 'Total inventory value',
      icon: DollarSign,
      color: '#16a34a',
      background: '#f0fdf4',
    },
    {
      title: 'Low Stock Items',
      value: lowStockProducts.length.toLocaleString(),
      description: 'Items need restocking',
      icon: AlertTriangle,
      color: '#ea580c',
      background: '#fff7ed',
    },
    {
      title: 'Categories',
      value: categoryCount.toLocaleString(),
      description: 'Product categories',
      icon: Tags,
      color: '#9333ea',
      background: '#faf5ff',
    },
  ]

  return (
    <div className="sf-dashboard">
      <style>{`
        .sf-dashboard {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          background: #f8fafc;
          color: #1e293b;
          box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-dashboard * {
          box-sizing: border-box;
        }

        .sf-dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }

        .sf-dashboard-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.6px;
          color: #0f172a;
          margin: 0;
        }

        .sf-dashboard-subtitle {
          margin-top: 7px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
        }

        .sf-dashboard-date {
          color: #64748b;
          font-size: 13px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          padding: 10px 14px;
          white-space: nowrap;
        }

        .sf-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-stat-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 22px;
          min-width: 0;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .sf-stat-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
        }

        .sf-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .sf-stat-label {
          color: #64748b;
          font-size: 14px;
          font-weight: 500;
        }

        .sf-stat-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
          flex-shrink: 0;
        }

        .sf-stat-value {
          margin-top: 19px;
          font-size: 27px;
          font-weight: 700;
          letter-spacing: -0.7px;
          color: #0f172a;
          overflow-wrap: anywhere;
        }

        .sf-stat-description {
          margin-top: 7px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-dashboard-panels {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 22px;
        }

        .sf-dashboard-panel {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 23px;
          min-width: 0;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-panel-heading {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 22px;
        }

        .sf-panel-icon {
          width: 38px;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #f1f5f9;
          color: #475569;
        }

        .sf-panel-title {
          font-size: 16px;
          font-weight: 700;
          color: #1e293b;
          margin: 0;
        }

        .sf-panel-description {
          margin-top: 4px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-empty-state {
          min-height: 190px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          padding: 24px;
          border: 1px dashed #cbd5e1;
          border-radius: 11px;
          background: #fafcff;
        }

        .sf-empty-icon {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #eff6ff;
          color: #3b82f6;
          margin-bottom: 13px;
        }

        .sf-empty-title {
          font-size: 14px;
          font-weight: 600;
          color: #334155;
        }

        .sf-empty-description {
          max-width: 260px;
          margin-top: 6px;
          color: #94a3b8;
          font-size: 12px;
          line-height: 1.6;
        }

        .sf-dashboard-footer {
          margin-top: 25px;
          padding: 15px 0;
          border-top: 1px solid #e2e8f0;
          color: #94a3b8;
          font-size: 12px;
          text-align: center;
        }

        @media (max-width: 1100px) {
          .sf-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .sf-dashboard {
            padding: 22px;
          }

          .sf-dashboard-panels {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 520px) {
          .sf-dashboard {
            padding: 16px;
          }

          .sf-dashboard-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .sf-dashboard-title {
            font-size: 24px;
          }

          .sf-stats-grid {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .sf-stat-card {
            padding: 18px;
          }

          .sf-dashboard-panel {
            padding: 17px;
          }
        }
      `}</style>

      {/* Header */}
      <header className="sf-dashboard-header">
        <div>
          <h1 className="sf-dashboard-title">Dashboard</h1>
          <p className="sf-dashboard-subtitle">
            Welcome back! Here's your inventory overview.
          </p>
        </div>

        <div className="sf-dashboard-date">
          Inventory Overview
        </div>
      </header>

      {/* Statistics */}
      <section className="sf-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="sf-stat-card" key={stat.title}>
              <div className="sf-stat-top">
                <span className="sf-stat-label">
                  {stat.title}
                </span>

                <div
                  className="sf-stat-icon"
                  style={{
                    color: stat.color,
                    background: stat.background,
                  }}
                >
                  <Icon size={22} />
                </div>
              </div>

              <div className="sf-stat-value">
                {stat.value}
              </div>

              <p className="sf-stat-description">
                {stat.description}
              </p>
            </div>
          )
        })}
      </section>

      {/* Dashboard Panels */}
      <section className="sf-dashboard-panels">

        {/* Recent Activity */}
        <div className="sf-dashboard-panel">
          <div className="sf-panel-heading">
            <div className="sf-panel-icon">
              <Activity size={20} />
            </div>

            <div>
              <h2 className="sf-panel-title">
                Recent Activity
              </h2>
              <p className="sf-panel-description">
                Latest sales transactions
              </p>
            </div>
          </div>

          {recentSales.length > 0 ? (
            <div>
              {recentSales.map((sale) => (
                <div
                  key={sale.id}
                  style={{
                    padding: '14px 0',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#334155',
                      }}
                    >
                      {sale.productName || 'Unknown Product'}
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: '#94a3b8',
                        marginTop: '5px',
                      }}
                    >
                      {sale.customer || 'Walk-in Customer'} ·{' '}
                      {sale.quantity} units
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#16a34a',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatCurrency(sale.total)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="sf-empty-state">
              <div className="sf-empty-icon">
                <ClipboardList size={23} />
              </div>

              <div className="sf-empty-title">
                No recent activity
              </div>

              <p className="sf-empty-description">
                Your latest sales transactions will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Inventory Summary */}
        <div className="sf-dashboard-panel">
          <div className="sf-panel-heading">
            <div className="sf-panel-icon">
              <Boxes size={20} />
            </div>

            <div>
              <h2 className="sf-panel-title">
                Inventory Summary
              </h2>
              <p className="sf-panel-description">
                Products that need restocking
              </p>
            </div>
          </div>

          {lowStockProducts.length > 0 ? (
            <div>
              {lowStockProducts.slice(0, 5).map((product) => (
                <div
                  key={product.id}
                  style={{
                    padding: '14px 0',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#334155',
                      }}
                    >
                      {product.name}
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: '#94a3b8',
                        marginTop: '5px',
                      }}
                    >
                      {product.sku}
                    </div>
                  </div>

                  <div
                    style={{
                      color: '#ea580c',
                      fontSize: '13px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {product.quantity} left
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="sf-empty-state">
              <div className="sf-empty-icon">
                <ArrowUpRight size={23} />
              </div>

              <div className="sf-empty-title">
                Inventory looks good!
              </div>

              <p className="sf-empty-description">
                No products currently need restocking.
              </p>
            </div>
          )}
        </div>
      </section>

      <footer className="sf-dashboard-footer">
        StockFlow Inventory Management System
      </footer>
    </div>
  )
}

export default Dashboard
