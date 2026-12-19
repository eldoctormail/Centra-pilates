import type { Metadata } from 'next';

// Ver el comentario de app/network/reanudar/layout.tsx (la versión de
// instructora) — mismo motivo. Privada y autenticada: nunca indexable.
export const metadata: Metadata = {
  title: 'Continúa | Centra Network',
  description: 'Retomá tu cuenta de cliente en Centra Network.',
  robots: { index: false, follow: false },
};

export default function ReanudarAlumnaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
