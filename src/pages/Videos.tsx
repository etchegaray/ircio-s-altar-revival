import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { youtubeId } from '@/lib/youtube';

const Videos = () => {
  const { t, i18n } = useTranslation();

  const { data: videos, isError } = useQuery({
    queryKey: ['videos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('videos')
        .select('*')
        .order('event_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const formatDate = (date: string) =>
    new Date(date + 'T00:00:00').toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  return (
    <Layout>
      <div className="container mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold mb-4">{t('videos.title')}</h1>
        <p className="text-muted-foreground text-lg mb-10">{t('videos.subtitle')}</p>

        {isError ? (
          <p className="text-muted-foreground italic">{t('videos.load_error')}</p>
        ) : videos?.length === 0 ? (
          <p className="text-muted-foreground italic">{t('videos.empty')}</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos?.map((video) => {
              // Solo la miniatura: no se incrusta el reproductor, así YouTube no deja cookies.
              const id = youtubeId(video.url);
              if (!id) return null;
              return (
                <a key={video.id} href={video.url} target="_blank" rel="noopener noreferrer">
                  <Card className="h-full overflow-hidden hover:shadow-lg transition-shadow">
                    <img
                      src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
                      alt=""
                      loading="lazy"
                      className="w-full aspect-video object-cover"
                    />
                    <CardHeader>
                      <CardTitle className="text-xl">{video.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      {video.event_date && (
                        <p className="text-muted-foreground">{formatDate(video.event_date)}</p>
                      )}
                      <p className="text-primary flex items-center gap-1">
                        {t('videos.watch')} <ExternalLink className="h-4 w-4" />
                      </p>
                    </CardContent>
                  </Card>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Videos;
