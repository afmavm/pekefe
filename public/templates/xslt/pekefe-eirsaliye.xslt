<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:n1="urn:oasis:names:specification:ubl:schema:xsd:DespatchAdvice-2"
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
    <xsl:for-each select="*[local-name()='DespatchAdvice']">
      <html lang="tr">
        <head>
          <meta charset="UTF-8" />
          <title>PEKEFE e-İrsaliye - <xsl:value-of select="cbc:ID" /></title>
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
            .ship-box {
              border: 1px solid #e5dac9;
              background: #faf6ef;
              padding: 10px 13px;
              margin-bottom: 12px;
            }
            .ship-grid {
              width: 100%;
              border-collapse: collapse;
              font-size: 9.5px;
            }
            .ship-grid td {
              padding: 3px 6px;
              width: 25%;
              vertical-align: top;
            }
            .ship-lbl {
              color: #7a665b;
              font-weight: bold;
              font-size: 8.5px;
              text-transform: uppercase;
            }
            .ship-val {
              color: #1f1411;
              font-weight: bold;
              margin-top: 1px;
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
              vertical-align: middle;
            }
            .items-tbl tbody tr:nth-child(even) td { background: #fcf9f3; }
            .items-tbl tbody td.num { text-align: right; white-space: nowrap; }
            .items-tbl tbody td.ctr { text-align: center; }
            .qty-pill {
              display: inline-block;
              background: #faf6ef;
              border: 1px solid #c5a059;
              color: #6b1d2f;
              font-weight: bold;
              padding: 2px 9px;
              font-size: 10.5px;
            }
            .sig-tbl {
              width: 100%;
              border-collapse: separate;
              border-spacing: 12px 0;
              margin-top: 18px;
            }
            .sig-cell {
              width: 33.3%;
              border: 1px solid #e5dac9;
              background: #fdfaf5;
              padding: 10px;
              text-align: center;
              height: 76px;
              vertical-align: top;
            }
            .sig-title {
              font-size: 9px;
              font-weight: bold;
              color: #6b1d2f;
              text-transform: uppercase;
              letter-spacing: 0.8px;
              border-bottom: 1px solid #eadfd0;
              padding-bottom: 4px;
              margin-bottom: 18px;
            }
            .sig-sub {
              font-size: 8.5px;
              color: #847269;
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
                        <strong><xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PartyName/cbc:Name" /></strong><br />
                        <xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PostalAddress/cbc:StreetName" /><br />
                        <xsl:if test="cac:DespatchSupplierParty/cac:Party/cac:PostalAddress/cbc:CitySubdivisionName">
                          <xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PostalAddress/cbc:CitySubdivisionName" /> /
                        </xsl:if>
                        <xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PostalAddress/cbc:CityName" /><br />
                        <strong>Vergi Dairesi:</strong>&#160;<xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme/cbc:Name" /> ·
                        <strong><xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID/@schemeID" />:</strong>&#160;<xsl:value-of select="cac:DespatchSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID" />
                      </div>
                    </td>
                    <td style="width: 45%; vertical-align: top; text-align: right;">
                      <div class="doc-badge">E-İRSALİYE</div>
                      <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                          <td style="width: 68%; vertical-align: top; padding-right: 8px;">
                            <table class="meta-box">
                              <tr><td class="lbl">Özelleştirme No</td><td class="val"><xsl:value-of select="cbc:CustomizationID" /></td></tr>
                              <tr><td class="lbl">Senaryo</td><td class="val"><xsl:value-of select="cbc:ProfileID" /></td></tr>
                              <tr><td class="lbl">İrsaliye Tipi</td><td class="val"><xsl:value-of select="cbc:DespatchAdviceTypeCode" /></td></tr>
                              <tr><td class="lbl">İrsaliye No</td><td class="val" style="color: #6b1d2f;"><xsl:value-of select="cbc:ID" /></td></tr>
                              <tr>
                                <td class="lbl">Düzenleme</td>
                                <td class="val">
                                  <xsl:call-template name="format-date-tr"><xsl:with-param name="dateStr" select="cbc:IssueDate" /></xsl:call-template>
                                  &#160;<xsl:value-of select="substring(cbc:IssueTime, 1, 8)" />
                                </td>
                              </tr>
                            </table>
                          </td>
                          <td style="width: 32%; vertical-align: middle; text-align: center; border: 1px dashed #c5a059; background: #ffffff; padding: 4px;">
                            <div id="qrcode" class="qrcode" style="min-height: 76px; font-size: 8px; color: #9b7634; padding-top: 26px;">İRSALİYE QR</div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </div>

              <div class="ettn-strip">
                <strong>ETTN (UUID):</strong>&#160;<xsl:value-of select="cbc:UUID" />
                <xsl:if test="cac:AdditionalDocumentReference/cbc:ID">
                  &#160;&#160;|&#160;&#160;<strong>İlgili Belge / Fatura:</strong>&#160;<xsl:value-of select="cac:AdditionalDocumentReference/cbc:ID" />
                </xsl:if>
              </div>

              <table class="party-table">
                <tr>
                  <td class="party-card">
                    <div class="card-head">ALICI / TESLİM ALACAK TARAF</div>
                    <div class="party-title"><xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PartyName/cbc:Name" /></div>
                    <div class="party-info">
                      <xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PostalAddress/cbc:StreetName" /><br />
                      <xsl:if test="cac:DeliveryCustomerParty/cac:Party/cac:PostalAddress/cbc:CitySubdivisionName">
                        <xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PostalAddress/cbc:CitySubdivisionName" /> /
                      </xsl:if>
                      <xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PostalAddress/cbc:CityName" /><br />
                      <strong><xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PartyIdentification/cbc:ID/@schemeID" />:</strong>&#160;<xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PartyIdentification/cbc:ID" />
                    </div>
                  </td>
                  <td class="party-gap">&#160;</td>
                  <td class="party-card">
                    <div class="card-head">TESLİMAT ADRESİ</div>
                    <div class="party-info">
                      <xsl:choose>
                        <xsl:when test="cac:Shipment/cac:Delivery/cac:DeliveryAddress/cbc:StreetName">
                          <xsl:value-of select="cac:Shipment/cac:Delivery/cac:DeliveryAddress/cbc:StreetName" /><br />
                          <xsl:value-of select="cac:Shipment/cac:Delivery/cac:DeliveryAddress/cbc:CityName" /> / <xsl:value-of select="cac:Shipment/cac:Delivery/cac:DeliveryAddress/cac:Country/cbc:Name" />
                        </xsl:when>
                        <xsl:otherwise>
                          <xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PostalAddress/cbc:StreetName" /><br />
                          <xsl:value-of select="cac:DeliveryCustomerParty/cac:Party/cac:PostalAddress/cbc:CityName" />
                        </xsl:otherwise>
                      </xsl:choose>
                      <br /><br />
                      <strong>İşletme Kayıt No:</strong> TR-25-K-006126
                    </div>
                  </td>
                </tr>
              </table>

              <div class="ship-box">
                <div class="card-head" style="margin-bottom: 6px;">SEVKİYAT, TAŞIYICI VE ARAÇ BİLGİLERİ</div>
                <table class="ship-grid">
                  <tr>
                    <td>
                      <div class="ship-lbl">Taşıyıcı Firma</div>
                      <div class="ship-val">
                        <xsl:choose>
                          <xsl:when test="cac:Shipment/cac:DeliveryTerms/cac:CarrierParty/cac:PartyName/cbc:Name">
                            <xsl:value-of select="cac:Shipment/cac:DeliveryTerms/cac:CarrierParty/cac:PartyName/cbc:Name" />
                          </xsl:when>
                          <xsl:when test="cac:Shipment/cac:Delivery/cac:CarrierParty/cac:PartyName/cbc:Name">
                            <xsl:value-of select="cac:Shipment/cac:Delivery/cac:CarrierParty/cac:PartyName/cbc:Name" />
                          </xsl:when>
                          <xsl:otherwise>Kendi Aracımız / Kargo</xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </td>
                    <td>
                      <div class="ship-lbl">Araç Plakası</div>
                      <div class="ship-val">
                        <xsl:choose>
                          <xsl:when test="cac:Shipment/cac:ShipmentStage/cac:TransportMeans/cac:RoadTransport/cbc:LicensePlateID">
                            <xsl:value-of select="cac:Shipment/cac:ShipmentStage/cac:TransportMeans/cac:RoadTransport/cbc:LicensePlateID" />
                          </xsl:when>
                          <xsl:otherwise>-</xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </td>
                    <td>
                      <div class="ship-lbl">Şoför Adı Soyadı</div>
                      <div class="ship-val">
                        <xsl:choose>
                          <xsl:when test="cac:Shipment/cac:ShipmentStage/cac:DriverPerson/cbc:FirstName">
                            <xsl:value-of select="cac:Shipment/cac:ShipmentStage/cac:DriverPerson/cbc:FirstName" />&#160;<xsl:value-of select="cac:Shipment/cac:ShipmentStage/cac:DriverPerson/cbc:FamilyName" />
                          </xsl:when>
                          <xsl:otherwise>-</xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </td>
                    <td>
                      <div class="ship-lbl">Şoför TCKN / Sevkiyat</div>
                      <div class="ship-val">
                        <xsl:choose>
                          <xsl:when test="cac:Shipment/cac:ShipmentStage/cac:DriverPerson/cac:IdentityDocumentReference/cbc:ID">
                            <xsl:value-of select="cac:Shipment/cac:ShipmentStage/cac:DriverPerson/cac:IdentityDocumentReference/cbc:ID" />
                          </xsl:when>
                          <xsl:otherwise>-</xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </td>
                  </tr>
                </table>
              </div>

              <table class="items-tbl">
                <thead>
                  <tr>
                    <th class="ctr" style="width: 7%;">Sıra</th>
                    <th style="width: 18%;">Ürün Kodu / SKU</th>
                    <th style="width: 53%;">Malın Cinsi / Açıklaması</th>
                    <th class="num" style="width: 22%;">Gönderilen Miktar</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="cac:DespatchLine">
                    <tr>
                      <td class="ctr"><xsl:value-of select="cbc:ID" /></td>
                      <td style="font-family: 'Courier New', monospace; font-size: 9.5px;">
                        <xsl:value-of select="cac:Item/cac:SellersItemIdentification/cbc:ID" />
                      </td>
                      <td>
                        <strong><xsl:value-of select="cac:Item/cbc:Name" /></strong>
                        <xsl:if test="cbc:Note">
                          <div style="font-size: 9px; color: #7a665b;"><xsl:value-of select="cbc:Note" /></div>
                        </xsl:if>
                      </td>
                      <td class="num">
                        <span class="qty-pill">
                          <xsl:value-of select="format-number(cbc:DeliveredQuantity, '#.##0,##', 'tr')" />&#160;
                          <xsl:choose>
                            <xsl:when test="cbc:DeliveredQuantity/@unitCode='C62'">Adet</xsl:when>
                            <xsl:when test="cbc:DeliveredQuantity/@unitCode='KGM'">Kg</xsl:when>
                            <xsl:when test="cbc:DeliveredQuantity/@unitCode='LTR'">Lt</xsl:when>
                            <xsl:otherwise><xsl:value-of select="cbc:DeliveredQuantity/@unitCode" /></xsl:otherwise>
                          </xsl:choose>
                        </span>
                      </td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>

              <table class="sig-tbl">
                <tr>
                  <td class="sig-cell">
                    <div class="sig-title">Teslim Eden / Sevkiyat</div>
                    <div class="sig-sub">Ad Soyad / İmza</div>
                  </td>
                  <td class="sig-cell">
                    <div class="sig-title">Taşıyıcı / Şoför</div>
                    <div class="sig-sub">Ad Soyad / İmza</div>
                  </td>
                  <td class="sig-cell">
                    <div class="sig-title">Teslim Alan</div>
                    <div class="sig-sub">Tarih / Kaşe &amp; İmza</div>
                  </td>
                </tr>
              </table>

              <div class="footer-line">
                Bu e-İrsaliye 213 sayılı V.U.K. ve GİB UBL-TR v1.2 standartlarına göre elektronik ortamda düzenlenmiştir · PEKEFE İspir Yöresel Ürünler
              </div>
            </div>
          </div>
        </body>
      </html>
    </xsl:for-each>
  </xsl:template>
</xsl:stylesheet>
