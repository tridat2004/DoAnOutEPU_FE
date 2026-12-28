import { useId } from 'react'
import { COLOR_PALETTE } from '../../lib/color-palette'

/** `current` stays available even when it was chosen before the palette existed. */
export function ColorPicker({ value, onChange, current, small = false }: { value: string; onChange: (color: string) => void; current: string; small?: boolean }) {
  const name = useId()
  const colors = COLOR_PALETTE.some(([, color]) => color === current) ? COLOR_PALETTE : [...COLOR_PALETTE, ['Current', current]]
  return <fieldset>
    <legend className="text-sm font-medium text-slate-700">Color</legend>
    <div className="mt-2 flex flex-wrap gap-2">
      {colors.map(([label, color]) => <label key={color} title={label} className="cursor-pointer">
        <input type="radio" name={name} aria-label={label} checked={color === value} onChange={() => onChange(color)} className="peer sr-only" />
        <span className={`block rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600 ${small ? 'h-6 w-6' : 'h-8 w-8'}`} style={{ backgroundColor: color }} />
      </label>)}
    </div>
  </fieldset>
}
