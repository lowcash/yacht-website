import App from '../App'

/** Build-time prerender renders the real app tree, the same one that main.tsx hydrates. */
export function StaticApp() {
  return <App />
}
