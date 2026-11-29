"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import { NextIntlClientProvider } from "next-intl";
import { CMSProvider } from "@/context/CMSContext";
import { ProductProvider } from "@/context/ProductContext";
import { OrderProvider } from "@/context/OrderContext";
import { FinanceProvider } from "@/context/FinanceContext";
import { IntegrationProvider } from "@/context/IntegrationContext";
import { Toaster } from "sonner";
import AdminLayoutContent from "./AdminLayoutContent";

interface AdminProvidersProps {
  children: React.ReactNode;
  initialSession?: any;
  initialCMSData: any;
  initialPages: any[];
}

export default function AdminProviders({
  children,
  initialSession,
  initialCMSData,
  initialPages,
}: AdminProvidersProps) {
  return (
    <SessionProvider session={initialSession} refetchOnWindowFocus={false}>
      <NextIntlClientProvider locale="tr" messages={{}}>
        <CMSProvider initialCMSData={initialCMSData} initialPages={initialPages}>
          <ProductProvider>
            <OrderProvider>
              <FinanceProvider>
                <IntegrationProvider>
                  <AdminLayoutContent initialSession={initialSession}>{children}</AdminLayoutContent>
                  <Toaster richColors position="top-right" closeButton />
                </IntegrationProvider>
              </FinanceProvider>
            </OrderProvider>
          </ProductProvider>
        </CMSProvider>
      </NextIntlClientProvider>
    </SessionProvider>
  );
}
