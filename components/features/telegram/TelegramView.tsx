'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { ErrorState } from '@/components/features/layout/ErrorState';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import {
  useDesconectarTelegram,
  useGerarLinkTelegram,
  useVinculoTelegram,
} from '@/hooks/useTelegram';

const formatarData = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');

const formatarHora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function TelegramView() {
  const { data, isLoading, isError, isFetching, refetch } = useVinculoTelegram();
  const gerar = useGerarLinkTelegram();
  const desconectar = useDesconectarTelegram();
  const [confirmando, setConfirmando] = useState(false);

  const link = gerar.data;
  const { reset } = gerar;

  // O link deixa de ser oferecido quando expira ou quando a conexão se conclui.
  useEffect(() => {
    if (!link) return;
    if (data?.conectado) {
      reset();
      return;
    }
    const prazo = setTimeout(reset, Math.max(0, new Date(link.expiraEm).getTime() - Date.now()));
    return () => clearTimeout(prazo);
  }, [link, data?.conectado, reset]);

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (isError || !data) {
    return <ErrorState onRetry={() => void refetch()} isRetrying={isFetching} />;
  }

  const botaoDesconectar = (
    <Button
      variant="outline"
      className="h-11 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
      onClick={() => setConfirmando(true)}
    >
      Desconectar
    </Button>
  );

  let conteudo: React.ReactNode;
  if (!data.disponivel) {
    conteudo = (
      <>
        <p className="font-semibold">Integração indisponível</p>
        <p className="text-sm text-muted-foreground">
          Os avisos pelo Telegram não estão disponíveis no momento.
        </p>
        {data.conectado && botaoDesconectar}
      </>
    );
  } else if (data.conectado) {
    conteudo = (
      <>
        <p className="font-semibold">Telegram conectado</p>
        <p className="text-sm text-muted-foreground">
          {data.conectadoEm && `Desde ${formatarData(data.conectadoEm)}. `}
          Você recebe no chat os avisos sobre a sua meta de economia e sobre contas a vencer. As
          descrições e os valores dessas contas passam pelo Telegram.
        </p>
        {botaoDesconectar}
      </>
    );
  } else if (link) {
    conteudo = (
      <>
        <p className="font-semibold">Aguardando a conexão</p>
        <p className="text-sm text-muted-foreground">
          Abra o link, toque em Iniciar na conversa com o bot e volte para esta tela. O link vale uma
          vez, até as {formatarHora(link.expiraEm)}.
        </p>
        <Button asChild className="h-11">
          <a href={link.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" aria-hidden />
            Abrir no Telegram
          </a>
        </Button>
      </>
    );
  } else {
    conteudo = (
      <>
        <p className="font-semibold">Telegram não conectado</p>
        <p className="text-sm text-muted-foreground">
          Receba um aviso quando o saldo do mês ficar abaixo da meta, quando voltar a alcançá-la e no
          fechamento do mês, além de avisos de contas a vencer.
        </p>
        <p className="text-sm text-muted-foreground">
          As metas, as descrições das contas e os valores passam pelos servidores do Telegram, sem
          criptografia ponta a ponta.
        </p>
        <Button className="h-11" onClick={() => gerar.mutate()} disabled={gerar.isPending}>
          {gerar.isPending ? <Spinner size="sm" /> : 'Conectar'}
        </Button>
      </>
    );
  }

  return (
    <>
      <Card className="rounded-2xl">
        <CardContent className="flex flex-col items-start gap-3 p-4 md:p-6">{conteudo}</CardContent>
      </Card>

      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desconectar o Telegram?</AlertDialogTitle>
            <AlertDialogDescription>
              Você deixará de receber os avisos sobre a meta e as contas a vencer neste chat.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={desconectar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                desconectar.mutate(undefined, { onSettled: () => setConfirmando(false) });
              }}
              disabled={desconectar.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {desconectar.isPending ? <Spinner size="sm" /> : 'Desconectar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
