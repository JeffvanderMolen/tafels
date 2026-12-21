import { formatRecoveryCode } from '../../storage/parentCode'

/** Toont de herstelcode één keer. Hij wordt alleen als hash bewaard. */
export function RecoveryNotice({ code, onConfirm }: { code: string; onConfirm: () => void }) {
  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold">Je herstelcode</h2>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-soft">
        Ben je de oudercode vergeten, dan stel je hiermee een nieuwe in. Schrijf hem op of bewaar hem in je
        wachtwoordbeheer. Je ziet hem maar één keer.
      </p>
      <p
        className="my-5 font-mono text-3xl font-bold tracking-widest select-all"
        data-testid="recovery-code"
        style={{ userSelect: 'all', WebkitUserSelect: 'all' }}
      >
        {formatRecoveryCode(code)}
      </p>
      <button type="button" onClick={onConfirm} className="min-h-14 rounded-2xl bg-sun px-6 text-xl font-bold text-navy">
        Ik heb hem bewaard
      </button>
    </div>
  )
}
