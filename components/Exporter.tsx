'use client'
import React from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { loadState } from '../lib/localStore'
import { encryptBlobForExport } from '../lib/crypto'

/**
 * Exporter enhancements:
 * - exportPNGTransparent: attempts to produce PNG with transparent background
 *   using html2canvas with backgroundColor: null (works in many cases).
 * - Optionally, prefer html-to-image for better transparency; include instructions below.
 */

export default function Exporter() {
  async function exportPDF() {
    const node = document.body
    const canvas = await html2canvas(node, { backgroundColor: '#ffffff' })
    const img = canvas.toDataURL('image/png')
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] })
    pdf.addImage(img, 'PNG', 0, 0, canvas.width, canvas.height)
    pdf.save('mindpet-report.pdf')
    alert('PDF скачан')
  }

  async function exportPNGTransparent() {
    // Prefer html-to-image if available (better at preserving SVG transparency).
    // But we try html2canvas with backgroundColor:null as fallback.
    if ((window as any).htmlToImage) {
      try {
        const htmlToImage = (window as any).htmlToImage
        const node = document.body
        const dataUrl = await htmlToImage.toPng(node, { backgroundColor: null })
        const a = document.createElement('a')
        a.href = dataUrl
        a.download = 'mindpet-snapshot.png'
        a.click()
        alert('PNG (transparent) скачан')
        return
      } catch (e) {
        console.warn('html-to-image failed, falling back to html2canvas', e)
      }
    }

    const node = document.body
    const canvas = await html2canvas(node, { backgroundColor: null, logging: false, useCORS: true })
    // Note: some browsers / cases may still paint a white background; test.
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = 'mindpet-snapshot.png'
    a.click()
    alert('PNG скачан (возможно без прозрачности в этом окружении)')
  }

  async function exportMindpet() {
    const data = (await loadState('entries')) || []
    const blob = new Blob([JSON.stringify({ data, createdAt: new Date().toISOString() })], { type: 'application/json' })
    const pass = window.prompt('Введите пароль для шифрования .mindpet (локально/backup):') || ''
    if (!pass) { alert('Экспорт отменён'); return }
    const encrypted = await encryptBlobForExport(blob, pass)
    const url = URL.createObjectURL(new Blob([encrypted]))
    const a = document.createElement('a')
    a.href = url
    a.download = 'mindpet.backup'
    a.click()
    alert('.mindpet экспортирован')
  }

  return (
    <div className="p-4 bg-white rounded shadow-sm flex gap-2">
      <button onClick={exportPDF} className="px-3 py-2 bg-brand-500 text-white rounded">Export PDF</button>
      <button onClick={exportPNGTransparent} className="px-3 py-2 bg-slate-100 rounded">Export PNG (transparent)</button>
      <button onClick={exportMindpet} className="px-3 py-2 bg-slate-100 rounded">Export .mindpet (encrypted)</button>
    </div>
  )
}
