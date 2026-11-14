
import { useEffect, useState } from 'react'
import Sidebar from './components/sidebar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Products from './pages/Products.jsx'
import Categories from './pages/Categories.jsx'
import Sales from './pages/Sales.jsx'
import Customers from './pages/Customers.jsx'
import Reports from './pages/Reports.jsx'
import Settings from './pages/Settings.jsx'
import { supabase } from './lib/supabase.js'

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [customers, setCustomers] = useState([])

  // Load application data from Supabase
  useEffect(() => {
    async function loadAppData() {
      try {
        const [productsResult, salesResult, customersResult] =
          await Promise.all([
            supabase
              .from('products')
              .select('*, categories(name)')
              .order('id', { ascending: true }),

            supabase
              .from('sales')
              .select('*')
              .order('id', { ascending: false }),

            supabase
              .from('customers')
              .select('*')
              .order('id', { ascending: true }),
          ])

        if (productsResult.error) {
          throw productsResult.error
        }

        if (salesResult.error) {
          throw salesResult.error
        }

        if (customersResult.error) {
          throw customersResult.error
        }

        // Format products
        const formattedProducts = productsResult.data.map(
          (product) => ({
            id: product.id,
            name: product.name,
            sku: product.sku,
            category: product.categories?.name || '',
            categoryId: product.category_id,
            price: Number(product.price),
            quantity: Number(product.quantity),
          })
        )

        // Format sales
        const formattedSales = salesResult.data.map(
          (sale) => ({
            id: sale.id,
            productId: sale.product_id,
            productName: sale.product_name,
            customer: sale.customer_name || '',
            quantity: Number(sale.quantity),
            unitPrice: Number(sale.unit_price),
            total: Number(sale.total),
            date: sale.date,
          })
        )

        // Format customers
        const formattedCustomers = customersResult.data.map(
          (customer) => ({
            id: customer.id,
            name: customer.name,
            phone: customer.phone || '',
            email: customer.email || '',
            address: customer.address || '',
          })
        )

        setProducts(formattedProducts)
        setSales(formattedSales)
        setCustomers(formattedCustomers)

        console.log(
          'StockFlow data loaded successfully from Supabase'
        )
      } catch (error) {
        console.error(
          'Failed to load StockFlow data:',
          error.message
        )
      }
    }

    loadAppData()
  }, [])

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="min-w-0 flex-1">

        {/* Dashboard */}
        {activePage === 'Dashboard' && (
          <Dashboard
            products={products}
            sales={sales}
          />
        )}

        {/* Products */}
        {activePage === 'Products' && (
          <Products
            products={products}
            setProducts={setProducts}
            sales={sales}
          />
        )}

        {/* Categories */}
        {activePage === 'Categories' && <Categories />}

        {/* Sales */}
        {activePage === 'Sales' && (
          <Sales
            products={products}
            setProducts={setProducts}
            sales={sales}
            setSales={setSales}
          />
        )}

        {/* Customers */}
        {activePage === 'Customers' && (
          <Customers
            customers={customers}
            setCustomers={setCustomers}
          />
        )}

        {/* Reports */}
        {activePage === 'Reports' && (
          <Reports
            products={products}
            sales={sales}
            customers={customers}
          />
        )}

        {/* Settings */}
        {activePage === 'Settings' && <Settings />}

      </main>
    </div>
  )
}

export default App
