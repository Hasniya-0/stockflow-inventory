import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Boxes,
} from 'lucide-react'

const menuItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Products', icon: Package },
  { name: 'Categories', icon: Tags },
  { name: 'Sales', icon: ShoppingCart },
  { name: 'Customers', icon: Users },
  { name: 'Reports', icon: BarChart3 },
  { name: 'Settings', icon: Settings },
]

function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="w-64 min-h-screen bg-slate-900 text-white flex flex-col p-5">
      <div className="flex items-center gap-3 mb-10">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Boxes size={25} />
        </div>
        <h1 className="text-2xl font-bold">StockFlow</h1>
      </div>

      <p className="text-xs uppercase text-slate-400 mb-4">
        Main Menu
      </p>

      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.name}
              onClick={() => onNavigate(item.name)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition ${
                activePage === item.name
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </button>
          )
        })}
      </nav>

      <button className="flex items-center gap-3 text-slate-300 hover:text-white px-4 py-3">
        <LogOut size={20} />
        Logout
      </button>
    </aside>
  )
}

export default Sidebar