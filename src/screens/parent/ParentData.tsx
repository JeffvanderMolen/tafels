import { useEffect, useRef, useState } from 'react'
import { Card } from '../../components/ui'
import { localDate } from '../../engine'
import {
  BackupError,
  backupFileName,
  exportBackup,
  importBackup,
  parseBackup,
  serializeBackup,
  type BackupFile,
} from '../../storage/backup'
import type { TafelDb } from '../../storage/db'
import { persistStatus, requestPersistence } from '../../storage/persist'
import { wipeAll } from '../../storage/repo'

const button = 'min-h-12 rounded-xl bg-tile px-5 font-semibold'

async function shareOrDownload(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Tafelheld back-up' })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}

export function ParentData({
  db,
  onDataReplaced,
  onWiped,
}: {
  db: TafelDb
  onDataReplaced: () => Promise<void>
  onWiped: () => Promise<void>
}) {
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [confirmWipe, setConfirmWipe] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void persistStatus().then(setPersisted)
  }, [])

  const makeBackup = async () => {
    const text = serializeBackup(await exportBackup(db))
    const file = new File([text], backupFileName(localDate()), { type: 'application/json' })
    const result = await shareOrDownload(file)
    setMessage(result === 'cancelled' ? null : 'Back-up gemaakt. Bewaar het bestand in Bestanden of iCloud Drive.')
  }

  const pickFile = async (file: File | undefined) => {
    if (!file) return
    setMessage(null)
    try {
      setPending(parseBackup(await file.text()))
    } catch (e) {
      setMessage(e instanceof BackupError ? e.message : 'Dit bestand kon niet worden gelezen.')
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <Card>
      <h2 className="mb-3 text-[22px] font-bold">Gegevens</h2>

      <div className="border-b border-line pb-4">
        <p className="font-semibold" data-testid="persist-status">
          Blijvende opslag: {persisted === null ? 'onbekend' : persisted ? 'aan' : 'uit'}
        </p>
        <p className="mt-1 text-[15px] text-soft">
          {persisted
            ? 'De iPad houdt de voortgang vast.'
            : 'Safari kan de voortgang opruimen als de app lang niet gebruikt is of de iPad vol raakt. Open de app via het beginscherm en maak af en toe een back-up.'}
        </p>
        {!persisted && (
          <button type="button" className={`${button} mt-2`} onClick={async () => setPersisted(await requestPersistence(db))}>
            Opnieuw vragen
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3 py-4">
        <button type="button" className={button} onClick={() => void makeBackup()}>
          Back-up maken
        </button>
        <button type="button" className={button} onClick={() => fileInput.current?.click()}>
          Back-up terugzetten
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label="Back-upbestand kiezen"
          data-testid="backup-input"
          onChange={(e) => void pickFile(e.target.files?.[0])}
        />
      </div>

      {pending && (
        <div className="rounded-2xl bg-tile p-4">
          <p className="font-semibold">
            Dit vervangt alle voortgang op deze iPad door de back-up van{' '}
            {new Date(pending.exportedAt).toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam' })}. Doorgaan?
          </p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              className="min-h-12 rounded-xl bg-sun px-5 font-bold text-navy"
              onClick={async () => {
                await importBackup(db, pending)
                setPending(null)
                await onDataReplaced()
                setMessage('Back-up teruggezet.')
              }}
            >
              Ja, terugzetten
            </button>
            <button type="button" className="min-h-12 rounded-xl bg-card px-5 font-semibold" onClick={() => setPending(null)}>
              Annuleren
            </button>
          </div>
        </div>
      )}

      {message && (
        <p className="mt-2 font-semibold" role="status">
          {message}
        </p>
      )}

      <div className="mt-4 border-t border-line pt-4">
        {!confirmWipe ? (
          <button type="button" className={`${button} text-no-dark`} onClick={() => setConfirmWipe(true)}>
            Alles wissen
          </button>
        ) : (
          <div>
            <p className="font-semibold">
              Zeker weten? Alle voortgang, instellingen en de oudercode worden gewist. Dit kun je niet terugdraaien.
            </p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                className="min-h-12 rounded-xl bg-no px-5 font-bold text-white"
                onClick={async () => {
                  await wipeAll(db)
                  await onWiped()
                }}
              >
                Ja, alles wissen
              </button>
              <button type="button" className={button} onClick={() => setConfirmWipe(false)}>
                Annuleren
              </button>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
