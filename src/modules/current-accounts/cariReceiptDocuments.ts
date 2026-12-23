import { jsPDF } from "jspdf";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { escapeHtml } from "@/lib/sanitize-html";
import { getReceiptNo, sayiyiYaziyaCevir } from "./helpers";

export function printCariReceipt(data: any, account: any) {
    if (!data || !account) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Yazıcı penceresi engellendi. Pop-up izni veriniz.");
      return;
    }

    const receiptNo = getReceiptNo(data);
    const dateStr = data.date ? new Date(data.date).toLocaleString("tr-TR") : new Date().toLocaleString("tr-TR");
    const amountInWords = sayiyiYaziyaCevir(data.amount);
    
    const companyName = "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
    const companyAddress = "Çamlıca Mah., İspir / ERZURUM";
    const companyTax = "İspir V.D. - 3250088534";
    
    const clientCode = account.cariKod || "-";
    const clientTax = (account.taxOffice && account.taxNo) ? `${account.taxOffice} - ${account.taxNo}` : (account.taxNo || account.tckn || "-");
    const clientPhone = account.phone || "-";
    const clientEmail = account.email || "-";
    const clientAddress = account.address || "Belirtilmemis";

    const isOdeme = !!data.isOdeme;
    const descriptionSub = data.description ? `<br/><span style="font-size: 9px; color: #64748b; font-weight: 500;">Not: ${escapeHtml(data.description)}</span>` : "";
    const bakiyeColor = data.newBalance > 0 ? '#ef4444' : '#10b981';

    const receiptHtml = `
      <div style="padding: 40px; font-family: 'Plus Jakarta Sans', sans-serif; color: #1e293b; max-width: 800px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; background: #fff; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); box-sizing: border-box;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid ${isOdeme ? '#ef4444' : '#f97316'}; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h2 style="margin: 0 0 5px 0; font-size: 16px; font-weight: 800; color: #0f172a; text-transform: uppercase;">${companyName}</h2>
            <p style="margin: 0; font-size: 11px; color: #64748b; line-height: 1.4;">${companyAddress}</p>
            <p style="margin: 3px 0 0 0; font-size: 11px; color: #64748b; font-weight: 700;">VD/No: ${companyTax}</p>
          </div>
          <div style="text-align: right;">
            <div style="background: ${isOdeme ? '#ef444415' : '#f9731615'}; color: ${isOdeme ? '#ef4444' : '#f97316'}; padding: 6px 14px; font-size: 11px; font-weight: 800; border-radius: 6px; display: inline-block; border: 1px solid ${isOdeme ? '#ef444430' : '#f9731630'}; text-transform: uppercase; letter-spacing: 0.5px;">${isOdeme ? "ODEME FISI" : "TAHSILAT MAKBUZU"}</div>
            <p style="margin: 8px 0 0 0; font-size: 14px; font-weight: 800; color: #0f172a;">No: #${escapeHtml(receiptNo)}</p>
            <p style="margin: 3px 0 0 0; font-size: 10px; color: #94a3b8; font-weight: 600;">Tarih: ${escapeHtml(dateStr)}</p>
          </div>
        </div>

        <!-- Info Grid -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; font-size: 11px;">
          <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #fafafa;">
            <div style="font-weight: 800; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 4px;">${isOdeme ? "Odeme Yapilan Cari Bilgileri" : "Odeyen Cari Bilgileri"}</div>
            <p style="margin: 0; font-weight: 800; font-size: 12px; color: #0f172a;">${escapeHtml(data.cariName)}</p>
            <p style="margin: 4px 0 0 0; color: #475569;"><b>Cari Kodu:</b> ${escapeHtml(clientCode)}</p>
            <p style="margin: 4px 0 0 0; color: #475569;"><b>Vergi Dairesi & No:</b> ${escapeHtml(clientTax)}</p>
            <p style="margin: 4px 0 0 0; color: #475569;"><b>Iletisim:</b> Tel: ${escapeHtml(clientPhone)} | E-posta: ${escapeHtml(clientEmail)}</p>
            <p style="margin: 4px 0 0 0; color: #475569; max-height: 40px; overflow: hidden; text-overflow: ellipsis;"><b>Adres:</b> ${escapeHtml(clientAddress)}</p>
          </div>
          <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #fafafa;">
            <div style="font-weight: 800; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 4px;">Islem Detaylari</div>
            <p style="margin: 0; color: #475569;"><b>Odeme Yontemi:</b> <span style="font-weight: 700; color: #0f172a;">${escapeHtml(data.paymentMethod)}</span></p>
            <p style="margin: 4px 0 0 0; color: #475569;"><b>Aciklama:</b> ${escapeHtml(data.description || (isOdeme ? 'Cari Hesap Odeme Islemi' : 'Cari Hesap Tahsilat Islemi'))}</p>
            <p style="margin: 4px 0 0 0; color: #475569;"><b>Kapatilan Fatura Adedi:</b> ${escapeHtml(data.closedInvoicesCount)} Adet</p>
            <p style="margin: 4px 0 0 0; color: #475569;"><b>Kalan Cari Bakiye:</b> <span style="font-weight: 700; color: ${bakiyeColor}">${data.newBalance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</span></p>
          </div>
        </div>

        <!-- Table of Payments -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
          <thead>
            <tr style="border-bottom: 2px solid #e2e8f0; text-align: left; font-weight: 800; color: #94a3b8; text-transform: uppercase;">
              <th style="padding: 8px; width: 60%;">Aciklama / Kalem</th>
              <th style="padding: 8px; text-align: right; width: 40%;">${isOdeme ? "Odenen Tutar" : "Tahsil Edilen Tutar"}</th>
            </tr>
          </thead>
          <tbody>
            <tr style="background: #fafafa; border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 12px 8px; font-weight: 700; color: #0f172a;">
                ${isOdeme ? `${escapeHtml(data.cariName)} cari hesabina odeme (${escapeHtml(data.paymentMethod)})` : `${escapeHtml(data.cariName)} cari hesabindan tahsilat (${escapeHtml(data.paymentMethod)})`}
                ${descriptionSub}
              </td>
              <td style="padding: 12px 8px; text-align: right; font-weight: 800; font-size: 14px; color: #0f172a;">
                ${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Total Box -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #cbd5e1; padding-top: 16px; margin-bottom: 40px;">
          <div style="font-size: 10px; color: #64748b; font-style: italic; max-width: 60%;">
            <b>Yalniz:</b> <span style="font-weight: 800; color: #0f172a; text-transform: capitalize;">${amountInWords}</span>
          </div>
          <div style="text-align: right; width: 220px; font-size: 11px;">
            <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: 14px; color: ${isOdeme ? '#ef4444' : '#f97316'}; border-top: 2px solid ${isOdeme ? '#ef4444' : '#f97316'}; padding-top: 8px;">
              <span>TOPLAM TUTAR:</span>
              <span>${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</span>
            </div>
          </div>
        </div>

        <!-- Signatures -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 80px; text-align: center; font-size: 11px; margin-top: 40px; border-top: 1px dashed #e2e8f0; padding-top: 30px;">
          <div>
            <p style="margin: 0; font-weight: 800; color: #475569; text-transform: uppercase;">${isOdeme ? "Teslim Eden (Odeyen)" : "Teslim Eden (Musteri)"}</p>
            <p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 9px;">Ad Soyad / Imza</p>
            <div style="height: 60px;"></div>
            <p style="margin: 0; font-weight: 700; color: #0f172a;">${isOdeme ? "PEKEFE İspir Yöresel Ürünler" : escapeHtml(data.cariName)}</p>
          </div>
          <div>
            <p style="margin: 0; font-weight: 800; color: #475569; text-transform: uppercase;">${isOdeme ? "Teslim Alan (Alici)" : "Teslim Alan (Tahsil Eden)"}</p>
            <p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 9px;">Ad Soyad / Kase / Imza</p>
            <div style="height: 60px;"></div>
            <p style="margin: 0; font-weight: 700; color: #0f172a;">${isOdeme ? escapeHtml(data.cariName) : "PEKEFE İspir Yöresel Ürünler"}</p>
          </div>
        </div>

        <!-- Footer Notice -->
        <div style="margin-top: 40px; border-top: 1px solid #cbd5e1; padding-top: 15px; text-align: center; font-size: 9px; color: #94a3b8; line-height: 1.4;">
          <p style="margin: 0; font-weight: 700; color: #64748b;">Bu belge sistem uzerinden dijital olarak olusturulmustur ve mali degeri yoktur.</p>
          <p style="margin: 3px 0 0 0;">PEKEFE İspir Yöresel Ürünler | Çamlıca Mah. İspir / Erzurum | www.pekefe.com</p>
        </div>

      </div>
    `;

    printWindow.document.write(`
      <html>
        <head>
          <title>${isOdeme ? "Odeme Fisi" : "Tahsilat Makbuzu"} - #${escapeHtml(receiptNo)}</title>
          <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Plus Jakarta Sans', sans-serif; padding: 20px; background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            @media print {
              body { background: #fff; padding: 0; }
              div { border: none !important; box-shadow: none !important; margin: 0 !important; border-radius: 0 !important; }
            }
          </style>
        </head>
        <body onload="window.print()">
          ${receiptHtml}
        </body>
      </html>
    `);
    printWindow.document.close();
    toast.success(isOdeme ? "🧾 Ödeme Fişi hazırlandı ve yazıcıya gönderildi." : "🧾 Tahsilat Makbuzu hazırlandı ve yazıcıya gönderildi.");
  };

