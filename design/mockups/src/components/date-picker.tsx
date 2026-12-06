import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { dateToIso, formatDate, isoToDate } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Single calendar-date picker. Value is "YYYY-MM-DD". */
export function DatePicker({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  disabled,
}: {
  id?: string
  value: string
  onChange: (iso: string) => void
  onBlur?: () => void
  invalid?: boolean
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) onBlur?.()
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid}
          className={cn('w-full justify-start font-normal', !value && 'text-muted-foreground')}
        >
          <CalendarIcon />
          {value ? formatDate(value) : 'Pick a date'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value ? isoToDate(value) : undefined}
          defaultMonth={value ? isoToDate(value) : undefined}
          onSelect={(d) => {
            if (d) onChange(dateToIso(d))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
