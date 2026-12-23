# StockFlow – Inventory Management System

StockFlow is a web-based inventory management application designed to help small businesses manage their products, categories, customers, sales, and stock levels through a centralized dashboard.

The application provides an organized way to monitor inventory, track sales, identify low-stock products, and manage store settings.

## 🚀 Live Demo

**Live Application:** https://stockflow-inventory-bay.vercel.app/

**GitHub Repository:** https://github.com/Hasniya-0/stockflow-inventory

## ✨ Features

### 📊 Dashboard
- View total products and inventory value.
- Monitor low-stock products.
- View recent sales activity.
- Track important inventory information.

### 📦 Product Management
- Add, edit, and delete products.
- Manage product names, SKUs, prices, and quantities.
- Assign products to categories.
- Monitor available stock.

### 🗂️ Category Management
- Create and manage product categories.
- Update category information.
- Organize products by category.

### 👥 Customer Management
- Add and update customer information.
- Store customer contact details.
- Manage customer records.

### 💰 Sales Management
- Record sales transactions.
- Calculate sale totals.
- Update product stock after sales.
- Track sales records.

### 📈 Reports
- View sales summaries.
- Monitor revenue and transaction statistics.
- Analyze top-selling products.
- Review sales trends.

### ⚙️ Settings
- Configure store information.
- Set low-stock notification thresholds.
- Manage application settings.

### 🔐 Authentication
- User login.
- Password recovery.
- Password reset.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| Supabase | Backend services and database |
| PostgreSQL | Relational database |
| Supabase Auth | User authentication |
| Tailwind CSS / CSS | User interface styling |
| Lucide React | Icons |
| Vercel | Deployment |
| Git & GitHub | Version control |

## 🏗️ Architecture

StockFlow uses a React frontend connected to Supabase backend services.

```text
                  StockFlow
                      |
              React + Vite
                      |
               Supabase Client
                      |
          -------------------------
          |           |           |
       Supabase    PostgreSQL   Supabase
         Auth       Database     RLS
          |           |           |
       Users       Inventory   Data Access
                   Records      Policies
```

## 💻 Getting Started

Follow these steps to run StockFlow locally.

### 1. Clone the repository

```bash
git clone https://github.com/Hasniya-0/stockflow-inventory.git
```

### 2. Navigate to the project directory

```bash
cd stockflow-inventory
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root directory.

Add your Supabase project credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
```

Replace the placeholder values with your own Supabase project details.

**Security note:** Never expose a Supabase service role key or other privileged secret in frontend environment variables. Vite exposes variables prefixed with `VITE_` in the client bundle.

### 5. Start the development server

```bash
npm run dev
```

Open the local development URL:

```text
http://localhost:5173
```

### 6. Build for production

```bash
npm run build
```

## 🗄️ Database

StockFlow uses Supabase PostgreSQL to store application data.

Main database tables include:

- `products`
- `categories`
- `customers`
- `sales`
- `settings`

Supabase Auth handles user authentication, while Row Level Security (RLS) policies are used to control database access.

## 🔮 Future Improvements

The following enhancements are planned or currently under development:

- Multi-tenant SaaS architecture.
- Self-service shop registration.
- Platform administrator dashboard.
- Shop owner and staff role-based access control (RBAC).
- Staff invitation and membership management.
- Shop-level data isolation using PostgreSQL RLS.
- Improved transactional sales and inventory updates.
- Enhanced analytics and reporting.
- Production security testing.

## 🚀 Deployment

The frontend is deployed using Vercel.

For deployment, configure the required environment variables in the Vercel project settings and build the application using:

```bash
npm run build
```

## 📚 Documentation

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vite.dev/guide/)
- [Supabase Documentation](https://supabase.com/docs)
- [Supabase React Quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs)
- [Vercel Documentation](https://vercel.com/docs)

## 👩‍💻 Author

**Hasniya Banu**

- GitHub: https://github.com/Hasniya-0
- LinkedIn: https://linkedin.com/in/hasniya-banu-8481a3317/

---

*StockFlow – Simplifying Inventory Management.*
