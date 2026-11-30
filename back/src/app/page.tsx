export default function HomePage() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', background: '#fff', padding: '2rem', borderRadius: 12, border: '1px solid #e2e8f0' }}>
      <h1 style={{ marginTop: 0 }}>Calendário de Eventos — API Backend</h1>
      <p>Backend Next.js conectado ao PostgreSQL (Supabase).</p>
      <ul>
        <li><code>GET /api/health</code></li>
        <li><code>GET /api/eventos</code></li>
        <li><code>GET /api/leads</code></li>
        <li><code>GET /api/propostas</code></li>
        <li><code>GET /api/interacoes</code></li>
      </ul>
    </main>
  );
}
