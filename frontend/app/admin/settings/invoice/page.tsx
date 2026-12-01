"use client";

import SeriesSettingsForm from "@/Components/Admin/SeriesSettingsForm";

export default function InvoiceSettingsPage() {
  return (
    <SeriesSettingsForm
      title="Invoice Settings"
      description="Set the invoice number series. Every new invoice and tax invoice takes the next number from here."
      endpoint="/settings/invoice-series"
      singleField
      prefixHelp="Type the first invoice number. The digits at the end go up by one for every invoice and keep their leading zeros: INV-0001 gives INV-0002, INV-0003 and so on; MWV2026514 gives MWV2026515, MWV2026516 and so on."
    />
  );
}
