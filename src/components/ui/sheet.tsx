import * as React from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { cn } from '@/lib/utils'

interface SheetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

function Sheet({ open, onOpenChange, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </Dialog.Root>
  )
}

function SheetTrigger({ className, children, ...props }: React.ComponentProps<'button'>) {
  return (
    <Dialog.Trigger
      className={cn('', className)}
      {...props}
    >
      {children}
    </Dialog.Trigger>
  )
}

interface SheetContentProps extends React.ComponentProps<'div'> {
  side?: 'left' | 'right' | 'top' | 'bottom'
  children: React.ReactNode
}

function SheetContent({ side = 'right', className, children, ...props }: SheetContentProps) {
  const sideStyles = {
    right: 'inset-y-0 right-0 h-full w-3/4 max-w-md border-l data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full',
    left: 'inset-y-0 left-0 h-full w-3/4 max-w-md border-r data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full',
    top: 'inset-x-0 top-0 w-full h-auto max-h-[80vh] border-b data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full',
    bottom: 'inset-x-0 bottom-0 w-full h-auto max-h-[80vh] border-t data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
  }

  return (
    <Dialog.Portal>
      <Dialog.Backdrop
        className={cn(
          'fixed inset-0 z-50 bg-black/50',
          'transition-opacity duration-200',
          'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0'
        )}
      />
      <Dialog.Popup
        className={cn(
          'fixed z-50 bg-background shadow-lg',
          'transition-transform duration-200 ease-out',
          'flex flex-col',
          sideStyles[side],
          className
        )}
        {...props}
      >
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex flex-col gap-1.5 p-4 border-b border-border', className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return (
    <Dialog.Title asChild>
      <h2 className={cn('text-lg font-semibold', className)} {...props} />
    </Dialog.Title>
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <Dialog.Description asChild>
      <p className={cn('text-sm text-muted-foreground', className)} {...props} />
    </Dialog.Description>
  )
}

function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex-1 overflow-auto p-4', className)} {...props} />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex items-center justify-end gap-2 p-4 border-t border-border', className)}
      {...props}
    />
  )
}

function SheetClose({ className, children, ...props }: React.ComponentProps<'button'>) {
  return (
    <Dialog.Close
      className={cn(
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className
      )}
      {...props}
    >
      {children}
    </Dialog.Close>
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetBody,
  SheetFooter,
  SheetClose,
}
