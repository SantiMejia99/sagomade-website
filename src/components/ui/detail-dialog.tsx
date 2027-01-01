import { useEffect, useState, type ReactNode } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { PageButton } from '@/components/ui/page-button';
import { CloseIcon, OpenIcon } from '@/components/ui/page-button-icons';
import { closeBeforeLeaving } from '@/lib/leaving';

interface DetailDialogProps {
  item: {
    title: string;
    content: string;
  };
  /** Shown in place of the item's own text. */
  children?: ReactNode;
}

export function DetailDialog({ item, children }: DetailDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  // Going back takes the page away at once, and the pop-up with it.
  const [cut, setCut] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    return closeBeforeLeaving(() => {
      setCut(true);
      setIsOpen(false);
    });
  }, [isOpen]);

  return (
    <>
      <PageButton
        onClick={() => {
          setCut(false);
          setIsOpen(true);
        }}
      >
        {item.title}
        <OpenIcon />
      </PageButton>

      {!cut && (
        <Dialog open={isOpen} onClose={() => setIsOpen(false)} className='relative z-50' transition>
          <DialogBackdrop
            transition
            className='fixed inset-0 bg-black/60 backdrop-blur-sm duration-300 ease-out data-[closed]:opacity-0'
          />
          <div className='fixed inset-0 flex w-screen items-center justify-center p-4'>
            <DialogPanel
              transition
              className='w-full max-w-2xl max-h-[80vh] overflow-y-auto bg-[#1A1A1A] border border-gray-300/20 rounded-md p-8 duration-300 ease-out data-[closed]:scale-95 data-[closed]:opacity-0'
            >
              <div className='flex items-start justify-between mb-6'>
                <DialogTitle className='text-lg font-bold text-foreground pr-4'>{item.title}</DialogTitle>
                <PageButton icon label='Close' onClick={() => setIsOpen(false)}>
                  <CloseIcon />
                </PageButton>
              </div>
              {children ?? (
                <div
                  className='text-muted-foreground/60 leading-relaxed text-base [&>strong]:text-foreground [&>strong]:font-bold whitespace-pre-wrap'
                  dangerouslySetInnerHTML={{ __html: item.content }}
                />
              )}
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </>
  );
}
