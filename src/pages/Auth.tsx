import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import Layout from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'sonner';

// Capture the hash synchronously before Supabase clears it
const initialHash = new URLSearchParams(window.location.hash.slice(1));
// Invitations and recovery links both land here and require choosing a password
const linkType = initialHash.get('type');
const isSetPasswordHash = linkType === 'invite' || linkType === 'recovery';
// Expired or already used email links come back with an error instead
const isLinkError = initialHash.has('error');

type Mode = 'login' | 'forgot' | 'set-password';

const Auth = () => {
  const { t } = useTranslation();
  const { user, isManager, loading: authLoading, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);

  // Invite / set-password state
  const [mode, setMode] = useState<Mode>(isSetPasswordHash ? 'set-password' : 'login');
  const [newPassword, setNewPassword]     = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (isLinkError) toast.error(t('auth.link_expired'), { id: 'link-expired' });
  }, [t]);

  if (authLoading) {
    return (
      <Layout>
        <div className="container mx-auto flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </Layout>
    );
  }

  // Redirect already-authenticated managers, but not when they need to set a password
  if (user && isManager && mode !== 'set-password') {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      navigate('/admin');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(t('auth.reset_sent'));
      setMode('login');
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error(t('auth.password_min_length'));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('auth.passwords_mismatch'));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(t('auth.password_set'));
      setMode('login');
      navigate('/admin');
    }
  };

  return (
    <Layout>
      <div className="container mx-auto flex items-center justify-center min-h-[60vh] px-4">
        <Card className="w-full max-w-md">
          {mode === 'set-password' ? (
            <>
              <CardHeader>
                <CardTitle className="text-center">{t('auth.set_password_title')}</CardTitle>
                <CardDescription className="text-center">
                  {t(linkType === 'recovery' ? 'auth.recovery_desc' : 'auth.set_password_desc')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSetPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">{t('auth.new_password')}</Label>
                    <Input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">{t('auth.confirm_password')}</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? '...' : t('auth.set_password_btn')}
                  </Button>
                </form>
              </CardContent>
            </>
          ) : mode === 'forgot' ? (
            <>
              <CardHeader>
                <CardTitle className="text-center">{t('auth.forgot_title')}</CardTitle>
                <CardDescription className="text-center">{t('auth.forgot_desc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleForgot} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reset-email">{t('auth.email')}</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? '...' : t('auth.send_reset')}
                  </Button>
                  <Button type="button" variant="link" className="w-full" onClick={() => setMode('login')}>
                    {t('auth.back_to_login')}
                  </Button>
                </form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="text-center">{t('auth.login_title')}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">{t('auth.email')}</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">{t('auth.password')}</Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? '...' : t('auth.login')}
                  </Button>
                  <Button type="button" variant="link" className="w-full" onClick={() => setMode('forgot')}>
                    {t('auth.forgot_link')}
                  </Button>
                </form>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default Auth;
