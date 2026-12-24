export function SubmitButton({ busy, label }: { busy: boolean; label: string }) {
  return <button type="submit" disabled={busy} className="h-11 w-full rounded-xl bg-[#147d6c] px-4 text-sm font-semibold text-white hover:bg-[#126d60] disabled:opacity-60">{busy ? 'Please wait...' : label}</button>
}
