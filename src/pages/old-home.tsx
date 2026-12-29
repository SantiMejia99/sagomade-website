import BootScreen from '@/components/boot-screen';
import { useBoot } from '@/components/use-boot';
import InfinitePlaygroundGrid from '@/components/playground/infinite-playground-grid';

/** The home before December 2026, kept at /lab/old-home to compare with the new one. */
export default function OldHome() {
  const { booting, open, done } = useBoot();

  return (
    <div className='bg-background'>
      {booting && <BootScreen onOpen={open} onDone={done} />}
      <InfinitePlaygroundGrid />
    </div>
  );
}
