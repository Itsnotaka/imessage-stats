import { Toaster as Sonner, toast } from 'sonner'

function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: 'bg-card border border-border rounded-lg shadow-lg p-4 flex items-start gap-3 w-[360px]',
          title: 'text-sm font-medium text-foreground',
          description: 'text-sm text-muted-foreground',
          actionButton: 'bg-primary text-primary-foreground text-xs font-medium px-3 py-1.5 rounded-md hover:bg-primary/90',
          cancelButton: 'bg-muted text-muted-foreground text-xs font-medium px-3 py-1.5 rounded-md hover:bg-muted/80',
          closeButton: 'bg-transparent text-muted-foreground hover:text-foreground',
          success: 'border-chart-3/30',
          error: 'border-destructive/30',
          warning: 'border-chart-5/30',
          info: 'border-primary/30',
        },
      }}
    />
  )
}

export { Toaster, toast }
