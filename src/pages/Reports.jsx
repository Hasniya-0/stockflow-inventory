
import { useMemo, useState } from 'react'
import {
  ShoppingCart,
  Package,
  AlertTriangle,
  CalendarDays,
  Trophy,
  Users,
  DollarSign,
} from 'lucide-react'

function Reports({ products = [], sales = [], customers = [] }) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const formatDate = (date) => {
    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return 'N/A'

    return parsedDate.toLocaleDateString('en-LK')
  }

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const saleDate = new Date(sale.date)

      if (Number.isNaN(saleDate.getTime())) return false

      if (startDate) {
        const start = new Date(`${startDate}T00:00:00`)
        if (saleDate < start) return false
      }

      if (endDate) {
        const end = new Date(`${endDate}T23:59:59.999`)
        if (saleDate > end) return false
      }

      return true
    })
  }, [sales, startDate, endDate])

  const totalRevenue = filteredSales.reduce(
    (total, sale) => total + Number(sale.total || 0),
    0
  )

  const totalItemsSold = filteredSales.reduce(
    (total, sale) => total + Number(sale.quantity || 0),
    0
  )

  const totalTransactions = filteredSales.length

  const averageSale =
    totalTransactions > 0 ? totalRevenue / totalTransactions : 0

  const lowStockProducts = products.filter(
    (product) => Number(product.quantity || 0) <= 10
  )

  const topProducts = useMemo(() => {
    const productTotals = {}

    filteredSales.forEach((sale) => {
      const name = sale.productName || 'Unknown Product'

      if (!productTotals[name]) {
        productTotals[name] = {
          name,
          quantity: 0,
          revenue: 0,
        }
      }

      productTotals[name].quantity += Number(sale.quantity || 0)
      productTotals[name].revenue += Number(sale.total || 0)
    })

    return Object.values(productTotals)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)
  }, [filteredSales])

  // Monthly revenue calculation
  const monthlySales = useMemo(() => {
    const now = new Date()

    const validDates = filteredSales
      .map((sale) => new Date(sale.date))
      .filter((date) => !Number.isNaN(date.getTime()))

    const firstDate = startDate
      ? new Date(`${startDate}T00:00:00`)
      : validDates.length > 0
        ? new Date(
            Math.min(...validDates.map((date) => date.getTime()))
          )
        : new Date(now.getFullYear(), now.getMonth() - 5, 1)

    const lastDate = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : validDates.length > 0
        ? new Date(
            Math.max(...validDates.map((date) => date.getTime()))
          )
        : now

    const firstMonth = new Date(
      firstDate.getFullYear(),
      firstDate.getMonth(),
      1
    )

    const lastMonth = new Date(
      lastDate.getFullYear(),
      lastDate.getMonth(),
      1
    )

    // Limit the chart to the latest 36 months.
    const monthCount =
      (lastMonth.getFullYear() - firstMonth.getFullYear()) * 12 +
      lastMonth.getMonth() -
      firstMonth.getMonth()

    const chartStart = new Date(firstMonth)

    if (monthCount > 35) {
      chartStart.setMonth(lastMonth.getMonth() - 35)
      chartStart.setFullYear(lastMonth.getFullYear())
    }

    const months = []
    const cursor = new Date(chartStart)

    // Build monthly chart data.
    for (let index = 0; index < 36 && cursor <= lastMonth; index += 1) {
      months.push({
        key: `${cursor.getFullYear()}-${cursor.getMonth()}`,
        label: cursor.toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
        revenue: 0,
      })

      cursor.setMonth(cursor.getMonth() + 1)
    }

    // Add sales revenue to the corresponding month.
    filteredSales.forEach((sale) => {
      const saleDate = new Date(sale.date)

      if (Number.isNaN(saleDate.getTime())) return

      const key = `${saleDate.getFullYear()}-${saleDate.getMonth()}`
      const month = months.find((item) => item.key === key)

      if (month) {
        month.revenue += Number(sale.total || 0)
      }
    })

    return months
  }, [filteredSales, startDate, endDate])

  const maxMonthlyRevenue = Math.max(
    ...monthlySales.map((month) => month.revenue),
    1
  )

  const recentSales = useMemo(() => {
    return [...filteredSales]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8)
  }, [filteredSales])

  const stats = [
    {
      title: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      description: 'Revenue from selected period',
      icon: DollarSign,
      color: '#16a34a',
      background: '#f0fdf4',
    },
    {
      title: 'Total Transactions',
      value: totalTransactions.toLocaleString(),
      description: 'Recorded sales',
      icon: ShoppingCart,
      color: '#2563eb',
      background: '#eff6ff',
    },
    {
      title: 'Items Sold',
      value: totalItemsSold.toLocaleString(),
      description: 'Total units sold',
      icon: Package,
      color: '#9333ea',
      background: '#faf5ff',
    },
    {
      title: 'Low Stock Products',
      value: lowStockProducts.length.toLocaleString(),
      description: 'Products with 10 or fewer units',
      icon: AlertTriangle,
      color: '#ea580c',
      background: '#fff7ed',
    },
  ]

  return (
    <div className="sf-reports-page">
      <style>{`
        .sf-reports-page {
          width: 100%;
          min-height: 100vh;
          padding: 32px;
          background: #f8fafc;
          color: #1e293b;
          box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sf-reports-page * {
          box-sizing: border-box;
        }

        .sf-reports-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-reports-title {
          margin: 0;
          color: #0f172a;
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.6px;
        }

        .sf-reports-subtitle {
          margin-top: 7px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
        }

        .sf-reports-date-panel {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          padding: 15px 17px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-reports-date-heading {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #334155;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
        }

        .sf-reports-date-fields {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .sf-reports-date-group {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .sf-reports-date-group label {
          color: #64748b;
          font-size: 11px;
          font-weight: 600;
        }

        .sf-reports-date-group input {
          width: 155px;
          height: 39px;
          padding: 0 10px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: white;
          color: #334155;
          font-size: 12px;
          outline: none;
        }

        .sf-reports-date-group input:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .sf-reports-clear-button {
          min-height: 37px;
          padding: 0 11px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #2563eb;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .sf-reports-clear-button:hover {
          background: #eff6ff;
        }

        .sf-reports-period {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 22px;
          color: #64748b;
          font-size: 13px;
        }

        .sf-reports-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-reports-stat {
          min-width: 0;
          padding: 22px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .sf-reports-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
        }

        .sf-reports-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .sf-reports-stat-label {
          color: #64748b;
          font-size: 13px;
          font-weight: 500;
        }

        .sf-reports-stat-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          border-radius: 11px;
        }

        .sf-reports-stat-value {
          margin-top: 19px;
          color: #0f172a;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.5px;
          overflow-wrap: anywhere;
        }

        .sf-reports-stat-description {
          margin-top: 7px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-reports-grid {
          display: grid;
          grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr);
          gap: 20px;
          margin-bottom: 26px;
        }

        .sf-reports-panel {
          min-width: 0;
          overflow: hidden;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.03);
        }

        .sf-reports-panel-padding {
          padding: 22px;
        }

        .sf-reports-panel-header {
          margin-bottom: 22px;
        }

        .sf-reports-panel-title {
          margin: 0;
          color: #1e293b;
          font-size: 16px;
          font-weight: 700;
        }

        .sf-reports-panel-description {
          margin-top: 6px;
          color: #94a3b8;
          font-size: 12px;
        }

        .sf-reports-chart {
          display: flex;
          align-items: flex-end;
          gap: 12px;
          height: 260px;
          padding: 0 4px 10px;
          overflow-x: auto;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-reports-chart-item {
          display: flex;
          flex: 1;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          min-width: 48px;
          height: 100%;
        }

        .sf-reports-chart-value {
          max-width: 100%;
          margin-bottom: 9px;
          overflow: hidden;
          color: #64748b;
          font-size: 10px;
          font-weight: 600;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .sf-reports-chart-bar-area {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          width: 100%;
          height: 175px;
        }

        .sf-reports-chart-bar {
          width: 100%;
          max-width: 45px;
          min-height: 2px;
          border-radius: 6px 6px 0 0;
          background: #3b82f6;
          transition: background 0.2s;
        }

        .sf-reports-chart-bar:hover {
          background: #1d4ed8;
        }

        .sf-reports-chart-label {
          margin-top: 10px;
          color: #64748b;
          font-size: 11px;
          white-space: nowrap;
        }

        .sf-reports-performance-item {
          padding: 17px 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .sf-reports-performance-item:first-child {
          padding-top: 0;
        }

        .sf-reports-performance-item:last-child {
          padding-bottom: 0;
          border-bottom: 0;
        }

        .sf-reports-performance-label {
          color: #64748b;
          font-size: 13px;
        }

        .sf-reports-performance-value {
          margin-top: 7px;
          color: #0f172a;
          font-size: 20px;
          font-weight: 700;
          overflow-wrap: anywhere;
        }

        .sf-reports-performance-best {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 9px;
          color: #334155;
          font-size: 13px;
          font-weight: 600;
          overflow-wrap: anywhere;
        }

        .sf-reports-top-products {
          margin-bottom: 26px;
        }

        .sf-reports-product-item {
          margin-bottom: 21px;
        }

        .sf-reports-product-item:last-child {
          margin-bottom: 0;
        }

        .sf-reports-product-info {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 9px;
        }

        .sf-reports-product-name {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
          color: #334155;
          font-size: 13px;
          font-weight: 600;
        }

        .sf-reports-rank {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 31px;
          height: 31px;
          flex-shrink: 0;
          border-radius: 8px;
          background: #eff6ff;
          color: #2563eb;
          font-size: 13px;
          font-weight: 700;
        }

        .sf-reports-product-numbers {
          flex-shrink: 0;
          text-align: right;
        }

        .sf-reports-product-quantity {
          color: #1e293b;
          font-size: 12px;
          font-weight: 700;
        }

        .sf-reports-product-revenue {
          margin-top: 4px;
          color: #94a3b8;
          font-size: 11px;
        }

        .sf-reports-progress {
          height: 8px;
          overflow: hidden;
          border-radius: 20px;
          background: #f1f5f9;
        }

        .sf-reports-progress-bar {
          height: 100%;
          border-radius: 20px;
          background: #3b82f6;
        }

        .sf-reports-empty {
          padding: 42px 20px;
          color: #94a3b8;
          font-size: 13px;
          text-align: center;
        }

        .sf-reports-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .sf-reports-toolbar {
          padding: 22px 23px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-reports-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .sf-reports-table thead {
          background: #f8fafc;
        }

        .sf-reports-table th {
          padding: 15px 18px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          border-bottom: 1px solid #e2e8f0;
        }

        .sf-reports-table td {
          padding: 16px 18px;
          color: #475569;
          font-size: 13px;
          border-bottom: 1px solid #f1f5f9;
        }

        .sf-reports-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .sf-reports-table tbody tr:hover {
          background: #f8fafc;
        }

        .sf-reports-table-id {
          color: #1e293b !important;
          font-weight: 600;
        }

        .sf-reports-table-total {
          color: #1e293b !important;
          font-weight: 600;
        }

        @media (max-width: 1200px) {
          .sf-reports-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .sf-reports-header {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media (max-width: 900px) {
          .sf-reports-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 760px) {
          .sf-reports-page {
            padding: 22px;
          }

          .sf-reports-date-panel {
            align-items: flex-start;
            flex-direction: column;
            width: 100%;
          }
        }

        @media (max-width: 520px) {
          .sf-reports-page {
            padding: 16px;
          }

          .sf-reports-title {
            font-size: 24px;
          }

          .sf-reports-stats {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .sf-reports-stat {
            padding: 18px;
          }

          .sf-reports-date-fields {
            width: 100%;
          }

          .sf-reports-date-group {
            flex: 1;
            min-width: 0;
          }

          .sf-reports-date-group input {
            width: 100%;
          }

          .sf-reports-panel-padding {
            padding: 17px;
          }

          .sf-reports-chart {
            gap: 8px;
          }

          .sf-reports-product-info {
            align-items: flex-start;
          }
        }
      `}</style>

      <header className="sf-reports-header">
        <div>
          <h1 className="sf-reports-title">Reports</h1>
          <p className="sf-reports-subtitle">
            Analyze sales performance and monitor your inventory.
          </p>
        </div>

        <div className="sf-reports-date-panel">
          <div className="sf-reports-date-heading">
            <CalendarDays size={19} color="#2563eb" />
            <span>Date Range</span>
          </div>

          <div className="sf-reports-date-fields">
            <div className="sf-reports-date-group">
              <label htmlFor="report-start-date">From</label>
              <input
                id="report-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="sf-reports-date-group">
              <label htmlFor="report-end-date">To</label>
              <input
                id="report-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {(startDate || endDate) && (
            <button
              type="button"
              className="sf-reports-clear-button"
              onClick={() => {
                setStartDate('')
                setEndDate('')
              }}
            >
              Clear Dates
            </button>
          )}
        </div>
      </header>

      <div className="sf-reports-period">
        <CalendarDays size={16} />
        <span>
          Showing:{' '}
          {startDate || endDate
            ? `${startDate || 'Earliest'} to ${endDate || 'Latest'}`
            : 'All available sales'}
        </span>
      </div>

      <section className="sf-reports-stats">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="sf-reports-stat" key={stat.title}>
              <div className="sf-reports-stat-top">
                <span className="sf-reports-stat-label">
                  {stat.title}
                </span>

                <div
                  className="sf-reports-stat-icon"
                  style={{
                    color: stat.color,
                    background: stat.background,
                  }}
                >
                  <Icon size={21} />
                </div>
              </div>

              <div className="sf-reports-stat-value">
                {stat.value}
              </div>

              <p className="sf-reports-stat-description">
                {stat.description}
              </p>
            </div>
          )
        })}
      </section>

      <section className="sf-reports-grid">
        <div className="sf-reports-panel sf-reports-panel-padding">
          <div className="sf-reports-panel-header">
            <h2 className="sf-reports-panel-title">
              Monthly Sales Overview
            </h2>
            <p className="sf-reports-panel-description">
              Revenue for the selected date range
            </p>
          </div>

          <div className="sf-reports-chart">
            {monthlySales.map((month) => {
              const height =
                month.revenue > 0
                  ? Math.max(
                      (month.revenue / maxMonthlyRevenue) * 100,
                      5
                    )
                  : 2

              return (
                <div
                  key={month.key}
                  className="sf-reports-chart-item"
                >
                  <span className="sf-reports-chart-value">
                    {month.revenue > 0
                      ? `Rs. ${month.revenue.toLocaleString('en-LK')}`
                      : '—'}
                  </span>

                  <div className="sf-reports-chart-bar-area">
                    <div
                      className="sf-reports-chart-bar"
                      style={{ height: `${height}%` }}
                      title={`${month.label}: ${formatCurrency(month.revenue)}`}
                    />
                  </div>

                  <span className="sf-reports-chart-label">
                    {month.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="sf-reports-panel sf-reports-panel-padding">
          <div className="sf-reports-panel-header">
            <h2 className="sf-reports-panel-title">
              Sales Performance
            </h2>
            <p className="sf-reports-panel-description">
              Summary for selected period
            </p>
          </div>

          <div>
            <div className="sf-reports-performance-item">
              <p className="sf-reports-performance-label">
                Average Sale Value
              </p>
              <p className="sf-reports-performance-value">
                {formatCurrency(averageSale)}
              </p>
            </div>

            <div className="sf-reports-performance-item">
              <p className="sf-reports-performance-label">
                Total Products
              </p>
              <p className="sf-reports-performance-value">
                {products.length}
              </p>
            </div>

            <div className="sf-reports-performance-item">
              <p className="sf-reports-performance-label">
                Total Customers
              </p>
              <div className="sf-reports-performance-best">
                <Users size={19} color="#2563eb" />
                <span>{customers.length}</span>
              </div>
            </div>

            <div className="sf-reports-performance-item">
              <p className="sf-reports-performance-label">
                Best-Selling Product
              </p>
              <div className="sf-reports-performance-best">
                <Trophy size={19} color="#eab308" />
                <span>
                  {topProducts[0]?.name || 'No sales yet'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sf-reports-panel sf-reports-panel-padding sf-reports-top-products">
        <div className="sf-reports-panel-header">
          <h2 className="sf-reports-panel-title">
            Top-Selling Products
          </h2>
          <p className="sf-reports-panel-description">
            Products ranked by units sold in the selected period
          </p>
        </div>

        {topProducts.length > 0 ? (
          <div>
            {topProducts.map((product, index) => {
              const highestQuantity = topProducts[0].quantity

              const percentage =
                highestQuantity > 0
                  ? (product.quantity / highestQuantity) * 100
                  : 0

              return (
                <div
                  key={product.name}
                  className="sf-reports-product-item"
                >
                  <div className="sf-reports-product-info">
                    <div className="sf-reports-product-name">
                      <span className="sf-reports-rank">
                        {index + 1}
                      </span>
                      <span>{product.name}</span>
                    </div>

                    <div className="sf-reports-product-numbers">
                      <div className="sf-reports-product-quantity">
                        {product.quantity} units
                      </div>
                      <div className="sf-reports-product-revenue">
                        {formatCurrency(product.revenue)}
                      </div>
                    </div>
                  </div>

                  <div className="sf-reports-progress">
                    <div
                      className="sf-reports-progress-bar"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="sf-reports-empty">
            No product sales available for this period.
          </div>
        )}
      </section>

      <section className="sf-reports-panel">
        <div className="sf-reports-toolbar">
          <div>
            <h2 className="sf-reports-panel-title">
              Recent Transactions
            </h2>
            <p className="sf-reports-panel-description">
              Latest sales from the selected period
            </p>
          </div>
        </div>

        <div className="sf-reports-table-wrap">
          <table className="sf-reports-table">
            <thead>
              <tr>
                <th>Sale ID</th>
                <th>Product</th>
                <th>Customer</th>
                <th>Quantity</th>
                <th>Total</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {recentSales.length > 0 ? (
                recentSales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="sf-reports-table-id">
                      #{String(sale.id).slice(-6)}
                    </td>
                    <td>{sale.productName}</td>
                    <td>{sale.customer}</td>
                    <td>{sale.quantity}</td>
                    <td className="sf-reports-table-total">
                      {formatCurrency(sale.total)}
                    </td>
                    <td>{formatDate(sale.date)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="sf-reports-empty">
                    No transactions found for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default Reports
