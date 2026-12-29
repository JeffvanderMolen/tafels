import { formatRecoveryCode } from '../../storage/parentCode'
import { useT } from '../../i18n'

/** Toont de herstelcode één keer. Hij wordt alleen als hash bewaard. */
export function RecoveryNotice({ code, onConfirm }: { code: string; onConfirm: () => void }) {
  const t = useT()
  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold">{t.code.recoveryTitle}</h2>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-soft">
        {t.code.recoveryText}
      </p>
      <p
        className="my-5 font-mono text-3xl font-bold tracking-widest select-all"
        data-testid="recovery-code"
        style={{ userSelect: 'all', WebkitUserSelect: 'all' }}
      >
        {formatRecoveryCode(code)}
      </p>
      <button type="button" onClick={onConfirm} className="min-h-14 rounded-2xl bg-sun px-6 text-xl font-bold text-navy">
        {t.code.saved}
      </button>
    </div>
  )
}
