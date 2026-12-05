import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// Donativos con certificado solicitado. RLS limita la lectura a admin y gestor de cuentas.
const CertificatesTab = () => {
  const { t } = useTranslation();
  const { data: certificates = [], isError } = useQuery({
    queryKey: ['donation_certificates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('donation_certificates')
        .select('*, donations(amount, date)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('finances.certificates')}</CardTitle>
      </CardHeader>
      <CardContent>
        {isError && <p className="text-destructive text-sm">{t('admin.error')}</p>}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('finances.date')}</TableHead>
              <TableHead>{t('donations.first_name')}</TableHead>
              <TableHead>{t('donations.nif')}</TableHead>
              <TableHead>{t('donations.address')}</TableHead>
              <TableHead>{t('donations.email')}</TableHead>
              <TableHead className="text-right">{t('finances.amount')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {certificates.map((c) => (
              <TableRow key={c.donation_id}>
                <TableCell>{c.donations?.date}</TableCell>
                <TableCell>{c.full_name}</TableCell>
                <TableCell>{c.nif}</TableCell>
                <TableCell>{`${c.address}, ${c.postal_code} ${c.city}`}</TableCell>
                <TableCell>{c.email}</TableCell>
                <TableCell className="text-right">{Number(c.donations?.amount ?? 0).toFixed(2)} €</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default CertificatesTab;
