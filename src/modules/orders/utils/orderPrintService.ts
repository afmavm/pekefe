import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Order } from "@/context/OrderContext";
import { CurrentAccount } from "@/context/FinanceContext";
import { pickBestAddress, pickBestPhone } from "@/lib/order-address";
import { buildCarrierTrackingUrl } from "@/lib/cargo-tracking-url";
import { generateCode128BSvg, generateQrCodeSvg } from "./barcodeGenerator";
import { escapeHtml, extractCarrierAndChannel, formatOrderDateTr, trToEng } from "./orderHelpers";
import {
  calculateLogisticDetailsClient,
  calculateTaxBreakdownClient,
  parseOrderSummaryClient,
} from "./orderParsers";

export interface CompanyPrintSettings {
  companyName?: string;
  contactAddress?: string;
  contactPhone?: string;
  companyGsm?: string;
  contactEmail?: string;
  companyTaxNo?: string;
  logoUrl?: string;
  primaryColor?: string;
}

function formatCompanyAddressLines(raw?: string): string[] {
  const s = String(raw || "").trim();
  if (!s) {
    return ["Fabrika: Çamlıca Mah. No:00 25900 İspir/Erzurum"];
  }
  const hasAdres2 = /adres\s*2\s*:/i.test(s);
  const cleaned = s.replace(/\s+/g, " ").trim();
  if (hasAdres2) {
    return cleaned
      .split(/(?=adres\s*2\s*:)/i)
      .map((p) => p.trim())
      .filter(Boolean);
  }
  return [cleaned];
}

