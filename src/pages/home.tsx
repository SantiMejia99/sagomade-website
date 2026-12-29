import BootScreen from '@/components/boot-screen';
import { useBoot } from '@/components/use-boot';
import InfinitePlaygroundGrid from '@/components/playground/infinite-playground-grid';

export default function Home() {
  const { booting, open, done } = useBoot();

  return (
    <div className='bg-background'>
      {booting && <BootScreen onOpen={open} onDone={done} />}
      <InfinitePlaygroundGrid />
    </div>
  );
}
