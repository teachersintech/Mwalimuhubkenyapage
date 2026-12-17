import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { isCmsOwnerEmail } from '../../lib/supabase/auth.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { PageContainer, SkeletonCard } from '../ui/index.ts';

export function ProtectedMemberRoute({ children }: { children: ReactNode }) {
  const { loading, user } = useAuth();
  const { localizedPath } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <PageContainer maxWidth="5xl" className="space-y-4">
        <SkeletonCard heightClass="h-48" />
        <SkeletonCard heightClass="h-48" />
      </PageContainer>
    );
  }

  if (!user) {
    const intended = `${location.pathname}${location.search}${location.hash}`;
    const target = `${localizedPath('/account')}?redirect=${encodeURIComponent(intended)}`;
    return <Navigate to={target} replace />;
  }

  if (isCmsOwnerEmail(user.email)) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}