export function downloadCariReceiptPDF(data: any, account: any) {
    if (!data || !account) return;

    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const sanitize = (txt: any): string => {
        if (txt === null || txt === undefined) return "";
        return String(txt)
          .replace(/ğ/g, "g").replace(/Ğ/g, "G")
          .replace(/ü/g, "u").replace(/Ü/g, "U")
          .replace(/ş/g, "s").replace(/Ş/g, "S")
          .replace(/ı/g, "i").replace(/İ/g, "I")
          .replace(/ö/g, "o").replace(/Ö/g, "O")
          .replace(/ç/g, "c").replace(/Ç/g, "C");
      };

      const isOdeme = !!data.isOdeme;
      const receiptNo = getReceiptNo(data);
      const dateStr = data.date ? new Date(data.date).toLocaleString("tr-TR") : new Date().toLocaleString("tr-TR");
      const amountInWords = sayiyiYaziyaCevir(data.amount);

      // --- Header Border ---
      doc.setDrawColor(isOdeme ? 239 : 249, isOdeme ? 68 : 115, isOdeme ? 68 : 22);
      doc.setLineWidth(1);
      doc.line(14, 15, 196, 15);

      // --- Company Title ---
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("PEKEFE ISPIR YORESEL URUNLER", 14, 21);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("Camlica Mah. No:00, Ispir / ERZURUM", 14, 25);
      doc.text("Ispir V.D. - 3250088534", 14, 29);

      // --- Receipt Badge ---
      doc.setFillColor(isOdeme ? 254 : 254, isOdeme ? 242 : 242, isOdeme ? 242 : 235); // Solid light red or orange background
      doc.setDrawColor(isOdeme ? 239 : 249, isOdeme ? 68 : 115, isOdeme ? 68 : 22);
      doc.setLineWidth(0.2);
      doc.rect(140, 19, 56, 10, "FD");

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(isOdeme ? 239 : 249, isOdeme ? 68 : 115, isOdeme ? 68 : 22);
      doc.text(isOdeme ? "ODEME FISI" : "TAHSILAT MAKBUZU", 143, 25);

      // --- Metadata ---
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(isOdeme ? `Fis No: #${receiptNo}` : `Makbuz No: #${receiptNo}`, 140, 34);
      doc.text(`Tarih: ${dateStr}`, 140, 38);

      // --- Client Info Block ---
      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(250, 250, 250);
      doc.rect(14, 45, 88, 42, "FD"); // Height increased to 42 for better spacing

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105); // Improved contrast from 148, 163, 184
      doc.text(isOdeme ? "ODEME YAPILAN CARI BILGILERI" : "ODEYEN CARI HESAP BILGILERI", 18, 51);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitize(data.cariName).substring(0, 38), 18, 57);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(`Cari Kodu: ${account.cariKod || "-"}`, 18, 63);
      doc.text(`VD/No: ${account.taxNo || account.tckn || "-"}`, 18, 68);
      doc.text(`Tel: ${account.phone || "-"}`, 18, 73);
      doc.text(`E-posta: ${account.email || "-"}`, 18, 78);
      doc.text(`Adres: ${sanitize(account.address || "Belirtilmemis").substring(0, 44)}`, 18, 83);

      // --- Action Info Block ---
      doc.setFillColor(250, 250, 250);
      doc.rect(108, 45, 88, 42, "FD"); // Height increased to 42

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105); // Improved contrast
      doc.text("ISLEM DETAYLARI", 112, 51);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(`Odeme Yontemi: ${sanitize(data.paymentMethod)}`, 112, 57);
      doc.text(`Aciklama: ${sanitize(data.description || (isOdeme ? "Odeme islemi" : "Cari Hesap Tahsilati")).substring(0, 44)}`, 112, 63);
      doc.text(`Kapatilan Fatura: ${data.closedInvoicesCount} Adet`, 112, 68);
      doc.text(`Kalan Cari Bakiye: ${data.newBalance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TRY`, 112, 73);

      // --- Table Headers ---
      doc.setFillColor(15, 23, 42);
      doc.rect(14, 92, 182, 7, "F"); // y shifted by 2mm for perfect spacing below 87mm height boxes

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text("Islem Aciklamasi / Kalem", 18, 97);
      doc.text(isOdeme ? "Odenen Tutar" : "Tahsil Edilen Tutar", 160, 97);

      // --- Table Row ---
      doc.setFillColor(250, 250, 250);
      doc.setDrawColor(226, 232, 240);
      doc.rect(14, 99, 182, 12, "FD");

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(isOdeme ? `${sanitize(data.cariName).substring(0, 50)} cari hesabina odeme (${data.paymentMethod})` : `${sanitize(data.cariName).substring(0, 50)} cari hesabindan tahsilat (${data.paymentMethod})`, 18, 105);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Aciklama: ${sanitize(data.description || (isOdeme ? "Odeme islemi" : "Tahsilat islemi")).substring(0, 75)}`, 18, 109);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TRY`, 160, 107);

      // --- Total Line ---
      doc.setLineWidth(0.5);
      doc.setDrawColor(isOdeme ? 239 : 249, isOdeme ? 68 : 115, isOdeme ? 68 : 22);
      doc.line(14, 118, 196, 118);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      
      const formattedAmountWords = `Yalniz: ${sanitize(amountInWords)}`;
      const displayAmountWords = formattedAmountWords.length > 65
        ? formattedAmountWords.substring(0, 65) + "..."
        : formattedAmountWords;
      doc.text(displayAmountWords, 14, 124);

      doc.setTextColor(isOdeme ? 239 : 249, isOdeme ? 68 : 115, isOdeme ? 68 : 22);
      doc.text(`TOPLAM TUTAR: ${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TRY`, 138, 124);

      // --- Signatures ---
      doc.setLineWidth(0.2);
      doc.setDrawColor(226, 232, 240);
      doc.line(14, 137, 196, 137);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(isOdeme ? "TESLIM EDEN (ODEYEN)" : "TESLIM EDEN (MUSTERI)", 35, 144);
      doc.text(isOdeme ? "TESLIM ALAN (ALICI)" : "TESLIM ALAN (TAHSILAT EDEN)", 125, 144);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139); // Improved contrast from 148, 163, 184
      doc.text("Ad Soyad / Imza", 42, 148);
      doc.text("Ad Soyad / Kase / Imza", 135, 148);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(isOdeme ? "PEKEFE Ispir Yoresel Urunler" : sanitize(data.cariName).substring(0, 38), 30, 174);
      doc.text(isOdeme ? sanitize(data.cariName).substring(0, 38) : "PEKEFE Ispir Yoresel Urunler", 125, 174);

      // --- Footer Notice ---
      doc.setDrawColor(226, 232, 240);
      doc.line(14, 192, 196, 192);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139); // Improved contrast from 148, 163, 184
      doc.text("Bu belge sistem uzerinden dijital olarak olusturulmustur ve resmi mali degeri yoktur.", 45, 197);
      doc.text("PEKEFE Ispir Yoresel Urunler | Camlica Mah. No:00 Ispir / Erzurum | www.pekefe.com", 48, 201);

      doc.save(isOdeme ? `Odeme_Fisi_${receiptNo}.pdf` : `Tahsilat_Makbuzu_${receiptNo}.pdf`);
      toast.success(isOdeme ? "📥 PDF Fişi indirildi." : "📥 PDF Makbuzu indirildi.");
    } catch (err) {
      console.error(err);
      toast.error("PDF oluşturulurken hata meydana geldi.");
    }
  };

