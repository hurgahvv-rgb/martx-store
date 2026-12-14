import { NextResponse } from "next/server";

import { getStoreSettings } from "@/lib/store-settings";

export async function GET() {
  const settings = await getStoreSettings();

  return NextResponse.json({
    paymentMethods: settings.paymentMethods,
    paymentReferenceFormat: settings.paymentReferenceFormat,
    paymentWarningText: settings.paymentWarningText,
    shippingUlaanbaatarFee: settings.shippingUlaanbaatarFee,
    shippingProvinceFee: settings.shippingProvinceFee,
    freeShippingThreshold: settings.freeShippingThreshold
  });
}
