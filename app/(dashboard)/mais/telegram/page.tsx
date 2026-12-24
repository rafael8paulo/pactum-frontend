import { TelegramView } from '@/components/features/telegram/TelegramView';

export default function TelegramPage() {
  return (
    <div className="space-y-4 p-4 md:space-y-6 md:p-6">
      <h1 className="text-2xl font-semibold">Telegram</h1>
      <TelegramView />
    </div>
  );
}
