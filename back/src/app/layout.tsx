import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Calendário de Eventos — API Backend',
  description: 'API REST Next.js conectada ao PostgreSQL (Supabase)'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', background: '#f8fafc', color: '#0f172a' }}>
        {children}
      </body>
    </html>
  );
}
