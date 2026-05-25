import { NextResponse } from 'next/server'

// E-invoicing (IRN/IRP) is intentionally out of scope: this product serves GST
// firms and clients below the mandatory e-invoice threshold, where a standard
// digital invoice is legally valid. The IRN action was removed from the UI;
// this endpoint no longer generates or returns an IRN. The payload builder in
// src/lib/einvoice.js is left dormant for a possible future opt-in.
const NOT_SUPPORTED = {
  error: 'E-invoicing is not enabled. The standard invoice (PDF / share link) is the supported output.',
  code: 'EINVOICE_NOT_SUPPORTED',
}

export async function POST() {
  return NextResponse.json(NOT_SUPPORTED, { status: 410 })
}

export async function DELETE() {
  return NextResponse.json(NOT_SUPPORTED, { status: 410 })
}
