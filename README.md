# Paras Crop Health — Frontend

React frontend for the Paras Crop Health inventory management system.

## Tech Stack

- React 18 + Vite
- React Router v6
- Axios

## Getting Started

```bash
npm install
npm run dev      # development server (port 3000)
npm run build    # production build
npm run preview  # preview production build
```

The dev server proxies `/api/*` requests to `http://localhost:5000` (the backend), so no CORS configuration is needed during development.

> Make sure the backend is running before starting the frontend.

## Project Structure

```
fe/
  src/
    main.jsx          # App entry point
    App.jsx           # Router setup
    index.css         # Global styles
    pages/
      Dashboard.jsx   # Main page: staging, stock panels, batch history
      RawMaterials.jsx# Add/delete raw materials
      Products.jsx    # Create/delete products with formula
```

## Pages

### `/` — Dashboard
The main working view:
- **Staging list** — queue produce and dispatch actions, then commit them all at once
- **Formula override** — edit ingredient quantities for a specific production run without changing the product's default formula
- **Stock panels** — current raw material and product stock at a glance
- **Batch history** — log of every produce/dispatch event with lot and formula details

### `/raw-materials`
- Add new raw materials (name, unit, starting quantity)
- Delete existing raw materials

### `/products`
- Create products with a default formula (list of raw materials and quantities per unit)
- Delete products
