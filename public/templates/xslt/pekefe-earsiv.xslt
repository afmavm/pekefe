<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:n1="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  exclude-result-prefixes="n1 cac cbc">

  <xsl:output method="html" encoding="UTF-8" indent="yes" />
  <xsl:decimal-format name="tr" decimal-separator="," grouping-separator="." />

  <xsl:template name="format-date-tr">
    <xsl:param name="dateStr" />
    <xsl:choose>
      <xsl:when test="string-length($dateStr) &gt;= 10">
        <xsl:value-of select="substring($dateStr, 9, 2)" />.<xsl:value-of select="substring($dateStr, 6, 2)" />.<xsl:value-of select="substring($dateStr, 1, 4)" />
      </xsl:when>
      <xsl:otherwise><xsl:value-of select="$dateStr" /></xsl:otherwise>
    </xsl:choose>
  </xsl:template>

  <xsl:template match="/">
    <xsl:for-each select="*[local-name()='Invoice']">
      <html lang="tr">
        <head>
          <meta charset="UTF-8" />
          <title>PEKEFE e-Arşiv Fatura - <xsl:value-of select="cbc:ID" /></title>
          <style type="text/css">
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #2c1e1a;
              background: #ffffff;
              font-size: 10.5px;
              line-height: 1.45;
              padding: 14px;
            }
            .sheet {
              max-width: 820px;
              margin: 0 auto;
              border: 1.5px solid #e6dccf;
              background: #ffffff;
            }
            .top-ribbon {
              height: 7px;
              background: #6b1d2f;
              border-bottom: 2px solid #c5a059;
            }
            .pad { padding: 18px 20px; }
            .w-full { width: 100%; border-collapse: collapse; }
            .header-wrap {
              background: #faf6ef;
              border: 1px solid #e8dfd1;
              padding: 14px 16px;
              margin-bottom: 12px;
            }
            .brand-name {
              font-family: Georgia, "Times New Roman", serif;
              font-size: 17px;
              font-weight: bold;
              color: #6b1d2f;
              letter-spacing: 0.4px;
              margin-bottom: 2px;
            }
            .brand-sub {
              font-size: 8px;
              text-transform: uppercase;
              letter-spacing: 0.9px;
              color: #9b7634;
              font-weight: bold;
              margin-bottom: 8px;
              white-space: nowrap;
            }
            .seller-meta {
              font-size: 10px;
              color: #4a3b35;
              line-height: 1.5;
            }
            .doc-badge {
              display: inline-block;
              background: #6b1d2f;
              color: #faf6ef;
              padding: 5px 13px;
              font-family: Georgia, "Times New Roman", serif;
              font-size: 11.5px;
              font-weight: bold;
              letter-spacing: 1px;
              border-bottom: 2px solid #c5a059;
              margin-bottom: 8px;
              white-space: nowrap;
            }
            .meta-box {
              width: 100%;
              border-collapse: collapse;
              background: #ffffff;
              border: 1px solid #e5dac9;
            }
            .meta-box td {
              padding: 3.5px 6px;
              border-bottom: 1px solid #f1e9dd;
              font-size: 9px;
              white-space: nowrap;
            }
            .meta-box td.lbl {
              color: #7a665b;
              font-weight: bold;
              text-align: left;
              width: 44%;
              background: #fdfaf5;
            }
            .meta-box td.val {
              color: #1f1411;
              font-weight: bold;
              text-align: right;
            }
            .ettn-strip {
              background: #fdfaf5;
              border: 1px solid #e8dfd1;
              border-left: 3px solid #c5a059;
              padding: 6px 10px;
              font-size: 9.5px;
              font-family: "Courier New", monospace;
              color: #4a3b35;
              margin-bottom: 12px;
            }
            .party-table {
              width: 100%;
              border-collapse: separate;
              border-spacing: 0;
              margin-bottom: 12px;
            }
            .party-card {
              width: 49%;
              vertical-align: top;
              border: 1px solid #e5dac9;
              padding: 11px 13px;
              background: #ffffff;
            }
            .party-gap { width: 2%; }
            .card-head {
              font-size: 9px;
              font-weight: bold;
              text-transform: uppercase;
              letter-spacing: 1.2px;
              color: #6b1d2f;
              border-bottom: 1px solid #eadfd0;
              padding-bottom: 4px;
              margin-bottom: 7px;
            }
            .party-title {
              font-size: 12px;
              font-weight: bold;
              color: #1f1411;
              margin-bottom: 4px;
            }
            .party-info {
              font-size: 10px;
              color: #4a3b35;
              line-height: 1.5;
            }
            .items-tbl {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 14px;
            }
            .items-tbl thead th {
              background: #6b1d2f;
              color: #faf6ef;
              font-size: 9.5px;
              font-weight: bold;
              padding: 7px 6px;
              text-align: left;
              border-bottom: 2px solid #c5a059;
            }
            .items-tbl thead th.num { text-align: right; }
            .items-tbl thead th.ctr { text-align: center; }
            .items-tbl tbody td {
              padding: 7px 6px;
              border-bottom: 1px solid #ede4d7;
              font-size: 10px;
              vertical-align: top;
            }
            .items-tbl tbody tr:nth-child(even) td { background: #fcf9f3; }
            .items-tbl tbody td.num { text-align: right; white-space: nowrap; }
            .items-tbl tbody td.ctr { text-align: center; }
            .totals-tbl {
              width: 100%;
              border-collapse: collapse;
              border: 1px solid #e5dac9;
            }
            .totals-tbl td {
              padding: 5px 9px;
              border-bottom: 1px solid #f0e8dc;
              font-size: 10px;
            }
            .totals-tbl td.lbl {
              color: #5a4942;
              font-weight: bold;
              background: #fdfaf5;
            }
            .totals-tbl td.val {
              text-align: right;
              font-weight: bold;
              color: #1f1411;
              white-space: nowrap;
            }
            .totals-tbl tr.grand td {
              background: #6b1d2f;
              color: #ffffff;
              font-size: 11.5px;
              border-top: 2px solid #c5a059;
            }
            .notes-box {
              border: 1px solid #e8dfd1;
              background: #faf6ef;
              padding: 9px 12px;
              font-size: 9.5px;
              color: #4a3b35;
            }
            .earsiv-legal {
              margin-top: 8px;
              padding: 7px 10px;
              border: 1px solid #d9c9b2;
              background: #fdfaf5;
              color: #6b1d2f;
              font-size: 9.5px;
              font-weight: bold;
            }
            .footer-line {
              margin-top: 14px;
              padding-top: 8px;
              border-top: 1px solid #e6dccf;
              text-align: center;
              font-size: 8.5px;
              color: #847269;
            }
            @media print {
              body { padding: 0; }
              .sheet { border: none; max-width: 100%; }
              @page { margin: 8mm; }
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="top-ribbon">&#160;</div>
            <div class="pad">
              <div class="header-wrap">
                <table class="w-full">
                  <tr>
                    <td style="width: 55%; vertical-align: top; padding-right: 12px;">
                      <table style="border-collapse: collapse; margin-bottom: 6px;">
                        <tr>
                          <td style="vertical-align: middle; padding-right: 10px;">
                            <svg width="38" height="42" viewBox="0 0 38 42" xmlns="http://www.w3.org/2000/svg">
                              <path d="M19 2 L35 8 L35 21 C35 31 27 37.5 19 40.5 C11 37.5 3 31 3 21 L3 8 Z" fill="#6b1d2f" stroke="#c5a059" stroke-width="2" />
                              <path d="M19 7 C15 13 13 18 19 27 C25 18 23 13 19 7 Z" fill="#c5a059" />
                              <circle cx="19" cy="31" r="2.2" fill="#faf6ef" />
                            </svg>
                          </td>
                          <td style="vertical-align: middle;">
                            <div class="brand-name">PEKEFE</div>
                            <div class="brand-sub">İSPİR YÖRESEL ÜRÜNLER · 2014'TEN BERİ</div>
                          </td>
                        </tr>
                      </table>
                      <div class="seller-meta">
                        <strong><xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PartyName/cbc:Name" /></strong>
                        <xsl:if test="cac:AccountingSupplierParty/cac:Party/cac:Person/cbc:FirstName">
                          (<xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:Person/cbc:FirstName" />&#160;<xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:Person/cbc:FamilyName" />)
                        </xsl:if>
                        <br />
                        <xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cbc:StreetName" /><br />
                        <xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cbc:CitySubdivisionName" /> / <xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cbc:CityName" /><br />
                        <strong>Vergi Dairesi:</strong>&#160;<xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme/cbc:Name" /> ·
                        <strong><xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID/@schemeID" />:</strong>&#160;<xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID" />
                        <xsl:if test="cac:AccountingSupplierParty/cac:Party/cbc:WebsiteURI">
                          <br />Web: <xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cbc:WebsiteURI" />
                        </xsl:if>
                        <xsl:if test="cac:AccountingSupplierParty/cac:Party/cac:Contact/cbc:Telephone or cac:AccountingSupplierParty/cac:Party/cac:Contact/cbc:ElectronicMail">
                          <br />
                          <xsl:if test="cac:AccountingSupplierParty/cac:Party/cac:Contact/cbc:Telephone">
                            Tel: <xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:Contact/cbc:Telephone" />
                          </xsl:if>
                          <xsl:if test="cac:AccountingSupplierParty/cac:Party/cac:Contact/cbc:ElectronicMail">
                            &#160;| E-Posta: <xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cac:Contact/cbc:ElectronicMail" />
                          </xsl:if>
                        </xsl:if>
                      </div>
                    </td>
                    <td style="width: 45%; vertical-align: top; text-align: right;">
                      <div class="doc-badge">E-ARŞİV FATURA</div>
                      <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                          <td style="width: 68%; vertical-align: top; padding-right: 8px;">
                            <table class="meta-box">
                              <tr><td class="lbl">Özelleştirme No</td><td class="val"><xsl:value-of select="cbc:CustomizationID" /></td></tr>
                              <tr><td class="lbl">Senaryo</td><td class="val"><xsl:value-of select="cbc:ProfileID" /></td></tr>
                              <tr><td class="lbl">Fatura Tipi</td><td class="val"><xsl:value-of select="cbc:InvoiceTypeCode" /></td></tr>
                              <tr><td class="lbl">Fatura No</td><td class="val" style="color: #6b1d2f;"><xsl:value-of select="cbc:ID" /></td></tr>
                              <tr>
                                <td class="lbl">Tarih / Saat</td>
                                <td class="val">
                                  <xsl:call-template name="format-date-tr"><xsl:with-param name="dateStr" select="cbc:IssueDate" /></xsl:call-template>
                                  &#160;<xsl:value-of select="substring(cbc:IssueTime, 1, 8)" />
                                </td>
                              </tr>
                            </table>
                          </td>
                          <td style="width: 32%; vertical-align: middle; text-align: center; border: 1px dashed #c5a059; background: #ffffff; padding: 4px;">
                            <div id="qrcode" class="qrcode" style="min-height: 76px; font-size: 8px; color: #9b7634; padding-top: 26px;">e-ARŞİV QR</div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </div>

              <div class="ettn-strip">
                <strong>ETTN (UUID):</strong>&#160;<xsl:value-of select="cbc:UUID" />
                <xsl:if test="cac:OrderReference/cbc:ID">
                  &#160;&#160;|&#160;&#160;<strong>Sipariş No:</strong>&#160;<xsl:value-of select="cac:OrderReference/cbc:ID" />
                </xsl:if>
              </div>

              <table class="party-table">
                <tr>
                  <td class="party-card">
                    <div class="card-head">SAYIN / ALICI BİLGİLERİ</div>
                    <div class="party-title"><xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PartyName/cbc:Name" /></div>
                    <div class="party-info">
                      <xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cbc:StreetName" /><br />
                      <xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cbc:CitySubdivisionName" /> / <xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cbc:CityName" /><br />
                      <xsl:if test="cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme/cbc:Name">
                        <strong>Vergi Dairesi:</strong>&#160;<xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme/cbc:Name" /><br />
                      </xsl:if>
                      <strong><xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PartyIdentification/cbc:ID/@schemeID" />:</strong>&#160;<xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:PartyIdentification/cbc:ID" />
                      <xsl:if test="cac:AccountingCustomerParty/cac:Party/cac:Contact/cbc:Telephone">
                        <br />Tel: <xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:Contact/cbc:Telephone" />
                      </xsl:if>
                      <xsl:if test="cac:AccountingCustomerParty/cac:Party/cac:Contact/cbc:ElectronicMail">
                        <br />E-Posta: <xsl:value-of select="cac:AccountingCustomerParty/cac:Party/cac:Contact/cbc:ElectronicMail" />
                      </xsl:if>
                    </div>
                  </td>
                  <td class="party-gap">&#160;</td>
                  <td class="party-card">
                    <div class="card-head">E-TİCARET &amp; GÖNDERİM BİLGİLERİ</div>
                    <div class="party-info">
                      <strong>Gönderim Şekli:</strong>&#160;
                      <xsl:choose>
                        <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='SendingType' or cbc:DocumentTypeCode='SEND_TYPE']/cbc:ID">
                          <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='SendingType' or cbc:DocumentTypeCode='SEND_TYPE']/cbc:ID" />
                        </xsl:when>
                        <xsl:otherwise>ELEKTRONIK</xsl:otherwise>
                      </xsl:choose><br />
                      <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_WEBSITE' or cbc:DocumentTypeCode='WebAddress']/cbc:ID">
                        <strong>Satış Platformu:</strong>&#160;<xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_WEBSITE' or cbc:DocumentTypeCode='WebAddress']/cbc:ID" /><br />
                      </xsl:if>
                      <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD']/cbc:ID">
                        <strong>Ödeme Şekli:</strong>&#160;<xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD']/cbc:ID" /><br />
                      </xsl:if>
                      <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_AGENT']/cbc:ID">
                        <strong>Ödeme Aracısı:</strong>&#160;<xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_AGENT']/cbc:ID" /><br />
                      </xsl:if>
                      <xsl:if test="cac:Delivery/cac:CarrierParty/cac:PartyName/cbc:Name">
                        <strong>Taşıyıcı / Kargo:</strong>&#160;<xsl:value-of select="cac:Delivery/cac:CarrierParty/cac:PartyName/cbc:Name" /><br />
                      </xsl:if>
                      <strong>İşletme Kayıt No:</strong> TR-25-K-006126
                    </div>
                  </td>
                </tr>
              </table>

              <table class="items-tbl">
                <thead>
                  <tr>
                    <th class="ctr" style="width: 5%;">No</th>
                    <th style="width: 39%;">Mal / Hizmet Açıklaması</th>
                    <th class="num" style="width: 11%;">Miktar</th>
                    <th class="num" style="width: 13%;">Birim Fiyat</th>
                    <th class="ctr" style="width: 8%;">KDV %</th>
                    <th class="num" style="width: 11%;">KDV Tutarı</th>
                    <th class="num" style="width: 13%;">Mal Hizmet Tutarı</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="cac:InvoiceLine">
                    <tr>
                      <td class="ctr"><xsl:value-of select="cbc:ID" /></td>
                      <td>
                        <strong><xsl:value-of select="cac:Item/cbc:Name" /></strong>
                        <xsl:if test="cac:Item/cbc:Description">
                          <div style="font-size: 9px; color: #7a665b;"><xsl:value-of select="cac:Item/cbc:Description" /></div>
                        </xsl:if>
                      </td>
                      <td class="num">
                        <xsl:value-of select="format-number(cbc:InvoicedQuantity, '#.##0,##', 'tr')" />&#160;
                        <xsl:choose>
                          <xsl:when test="cbc:InvoicedQuantity/@unitCode='C62'">Adet</xsl:when>
                          <xsl:when test="cbc:InvoicedQuantity/@unitCode='KGM'">Kg</xsl:when>
                          <xsl:when test="cbc:InvoicedQuantity/@unitCode='LTR'">Lt</xsl:when>
                          <xsl:otherwise><xsl:value-of select="cbc:InvoicedQuantity/@unitCode" /></xsl:otherwise>
                        </xsl:choose>
                      </td>
                      <td class="num">
                        <xsl:value-of select="format-number(cac:Price/cbc:PriceAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" />
                      </td>
                      <td class="ctr">%<xsl:value-of select="cac:TaxTotal/cac:TaxSubtotal/cbc:Percent" /></td>
                      <td class="num">
                        <xsl:value-of select="format-number(cac:TaxTotal/cbc:TaxAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" />
                      </td>
                      <td class="num">
                        <strong><xsl:value-of select="format-number(cbc:LineExtensionAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" /></strong>
                      </td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>

              <table class="w-full">
                <tr>
                  <td style="width: 56%; vertical-align: top; padding-right: 14px;">
                    <div class="notes-box">
                      <strong>Notlar &amp; Açıklamalar:</strong>
                      <xsl:for-each select="cbc:Note">
                        <div>• <xsl:value-of select="." /></div>
                      </xsl:for-each>
                    </div>
                    <div class="earsiv-legal">
                      e-Arşiv izni kapsamında elektronik ortamda iletilmiştir.<br />
                      İrsaliye yerine geçer.
                    </div>
                  </td>
                  <td style="width: 44%; vertical-align: top;">
                    <table class="totals-tbl">
                      <tr>
                        <td class="lbl">Mal Hizmet Toplam Tutarı</td>
                        <td class="val"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:LineExtensionAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                      <xsl:if test="cac:LegalMonetaryTotal/cbc:AllowanceTotalAmount &gt; 0">
                        <tr>
                          <td class="lbl">Toplam İskonto</td>
                          <td class="val">-<xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:AllowanceTotalAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                        </tr>
                      </xsl:if>
                      <tr>
                        <td class="lbl">Net Tutar (Matrah)</td>
                        <td class="val"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                      <xsl:for-each select="cac:TaxTotal/cac:TaxSubtotal">
                        <tr>
                          <td class="lbl">Hesaplanan KDV (%<xsl:value-of select="cbc:Percent" />)</td>
                          <td class="val"><xsl:value-of select="format-number(cbc:TaxAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../../cbc:DocumentCurrencyCode" /></td>
                        </tr>
                      </xsl:for-each>
                      <tr>
                        <td class="lbl">Vergiler Dahil Toplam Tutar</td>
                        <td class="val"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                      <tr class="grand">
                        <td class="lbl" style="background:#6b1d2f; color:#faf6ef;">Ödenecek Tutar</td>
                        <td class="val" style="color:#ffffff;"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:PayableAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div class="footer-line">
                Bu e-Arşiv Fatura 213 sayılı V.U.K. ve GİB UBL-TR v1.2 standartlarına göre elektronik ortamda düzenlenmiştir · PEKEFE İspir Yöresel Ürünler
              </div>
            </div>
          </div>
        </body>
      </html>
    </xsl:for-each>
  </xsl:template>
</xsl:stylesheet>
