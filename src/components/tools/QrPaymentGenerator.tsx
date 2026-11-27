'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { accountInputError, accountToIban, formatIban } from '@/lib/iban'
import { buildSpayd } from '@/lib/spayd'

const field = 'w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700'
const labelCls = 'block text-sm font-semibold text-slate-900 mb-2'

function parseAmount(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const normalized = trimmed.replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN
  return Number(normalized)
}

function download(filename: string, href: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export function QrPaymentGenerator() {
  const id = useId()
  const [account, setAccount] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('CZK')
  const [vs, setVs] = useState('')
  const [message, setMessage] = useState('')
  const [due, setDue] = useState('')
  const [qr, setQr] = useState<{ payload: string; png: string; svg: string } | null>(null)
  const [qrError, setQrError] = useState(false)

  const iban = useMemo(() => accountToIban(account), [account])
  const accountError = accountInputError(account)
  const parsedAmount = parseAmount(amount)
  const amountError = amount.trim() !== '' && !Number.isFinite(parsedAmount)
  const vsError = vs.trim() !== '' && !/^\d{1,10}$/.test(vs.replace(/\s/g, ''))
  const dueError = due !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(due)

  const payload = useMemo(() => {
    if (!iban || amountError || vsError || dueError) return null
    return buildSpayd({
      iban,
      amount: amount.trim() === '' ? null : parsedAmount,
      currency,
      variableSymbol: vs.trim(),
      message,
      dueDate: due || undefined,
    })
  }, [iban, amount, amountError, parsedAmount, currency, vs, vsError, message, due, dueError])

  useEffect(() => {
    if (!payload) {
      setQr(null)
      setQrError(false)
      return
    }
    let cancelled = false
    Promise.all([
      QRCode.toDataURL(payload, { width: 512, margin: 2, errorCorrectionLevel: 'M' }),
      QRCode.toString(payload, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }),
    ]).then(([png, svg]) => {
      if (!cancelled) {
        setQr({ payload, png, svg })
        setQrError(false)
      }
    }).catch(() => {
      if (!cancelled) {
        setQr(null)
        setQrError(true)
      }
    })
    return () => { cancelled = true }
  }, [payload])

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-8 grid gap-8 md:grid-cols-[1fr_minmax(16rem,20rem)]">
      <form className="space-y-5" onSubmit={event => event.preventDefault()}>
        <div>
          <label htmlFor={`${id}-account`} className={labelCls}>Číslo účtu nebo IBAN</label>
          <input
            id={`${id}-account`}
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={account}
            onChange={e => setAccount(e.target.value)}
            placeholder="19-2000145399/0800 nebo CZ65 0800 0000 1920 0014 5399"
            className={field}
          />
          {account && accountError === 'format' && (
            <p className="mt-2 text-sm text-red-800">Zadej české číslo účtu ve tvaru 123456789/0100, nebo IBAN.</p>
          )}
          {account && accountError === 'checksum' && (
            <p className="mt-2 text-sm text-red-800">Kontrolní součet nesedí. Zkontroluj číslo účtu nebo IBAN.</p>
          )}
          {iban && (
            <p className="mt-2 text-sm text-slate-600">IBAN: <span className="font-semibold text-slate-900 tabular-nums">{formatIban(iban)}</span></p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
          <div>
            <label htmlFor={`${id}-amount`} className={labelCls}>Částka</label>
            <input
              id={`${id}-amount`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="není povinná"
              className={field}
            />
            {amountError && <p className="mt-2 text-sm text-red-800">Částka může mít nejvýš dvě desetinná místa.</p>}
          </div>
          <div>
            <label htmlFor={`${id}-currency`} className={labelCls}>Měna</label>
            <select id={`${id}-currency`} value={currency} onChange={e => setCurrency(e.target.value)} className={field}>
              <option value="CZK">CZK</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${id}-vs`} className={labelCls}>Variabilní symbol</label>
          <input
            id={`${id}-vs`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={vs}
            onChange={e => setVs(e.target.value)}
            placeholder="nejvýš 10 číslic"
            className={field}
          />
          {vsError && <p className="mt-2 text-sm text-red-800">Variabilní symbol má mít 1 až 10 číslic, bez písmen.</p>}
        </div>

        <div>
          <label htmlFor={`${id}-message`} className={labelCls}>Zpráva pro příjemce</label>
          <input
            id={`${id}-message`}
            type="text"
            autoComplete="off"
            value={message}
            onChange={e => setMessage(e.target.value)}
            maxLength={60}
            className={field}
          />
        </div>

        <div>
          <label htmlFor={`${id}-due`} className={labelCls}>Splatnost</label>
          <input id={`${id}-due`} type="date" value={due} onChange={e => setDue(e.target.value)} className={field} />
          {dueError && <p className="mt-2 text-sm text-red-800">Zadej platné datum, nebo pole nech prázdné.</p>}
        </div>
      </form>

      <div className="rounded-xl bg-slate-50 border border-slate-100 p-5 flex flex-col items-center justify-center text-center min-h-64">
        {!account && (
          <p className="text-slate-600">Zadej číslo účtu nebo IBAN, kód se sestaví hned.</p>
        )}
        {account && !iban && (
          <p className="text-slate-600">Až bude číslo účtu v pořádku, tady se objeví QR kód.</p>
        )}
        {qrError && <p className="text-red-800">Kód se teď nepodařilo vykreslit. Zkontroluj zadané údaje.</p>}
        {qr && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr.png} width={240} height={240} alt="QR kód platby" className="w-52 h-52 md:w-60 md:h-60 bg-white p-2 rounded-lg" />
            <p className="mt-4 text-xs leading-5 text-slate-500 break-all font-mono">{qr.payload}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => download('qr-platba.png', qr.png)}
                className="bg-green-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold"
              >
                Stáhnout PNG
              </button>
              <button
                type="button"
                onClick={() => download('qr-platba.svg', `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr.svg)}`)}
                className="bg-white text-slate-800 border border-slate-200 px-4 py-2.5 rounded-lg text-sm font-semibold"
              >
                Stáhnout SVG
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
