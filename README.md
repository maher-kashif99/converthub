# ConvertHub — Online File Converter Tools

**Student Name:** KASHIF ALI
**Registration Number:** FA24-BSE-100
**Course:** Web Technologies (CSC 336) — Lab Assignment 3
**Project Name:** ConvertHub — Online File Converter Tools

ConvertHub is a free file converter website built with React JS (created with Vite) and
React Router, connected to a Supabase (PostgreSQL) database. All conversions run fully
in the browser — files are never uploaded to a server.

## Pages

1. **Home** (`/`) — hero section, live clock, auto-changing welcome message and popular
   tools loaded with a "Loading..." state.
2. **Tools** (`/tools`) — list of all converter tools with live search, category filter
   (Document / Image / PDF), a "Go to Search" focus button and Save buttons.
3. **Tool Details** (`/tool/:id`) — dynamic page for one tool with a working file
   converter and a Back button.
4. **Saved Tools** (`/saved`) — favourite tools saved by the user (kept in localStorage).
5. **About** (`/about`) — about the project, tool list and a contact form (messages are
   saved in the database).
6. **Log In** (`/login`) and **Sign Up** (`/signup`) — Supabase authentication. Logged-in
   users get saved tools synced to the database and a conversion history.
7. **Not Found** (`*`) — 404 page with a button back to Home.

## Converter Tools

28 tools in 3 categories:
- **PDF:** Merge, Split, Compress, Rotate, Organize, Remove Pages, Watermark,
  Page Numbers, Sign, Edit, Crop, Edit Metadata
- **Document:** PDF to Word, Word to PDF, PDF to Excel, Excel to PDF,
  PDF to PowerPoint, PowerPoint to PDF, PDF to Text, Text to PDF, HTML to PDF
- **Image:** PDF to JPG, PDF to PNG, JPG to PDF, JPG to PNG, PNG to JPG,
  Image Compressor, Image Resizer

Note: document conversions extract and rebuild the text, so very complex PDF/Word
formatting is simplified. Image and PDF tools keep full visual quality.

## React Concepts Used

- **useState** — search text, selected category, loading state, converter state
- **useEffect** — loading tools on Home, live clock / welcome message with
  `setInterval` and cleanup
- **useRef** — "Go to Search" button focuses the search box on the Tools page
- **useContext** — `SavedContext` shares saved tools between Tools and Saved Tools pages
- **useMemo** — filtered tool list (search + category) on the Tools page
- **useCallback** — save/remove function passed to tool cards
- **React.memo** — `ToolCard` component
- **Custom hook** — `useLocalStorage` keeps saved tools after refresh
- **React Router** — `BrowserRouter`, nested `Layout` with `Outlet`, `NavLink` active
  styling, dynamic route `/tool/:id` with `useParams`, `useNavigate` Back button,
  `*` Not Found route

## Database (Supabase)

Project `converthub` (Singapore region). Tables: `profiles`, `saved_tools`,
`conversion_history`, `contact_messages` — all with row level security so each user
only sees their own data. Schema is in `supabase/schema.sql`. Connection values are in
`.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — the publishable anon key is a
public client key; RLS protects the data).

## How to Run

```bash
npm install
npm run dev
```

Then open the local address shown in the terminal (usually http://localhost:5173).

To make a production build:

```bash
npm run build
```

## Project Structure

```
src/
  components/   Navbar, Footer, ToolCard, Layout
  pages/        Home, Tools, ToolDetails, SavedTools, About, NotFound
  context/      SavedContext, AuthContext
  hooks/        useLocalStorage
  data.js       converter tools data
  converters.js browser-based conversion logic
  App.jsx       routes
  main.jsx      BrowserRouter + SavedProvider
```
