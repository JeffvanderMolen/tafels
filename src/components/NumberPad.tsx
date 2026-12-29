import { useT } from '../i18n'

export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'del' | 'ok'

const KEYS: PadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']

/** Grote cijfertoetsen zoals in het prototype. */
export function NumberPad({ onPress, disabled }: { onPress: (key: PadKey) => void; disabled: boolean }) {
  const t = useT()
  return (
    <div className="mt-5 grid grid-cols-3 gap-3">
      {KEYS.map((key) => {
        const style =
          key === 'ok'
            ? 'bg-ok text-white shadow-[0_6px_0_var(--color-ok-dark)]'
            : 'bg-card shadow-[0_6px_0_rgba(0,0,0,.12)]'
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onPress(key)}
            aria-label={key === 'del' ? t.pad.erase : key === 'ok' ? t.pad.check : key}
            className={`min-h-[72px] rounded-[20px] md:min-h-[96px] font-semibold active:translate-y-1 ${key === 'del' ? 'text-[26px]' : 'text-4xl'} ${style}`}
          >
            {key === 'del' ? '⌫' : key === 'ok' ? 'OK' : key}
          </button>
        )
      })}
    </div>
  )
}
