import { TimerRoom } from './TimerRoom';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function RoomPage({ params }: PageProps) {
  const { id } = await params;
  return <TimerRoom roomId={id} />;
}