export function buildSafeOrderReceiptCardHtml(
  order: Order,
  opts: {
    dateLabel: string;
    footerHeading: string;
    footerSubline: string;
    cmsSettings?: CompanyPrintSettings;
    clientAcc?: CurrentAccount;
  }
): string {
  const primaryColor = opts.cmsSettings?.primaryColor || "#b45309";
  const rawCompanyName = String(opts.cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER").trim();
  const companyName = /^pekefe/i.test(rawCompanyName) ? rawCompanyName : `PEKEFE · ${rawCompanyName}`;
  const addressLines = formatCompanyAddressLines(opts.cmsSettings?.contactAddress);
  const companyPhone = opts.cmsSettings?.contactPhone || opts.cmsSettings?.companyGsm || "+90 534 270 91 40";
  const companyEmail = opts.cmsSettings?.contactEmail || "info@pekefe.com";
  const companyTaxNo = opts.cmsSettings?.companyTaxNo || "3250088534";
  const logoUrl = opts.cmsSettings?.logoUrl || "/logo.png";
  const fullLogoUrl = typeof window !== "undefined" ? window.location.origin + logoUrl : logoUrl;
  const fmtTry = (v: number) => Number(v || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const orderShipping = Math.max(0, Number((order as any).shippingFee || 0));
  let receiptItems = parseOrderSummaryClient(
    order.summary,
    order.amount,
    (order as any).items,
    orderShipping,
    (order as any).cargoCompany
  );
  if (!receiptItems || receiptItems.length === 0) {
    const netFallback = Math.round(((order.amount || 0) / 1.01) * 100) / 100;
    receiptItems = [
      {
        name: order.summary || "PEKEFE Geleneksel Ürün",
        measure: "Standart Paket",
        quantity: 1,
        price: netFallback,
        taxRate: 1,
      },
    ];
  }

  const { subtotal, vat1, vat20, vatOther, grandTotal } = calculateTaxBreakdownClient(receiptItems, order.amount);

  const itemsRowsHtml = receiptItems
    .map(
      (item, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9; background-color: ${idx % 2 === 0 ? "#f8fafc" : "#ffffff"};">
        <td style="padding: 11px 12px; font-weight: 700; font-size: 12px; color: #0f172a; line-height: 1.45;">${escapeHtml(item.name)}</td>
        <td style="padding: 11px 8px; text-align: center; font-size: 11px; color: #475569; font-weight: 700; white-space: nowrap;">${escapeHtml(item.measure || "Standart Paket")}</td>
        <td style="padding: 11px 8px; text-align: center; font-size: 12px; color: #475569; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums;">${item.quantity} Adet</td>
        <td style="padding: 11px 8px; text-align: center; font-size: 11px; color: #64748b; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums;">%${item.taxRate ?? 1}</td>
        <td style="padding: 11px 10px; text-align: right; font-size: 12px; color: #475569; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums;">₺${fmtTry(item.price)}</td>
        <td style="padding: 11px 12px; text-align: right; font-size: 12px; font-weight: 800; color: #0f172a; white-space: nowrap; font-variant-numeric: tabular-nums;">₺${fmtTry(item.price * item.quantity)}</td>
      </tr>
    `
    )
    .join("");

  const clientAddress = pickBestAddress(order.address, opts.clientAcc?.address) || "Açık adres bulunmamaktadır.";
  const clientPhone = pickBestPhone(order.phone, opts.clientAcc?.phone) || "Belirtilmedi";
  const clientEmail =
    (order.email && order.email !== "Belirtilmedi" ? order.email : "") || opts.clientAcc?.email || "Belirtilmedi";
  const addressHtml = addressLines
    .map((line) => `<p style="margin: 2px 0 0 0; font-size: 11px; color: #475569; font-weight: 500; line-height: 1.45;">${escapeHtml(line)}</p>`)
    .join("");

  return `
      <div class="card" style="padding: 36px; border: 1px solid #e2e8f0; border-radius: 18px; margin: 20px auto; max-width: 820px; background: #fff; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.04); page-break-after: always; break-after: page; box-sizing: border-box;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; border-bottom: 2px solid ${escapeHtml(primaryColor)}; padding-bottom: 20px; margin-bottom: 24px;">
          <div style="display: flex; align-items: flex-start; gap: 16px; flex: 1; min-width: 0;">
            <img src="${escapeHtml(fullLogoUrl)}" alt="PEKEFE" style="max-height: 62px; max-width: 120px; width: auto; object-fit: contain; flex-shrink: 0; mix-blend-mode: multiply;" onerror="this.style.display='none'" />
            <div style="min-width: 0;">
              <h2 style="margin: 0 0 4px 0; font-family: 'Outfit', sans-serif; font-size: 17px; font-weight: 900; color: #0f172a; letter-spacing: -0.3px;">${escapeHtml(companyName.toUpperCase())}</h2>
              ${addressHtml}
              <p style="margin: 5px 0 0 0; font-size: 10.5px; color: #64748b; font-weight: 500;">Tel: ${escapeHtml(companyPhone)} · ${escapeHtml(companyEmail)} · VKN: ${escapeHtml(companyTaxNo)}</p>
            </div>
          </div>
          <div style="text-align: right; flex-shrink: 0; min-width: 185px;">
            <span class="badge" style="background: ${escapeHtml(primaryColor)}1a; color: ${escapeHtml(primaryColor)}; padding: 5px 12px; font-size: 10px; font-weight: 800; border-radius: 7px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid ${escapeHtml(primaryColor)}33; display: inline-block; white-space: nowrap;">${escapeHtml(order.type || "B2C")} SİPARİŞ</span>
            <p style="margin: 9px 0 0 0; font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 17px; color: #0f172a; letter-spacing: -0.3px; white-space: nowrap;">#${escapeHtml(order.orderNumber || order.id)}</p>
            <p style="margin: 4px 0 0 0; font-size: 10.5px; color: #64748b; font-weight: 600; white-space: nowrap;">${escapeHtml(opts.dateLabel)}: ${escapeHtml(order.date || new Date().toLocaleDateString("tr-TR"))}</p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 28px; margin-bottom: 24px;">
          <div>
            <div class="section-title" style="font-family: 'Outfit', sans-serif; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; color: #64748b; border-bottom: 1px dashed #cbd5e1; padding-bottom: 6px; margin-bottom: 10px;">Alıcı Bilgileri</div>
            <div style="font-size: 12px; line-height: 1.6; color: #1e293b;">
              <p style="margin: 0; font-weight: 800; font-size: 13px; color: #0f172a;">${escapeHtml(order.client)}</p>
              <p style="margin: 4px 0 0 0; color: #475569; font-weight: 500;">${escapeHtml(clientAddress)}</p>
              <p style="margin: 5px 0 0 0; color: #475569; font-weight: 500;"><b>Tel:</b> ${escapeHtml(clientPhone)} | <b>E-Posta:</b> ${escapeHtml(clientEmail)}</p>
            </div>
          </div>
          <div style="border-left: 1px solid #e2e8f0; padding-left: 26px;">
            <div class="section-title" style="font-family: 'Outfit', sans-serif; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; color: #64748b; border-bottom: 1px dashed #cbd5e1; padding-bottom: 6px; margin-bottom: 10px;">Ödeme &amp; Sevkiyat</div>
            <div style="font-size: 12px; line-height: 1.65; color: #1e293b;">
              <p style="margin: 0; font-weight: 500;"><b>Sipariş Tarihi:</b> <span style="font-weight: 700;">${escapeHtml(order.date || "-")}</span></p>
              <p style="margin: 4px 0 0 0; font-weight: 500;"><b>Ödeme Yöntemi:</b> <span style="font-weight: 700;">${escapeHtml(order.method || "Kredi Kartı / Havale")}</span></p>
              <p style="margin: 6px 0 0 0; font-weight: 500;"><b>Durum:</b> <span style="display: inline-block; padding: 2px 9px; border-radius: 999px; background: ${escapeHtml(primaryColor)}15; color: ${escapeHtml(primaryColor)}; border: 1px solid ${escapeHtml(primaryColor)}33; font-size: 11px; font-weight: 800;">${escapeHtml(order.status || "Hazırlanıyor")}</span></p>
            </div>
          </div>
        </div>

        <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 22px;">
          <table style="width: 100%; border-collapse: collapse; table-layout: fixed; text-align: left;">
            <thead>
              <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                <th style="width: 44%; padding: 11px 12px; font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.4px;">Ürün Açıklaması</th>
                <th style="width: 14%; padding: 11px 8px; font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.4px; text-align: center; white-space: nowrap;">Ölçü / Birim</th>
                <th style="width: 11%; padding: 11px 8px; font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.4px; text-align: center; white-space: nowrap;">Miktar</th>
                <th style="width: 7%; padding: 11px 8px; font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.4px; text-align: center; white-space: nowrap;">KDV</th>
                <th style="width: 12%; padding: 11px 10px; font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.4px; text-align: right; white-space: nowrap;">Birim Fiyat</th>
                <th style="width: 12%; padding: 11px 12px; font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.4px; text-align: right; white-space: nowrap;">Toplam Tutar</th>
              </tr>
            </thead>
            <tbody>${itemsRowsHtml}</tbody>
          </table>
        </div>

        <div style="display: flex; justify-content: flex-end;">
          <div style="width: 310px; font-size: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 7px; color: #64748b;">
              <span>Ara Toplam (KDV Hariç):</span>
              <span style="color: #0f172a; font-weight: 700; font-variant-numeric: tabular-nums;">₺${fmtTry(subtotal)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 7px; color: #64748b;">
              <span>KDV (%1 — Gıda):</span>
              <span style="color: #0f172a; font-weight: 700; font-variant-numeric: tabular-nums;">₺${fmtTry(vat1 + vatOther)}</span>
            </div>
            ${vat20 > 0 ? `<div style="display: flex; justify-content: space-between; margin-bottom: 7px; color: #64748b;"><span>KDV (%20 — Kargo):</span><span style="color: #0f172a; font-weight: 700; font-variant-numeric: tabular-nums;">₺${fmtTry(vat20)}</span></div>` : ""}
            <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: 15px; color: ${escapeHtml(primaryColor)}; margin-top: 10px; border-top: 1px solid #cbd5e1; padding-top: 10px;">
              <span>Genel Toplam:</span>
              <span style="font-variant-numeric: tabular-nums;">₺${fmtTry(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 14px; text-align: center; font-size: 11px; color: #64748b; line-height: 1.6;">
          <p style="margin: 0; color: #334155; font-weight: 800;">${escapeHtml(opts.footerHeading)}</p>
          <p style="margin: 3px 0 0 0;">${escapeHtml(opts.footerSubline || `Müşteri Destek & Sipariş Takibi: ${companyEmail} · www.pekefe.com`)}</p>
        </div>
      </div>
    `;
}

export function openCargoLabelsPrintWindow(params: {
  selectedOrders: Order[];
  cmsSettings?: CompanyPrintSettings;
  findClientAccount: (clientName: string, clientEmail?: string) => CurrentAccount | undefined;
}): boolean {
  const { selectedOrders, cmsSettings, findClientAccount } = params;
  const printWindow = window.open("", "_blank");
  if (!printWindow) return false;

  const rawCompanyName = cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
  const companyName = /^pekefe/i.test(rawCompanyName) ? rawCompanyName : `PEKEFE · ${rawCompanyName}`;
  const companyAddress = formatCompanyAddressLines(cmsSettings?.contactAddress).join(" · ");
  const companyPhone = cmsSettings?.contactPhone || cmsSettings?.companyGsm || "0534 270 91 40";
  const logoUrl = cmsSettings?.logoUrl || "/logo.png";
  const fullLogoUrl = typeof window !== "undefined" ? window.location.origin + logoUrl : logoUrl;

  const cleanMeasureLabel = (m?: string) => {
    const s = String(m || "").trim();
    if (!s) return "";
    if (/ilave\s*şeker|koruyucu|katkısız|doğal/i.test(s) && !/\d+\s*(g|gr|kg|ml|lt|adet|paket)/i.test(s)) {
      return "";
    }
    return s;
  };

  const labelsHtml = selectedOrders
    .map((o) => {
      const clientAcc = findClientAccount(o.client, o.email);
      const clientAddress = pickBestAddress(o.address, clientAcc?.address) || "Açık adres belirtilmemiştir.";
      const clientPhone = pickBestPhone(o.phone, clientAcc?.phone) || "Belirtilmedi";

      const orderItems = parseOrderSummaryClient(o.summary, o.amount, o.items, o.shippingFee, o.cargoCompany).filter(
        (it) => !it.isShipping
      );
      const logistics = calculateLogisticDetailsClient(o.summary, orderItems);
      const isCompactItems = orderItems.length >= 4;

      const itemsHtml =
        orderItems.length > 0
          ? orderItems
              .slice(0, 12)
              .map((item) => {
                const safeMeasure = cleanMeasureLabel(item.measure);
                return `
                  <tr style="border-bottom: 1px dotted #ccc;">
                    <td style="padding: ${isCompactItems ? "0.45mm 0" : "0.75mm 0"}; font-weight: 700; color: #000; max-width: 64mm; overflow: hidden; text-overflow: ellipsis;">
                      <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: ${isCompactItems ? "7.2px" : "8px"};">${escapeHtml(item.name)}</div>
                      ${safeMeasure ? `<div style="font-size: ${isCompactItems ? "6.2px" : "6.8px"}; font-weight: 800; color: #333; margin-top: 0.15mm;">Ölçü: ${escapeHtml(safeMeasure)}</div>` : ""}
                    </td>
                    <td style="padding: ${isCompactItems ? "0.45mm 0" : "0.75mm 0"}; text-align: right; font-weight: 900; color: #000; font-size: ${isCompactItems ? "7.4px" : "8px"}; white-space: nowrap; vertical-align: top;">${item.quantity} Adet</td>
                  </tr>
                `;
              })
              .join("") +
            (orderItems.length > 12
              ? `<tr><td colspan="2" style="font-size: 6.8px; font-weight: 800; color: #555; padding-top: 0.4mm;">+ ${orderItems.length - 12} kalem daha...</td></tr>`
              : "")
          : `<tr><td colspan="2" style="padding: 0.8mm 0; font-weight: 600; color: #333;">${escapeHtml(o.summary || "Standart Sevkiyat Paketi")}</td></tr>`;

      const { carrier: orderCarrier, trackingNo: parsedTracking, channelLabel } = extractCarrierAndChannel(
        o.summary,
        o.cargoCompany,
        o.trackingNo,
        o.type
      );

      const barcodeData = parsedTracking || o.orderNumber || o.id.slice(-8).toUpperCase();
      const barcodeSvg = generateCode128BSvg(barcodeData, 54);
      const qrPayload =
        (parsedTracking ? buildCarrierTrackingUrl(orderCarrier, parsedTracking) : null) ||
        `https://www.pekefe.com/siparis-takip?no=${encodeURIComponent(o.orderNumber || o.id)}`;
      const qrSvg = generateQrCodeSvg(qrPayload, 52);

      return `
        <div class="label-sheet">
        <div class="label-card">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 2mm; min-height: 15mm; box-sizing: border-box; gap: 3mm;">
            <div style="display: flex; align-items: center; gap: 3mm; flex: 1; min-width: 0;">
              <img src="${escapeHtml(fullLogoUrl)}" alt="PEKEFE" style="height: 13mm; max-width: 30mm; object-fit: contain;" onerror="this.style.display='none'" />
              <div style="min-width: 0;">
                <h1 style="margin: 0; font-size: 12.5px; font-weight: 900; letter-spacing: -0.2px; line-height: 1.15; color: #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(companyName.toUpperCase())}</h1>
                <div style="font-size: 8px; font-weight: 600; color: #111; line-height: 1.3; margin-top: 0.6mm;">
                  ${escapeHtml(companyAddress)}<br />
                  Tel: ${escapeHtml(companyPhone)} · www.pekefe.com
                </div>
              </div>
            </div>
          </div>

          <div style="border: 1.5px solid #000; padding: 2mm; margin-top: 2mm; box-sizing: border-box;">
            <table style="width: 100%; font-size: 8.5px; border-collapse: collapse; font-weight: bold;">
              <tr>
                <td style="width: 28%; padding-bottom: 0.8mm;">Sipariş No:</td>
                <td style="font-size: 11px; font-weight: 900; padding-bottom: 0.8mm;">#${escapeHtml(o.orderNumber)}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 0.8mm;">Tarih / Saat:</td>
                <td style="padding-bottom: 0.8mm;">${escapeHtml(formatOrderDateTr(o.date))}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 0.8mm;">Ödeme Türü:</td>
                <td style="padding-bottom: 0.8mm;">${escapeHtml(o.method || "Banka Havalesi")}</td>
              </tr>
              <tr>
                <td>Lojistik:</td>
                <td>${escapeHtml(orderCarrier)} | Paket: 1/${logistics.koli}</td>
              </tr>
            </table>
          </div>

          <div style="margin-top: 2mm; display: flex; flex-direction: column; justify-content: flex-start;">
            <p style="font-size: 7.5px; font-weight: 900; margin: 0 0 1mm 0; border-bottom: 1px solid #000; padding-bottom: 0.4mm; letter-spacing: 0.5px;">ALICI / TESLİMAT ADRESİ</p>
            <h3 style="margin: 0 0 1mm 0; font-size: 12px; font-weight: 900; text-transform: uppercase;">${escapeHtml(o.client)}</h3>
            <p style="margin: 0; font-size: 9.5px; line-height: 1.3; font-weight: 700; word-break: break-word;">${escapeHtml(clientAddress)}</p>
            <p style="margin: 1.5mm 0 0 0; font-size: 11px; font-weight: 900;">TEL: ${escapeHtml(clientPhone)}</p>
          </div>

          <div style="border: 2px solid #000; margin-top: 2mm; box-sizing: border-box; text-align: center;">
            <div style="background: #000; color: #fff; padding: 1.3mm 1.5mm; font-size: 9.4px; font-weight: 900; letter-spacing: 0.2px; line-height: 1.15; white-space: nowrap;">
              ▲ DİKKAT: HASSAS GIDA &amp; CAM AMBALAJ — KIRILIR ▲
            </div>
            <div style="background: #fff; color: #000; padding: 1mm 1.5mm; font-size: 8.2px; font-weight: 900; letter-spacing: 0.15px; line-height: 1.3;">
              ÖNCELİKLİ SEVKİYAT · BEKLETMEYİNİZ<br />ÜSTÜNE AĞIR YÜK KOYMAYINIZ · DİK TAŞIYINIZ
            </div>
          </div>

          <div style="border-top: 1.5px dashed #000; padding-top: 1.5mm; margin-top: 1.5mm; display: flex; justify-content: space-between; align-items: flex-end; box-sizing: border-box;">
            <div style="font-size: 7.5px; font-weight: 800; line-height: 1.35;">
              ${
                o.type === "B2B"
                  ? `
                <div>Cari Kodu: ${escapeHtml((clientAcc as any)?.cariKod || (clientAcc as any)?.code || clientAcc?.id || (o.taxId ? `VKN: ${o.taxId}` : `#CR-${o.client.slice(0, 3).toUpperCase()}`))}</div>
                <div>Vade / Koşul: ${clientAcc?.vadeGun ? `${clientAcc.vadeGun} Gün Vade` : escapeHtml(o.method || "Cari Hesap")}</div>
              `
                  : `<div>Sipariş Tipi: ${escapeHtml(channelLabel)}</div>`
              }
              <div>Lojistik: ${logistics.koli} Koli | Net: ${logistics.netWeight} kg | Brüt: ${logistics.weight} kg | ${logistics.desi} Desi</div>
              <div style="margin-top: 0.5mm; font-weight: 900;">Depo Durumu: ${escapeHtml(o.status || "Hazırlanıyor")} (${logistics.totalPieces} Adet Ürün)</div>
            </div>
            <div style="display: flex; gap: 1mm;">
              <span style="border: 1.5px solid #000; padding: 0.5mm 1.5mm; font-size: 8px; font-weight: 900;">${o.status === "Yeni" || o.status === "Hazırlanıyor" ? "ACİL" : "SEVK"}</span>
              ${
                o.type === "B2B"
                  ? `<span style="border: 1.5px solid #000; padding: 0.5mm 1.5mm; font-size: 8px; font-weight: 900; background: #000; color: #fff;">TOPTAN</span>`
                  : `<span style="border: 1.5px solid #000; padding: 0.5mm 1.5mm; font-size: 8px; font-weight: 900;">B2C</span>`
              }
            </div>
          </div>

          <div style="border-top: 2px solid #000; padding-top: 1.5mm; margin-top: 1.5mm; display: flex; justify-content: space-between; align-items: center; height: ${isCompactItems ? "19mm" : "23mm"}; box-sizing: border-box;">
            <div style="flex-grow: 1; display: flex; flex-direction: column; justify-content: space-between; height: 100%; min-width: 0; padding-right: 2mm;">
              <div style="display: flex; height: ${isCompactItems ? "12mm" : "14mm"}; align-items: stretch; width: 100%; border: 0.5px solid #e2e8f0; background: #fff;">
                ${barcodeSvg}
              </div>
              <p style="margin: 0.4mm 0 0 0; font-size: ${isCompactItems ? "9.5px" : "10.5px"}; font-weight: 900; letter-spacing: 1.5px; text-align: left; font-family: monospace;">*${escapeHtml(barcodeData)}*</p>
            </div>
            <div style="width: ${isCompactItems ? "14mm" : "16mm"}; height: ${isCompactItems ? "14mm" : "16mm"}; border: 1.5px solid #000; padding: 0.5mm; box-sizing: border-box; display: flex; justify-content: center; align-items: center; flex-shrink: 0; background: #fff;">
              ${qrSvg}
            </div>
          </div>

          <div style="border: 1.5px solid #000; margin-top: 1.5mm; padding: ${isCompactItems ? "1.3mm 1.8mm" : "1.8mm 2mm"}; box-sizing: border-box;">
            <div style="font-size: 7.2px; font-weight: 900; letter-spacing: 0.4px; border-bottom: 1px solid #000; padding-bottom: 0.6mm; margin-bottom: 0.6mm; display: flex; justify-content: space-between;">
              <span>SİPARİŞ İÇERİĞİ (ÜRÜN LİSTESİ)</span>
              <span>MİKTAR</span>
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 7.5px; line-height: 1.2;">${itemsHtml}</table>
          </div>

          <div style="border-top: 1px solid #cbd5e1; padding-top: 0.8mm; margin-top: 1.2mm; font-size: 6.2px; font-weight: 700; display: flex; justify-content: space-between; color: #64748b;">
            <span>Code128 + QR Doğrulamalı Sevkiyat Etiketi</span>
            <span>Yazdırma: ${escapeHtml(new Date().toLocaleString("tr-TR"))}</span>
          </div>
        </div>
        </div>
      `;
    })
    .join("");

  printWindow.document.write(`
    <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>Sevkiyat Adres Etiketleri — PEKEFE</title>
        <style id="dynamic-page-style">@page { size: 100mm 150mm; margin: 2mm; }</style>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; padding: 0; background: #f1f5f9; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-toolbar { position: sticky; top: 0; z-index: 100; background: #0f172a; color: #fff; padding: 12px 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
          .toolbar-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
          .toolbar-title { font-size: 13px; font-weight: 800; color: #f8fafc; }
          .size-btn { background: #1e293b; color: #cbd5e1; border: 1px solid #334155; padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; }
          .size-btn.active { background: #f97316; color: #fff; border-color: #f97316; }
          .print-btn { background: #10b981; color: #fff; border: none; padding: 8px 18px; border-radius: 8px; font-size: 13px; font-weight: 800; cursor: pointer; }
          .preview-stage { display: flex; flex-direction: column; align-items: center; gap: 20px; padding: 24px 16px 40px; }
          .label-sheet { background: #fff; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12); display: flex; align-items: stretch; justify-content: center; }
          .label-card { width: 96mm; min-height: 146mm; padding: 3.2mm; background: #fff; display: flex; flex-direction: column; justify-content: space-between; border: 2px solid #000; color: #000; }
          .label-card:not(:last-child) { page-break-after: always; break-after: page; }
          body[data-paper="thermal"] .label-sheet { width: 100mm; min-height: 150mm; padding: 2mm; }
          body[data-paper="a6"] .label-sheet { width: 105mm; min-height: 148mm; padding: 3mm; }
          body[data-paper="a5"] .label-sheet { width: 148mm; min-height: 210mm; padding: 7mm; }
          body[data-paper="a5"] .label-card { zoom: 1.38; }
          body[data-paper="a4"] .label-sheet { width: 210mm; min-height: 297mm; padding: 10mm; }
          body[data-paper="a4"] .label-card { zoom: 1.96; }
          @media print {
            body { background: #fff !important; }
            .print-toolbar { display: none !important; }
            .preview-stage { padding: 0 !important; gap: 0 !important; display: block !important; }
            .label-sheet { box-shadow: none !important; width: auto !important; padding: 0 !important; margin: 0 auto !important; }
            .label-sheet:not(:last-child) { page-break-after: always; break-after: page; }
          }
        </style>
      </head>
      <body data-paper="thermal">
        <div class="print-toolbar">
          <div class="toolbar-group">
            <span class="toolbar-title">🖨️ Kağıt Boyutu:</span>
            <button type="button" class="size-btn active" onclick="setPaper('thermal', this)">100×150 mm (Termal)</button>
            <button type="button" class="size-btn" onclick="setPaper('a6', this)">A6</button>
            <button type="button" class="size-btn" onclick="setPaper('a5', this)">A5</button>
            <button type="button" class="size-btn" onclick="setPaper('a4', this)">A4</button>
          </div>
          <div class="toolbar-group">
            <button type="button" class="print-btn" onclick="window.print()">🖨️ Yazdır</button>
          </div>
        </div>
        <div class="preview-stage">${labelsHtml}</div>
        <script>
          const PAGE_RULES = {
            thermal: '@page { size: 100mm 150mm; margin: 2mm; }',
            a6: '@page { size: A6 portrait; margin: 3mm; }',
            a5: '@page { size: A5 portrait; margin: 7mm; }',
            a4: '@page { size: A4 portrait; margin: 10mm; }'
          };
          function setPaper(mode, btn) {
            document.body.setAttribute('data-paper', mode);
            const styleEl = document.getElementById('dynamic-page-style');
            if (styleEl && PAGE_RULES[mode]) styleEl.textContent = PAGE_RULES[mode];
            document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
  return true;
}

export function openPickListsPrintWindow(params: {
  selectedOrders: Order[];
  cmsSettings?: CompanyPrintSettings;
}): boolean {
  const { selectedOrders, cmsSettings } = params;
  const printWindow = window.open("", "_blank");
  if (!printWindow) return false;

  const consolidatedMap: Record<string, { name: string; measure: string; quantity: number; orders: string[] }> = {};
  selectedOrders.forEach((o) => {
    const items = parseOrderSummaryClient(o.summary, o.amount, o.items, o.shippingFee, o.cargoCompany).filter(
      (it) => !it.isShipping
    );
    items.forEach((item) => {
      const measure = item.measure || "Standart Paket";
      const key = `${item.name}|||${measure}`;
      if (consolidatedMap[key]) {
        consolidatedMap[key].quantity += item.quantity;
        if (!consolidatedMap[key].orders.includes(o.orderNumber)) {
          consolidatedMap[key].orders.push(o.orderNumber);
        }
      } else {
        consolidatedMap[key] = { name: item.name, measure, quantity: item.quantity, orders: [o.orderNumber] };
      }
    });
  });

  const primaryColor = cmsSettings?.primaryColor || "#b45309";
  const rawCompanyName = cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
  const companyName = /^pekefe/i.test(rawCompanyName) ? rawCompanyName : `PEKEFE · ${rawCompanyName}`;
  const companyAddress = formatCompanyAddressLines(cmsSettings?.contactAddress).join(" · ");
  const companyPhone = cmsSettings?.contactPhone || cmsSettings?.companyGsm || "0534 270 91 40";
  const companyTaxNo = cmsSettings?.companyTaxNo || "3250088534";
  const logoUrl = cmsSettings?.logoUrl || "/logo.png";
  const fullLogoUrl = typeof window !== "undefined" ? window.location.origin + logoUrl : logoUrl;

  const rowsHtml = Object.values(consolidatedMap)
    .map(
      (data) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px; font-weight: bold; color: #1e293b; font-size: 13px;">${escapeHtml(data.name)}</td>
        <td style="padding: 12px; text-align: center; font-weight: 700; color: #475569; font-size: 12px;">${escapeHtml(data.measure)}</td>
        <td style="padding: 12px; text-align: center; font-weight: 900; font-size: 16px; color: ${escapeHtml(primaryColor)};">${data.quantity} Adet</td>
        <td style="padding: 12px; color: #64748b; font-size: 11px;">${escapeHtml(data.orders.join(", "))}</td>
      </tr>
    `
    )
    .join("");

  printWindow.document.write(`
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>Toplu Çeki Listesi - ${escapeHtml(companyName)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 32px; background: #fff; color: #334155; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; }
          th { background: #f8fafc; padding: 12px; font-size: 11px; font-weight: 800; text-transform: uppercase; color: #64748b; border-bottom: 2px solid #e2e8f0; text-align: left; }
          .badge { background: ${escapeHtml(primaryColor)}; color: white; padding: 6px 14px; font-size: 13px; font-weight: 800; border-radius: 6px; display: inline-block; white-space: nowrap; }
        </style>
      </head>
      <body onload="window.print()">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid ${escapeHtml(primaryColor)}; padding-bottom: 16px;">
          <div style="display: flex; align-items: flex-start; gap: 16px; flex: 1; min-width: 0;">
            <img src="${escapeHtml(fullLogoUrl)}" alt="PEKEFE" style="height: 52px; object-fit: contain; flex-shrink: 0; mix-blend-mode: multiply;" onerror="this.style.display='none'" />
            <div style="min-width: 0;">
              <h1 style="margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.5px; color: #1e293b;">${escapeHtml(companyName)}</h1>
              <p style="margin: 3px 0 0 0; color: #64748b; font-size: 12px; font-weight: 600;">Depo Sevkiyat &amp; Toplu Çeki Listesi (Warehouse Picking List)</p>
              <p style="margin: 2px 0 0 0; color: #64748b; font-size: 10px; line-height: 1.4;">${escapeHtml(companyAddress)} · Tel: ${escapeHtml(companyPhone)}${companyTaxNo ? ` · VKN: ${escapeHtml(companyTaxNo)}` : ""}</p>
            </div>
          </div>
          <div style="text-align: right; flex-shrink: 0;">
            <span class="badge">${selectedOrders.length} Sipariş Birleştirildi</span>
            <p style="margin: 6px 0 0 0; font-size: 11px; color: #64748b; font-weight: 600; white-space: nowrap;">Oluşturulma: ${escapeHtml(new Date().toLocaleString("tr-TR"))}</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Ürün Adı</th>
              <th style="text-align: center;">Ölçü / Gramaj</th>
              <th style="text-align: center;">Miktar</th>
              <th>İlgili Sipariş Numaraları</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  return true;
}

export function exportOrdersToExcel(targetOrders: Order[], mode: "selected" | "all") {
  const exportData = targetOrders.map((o) => ({
    "Sipariş No": o.orderNumber,
    "Tarih": o.date,
    "Müşteri / Cari": o.client,
    "Müşteri Tipi": o.type === "B2B" ? "B2B Bayi" : "B2C Perakende",
    "Sipariş Özeti": o.summary,
    "Lojistik & Kargo": `${o.cargoCompany || ""} / ${o.trackingNo || ""}`,
    "Tutar": o.amount,
    "Ödeme Tipi": o.method,
    "Durum": o.status,
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Siparişler");
  const fileSuffix = mode === "selected" ? "Secilenler" : "Tumunu";
  XLSX.writeFile(workbook, `Siparis_Listesi_${fileSuffix}_${new Date().toISOString().split("T")[0]}.xlsx`);
}

export function exportOrdersToPdf(targetOrders: Order[], mode: "selected" | "all") {
  const doc = new jsPDF();
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.text(trToEng("PEKEFE GERÇEK HASAT - SİPARİŞ LİSTESİ"), 14, 15);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.text(trToEng(`Rapor Tarihi: ${new Date().toLocaleString("tr-TR")}`), 14, 22);
  doc.text(trToEng(`Toplam Siparis Sayisi: ${targetOrders.length}`), 14, 27);

  const headers = [["Siparis No", "Tarih", "Musteri / Cari", "Tutar", "Durum"]];
  const rows = targetOrders.map((o) => [
    `#${trToEng(o.orderNumber)}`,
    trToEng(o.date),
    trToEng(o.client),
    `TL ${o.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`,
    trToEng(o.status),
  ]);

  autoTable(doc, {
    startY: 32,
    head: headers,
    body: rows,
    theme: "striped",
    headStyles: { fillColor: [180, 83, 9] },
    styles: { font: "Helvetica", fontSize: 9 },
  });

  const fileSuffix = mode === "selected" ? "Secilenler" : "Tumunu";
  doc.save(`Siparis_Listesi_${fileSuffix}_${new Date().toISOString().split("T")[0]}.pdf`);
}
