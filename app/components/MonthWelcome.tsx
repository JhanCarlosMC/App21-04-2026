'use client'

import { useEffect, useId, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { MonthAnnouncement } from '@/lib/content'
import { doc, runTransaction } from 'firebase/firestore'
import { albumId, firestore } from '@/lib/firebase/client'
import { useAlbumAuth } from './AuthGate'
import styles from './MonthWelcome.module.css'

const bogotaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
})

async function claimDailyWelcome(uid: string, slug: string) {
  const ref = doc(firestore, 'albums', albumId, 'memories', `letter-view_${slug}_${uid}`)
  const today = Date.parse(bogotaDate.format(new Date()) + 'T00:00:00Z') / 86400000

  return runTransaction(firestore, async transaction => {
    const record = (await transaction.get(ref)).data()
    const firstDay = record?.firstDay ?? today
    if (today < firstDay || today >= firstDay + 7 || record?.lastDay === today) return false
    transaction.set(ref, { firstDay, lastDay: today })
    return true
  })
}

export default function MonthWelcome({ announcement }: { announcement: MonthAnnouncement }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pathname = usePathname()

  const { user } = useAlbumAuth()
  const uid = user?.uid
  const slug = announcement.monthSlug

  useEffect(() => {
    if (!uid) return
    let active = true
    const dialog = dialogRef.current
    // Defer the claim until React has finished mounting the authenticated view.
    queueMicrotask(async () => {
      if (!active) return
      try {
        const show = await claimDailyWelcome(uid, slug)
        if (active && show && !dialog?.open) dialog?.showModal()
      } catch {
        // The invitation can still open the letter when Firestore is unavailable.
      }
    })
    return () => {
      active = false
      dialog?.close()
    }
  }, [uid, slug])

  const closeWelcome = () => dialogRef.current?.close()

  return (
    <>
      {pathname === '/' && (
        <button
          type="button"
          className={styles.invitation}
          onClick={() => dialogRef.current?.showModal()}
          aria-haspopup="dialog"
        >
          <span aria-hidden="true">♡</span>
          <span>{announcement.title}<small>Leer la carta de este mes</small></span>
          <span aria-hidden="true">↗</span>
        </button>
      )}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) closeWelcome() }}
      >
        <div className={styles.toolbar}>
          <span>Una cartita para ti</span>
          <button type="button" autoFocus onClick={closeWelcome} aria-label="Cerrar la carta">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className={styles.content}>
          <span className={styles.heart} aria-hidden="true">♡</span>
          <p className={styles.eyebrow}>{announcement.eyebrow}</p>
          <h2 id={titleId}>{announcement.title}</h2>
          {announcement.paragraphs.map((paragraph) => <p className={styles.message} key={paragraph}>{paragraph}</p>)}
          <p className={styles.closing}>{announcement.closing}</p>
          <Link className={styles.primaryAction} href={`/meses/${announcement.monthSlug}`} onClick={closeWelcome}>
            {announcement.buttonLabel}<span aria-hidden="true">→</span>
          </Link>
          <button className={styles.dismiss} type="button" onClick={closeWelcome}>Seguir recorriendo el álbum</button>
        </div>
      </dialog>
    </>
  )
}
