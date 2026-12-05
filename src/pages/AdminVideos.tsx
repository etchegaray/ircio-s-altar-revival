import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { youtubeId, youtubeUrl } from '@/lib/youtube';
import type { Tables } from '@/integrations/supabase/types';

type Video = Tables<'videos'>;
type VideoForm = { title: string; url: string; event_date: string };

const emptyForm: VideoForm = { title: '', url: '', event_date: '' };

// Se monta solo mientras está abierto, así el formulario arranca limpio cada vez.
const VideoFormDialog = ({
  video,
  onClose,
}: {
  video: Video | null;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<VideoForm>(
    video ? { title: video.title, url: video.url, event_date: video.event_date ?? '' } : emptyForm,
  );
  const id = youtubeId(form.url);

  const save = useMutation({
    mutationFn: async () => {
      const row = {
        title: form.title.trim(),
        url: youtubeUrl(id!),
        event_date: form.event_date || null,
      };
      const { error } = video
        ? await supabase.from('videos').update(row).eq('id', video.id)
        : await supabase.from('videos').insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      toast.success(t('admin.saved'));
      onClose();
    },
    onError: () => toast.error(t('admin.error')),
  });

  const set = (k: keyof VideoForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{video ? t('admin.edit_video') : t('admin.add_video')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="video-title">{t('admin.video_title')}</Label>
            <Input id="video-title" value={form.title} onChange={set('title')} />
          </div>
          <div>
            <Label htmlFor="video-url">{t('admin.video_url')}</Label>
            <Input id="video-url" type="url" placeholder="https://youtu.be/…" value={form.url} onChange={set('url')} />
            {form.url && !id && (
              <p className="text-sm text-destructive mt-1">{t('admin.video_invalid_url')}</p>
            )}
          </div>
          <div>
            <Label htmlFor="video-date">{t('admin.video_date')}</Label>
            <Input id="video-date" type="date" value={form.event_date} onChange={set('event_date')} />
          </div>
          <Button
            className="w-full"
            disabled={!form.title.trim() || !id || save.isPending}
            onClick={() => save.mutate()}
          >
            {t('admin.save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const AdminVideos = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // undefined: cerrado; null: vídeo nuevo.
  const [editing, setEditing] = useState<Video | null | undefined>(undefined);

  const { data: videos = [] } = useQuery({
    queryKey: ['videos', 'admin'],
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

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('videos').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      toast.success(t('admin.deleted'));
    },
    onError: () => toast.error(t('admin.error')),
  });

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <Link to="/admin" className="text-primary hover:underline mb-6 inline-flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> {t('admin.dashboard')}
        </Link>

        <h1 className="text-3xl font-bold mb-8">{t('admin.videos_title')}</h1>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('nav.videos')}</CardTitle>
            <Button size="sm" onClick={() => setEditing(null)}>
              <Plus className="h-4 w-4 mr-1" /> {t('admin.add_video')}
            </Button>
          </CardHeader>
          <CardContent>
            {videos.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">{t('videos.empty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.video_title')}</TableHead>
                      <TableHead>{t('admin.video_date')}</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {videos.map((video) => (
                      <TableRow key={video.id}>
                        <TableCell className="font-medium">
                          <a href={video.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            {video.title}
                          </a>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {video.event_date?.split('-').reverse().join('/') ?? '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 justify-end">
                            <Button variant="ghost" size="icon" title={t('admin.edit_video')} onClick={() => setEditing(video)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t('admin.delete_video')}
                              onClick={() => {
                                if (window.confirm(t('admin.delete_video_confirm'))) remove.mutate(video.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {editing !== undefined && (
          <VideoFormDialog video={editing} onClose={() => setEditing(undefined)} />
        )}
      </div>
    </Layout>
  );
};

export default AdminVideos;
